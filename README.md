# Group Expense & Debt Settlement App

A full-stack group expense splitting and debt settlement web application built with **Next.js (TypeScript)**, **Prisma**, and **PostgreSQL**.

## Key Engineering Highlights
- **Integer-based Currency (Satang):** Stores all monetary values as `INTEGER` satang instead of floating-point numbers to prevent precision drift.
- **Debt Simplification Algorithm:** Computes net balances per member and applies a greedy largest-creditor / largest-debtor matching algorithm to minimize the total number of settlement transfers.
- **ACID Transactions & Constraints:** Expense creation and split rows are persisted atomically via PostgreSQL transactions with strict relational foreign keys.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Run unit tests (Phase 1 Core Engine)
```bash
npm test
```

### 3. Configure PostgreSQL & Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Then either:
- **Cloud PostgreSQL (Fastest):** Create a free database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and paste the `DATABASE_URL` into `.env`.
- **Local Docker:** If Docker Desktop is installed, run:
  ```bash
  docker compose up -d
  ```

### 4. Push schema & start dev server
```bash
npx prisma migrate dev --name init
npm run dev
```
