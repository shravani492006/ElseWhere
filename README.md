# ELSEWHERE — Personal Heritage Fieldbook (Level 4 Capstone)

An authenticated, user-scoped cultural discovery and personal heritage fieldbook web application built with **Node.js, Express, PostgreSQL, and pure semantic HTML5/CSS3/JS**, ready for single-service cloud deployment.

## Live Demo

- **Live URL:** _Add your Render deployment URL here (e.g., `https://elsewhere-capstone.onrender.com`)_
- **Sample Explorer Account:** Click **"Load Sample Explorer Account"** on the sign-in screen (or sign in as `explorer@elsewhere.in` / `ExploreIndia2026!`) to test with a pre-seeded fieldbook immediately.

---

## Architecture & Security Decisions

1. **Password Hashing (`bcryptjs`):**
   - Passwords are salted and hashed with `bcryptjs` (`SALT_ROUNDS = 10`) before being stored in `users.password_hash`.
   - API responses never include `password_hash`, and failed logins return a generic `401 Invalid email or password` message to prevent email enumeration.
2. **Signed `HttpOnly` JWT Cookies:**
   - Successful registration or login issues an HMAC-signed JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`elsewhere_token`), with `secure: true` automatically enabled when `NODE_ENV=production`.
   - `requireAuth` middleware verifies the cookie and loads the fresh user record on every `/api/fieldbook` and `/api/auth/me` request, returning `401 Unauthorized` when unauthenticated.
3. **Strict User-Scoped Data Isolation:**
   - `fieldbook_entries.user_id` references `users(id) ON DELETE CASCADE`.
   - Every `GET`, `POST`, `PUT`, and `DELETE` query scopes explicitly by `req.user.id` (`WHERE id = $1 AND user_id = $2`). Accessing or modifying another user's entry returns `404 Not Found` to prevent ID enumeration.
   - Every newly registered user receives 3 starter heritage entries (`Dholavira`, `Sivasagar`, `Bishnupur`) inside a single SQL transaction.
4. **Input Validation & Parameterized SQL:**
   - Both `validateAuthPayload` and `validateFieldbookPayload` trim and validate field lengths, email format, `category` (`Ancient Engineering`, `Living Traditions`, `Forgotten Kingdoms`), and `visit_status` (`Want to Visit`, `Researched`, `Visited`) before running parameterized `$1, $2` queries.
   - `schema.sql` enforces matching `NOT NULL` and `CHECK` constraints at the PostgreSQL layer and auto-initializes tables on startup (`CREATE TABLE IF NOT EXISTS ...`).
5. **Same-Origin Hosting & Safe DOM Rendering:**
   - Express serves `public/` directly (`express.static`), eliminating CORS complexity, and `public/app.js` constructs all cards using `document.createElement` and `textContent` to prevent XSS.

---

## Project Structure

```text
Elsewhere/
├── public/
│   ├── images/            # Local heritage photography
│   ├── index.html         # Logged-out Auth Hero & Logged-in Dashboard + <dialog> editor
│   ├── style.css          # Deccan Terracotta & Indigo mobile-first styles (375px+)
│   └── app.js             # Auth state, category/status filters, & CRUD fetch client
├── schema.sql             # PostgreSQL schema (users + fieldbook_entries)
├── server.js              # Express API, bcrypt/JWT auth, validation, & Postgres init
├── package.json           # express, pg, bcryptjs, jsonwebtoken, cookie-parser, dotenv
├── .env.example           # Required environment variable template
└── .gitignore             # Ignores node_modules/, .env, and local editor files
```

---

## Local Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` from `.env.example`:**
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` with your local PostgreSQL or cloud Neon/Supabase connection string, and set a strong random `JWT_SECRET`.
3. **Start the server:**
   ```bash
   npm start
   ```
   On boot, `server.js` runs `schema.sql` automatically (`users` and `fieldbook_entries`), creates the sample explorer account if absent, and serves the app at `http://localhost:3000`.

---

## Free Cloud Deployment Guide (Render + Neon / Supabase PostgreSQL)

### Step 1: Provision a Free PostgreSQL Database (Neon or Supabase)
1. Create a free project on **[Neon](https://neon.tech)** or **[Supabase](https://supabase.com)**.
2. Copy the PostgreSQL connection string (`DATABASE_URL`), e.g.:
   `postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require`

### Step 2: Deploy as a Single Web Service on Render
1. Push this repository to GitHub.
2. In **[Render](https://render.com)**, click **New +** → **Web Service** and connect your GitHub repository.
3. Configure service settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add **Environment Variables** in Render:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(your Neon/Supabase connection string)*
   - `DATABASE_SSL` = `true`
   - `JWT_SECRET` = *(long random secret string)*
5. Click **Deploy Web Service**. Render injects `PORT`, `server.js` runs `schema.sql` automatically on first boot, and your app goes live with zero manual SQL console steps.

---

## Verifying Multi-User Data Isolation

1. **Account A:** Register `usera@example.com` (or use **Load Sample Explorer Account**), create a new entry (e.g., *Hampi*), and note its `id`.
2. **Account B:** Log out, register a second account `userb@example.com`, and verify Account B sees only its own 3 starter entries—*Hampi* from Account A does **not** appear.
3. **Cross-user probe:** While signed in as Account B, call `GET /api/fieldbook/<account-A-entry-id>`, `PUT`, or `DELETE`—the server returns `404 Not Found` (`{"error":"Fieldbook entry not found"}`).
4. **Unauthenticated probe:** Log out and call `GET /api/fieldbook`—the server returns `401 Unauthorized` (`{"error":"Authentication required"}`).
