// Quick ledger simulation for seed data validation.
const txs = [
  [1, 701, 101, 2500.10, 'COMPLETED', null],
  [2, null, 101, 0.10, 'COMPLETED', null],
  [3, null, 101, 0.20, 'COMPLETED', null],
  [4, 101, 801, 45.67, 'HELD', null],
  [5, 101, 801, 45.67, 'COMPLETED', 4],
  [6, 101, 102, 1000.00, 'COMPLETED', null],
  [7, 701, 101, 2500.10, 'COMPLETED', null],
  [8, 101, 801, 199.99, 'COMPLETED', null],
  [9, 801, 101, 50.00, 'COMPLETED', 8],
  [10, 101, null, 20.00, 'COMPLETED', null],
  [11, 101, 801, 12.34, 'COMPLETED', null],
  [12, null, 101, 0.30, 'COMPLETED', null],
  [13, 801, 101, 49.99, 'COMPLETED', 8],
  [14, 101, 401, 33.33, 'COMPLETED', null],
  [15, 101, 401, 33.33, 'COMPLETED', null],
  [16, 101, 401, 33.33, 'COMPLETED', null],
  [17, 101, 201, 150.00, 'FAILED', null],
  [18, 201, 101, 75.25, 'COMPLETED', null],
  [19, 101, 901, 1100.00, 'COMPLETED', null],
  [20, 902, 103, 1012.00, 'COMPLETED', null],
  [21, 801, 101, 100.00, 'COMPLETED', 8],
  [22, 101, 801, 300.00, 'HELD', null],
  [23, 101, 801, 80.00, 'HELD', null],
  [24, 101, 801, 64.50, 'COMPLETED', 23],
  [25, 101, 801, 25.00, 'HELD', null],
  [26, 101, 801, 25.00, 'FAILED', 25],
  [27, null, 101, 1000.00, 'HELD', null],
  [28, 701, 101, 2500.10, 'COMPLETED', null],
  [29, 101, 801, 9.97, 'COMPLETED', null],
  [30, null, 102, 1.23, 'COMPLETED', null],
  [31, 102, 101, 500.00, 'COMPLETED', null],
  [32, 102, 101, 200.00, 'HELD', null],
  [33, 103, 802, 19.99, 'COMPLETED', null],
  [34, 103, 802, 19.99, 'COMPLETED', null],
  [35, 103, 802, 19.99, 'COMPLETED', null],
  [36, 802, 103, 19.99, 'COMPLETED', 34],
  [37, 202, 103, 0.70, 'COMPLETED', null],
  [38, 103, 202, 0.10, 'COMPLETED', null],
  [39, 103, null, 500.00, 'FAILED', null],
  [40, 701, 201, 1800.00, 'COMPLETED', null],
  [41, 201, 301, 250.00, 'COMPLETED', null],
  [42, 301, 201, 125.00, 'COMPLETED', null],
  [43, 201, 901, 500.00, 'COMPLETED', null],
  [44, 902, 202, 460.00, 'COMPLETED', null],
  [45, 201, 801, 88.88, 'COMPLETED', null],
  [46, 201, 801, 400.00, 'COMPLETED', null],
  [47, 201, null, 0.10, 'COMPLETED', null],
  [48, 201, null, 0.10, 'COMPLETED', null],
  [49, 201, null, 0.10, 'COMPLETED', null],
  [50, 201, 801, 60.00, 'HELD', null],
  [51, 401, 201, 10.00, 'COMPLETED', null],
  [52, 801, 201, 400.00, 'COMPLETED', 46],
  [53, 201, 801, 400.00, 'COMPLETED', 52],
  [54, 202, 203, 200.00, 'COMPLETED', null],
  [55, 203, 202, 50.00, 'COMPLETED', null],
  [56, 203, 802, 33.33, 'HELD', null],
  [57, null, 203, 100.00, 'FAILED', null],
  [58, null, 301, 1000.00, 'COMPLETED', null],
  [59, 301, 501, 77.77, 'COMPLETED', null],
  [60, 301, 801, 120.00, 'HELD', null],
  [61, 301, 801, 120.00, 'COMPLETED', 60],
  [62, 801, 301, 120.00, 'COMPLETED', 61],
  [63, 301, null, 5000.00, 'FAILED', null],
  [64, null, 302, 300.00, 'HELD', null],
  [65, null, 302, 300.00, 'FAILED', null],
  [66, null, 401, 50.00, 'COMPLETED', null],
  [67, null, 1001, 999.99, 'COMPLETED', null],
  [68, null, 501, 42.00, 'COMPLETED', null],
  [69, null, 701, 10000.00, 'COMPLETED', null],
  [70, null, 902, 2000.00, 'COMPLETED', null],
];

const accountUser = {
  101: 1, 102: 1, 103: 1, 104: 1,
  201: 2, 202: 2, 203: 2,
  301: 3, 302: 3,
  401: 4, 501: 5, 701: 7, 801: 8, 802: 8,
  901: 9, 902: 9, 903: 9, 1001: 10,
};

const userAccounts = {};
for (const [acc, user] of Object.entries(accountUser)) {
  (userAccounts[user] ??= []).push(Number(acc));
}

function round2(x) {
  return Math.round(x * 100) / 100;
}

function activeHeldOutgoing(accountId) {
  const held = txs.filter(
    (t) => t[1] === accountId && t[4] === 'HELD' && t[2] !== null,
  );
  let sum = 0;
  for (const h of held) {
    const child = txs.find((t) => t[5] === h[0]);
    if (!child) sum += h[3];
  }
  return sum;
}

function balance(accountId) {
  let b = 0;
  for (const t of txs) {
    const [, from, to, amount, status] = t;
    if (status !== 'COMPLETED') continue;
    if (to === accountId) b += amount;
    if (from === accountId) b -= amount;
  }
  return round2(b);
}

function available(accountId) {
  return round2(balance(accountId) - activeHeldOutgoing(accountId));
}

const targets = [1, 2, 3]; // Alice, Bob, Charlie
for (const userId of targets) {
  console.log('User', userId);
  for (const acc of userAccounts[userId].sort((a, b) => a - b)) {
    console.log(' ', acc, 'balance', balance(acc), 'available', available(acc));
  }
}