import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { TransactionStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { availableFromTransactions, type TxRow } from './ledger.logic.js';
import { assertPositiveAmount } from './money.util.js';

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async deposit(accountId: number, amountInput: number) {
    const amount = assertPositiveAmount(amountInput);
    return this.prisma.$transaction((tx) =>
      this.depositInTx(tx, accountId, amount),
    );
  }

  async withdraw(accountId: number, amountInput: number) {
    const amount = assertPositiveAmount(amountInput);
    return this.prisma.$transaction((tx) =>
      this.withdrawInTx(tx, accountId, amount),
    );
  }

  async transfer(
    fromAccountId: number,
    toAccountId: number,
    amountInput: number,
  ) {
    const amount = assertPositiveAmount(amountInput);
    if (fromAccountId === toAccountId) {
      throw new BadRequestException('Cannot transfer to the same account');
    }

    const [firstId, secondId] =
      fromAccountId < toAccountId
        ? [fromAccountId, toAccountId]
        : [toAccountId, fromAccountId];

    return this.prisma.$transaction((tx) =>
      this.transferInTx(
        tx,
        firstId,
        secondId,
        fromAccountId,
        toAccountId,
        amount,
      ),
    );
  }

  private async lockAccounts(
    tx: Prisma.TransactionClient,
    ids: number[],
  ): Promise<void> {
    const unique = [...new Set(ids)].sort((a, b) => a - b);
    if (unique.length === 0) {
      return;
    }
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM accounts WHERE id IN (${Prisma.join(unique)}) ORDER BY id FOR UPDATE`,
    );
  }

  private async loadAccountTransactions(
    tx: Prisma.TransactionClient,
    accountId: number,
  ): Promise<TxRow[]> {
    return tx.transaction.findMany({
      where: {
        OR: [{ accountFromId: accountId }, { accountToId: accountId }],
      },
      select: {
        id: true,
        accountFromId: true,
        accountToId: true,
        amount: true,
        status: true,
        parentId: true,
        createdAt: true,
      },
    });
  }

  private async assertAvailable(
    tx: Prisma.TransactionClient,
    accountId: number,
    amount: number,
  ): Promise<void> {
    const txs = await this.loadAccountTransactions(tx, accountId);
    const available = availableFromTransactions(accountId, txs);
    if (available < amount) {
      throw new BadRequestException('Insufficient available balance');
    }
  }

  private async requireAccount(
    tx: Prisma.TransactionClient,
    accountId: number,
  ) {
    const account = await tx.account.findUnique({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException(`Account ${accountId} not found`);
    }
    return account;
  }

  private async depositInTx(
    tx: Prisma.TransactionClient,
    accountId: number,
    amount: number,
  ) {
    await this.lockAccounts(tx, [accountId]);
    await this.requireAccount(tx, accountId);

    return tx.transaction.create({
      data: {
        accountToId: accountId,
        amount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }

  private async withdrawInTx(
    tx: Prisma.TransactionClient,
    accountId: number,
    amount: number,
  ) {
    await this.lockAccounts(tx, [accountId]);
    await this.requireAccount(tx, accountId);
    await this.assertAvailable(tx, accountId, amount);

    return tx.transaction.create({
      data: {
        accountFromId: accountId,
        amount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }

  private async transferInTx(
    tx: Prisma.TransactionClient,
    lockedFirst: number,
    lockedSecond: number,
    fromAccountId: number,
    toAccountId: number,
    amount: number,
  ) {
    await this.lockAccounts(tx, [lockedFirst, lockedSecond]);
    const fromAccount = await this.requireAccount(tx, fromAccountId);
    const toAccount = await this.requireAccount(tx, toAccountId);

    if (fromAccount.currency !== toAccount.currency) {
      throw new BadRequestException('Account currencies must match');
    }

    await this.assertAvailable(tx, fromAccountId, amount);

    return tx.transaction.create({
      data: {
        accountFromId: fromAccountId,
        accountToId: toAccountId,
        amount,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date(),
      },
    });
  }
}
