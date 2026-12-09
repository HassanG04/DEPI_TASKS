---
title: Banking SQL Practice
order: 3
kicker: [SQL Server, T-SQL]
summary: Reusable database logic rather than plain selects. A CTE ranks balances, window functions keep ties, and scalar and table-valued functions package common queries.
maturity: practice
flow: [Customer, Account, Transactions, Loans]
links:
  - { label: Full SQL source, href: /evidence/sql/banking_queries.sql }
code:
  file: banking_queries.sql
  lang: sql
  body: |
    WITH RankedAccounts AS (
        SELECT AccountID,
               Balance,
               RANK() OVER (ORDER BY Balance DESC) AS BalanceRank
        FROM Account
    )
    SELECT AccountID, Balance, BalanceRank
    FROM RankedAccounts
    WHERE BalanceRank <= 3
    ORDER BY BalanceRank, AccountID;
---

## Concepts covered

- **String, NULL and date functions:** `UPPER`, `LEFT`, `COALESCE`, `DATENAME`, `DATEPART`.
- **CTEs with ranking windows:** `RANK()` keeps tied balances inside the top three.
- **Joins** across customers and accounts.
- **Scalar function:** `dbo.GetMonthName`.
- **Inline table-valued function:** `dbo.GetCustomerAccounts`.
- **Multi-statement table-valued function:** `dbo.GetAccountsByBalanceRange`.

## Limitation

The queries target the classroom banking schema. A portable schema and fixture data would be needed to run them in CI.
