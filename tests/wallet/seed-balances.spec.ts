import { TransactionStatus } from '../../src/generated/prisma/client.js';
import type { TxRow } from '../../src/wallet/ledger.logic.js';
import {
  availableFromTransactions,
  balanceFromTransactions,
} from '../../src/wallet/ledger.logic.js';
import seedRows from './seed-tx-fixture.js';

const d = (iso: string) => new Date(iso);

const txs: TxRow[] = seedRows.map(
  ([id, from, to, amount, status, parentId, createdAt]) => ({
    id,
    accountFromId: from,
    accountToId: to,
    amount,
    status: status as TransactionStatus,
    parentId,
    createdAt: d(createdAt),
  }),
);

function forAccount(accountId: number): TxRow[] {
  return txs.filter(
    (tx) => tx.accountFromId === accountId || tx.accountToId === accountId,
  );
}

describe('seed data balances for README users', () => {
  it('matches Alice accounts', () => {
    expect(balanceFromTransactions(101, forAccount(101))).toBe(5723.68);
    expect(availableFromTransactions(101, forAccount(101))).toBe(5423.68);
    expect(balanceFromTransactions(102, forAccount(102))).toBe(501.23);
    expect(availableFromTransactions(102, forAccount(102))).toBe(301.23);
    expect(balanceFromTransactions(103, forAccount(103))).toBe(972.62);
  });

  it('matches Bob accounts', () => {
    expect(balanceFromTransactions(201, forAccount(201))).toBe(620.57);
    expect(availableFromTransactions(201, forAccount(201))).toBe(560.57);
  });

  it('matches Charlie accounts', () => {
    expect(balanceFromTransactions(301, forAccount(301))).toBe(1047.23);
  });
});