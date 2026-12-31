# Sweety

A personal glucose log built with React, Express and PostgreSQL. Record up to four readings a day, edit or delete entries, and compare the selected day with the month to date and the entire previous month.

![Daily report and glucose log](screenshots/dashboard.png)

[Add reading](screenshots/add.png) · [Month to date](screenshots/month.png) · [Mobile layout](screenshots/mobile.png)

## Try it locally

Use Node.js 24 and npm. Run commands from the repository root.

```sh
npm ci
npm run build
npm run demo
```

Open http://127.0.0.1:3197 and sign in with **demo@example.com** and **DemoOnly!2026**. This preview uses in-memory PostgreSQL via PGlite and resets on exit. Stop it before running the browser test.

## Run with PostgreSQL

### Docker Compose

```sh
docker compose up --build -d
docker compose exec app npm run seed
```

Open http://localhost:3000. Compose uses local development credentials and a named database volume. Stop with `docker compose down`. Replace the example credentials before any shared deployment.

### Local Node and PostgreSQL

1. Install PostgreSQL 17 or 18. In psql as a database administrator, run the following once for a fresh local setup, or use an existing empty database you own.

```sql
CREATE ROLE sweety LOGIN PASSWORD 'sweety_local';
CREATE DATABASE sweety OWNER sweety;
```

2. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`). Set DATABASE_URL for your database. PORT defaults to 3000. Use NODE_ENV=development locally. Production cookies require HTTPS. DEMO_PASSWORD is used only for seeding.
3. Run the commands below. Startup and seeding both apply schema.sql. The seed creates a fictional account and 63 days of sample data, leaving an existing demo account untouched.

```sh
npm ci
npm run build
npm run seed
npm start
```

Express serves both the built React client and API at http://localhost:3000. Rebuild after editing the client. To start empty, skip seeding and create an account.

## Tests

- `npm test` runs the API suite using an isolated in-memory PostgreSQL database. It covers session invalidation, ownership, input boundaries, duplicate slots, the daily limit, editing, deletion, pagination, empty reports, rounding and the January rollover.
- `npm run build` followed by `node tests/browser.js` requires Google Chrome and port 3197. It starts its own temporary demo, tests registration, sign-in, invalid input and reading changes, checks the mobile layout and regenerates the screenshots.

## API

Send JSON for writes. Registration and login set an HTTP-only session cookie. Use the same cookie for subsequent requests.

| Method and path | Purpose |
| --- | --- |
| POST /register | name, email and password |
| POST /login | email and password |
| GET /me, POST /logout | Read or end the session |
| GET /readings?page=1&limit=20 | Newest dates first, up to 100 rows per page |
| POST /readings | Add a reading |
| PUT /readings/:id | Replace date, slot and value |
| DELETE /readings/:id | Delete an owned entry |
| GET /reports?day=2026-10-15 | Daily, month-to-date and previous-month summaries, daily entries and chart points |

Example reading body

```json
{"day":"2026-10-15","slot":2,"value":123}
```

## Notes

- Dates follow Asia/Kolkata. Slots 0–3 represent fasting, after breakfast, after lunch and after dinner. The unique user/date/slot constraint and four allowed slot values enforce the cap even with concurrent writes.
- Values are whole numbers from 40 through 600 mg/dl. Averages use all readings in the inclusive range and display one decimal place. The trend connects recorded daily averages through the selected date. Missing days have no points.
- Passwords use bcrypt with cost 12. Only session token digests are stored. Sessions expire after seven days. All reading queries use the authenticated user ID.
- This is a demonstration with fictional data. With more time I would add per-user time zones, automated session cleanup, managed schema migrations, accessibility testing and database backups before handling real health data.
