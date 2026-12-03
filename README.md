# SplitApp — Group Expense & Debt Settlement

A full-stack group expense splitting and debt settlement web application built with **Next.js (App Router + TypeScript)**, **Prisma**, and **Neon PostgreSQL**.

**Live Demo:** [https://group-split-app.vercel.app](https://group-split-app.vercel.app)

> **Quick Demo Access:** Click **"Try Live Demo (1-Click)"** on the home page, or sign in with `demo@splitapp.dev` / `DemoPass123!` (sample group invite code: `KHAOYAI1`).

---

## Screenshots

### Dashboard — Create & Join Groups
![Dashboard](docs/screenshots/dashboard.png)

### Group Detail — Expenses, Net Balances & Simplified Transfers
![Group Detail](docs/screenshots/group-detail.png)

---

## Key Engineering Highlights

- **Integer-Based Currency (Satang):** Stores all monetary amounts as `INTEGER` satang (1 THB = 100 satang) and parses user decimal inputs via string arithmetic (`parseBahtToSatang`), eliminating floating-point rounding drift. Remainder satang on unequal divisions (e.g., ฿100.00 ÷ 3) is distributed deterministically so split sums always equal the bill total.
- **Debt Simplification Algorithm:** Computes each member's net balance across all expenses and partial/full settlements, then applies a greedy largest-creditor / largest-debtor matching algorithm (`simplifyDebts`) to minimize total payback transfers.
- **ACID Transactions & Relational Integrity:** Persists expenses and per-member splits atomically inside `prisma.$transaction`, backed by PostgreSQL foreign keys, unique composite indexes, and `CASCADE` / `RESTRICT` deletion rules.
- **Authentication & Role-Based Guards:** Uses `bcryptjs` password hashing and `jose` HS256 JWTs stored in `HttpOnly` cookies (`splitapp_session`), with group membership checks (`401` / `403`) and payer/owner deletion permissions on every endpoint.
- **Automated CI & Production Deployment:** GitHub Actions runs `npm ci`, `npx prisma generate`, `npx tsc --noEmit`, and `npm test` (21 unit tests in Vitest) on every push and pull request to `main`, auto-deploying to Vercel.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| **Backend** | Next.js Route Handlers (REST API), Zod Validation |
| **Database & ORM** | Neon PostgreSQL (Pooled + Direct), Prisma 6 |
| **Auth** | `bcryptjs` + `jose` (HS256 JWT in `HttpOnly` Cookie) |
| **Testing & CI** | Vitest (21 unit tests), GitHub Actions |
| **Deployment** | Vercel + Neon Serverless Postgres |

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    users ||--o{ group_members : "joins"
    groups ||--o{ group_members : "has"
    users ||--o{ expenses : "pays"
    groups ||--o{ expenses : "contains"
    expenses ||--|{ expense_splits : "splits"
    users ||--o{ expense_splits : "owes"
    groups ||--o{ settlements : "records"
    users ||--o{ settlements : "from"
    users ||--o{ settlements : "to"

    users {
        uuid id PK
        string name
        string email UK
    }
    groups {
        uuid id PK
        string name
        string invite_code UK
    }
    group_members {
        uuid group_id PK,FK
        uuid user_id PK,FK
        enum role
    }
    expenses {
        uuid id PK
        uuid group_id FK
        uuid paid_by FK
        int amount_satang
        enum split_type
    }
    expense_splits {
        uuid id PK
        uuid expense_id FK
        uuid user_id FK
        int owed_satang
    }
    settlements {
        uuid id PK
        uuid group_id FK
        uuid from_user_id FK
        uuid to_user_id FK
        int amount_satang
    }
```

> `PK` = Primary Key · `FK` = Foreign Key · `UK` = Unique Key · `PK,FK` = Composite Primary Key referencing another table

---

## API Endpoints

| Domain | Method & Route | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Verifies live Neon Postgres connectivity and table counts |
| **Auth** | `POST /api/auth/register` | Creates a user account and sets session cookie |
| **Auth** | `POST /api/auth/login` | Authenticates user credentials and sets session cookie |
| **Auth** | `POST /api/auth/logout` | Clears the session cookie |
| **Auth** | `GET /api/auth/me` | Returns the currently authenticated user |
| **Groups** | `GET /api/groups` | Lists groups the current user belongs to |
| **Groups** | `POST /api/groups` | Creates a group and assigns the creator as `OWNER` |
| **Groups** | `POST /api/groups/join` | Joins a group using an 8-character invite code |
| **Groups** | `GET /api/groups/[groupId]` | Returns group details and member list |
| **Expenses** | `GET /api/groups/[groupId]/expenses` | Lists group expenses with split breakdowns |
| **Expenses** | `POST /api/groups/[groupId]/expenses` | Creates an `EQUAL` or `EXACT` expense atomically |
| **Expenses** | `DELETE /api/groups/[groupId]/expenses/[expenseId]` | Deletes an expense (payer or group `OWNER` only) |
| **Balances** | `GET /api/groups/[groupId]/balances` | Returns member net balances and simplified transfers |
| **Settlements** | `GET /api/groups/[groupId]/settlements` | Lists recorded group settlements |
| **Settlements** | `POST /api/groups/[groupId]/settlements` | Records a full or partial settlement payment |

---

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (from [Neon](https://neon.tech) or local Docker via `docker compose up -d`), and `JWT_SECRET`.

### 3. Migrate & seed demo data
```bash
npx prisma migrate dev
npm run db:seed
```
*(To reset the sample `KHAOYAI1` trip back to its initial state: `npm run db:reset-demo`)*

### 4. Run tests & start dev server
```bash
npx tsc --noEmit
npm test
npm run dev
```
