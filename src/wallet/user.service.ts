import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  availableFromTransactions,
  balanceFromTransactions,
  monthlyStatsFromTransactions,
  transactionsForAccount,
} from './ledger.logic.js';
import type { UserModel } from './graphql/types.js';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getUser(name: string): Promise<UserModel> {
    const user = await this.prisma.user.findFirst({
      where: { name },
      include: {
        accounts: {
          include: {
            incoming: {
              orderBy: { createdAt: 'desc' },
            },
            outgoing: {
              orderBy: { createdAt: 'desc' },
            },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User "${name}" not found`);
    }

    const ownAccountIds = new Set(user.accounts.map((account) => account.id));

    return {
      id: user.id,
      name: user.name,
      accounts: user.accounts.map((account) => {
        const txs = transactionsForAccount(
          account.id,
          account.incoming,
          account.outgoing,
        );

        return {
          id: account.id,
          currency: account.currency,
          balance: balanceFromTransactions(account.id, txs),
          available: availableFromTransactions(account.id, txs),
          monthlyStats: monthlyStatsFromTransactions(
            account.id,
            ownAccountIds,
            txs,
          ),
          transactions: txs.map((tx) => ({
            id: tx.id,
            accountFromId: tx.accountFromId,
            accountToId: tx.accountToId,
            amount: tx.amount,
            status: tx.status,
            parentId: tx.parentId,
            createdAt: tx.createdAt,
          })),
        };
      }),
    };
  }
}
