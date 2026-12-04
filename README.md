# Track My Rupee — Backend (`trackmyrupee-api`)

Cloudflare Worker + D1 (SQLite) REST API for **Track My Rupee**, built with [Hono](https://hono.dev/) following the same architecture as `anjaneyadecorations-api`.

## Endpoints

- `GET /` — Health check (`{ ok: true, service: "trackmyrupee-api" }`)
- `GET /api/store` — Load full store (`expenses`, `incomes`, `interests`, `lends`, `chitts`)
- `PUT /api/store` — Replace full store (JSON backup restore)
- `DELETE /api/store` — Wipe all data from every table
- `GET / POST /api/expenses` & `GET / PUT / DELETE /api/expenses/:id`
- `GET / POST /api/incomes` & `GET / PUT / DELETE /api/incomes/:id`
- `GET / POST /api/interests` & `GET / PUT / DELETE /api/interests/:id`
- `GET / POST /api/lends` & `GET / PUT / DELETE /api/lends/:id`
- `GET / POST /api/chitts` & `GET / PUT / DELETE /api/chitts/:id`

## 1. Install

```bash
cd D:\trackmyrupee-api
npm install
```

## 2. Create D1 Database

```bash
npx wrangler login
npm run db:create
```

Copy the printed `database_id` into `wrangler.toml`.

## 3. Apply Schema (Empty Database)

```bash
npm run db:migrate:local
npm run db:migrate:remote
```

## 4. Run Locally

```bash
npm run dev
```

Runs at `http://localhost:8787`. In `D:\TrackMyRupee`, copy `.env.local.example` to `.env.local` and set:

```env
NEXT_PUBLIC_API_URL=http://localhost:8787
```

## 5. Deploy

```bash
npm run deploy
```

Set `NEXT_PUBLIC_API_URL` in Cloudflare Pages to your deployed `https://trackmyrupee-api.<subdomain>.workers.dev` URL.
