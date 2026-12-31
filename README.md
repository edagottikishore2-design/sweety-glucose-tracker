# Sweety

A personal glucose log built with React, Express and PostgreSQL. Record up to four readings a day, edit or delete entries, and compare the selected day with the month to date and the entire previous month.

![Daily report and glucose log](screenshots/dashboard.png)

[Add reading](screenshots/add.png) · [Month to date](screenshots/month.png) · [Mobile layout](screenshots/mobile.png)

## Project structure

- **backend/src** contains the Express application and server. The central router mounts authentication and protected reading and report routes. Feature repositories hold SQL, and the report service computes summaries.
- **backend/database** contains the PostgreSQL schema. **backend/scripts** contains the demo and seed entry points.
- **frontend/src/app** contains the React entry component, authentication screen, dashboard and global styles. Reusable UI lives in **components**, date helpers in **lib**, and HTTP calls in **services**.
- **shared/readings.js** defines slots, calendar rules and validation for both sides.
- **backend/tests** contains API and browser tests.

## Run the two apps separately

Use Node.js 24 and npm. Each app has its own package.json, package-lock.json and node_modules. Keep the shared folder alongside both apps. The root package contains optional shortcuts only.

**Terminal 1 — Express API with sample data**

```sh
cd backend
npm ci
npm run demo
```

**Terminal 2 — React development server**

```sh
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173 and sign in with **demo@example.com** and **DemoOnly!2026**. The demo uses in-memory PostgreSQL via PGlite and resets on exit. For persistent storage use the PostgreSQL instructions below.

Vite proxies /api to http://127.0.0.1:3000 so the browser uses same-origin session cookies. If the demo prints a different port, copy frontend/.env.example to frontend/.env, set API_TARGET to the printed backend URL and restart Vite. Neither app needs an install at the repository root.

## Run with PostgreSQL

### Docker Compose

From the repository root run the commands below. The image builds React separately and serves the production assets from Express.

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

2. Inside backend, copy .env.example to .env (PowerShell: `Copy-Item .env.example .env`). Set DATABASE_URL. PORT defaults to 3000. Use NODE_ENV=development locally. Production cookies require HTTPS. DEMO_PASSWORD is for seeding only. Existing root .env files are supported as a fallback.
3. Stop the temporary demo. Inside backend, run the following. Skip seeding to start empty.

```sh
npm ci
npm run seed
npm run dev
```

The API applies backend/database/schema.sql on startup. The seed creates a fictional account and 63 days of sample data. Keep the frontend terminal running. For production, run `npm run build` inside frontend and `npm start` inside backend. Express serves frontend/dist when present.

## Tests and shortcuts

- From the root, `npm run setup` installs both packages. The commands `npm test`, `npm run build`, `npm run demo`, `npm run seed` and `npm start` forward to the relevant package.
- Inside backend, `npm test` checks authentication, ownership, validation, pagination, date boundaries and report updates with isolated PostgreSQL.
- From the root, `npm run build` then `npm run test:browser` tests the built UI in Chrome with a temporary demo on a free port. To refresh screenshots, run `npm run test:browser -- --screenshots` inside backend.


## API

The routes below also accept the /api prefix used by Vite. Send JSON for writes. Registration and login set an HTTP-only session cookie. Use the same cookie for subsequent requests.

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
- Passwords use bcrypt with cost 12. Only session token digests are stored. Sessions expire after seven days. The Express server removes expired sessions on startup and every hour. All reading queries use the authenticated user ID.
- This is a demonstration with fictional data. With more time I would add per-user time zones, managed schema migrations, accessibility testing and database backups before handling real health data.
