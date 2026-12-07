# ELSEWHERE — Full-Stack Cultural Discovery Platform (Level 3: SQLite CRUD)

An India-focused cultural discovery and archaeological storytelling application built with a responsive **Deccan Terracotta & Indigo** frontend (`public/`) served directly by a **Node.js + Express** REST API (`server.js`) backed by a persistent **SQLite** database (`data/elsewhere.db` initialized from `schema.sql`).

## Project Structure

```text
Elsewhere/
├── public/
│   ├── images/            # Local scenic heritage photos (Rani ki Vav, Dholavira, Sivasagar, etc.)
│   ├── index.html         # Semantic HTML5 UI + Add/Edit <dialog> modal
│   ├── style.css          # Mobile-first CSS3 (375px -> 1280px+, zero horizontal scroll)
│   └── app.js             # Frontend fetch client calling /api/destinations
├── schema.sql             # Relational SQLite schema with NOT NULL and CHECK constraints
├── server.js              # Express REST API, SQLite init/seed, validation, and static hosting
├── package.json           # express, sqlite3, sqlite dependencies
├── .gitignore             # Ignores node_modules/ and data/*.db
└── README.md              # Architecture, setup, and persistence verification guide
```

---

## 1. Database Schema (`schema.sql`) & Server-Side Validation

### Schema Design (`destinations` table)

Defined explicitly in [schema.sql](schema.sql) and auto-executed on server startup:

| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` |
| `name` | `TEXT` | `NOT NULL`, trimmed length `2–100` |
| `state` | `TEXT` | `NOT NULL`, trimmed length `2–60` |
| `category` | `TEXT` | `NOT NULL`, `CHECK (category IN ('Ancient Engineering', 'Living Traditions', 'Forgotten Kingdoms'))` |
| `title` | `TEXT` | `NOT NULL`, trimmed length `4–140` |
| `inquiry` | `TEXT` | `NOT NULL`, trimmed length `10–500` |
| `archaeological_clue` | `TEXT` | `NOT NULL`, trimmed length `10–1000` |
| `best_season` | `TEXT` | `NOT NULL`, trimmed length `3–120` |
| `primary_source` | `TEXT` | `NOT NULL`, trimmed length `3–200` |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (datetime('now'))` |

- **Safe initial seeding:** On startup, `server.js` checks `SELECT COUNT(*) AS count FROM destinations`. It seeds the 6 initial Indian heritage sites **only when `count === 0`**, so user creations, edits, and deletions persist across restarts without being overwritten.
- **Database ignored in Git:** `.gitignore` ignores `node_modules/` and `data/*.db`, so each reviewer starts with a fresh SQLite database generated automatically from `schema.sql`.

### Server-Side Input Validation Rules

Before any `INSERT` or `UPDATE` runs, `validateDestinationPayload` in `server.js`:
1. Verifies the body is a valid JSON object (malformed JSON returns `400 Bad Request`).
2. Trims every string input and rejects empty or non-string fields.
3. Enforces minimum and maximum character lengths matching `schema.sql`.
4. Validates `category` strictly against `['Ancient Engineering', 'Living Traditions', 'Forgotten Kingdoms']`.
5. Returns `400 Bad Request` (`{ "error": "Validation failed", "details": [...] }`) on invalid input, or `404 Not Found` (`{ "error": "Destination not found" }`) for nonexistent IDs.

---

## 2. Installation & Running Locally

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser. Express serves `public/` on the same origin as `/api/destinations`, avoiding any CORS issues.

---

## 3. Verifying Persistence Across Server Restarts

### Option A: Using the Web UI (`http://localhost:3000`)
1. Click **+ Add Destination**, fill out the modal form (for example, *Hampi*, *Karnataka*, *Forgotten Kingdoms*), and submit.
2. Edit an existing card or delete one, and verify the updated list renders immediately.
3. In your terminal, stop the server with **`Ctrl + C`**.
4. Restart the server with **`npm start`**.
5. Refresh `http://localhost:3000` — your created, edited, and deleted changes remain persisted in `data/elsewhere.db`.

### Option B: Using `curl.exe` (Windows PowerShell)

```powershell
# 1. List all destinations (200 OK)
curl.exe -i http://localhost:3000/api/destinations

# 2. Filter by category (200 OK)
curl.exe -i "http://localhost:3000/api/destinations?category=Ancient%20Engineering"

# 3. Create a new destination (201 Created)
curl.exe -i -X POST http://localhost:3000/api/destinations -H "Content-Type: application/json" -d "{\"name\":\"Hampi\",\"state\":\"Karnataka\",\"category\":\"Forgotten Kingdoms\",\"title\":\"Stone Chariots Among Granite Boulders\",\"inquiry\":\"How did Vijayanagara sustain half a million people across arid granite hills?\",\"archaeological_clue\":\"Canal networks linked Tungabhadra anicuts to stepped stone tanks across the royal center.\",\"best_season\":\"October to February\",\"primary_source\":\"ASI Hampi Circle Excavations\"}"

# 4. Update a destination (200 OK)
curl.exe -i -X PUT http://localhost:3000/api/destinations/7 -H "Content-Type: application/json" -d "{\"title\":\"Vijayanagara Hydraulic & Granite Urbanism\"}"

# 5. Test validation error (400 Bad Request)
curl.exe -i -X POST http://localhost:3000/api/destinations -H "Content-Type: application/json" -d "{\"name\":\"X\",\"category\":\"Invalid\"}"

# 6. Delete a destination (200 OK) & verify 404 after deletion
curl.exe -i -X DELETE http://localhost:3000/api/destinations/7
curl.exe -i http://localhost:3000/api/destinations/7
```
