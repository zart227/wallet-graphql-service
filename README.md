# Wallet

Backend for a wallet: NestJS + Prisma + GraphQL + Docker.

## Getting started

```bash
make up     # docker compose up with 2 app replicas behind nginx
make down   # stop and remove containers and volumes
```

GraphQL endpoint: `http://localhost:3000/graphql`

Useful checks:

```bash
npm run build
npm test
GRAPHQL_URL=http://localhost:3000/graphql node scripts/concurrency-check.mjs
```

Design notes live in [`DECISIONS.md`](DECISIONS.md).

## Verified `Query.user` (seeded database)

Query used (no transactions on accounts):

```graphql
query ($name: String!) {
  user(name: $name) {
    id
    name
    accounts {
      id
      currency
      balance
      available
      monthlyStats {
        year
        month
        income
        expense
      }
    }
  }
}
```

### Alice

```json
{
  "id": 1,
  "name": "Alice",
  "accounts": [
    {
      "id": 101,
      "currency": "USD",
      "balance": 5723.68,
      "available": 5423.68,
      "monthlyStats": [
        { "year": 2025, "month": 12, "income": 2500.1, "expense": 0 },
        { "year": 2026, "month": 1, "income": 2550.4, "expense": 265.66 },
        { "year": 2026, "month": 2, "income": 225.54, "expense": 1212.33 },
        { "year": 2026, "month": 3, "income": 2500.1, "expense": 64.5 },
        { "year": 2026, "month": 12, "income": 0, "expense": 9.97 }
      ]
    },
    {
      "id": 102,
      "currency": "USD",
      "balance": 501.23,
      "available": 301.23,
      "monthlyStats": [
        { "year": 2026, "month": 2, "income": 1.23, "expense": 0 }
      ]
    },
    {
      "id": 103,
      "currency": "EUR",
      "balance": 972.62,
      "available": 972.62,
      "monthlyStats": [
        { "year": 2026, "month": 2, "income": 1012, "expense": 59.97 },
        { "year": 2026, "month": 3, "income": 20.69, "expense": 0.1 }
      ]
    },
    {
      "id": 104,
      "currency": "GBP",
      "balance": 0,
      "available": 0,
      "monthlyStats": []
    }
  ]
}
```

### Bob

```json
{
  "id": 2,
  "name": "Bob",
  "accounts": [
    {
      "id": 201,
      "currency": "USD",
      "balance": 620.57,
      "available": 560.57,
      "monthlyStats": [
        { "year": 2026, "month": 1, "income": 1800, "expense": 250 },
        { "year": 2026, "month": 2, "income": 125, "expense": 575.25 },
        { "year": 2026, "month": 3, "income": 10, "expense": 489.18 },
        { "year": 2026, "month": 4, "income": 400, "expense": 400 }
      ]
    },
    {
      "id": 202,
      "currency": "EUR",
      "balance": 309.4,
      "available": 309.4,
      "monthlyStats": [
        { "year": 2026, "month": 2, "income": 460, "expense": 0 },
        { "year": 2026, "month": 3, "income": 0.1, "expense": 0.7 }
      ]
    },
    {
      "id": 203,
      "currency": "EUR",
      "balance": 150,
      "available": 116.67,
      "monthlyStats": []
    }
  ]
}
```

### Charlie

```json
{
  "id": 3,
  "name": "Charlie",
  "accounts": [
    {
      "id": 301,
      "currency": "USD",
      "balance": 1047.23,
      "available": 1047.23,
      "monthlyStats": [
        { "year": 2026, "month": 1, "income": 1250, "expense": 77.77 },
        { "year": 2026, "month": 2, "income": 0, "expense": 245 },
        { "year": 2026, "month": 3, "income": 120, "expense": 0 }
      ]
    },
    {
      "id": 302,
      "currency": "GBP",
      "balance": 0,
      "available": 0,
      "monthlyStats": []
    }
  ]
}
```

Results above were captured against a database with the shipped migrations applied (same figures as `npm test` seed balance specs).