const fs = require('fs');
const path = require('path');
const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const PORT = process.env.PORT || 3000;
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const DEFAULT_DB_PATH = path.join(__dirname, 'data', 'elsewhere.db');

const ALLOWED_CATEGORIES = [
  'Ancient Engineering',
  'Living Traditions',
  'Forgotten Kingdoms'
];

const FIELD_RULES = {
  name: { min: 2, max: 100 },
  state: { min: 2, max: 60 },
  title: { min: 4, max: 140 },
  inquiry: { min: 10, max: 500 },
  archaeological_clue: { min: 10, max: 1000 },
  best_season: { min: 3, max: 120 },
  primary_source: { min: 3, max: 200 }
};

const ALL_INPUT_FIELDS = [...Object.keys(FIELD_RULES), 'category'];

const SEED_DESTINATIONS = [
  {
    name: 'Dholavira',
    state: 'Gujarat',
    category: 'Ancient Engineering',
    title: 'The Desert City That Mastered Rain',
    inquiry:
      'How did a Bronze Age Harappan city stranded in a seasonal salt desert engineer 16+ cascading reservoirs—and leave behind a monumental 10-sign Indus script board?',
    archaeological_clue:
      'Excavations (1990–2005) revealed rock-cut reservoirs occupying nearly a third of the walled city, fed by dams across the seasonal Manhar and Mansar streams, plus a unique 10-character gypsum signboard near the North Gate.',
    best_season: 'November to February',
    primary_source: 'ASI (R.S. Bisht, Excavations at Dholavira) & UNESCO World Heritage Dossier'
  },
  {
    name: 'Sivasagar',
    state: 'Assam',
    category: 'Forgotten Kingdoms',
    title: 'Six Centuries of the Ahom Dynasty',
    inquiry:
      'How did a Southeast Asian-rooted dynasty rule Assam for 600 years, chronicling events in Buranjis and raising royal pavilions with duck-egg and sticky-rice mortar?',
    archaeological_clue:
      'Monuments such as Rang Ghar (1746) and Talatal Ghar were bound with organic karal mortar combining lime, powdered brick, duck eggs, black gram, and bora sticky rice alongside court Buranji chronicles.',
    best_season: 'October to March',
    primary_source: 'Ahom Buranji Chronicles (DHAS, Guwahati) & ASI Guwahati Circle Records'
  },
  {
    name: 'Bishnupur',
    state: 'West Bengal',
    category: 'Living Traditions',
    title: 'Stories Fired in Alluvial Clay',
    inquiry:
      'Without local stone quarries, how did Malla-era artisans turn fired river clay into intricate temple facades blending Ramayana epics with 17th-century river trade?',
    archaeological_clue:
      'Built over laterite cores faced with carved, low-fired terracotta plaques, temples like Jor Bangla (1655) depict mythological battles alongside Portuguese river boats, hunting parties, and daily rural life.',
    best_season: 'November to February',
    primary_source: 'ASI Kolkata Circle Monument Monographs & IGNCA Terracotta Archive'
  },
  {
    name: 'Chitradurga Fort',
    state: 'Karnataka',
    category: 'Forgotten Kingdoms',
    title: 'Seven Walls Woven into Granite',
    inquiry:
      'How did Nayaka military builders weave seven concentric defensive walls and interconnected rainwater harvesting tanks directly into natural granite boulders?',
    archaeological_clue:
      'Expanded between the 15th and 18th centuries under the Nayakas of Chitradurga, the hill fortress links 19 gateways and 35 secret passages to rock-cut tanks calibrated so overflow from upper ridges fills lower cisterns.',
    best_season: 'September to February',
    primary_source: 'Epigraphia Carnatica (Chitradurga Inscriptions) & ASI Bengaluru Circle Surveys'
  },
  {
    name: 'Majuli',
    state: 'Assam',
    category: 'Living Traditions',
    title: 'A Shifting Island of Masks & Satras',
    inquiry:
      'How do Neo-Vaishnavite Satras and bamboo mukha mask-makers keep centuries-old performance lineages alive on a river island reshaped every monsoon?',
    archaeological_clue:
      'Rooted in the 15th–16th century Bhakti movement of Srimanta Sankardev, Samaguri Satra artisans still weave split bamboo frames coated in alluvial clay (kumar mati) and cow dung for Bhaona dance-dramas.',
    best_season: 'November to March',
    primary_source: 'IGNCA Intangible Cultural Heritage Inventory & Sangeet Natak Akademi'
  },
  {
    name: 'Khasi & Jaintia Hills',
    state: 'Meghalaya',
    category: 'Ancient Engineering',
    title: 'Bridges Grown, Never Quarried',
    inquiry:
      'How do Khasi and Jaintia villagers guide aerial Ficus elastica roots across steep gorges—creating living suspension bridges that strengthen with every monsoon?',
    archaeological_clue:
      'Known locally as Jingkieng Jri, aerial rubber-fig roots are guided through hollowed betel-nut trunks and interwoven over 15–30 years; through inosculation, living wood fuses under load rather than rotting in extreme rain.',
    best_season: 'October to April',
    primary_source: 'UNESCO Tentative List Dossier (Jingkieng Jri Cultural Landscapes)'
  }
];

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate destination fields before INSERT (requireAll = true) or UPDATE (requireAll = false).
 * Returns { errors: string[], data: object }.
 */
function validateDestinationPayload(body, { requireAll }) {
  if (!isPlainObject(body)) {
    return { errors: ['Request body must be a JSON object'], data: {} };
  }

  const errors = [];
  const data = {};

  for (const field of ALL_INPUT_FIELDS) {
    const hasField = Object.prototype.hasOwnProperty.call(body, field);
    if (!hasField) {
      if (requireAll) {
        errors.push(`Field "${field}" is required`);
      }
      continue;
    }

    const rawValue = body[field];
    if (typeof rawValue !== 'string') {
      errors.push(`Field "${field}" must be a string`);
      continue;
    }

    const trimmed = rawValue.trim();
    if (trimmed === '') {
      errors.push(`Field "${field}" cannot be empty`);
      continue;
    }

    if (field === 'category') {
      if (!ALLOWED_CATEGORIES.includes(trimmed)) {
        errors.push(
          `Field "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}`
        );
      } else {
        data.category = trimmed;
      }
      continue;
    }

    const { min, max } = FIELD_RULES[field];
    if (trimmed.length < min || trimmed.length > max) {
      errors.push(
        `Field "${field}" must be between ${min} and ${max} characters`
      );
    } else {
      data[field] = trimmed;
    }
  }

  if (!requireAll && Object.keys(data).length === 0 && errors.length === 0) {
    errors.push(
      `Provide at least one field to update: ${ALL_INPUT_FIELDS.join(', ')}`
    );
  }

  return { errors, data };
}

/**
 * Express validation middleware factory for POST and PUT routes.
 */
function requireValidDestination({ requireAll }) {
  return (req, res, next) => {
    const { errors, data } = validateDestinationPayload(req.body, { requireAll });
    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors
      });
    }
    req.validatedDestination = data;
    return next();
  };
}

/**
 * Open SQLite database, execute schema.sql, and seed initial data only if table is empty.
 */
async function initDatabase(dbPath = DEFAULT_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await db.exec(schemaSql);

  const row = await db.get('SELECT COUNT(*) AS count FROM destinations');
  if (row.count === 0) {
    await db.exec('BEGIN TRANSACTION');
    try {
      const insertSql = `
        INSERT INTO destinations (
          name, state, category, title, inquiry,
          archaeological_clue, best_season, primary_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      for (const item of SEED_DESTINATIONS) {
        await db.run(insertSql, [
          item.name,
          item.state,
          item.category,
          item.title,
          item.inquiry,
          item.archaeological_clue,
          item.best_season,
          item.primary_source
        ]);
      }
      await db.exec('COMMIT');
    } catch (err) {
      await db.exec('ROLLBACK');
      throw err;
    }
  }

  return db;
}

/**
 * Build configured Express application backed by the given SQLite connection.
 */
function createApp(db) {
  const app = express();
  app.use(express.json());

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    return next(err);
  });

  // GET /api/destinations (optional ?category= filter)
  app.get('/api/destinations', async (req, res, next) => {
    try {
      const { category } = req.query;
      if (typeof category === 'string' && category.trim() !== '') {
        const trimmed = category.trim();
        if (!ALLOWED_CATEGORIES.includes(trimmed)) {
          return res.status(400).json({
            error: 'Invalid category filter',
            allowed: ALLOWED_CATEGORIES
          });
        }
        const filtered = await db.all(
          'SELECT * FROM destinations WHERE category = ? ORDER BY id ASC',
          [trimmed]
        );
        return res.status(200).json(filtered);
      }

      const all = await db.all('SELECT * FROM destinations ORDER BY id ASC');
      return res.status(200).json(all);
    } catch (err) {
      return next(err);
    }
  });

  // GET /api/destinations/:id
  app.get('/api/destinations/:id', async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return res.status(404).json({ error: 'Destination not found' });
      }
      const row = await db.get('SELECT * FROM destinations WHERE id = ?', [id]);
      if (!row) {
        return res.status(404).json({ error: 'Destination not found' });
      }
      return res.status(200).json(row);
    } catch (err) {
      return next(err);
    }
  });

  // POST /api/destinations
  app.post(
    '/api/destinations',
    requireValidDestination({ requireAll: true }),
    async (req, res, next) => {
      try {
        const d = req.validatedDestination;
        const result = await db.run(
          `INSERT INTO destinations (
            name, state, category, title, inquiry,
            archaeological_clue, best_season, primary_source
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            d.name,
            d.state,
            d.category,
            d.title,
            d.inquiry,
            d.archaeological_clue,
            d.best_season,
            d.primary_source
          ]
        );
        const created = await db.get(
          'SELECT * FROM destinations WHERE id = ?',
          [result.lastID]
        );
        return res.status(201).json(created);
      } catch (err) {
        return next(err);
      }
    }
  );

  // PUT /api/destinations/:id
  app.put(
    '/api/destinations/:id',
    requireValidDestination({ requireAll: false }),
    async (req, res, next) => {
      try {
        const id = parsePositiveId(req.params.id);
        if (id === null) {
          return res.status(404).json({ error: 'Destination not found' });
        }

        const existing = await db.get(
          'SELECT * FROM destinations WHERE id = ?',
          [id]
        );
        if (!existing) {
          return res.status(404).json({ error: 'Destination not found' });
        }

        const updates = req.validatedDestination;
        const keys = Object.keys(updates);
        const setClause = keys.map((key) => `${key} = ?`).join(', ');
        const values = [...keys.map((key) => updates[key]), id];

        await db.run(
          `UPDATE destinations SET ${setClause} WHERE id = ?`,
          values
        );
        const updated = await db.get(
          'SELECT * FROM destinations WHERE id = ?',
          [id]
        );
        return res.status(200).json(updated);
      } catch (err) {
        return next(err);
      }
    }
  );

  // DELETE /api/destinations/:id
  app.delete('/api/destinations/:id', async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return res.status(404).json({ error: 'Destination not found' });
      }

      const existing = await db.get(
        'SELECT * FROM destinations WHERE id = ?',
        [id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Destination not found' });
      }

      await db.run('DELETE FROM destinations WHERE id = ?', [id]);
      return res.status(200).json({
        message: 'Destination deleted',
        deleted: existing
      });
    } catch (err) {
      return next(err);
    }
  });

  // Unknown API endpoints always return JSON 404
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve responsive frontend from public/ (same origin -> zero CORS)
  app.use(express.static(path.join(__dirname, 'public')));

  // Fallback for unknown non-API routes
  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Global JSON 500 error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

async function startServer() {
  const dbPath = process.env.DB_PATH || DEFAULT_DB_PATH;
  const db = await initDatabase(dbPath);
  const app = createApp(db);
  const server = app.listen(PORT, () => {
    console.log(`ELSEWHERE full-stack app listening on http://localhost:${PORT}`);
  });
  return { app, db, server };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start ELSEWHERE server:', err);
    process.exit(1);
  });
}

module.exports = {
  ALLOWED_CATEGORIES,
  FIELD_RULES,
  initDatabase,
  createApp,
  validateDestinationPayload
};
