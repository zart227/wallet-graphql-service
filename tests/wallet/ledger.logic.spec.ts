import { TransactionStatus } from '../../src/generated/prisma/client.js';
import {
  availableFromTransactions,
  balanceFromTransactions,
  monthlyStatsFromTransactions,
} from '../../src/wallet/ledger.logic.js';

const d = (iso: string) => new Date(iso);

describe('ledger.logic seed balances', () => {
  const alice101 = [
    {
      id: 6,
      accountFromId: 101,
      accountToId: 102,
      amount: 1000,
      status: TransactionStatus.COMPLETED,
      parentId: null,
      createdAt: d('2026-01-10T12:00:00Z'),
    },
    {
      id: 22,
      accountFromId: 101,
      accountToId: 801,
      amount: 300,
      status: TransactionStatus.HELD,
      parentId: null,
      createdAt: d('2026-03-05T10:00:00Z'),
    },
    {
      id: 7,
      accountFromId: null,
      accountToId: 101,
      amount: 2500.1,
      status: TransactionStatus.COMPLETED,
      parentId: null,
      createdAt: d('2026-01-15T09:00:00Z'),
    },
    {
      id: 17,
      accountFromId: 101,
      accountToId: 201,
      amount: 150,
      status: TransactionStatus.FAILED,
      parentId: null,
      createdAt: d('2026-02-14T10:00:00Z'),
    },
  ];

  it('counts COMPLETED only for balance', () => {
    expect(balanceFromTransactions(101, alice101)).toBe(1500.1);
  });

  it('subtracts active outgoing holds from available', () => {
    expect(availableFromTransactions(101, alice101)).toBe(1200.1);
  });
});

describe('monthlyStatsFromTransactions', () => {
  it('skips transfers between own accounts', () => {
    const own = new Set([101, 102]);
    const txs = [
      {
        id: 1,
        accountFromId: 101,
        accountToId: 102,
        amount: 500,
        status: TransactionStatus.COMPLETED,
        parentId: null,
        createdAt: d('2026-03-01T12:00:00Z'),
      },
      {
        id: 2,
        accountFromId: null,
        accountToId: 101,
        amount: 10,
        status: TransactionStatus.COMPLETED,
        parentId: null,
        createdAt: d('2026-03-02T12:00:00Z'),
      },
    ];

    const stats = monthlyStatsFromTransactions(101, own, txs);
    expect(stats).toEqual([
      { year: 2026, month: 3, income: 10, expense: 0 },
    ]);
  });
});