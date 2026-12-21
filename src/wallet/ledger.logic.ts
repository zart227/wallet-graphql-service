import type { Transaction } from '../generated/prisma/client.js';
import { roundMoney } from './money.util.js';

export type TxRow = Pick<
  Transaction,
  | 'id'
  | 'accountFromId'
  | 'accountToId'
  | 'amount'
  | 'status'
  | 'parentId'
  | 'createdAt'
>;

export function transactionsForAccount(
  accountId: number,
  incoming: TxRow[],
  outgoing: TxRow[],
): TxRow[] {
  const byId = new Map<number, TxRow>();
  for (const tx of [...incoming, ...outgoing]) {
    byId.set(tx.id, tx);
  }
  return [...byId.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

export function balanceFromTransactions(
  accountId: number,
  txs: TxRow[],
): number {
  let total = 0;
  for (const tx of txs) {
    if (tx.status !== 'COMPLETED') {
      continue;
    }
    if (tx.accountToId === accountId) {
      total += tx.amount;
    }
    if (tx.accountFromId === accountId) {
      total -= tx.amount;
    }
  }
  return roundMoney(total);
}

export function activeHeldOutgoing(accountId: number, txs: TxRow[]): number {
  const childrenOf = new Set(
    txs.map((tx) => tx.parentId).filter((id): id is number => id != null),
  );
  let held = 0;
  for (const tx of txs) {
    if (
      tx.accountFromId === accountId &&
      tx.status === 'HELD' &&
      !childrenOf.has(tx.id)
    ) {
      held += tx.amount;
    }
  }
  return roundMoney(held);
}

export function availableFromTransactions(
  accountId: number,
  txs: TxRow[],
): number {
  return roundMoney(
    balanceFromTransactions(accountId, txs) -
      activeHeldOutgoing(accountId, txs),
  );
}

export type MonthlyStatRow = {
  year: number;
  month: number;
  income: number;
  expense: number;
};

export function monthlyStatsFromTransactions(
  accountId: number,
  ownAccountIds: ReadonlySet<number>,
  txs: TxRow[],
): MonthlyStatRow[] {
  const buckets = new Map<string, MonthlyStatRow>();

  for (const tx of txs) {
    if (tx.status !== 'COMPLETED') {
      continue;
    }
    const year = tx.createdAt.getUTCFullYear();
    const month = tx.createdAt.getUTCMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;

    if (tx.accountToId === accountId) {
      const fromOwn =
        tx.accountFromId != null && ownAccountIds.has(tx.accountFromId);
      if (!fromOwn) {
        const row = buckets.get(key) ?? { year, month, income: 0, expense: 0 };
        row.income = roundMoney(row.income + tx.amount);
        buckets.set(key, row);
      }
    }

    if (tx.accountFromId === accountId) {
      const toOwn = tx.accountToId != null && ownAccountIds.has(tx.accountToId);
      if (!toOwn) {
        const row = buckets.get(key) ?? { year, month, income: 0, expense: 0 };
        row.expense = roundMoney(row.expense + tx.amount);
        buckets.set(key, row);
      }
    }
  }

  return [...buckets.values()].sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month,
  );
}
