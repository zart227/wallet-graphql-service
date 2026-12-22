const url = process.env.GRAPHQL_URL ?? 'http://localhost:3000/graphql';

async function gql(query, variables) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors?.length) {
    throw new Error(body.errors.map((e) => e.message).join('; '));
  }
  return body.data;
}

const withdraw = `
  mutation($accountId: Int!, $amount: Float!) {
    withdraw(accountId: $accountId, amount: $amount) { id }
  }
`;

const userQuery = `
  query($name: String!) {
    user(name: $name) {
      accounts { id available }
    }
  }
`;

const before = await gql(userQuery, { name: 'Charlie' });
const account301 = before.user.accounts.find((a) => a.id === 301);
const available = account301?.available ?? 0;
const slice = Math.max(1, Math.round(available * 100) / 100 / 5);
const attempts = 12;

const results = await Promise.allSettled(
  Array.from({ length: attempts }, () =>
    gql(withdraw, { accountId: 301, amount: slice }),
  ),
);

const ok = results.filter((r) => r.status === 'fulfilled').length;
const fail = results.length - ok;

const after = await gql(userQuery, { name: 'Charlie' });
const afterAvailable =
  after.user.accounts.find((a) => a.id === 301)?.available ?? 0;

if (afterAvailable < -0.001) {
  console.error('Negative available balance detected:', afterAvailable);
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      attempts,
      amountEach: slice,
      successes: ok,
      failures: fail,
      availableBefore: available,
      availableAfter: afterAvailable,
    },
    null,
    2,
  ),
);