require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;
const COOKIE_NAME = 'elsewhere_token';
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

const SAMPLE_USER = {
  name: 'Aarav Mehta',
  email: 'explorer@elsewhere.in',
  password: 'ExploreIndia2026!'
};

const ALLOWED_CATEGORIES = [
  'Ancient Engineering',
  'Living Traditions',
  'Forgotten Kingdoms'
];

const ALLOWED_STATUSES = ['Want to Visit', 'Researched', 'Visited'];

const ENTRY_RULES = {
  destination_name: { required: true, min: 2, max: 100 },
  state: { required: true, min: 2, max: 60 },
  inquiry: { required: true, min: 10, max: 500 },
  personal_notes: { required: false, min: 0, max: 1500 },
  best_season: { required: false, min: 0, max: 120 }
};

const CURATED_RECOMMENDATIONS = [
  {
    id: 'rec-dholavira',
    destination_name: 'Dholavira',
    state: 'Gujarat',
    category: 'Ancient Engineering',
    title: 'The Desert City That Mastered Rain',
    inquiry:
      'How did a Bronze Age Harappan city stranded in a seasonal salt desert engineer 16+ cascading reservoirs—and leave behind a monumental 10-sign Indus script board?',
    archaeological_clue:
      'Excavations (1990–2005) revealed rock-cut reservoirs occupying nearly a third of the walled city, fed by dams across the seasonal Manhar and Mansar streams, plus a unique 10-character gypsum signboard near the North Gate.',
    best_season: 'November to February',
    primary_source: 'ASI (R.S. Bisht, Excavations at Dholavira) & UNESCO World Heritage Dossier',
    image: 'images/dholavira.jpg'
  },
  {
    id: 'rec-sivasagar',
    destination_name: 'Sivasagar',
    state: 'Assam',
    category: 'Forgotten Kingdoms',
    title: 'Six Centuries of the Ahom Dynasty',
    inquiry:
      'How did a Southeast Asian-rooted dynasty rule Assam for 600 years, chronicling events in Buranjis and raising royal pavilions with duck-egg and sticky-rice mortar?',
    archaeological_clue:
      'Monuments such as Rang Ghar (1746) and Talatal Ghar were bound with organic karal mortar combining lime, powdered brick, duck eggs, black gram, and bora sticky rice alongside court Buranji chronicles.',
    best_season: 'October to March',
    primary_source: 'Ahom Buranji Chronicles (DHAS, Guwahati) & ASI Guwahati Circle Records',
    image: 'images/sivasagar.jpg'
  },
  {
    id: 'rec-bishnupur',
    destination_name: 'Bishnupur',
    state: 'West Bengal',
    category: 'Living Traditions',
    title: 'Stories Fired in Alluvial Clay',
    inquiry:
      'Without local stone quarries, how did Malla-era artisans turn fired river clay into intricate temple facades blending Ramayana epics with 17th-century river trade?',
    archaeological_clue:
      'Built over laterite cores faced with carved, low-fired terracotta plaques, temples like Jor Bangla (1655) depict mythological battles alongside Portuguese river boats, hunting parties, and daily rural life.',
    best_season: 'November to February',
    primary_source: 'ASI Kolkata Circle Monument Monographs & IGNCA Terracotta Archive',
    image: 'images/bishnupur.jpg'
  },
  {
    id: 'rec-chitradurga',
    destination_name: 'Chitradurga Fort',
    state: 'Karnataka',
    category: 'Forgotten Kingdoms',
    title: 'Seven Walls Woven into Granite',
    inquiry:
      'How did Nayaka military builders weave seven concentric defensive walls and interconnected rainwater harvesting tanks directly into natural granite boulders?',
    archaeological_clue:
      'Expanded between the 15th and 18th centuries under the Nayakas of Chitradurga, the hill fortress links 19 gateways and 35 secret passages to rock-cut tanks calibrated so overflow from upper ridges fills lower cisterns.',
    best_season: 'September to February',
    primary_source: 'Epigraphia Carnatica (Chitradurga Inscriptions) & ASI Bengaluru Circle Surveys',
    image: 'images/chitradurga.jpg'
  },
  {
    id: 'rec-majuli',
    destination_name: 'Majuli',
    state: 'Assam',
    category: 'Living Traditions',
    title: 'A Shifting Island of Masks & Satras',
    inquiry:
      'How do Neo-Vaishnavite Satras and bamboo mukha mask-makers keep centuries-old performance lineages alive on a river island reshaped every monsoon?',
    archaeological_clue:
      'Rooted in the 15th–16th century Bhakti movement of Srimanta Sankardev, Samaguri Satra artisans still weave split bamboo frames coated in alluvial clay (kumar mati) and cow dung for Bhaona dance-dramas.',
    best_season: 'November to March',
    primary_source: 'IGNCA Intangible Cultural Heritage Inventory & Sangeet Natak Akademi',
    image: 'images/majuli.jpg'
  },
  {
    id: 'rec-meghalaya',
    destination_name: 'Khasi & Jaintia Hills',
    state: 'Meghalaya',
    category: 'Ancient Engineering',
    title: 'Bridges Grown, Never Quarried',
    inquiry:
      'How do Khasi and Jaintia villagers guide aerial Ficus elastica roots across steep gorges—creating living suspension bridges that strengthen with every monsoon?',
    archaeological_clue:
      'Known locally as Jingkieng Jri, aerial rubber-fig roots are guided through hollowed betel-nut trunks and interwoven over 15–30 years; through inosculation, living wood fuses under load rather than rotting in extreme rain.',
    best_season: 'October to April',
    primary_source: 'UNESCO Tentative List Dossier (Jingkieng Jri Cultural Landscapes)',
    image: 'images/meghalaya.jpg'
  }
];

const STARTER_ENTRIES = [
  {
    destination_name: CURATED_RECOMMENDATIONS[0].destination_name,
    state: CURATED_RECOMMENDATIONS[0].state,
    category: CURATED_RECOMMENDATIONS[0].category,
    visit_status: 'Researched',
    inquiry: CURATED_RECOMMENDATIONS[0].inquiry,
    personal_notes: CURATED_RECOMMENDATIONS[0].archaeological_clue,
    best_season: CURATED_RECOMMENDATIONS[0].best_season
  },
  {
    destination_name: CURATED_RECOMMENDATIONS[1].destination_name,
    state: CURATED_RECOMMENDATIONS[1].state,
    category: CURATED_RECOMMENDATIONS[1].category,
    visit_status: 'Want to Visit',
    inquiry: CURATED_RECOMMENDATIONS[1].inquiry,
    personal_notes: CURATED_RECOMMENDATIONS[1].archaeological_clue,
    best_season: CURATED_RECOMMENDATIONS[1].best_season
  },
  {
    destination_name: CURATED_RECOMMENDATIONS[2].destination_name,
    state: CURATED_RECOMMENDATIONS[2].state,
    category: CURATED_RECOMMENDATIONS[2].category,
    visit_status: 'Visited',
    inquiry: CURATED_RECOMMENDATIONS[2].inquiry,
    personal_notes: CURATED_RECOMMENDATIONS[2].archaeological_clue,
    best_season: CURATED_RECOMMENDATIONS[2].best_season
  }
];

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim() !== '') {
    return process.env.JWT_SECRET;
  }
  if (IS_PROD) {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return 'elsewhere-local-dev-secret-change-me';
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL environment variable is required. See .env.example.'
    );
  }

  const useSsl =
    process.env.DATABASE_SSL === 'true' ||
    (IS_PROD && process.env.DATABASE_SSL !== 'false');

  return new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : false
  });
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parsePositiveId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validateAuthPayload(body, { isRegister }) {
  if (!isPlainObject(body)) {
    return { errors: ['Request body must be a JSON object'], data: {} };
  }

  const errors = [];
  const data = {};

  if (isRegister) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 80) {
      errors.push('Name must be between 2 and 80 characters');
    } else {
      data.name = body.name.trim();
    }
  }

  if (typeof body.email !== 'string') {
    errors.push('A valid email address is required');
  } else {
    const normalizedEmail = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 160) {
      errors.push('Please provide a valid email address');
    } else {
      data.email = normalizedEmail;
    }
  }

  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.push('Password is required');
  } else if (isRegister && (body.password.length < 8 || body.password.length > 128)) {
    errors.push('Password must be between 8 and 128 characters');
  } else {
    data.password = body.password;
  }

  return { errors, data };
}

function validateFieldbookPayload(body, { requireAll }) {
  if (!isPlainObject(body)) {
    return { errors: ['Request body must be a JSON object'], data: {} };
  }

  const errors = [];
  const data = {};

  for (const [field, rule] of Object.entries(ENTRY_RULES)) {
    const hasField = Object.prototype.hasOwnProperty.call(body, field);
    if (!hasField) {
      if (requireAll && rule.required) {
        errors.push(`Field "${field}" is required`);
      }
      continue;
    }

    const raw = body[field];
    if (raw === null && !rule.required) {
      data[field] = '';
      continue;
    }

    if (typeof raw !== 'string') {
      errors.push(`Field "${field}" must be a string`);
      continue;
    }

    const trimmed = raw.trim();
    if (rule.required && trimmed.length === 0) {
      errors.push(`Field "${field}" cannot be empty`);
      continue;
    }

    if (trimmed.length > 0 && (trimmed.length < rule.min || trimmed.length > rule.max)) {
      errors.push(
        `Field "${field}" must be between ${rule.min} and ${rule.max} characters`
      );
      continue;
    }

    data[field] = trimmed;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'category')) {
    if (typeof body.category !== 'string' || !ALLOWED_CATEGORIES.includes(body.category.trim())) {
      errors.push(
        `Field "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}`
      );
    } else {
      data.category = body.category.trim();
    }
  } else if (requireAll) {
    errors.push('Field "category" is required');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'visit_status')) {
    if (typeof body.visit_status !== 'string' || !ALLOWED_STATUSES.includes(body.visit_status.trim())) {
      errors.push(
        `Field "visit_status" must be one of: ${ALLOWED_STATUSES.join(', ')}`
      );
    } else {
      data.visit_status = body.visit_status.trim();
    }
  } else if (requireAll) {
    data.visit_status = 'Want to Visit';
  }

  if (!requireAll && Object.keys(data).length === 0 && errors.length === 0) {
    errors.push('Provide at least one valid field to update');
  }

  return { errors, data };
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  };
}

function signAuthToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function seedStarterEntriesForUser(client, userId) {
  const sql = `
    INSERT INTO fieldbook_entries (
      user_id, destination_name, state, category,
      visit_status, inquiry, personal_notes, best_season
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `;
  for (const entry of STARTER_ENTRIES) {
    await client.query(sql, [
      userId,
      entry.destination_name,
      entry.state,
      entry.category,
      entry.visit_status,
      entry.inquiry,
      entry.personal_notes,
      entry.best_season
    ]);
  }
}

/**
 * Initialize tables from schema.sql and ensure the sample explorer account exists.
 */
async function initDatabase(pool) {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await pool.query(schemaSql);

  const existingSample = await pool.query(
    'SELECT id FROM users WHERE email = $1',
    [SAMPLE_USER.email]
  );

  if (existingSample.rows.length === 0) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const passwordHash = await bcrypt.hash(SAMPLE_USER.password, SALT_ROUNDS);
      const insertedUser = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [SAMPLE_USER.name, SAMPLE_USER.email, passwordHash]
      );
      await seedStarterEntriesForUser(client, insertedUser.rows[0].id);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

function createAuthMiddleware(pool) {
  return async function requireAuth(req, res, next) {
    try {
      const token = req.cookies && req.cookies[COOKIE_NAME];
      if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      let decoded;
      try {
        decoded = jwt.verify(token, getJwtSecret());
      } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired session' });
      }

      const userId = parsePositiveId(decoded.sub);
      if (userId === null) {
        return res.status(401).json({ error: 'Invalid session token' });
      }

      const userResult = await pool.query(
        'SELECT id, name, email, created_at FROM users WHERE id = $1',
        [userId]
      );
      if (userResult.rows.length === 0) {
        return res.status(401).json({ error: 'Account no longer exists' });
      }

      req.user = userResult.rows[0];
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

function createApp(pool) {
  const app = express();
  const requireAuth = createAuthMiddleware(pool);

  if (IS_PROD) {
    app.set('trust proxy', 1);
  }

  app.use(express.json());
  app.use(cookieParser());

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    return next(err);
  });

  // Healthcheck for Render / monitoring
  app.get('/api/health', async (req, res, next) => {
    try {
      await pool.query('SELECT 1');
      return res.status(200).json({ status: 'ok' });
    } catch (err) {
      return next(err);
    }
  });

  // Public curated recommendations endpoint (visible to all visitors)
  app.get('/api/recommendations', (req, res) => {
    const { category } = req.query;
    if (typeof category === 'string' && category.trim() !== '') {
      const trimmed = category.trim();
      if (!ALLOWED_CATEGORIES.includes(trimmed)) {
        return res.status(400).json({
          error: 'Invalid category filter',
          allowed: ALLOWED_CATEGORIES
        });
      }
      const filtered = CURATED_RECOMMENDATIONS.filter(
        (item) => item.category === trimmed
      );
      return res.status(200).json(filtered);
    }
    return res.status(200).json(CURATED_RECOMMENDATIONS);
  });

  // -------------------- Auth Routes --------------------

  app.post('/api/auth/register', async (req, res, next) => {
    const { errors, data } = validateAuthPayload(req.body, { isRegister: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const duplicate = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );
      if (duplicate.rows.length > 0) {
        await client.query('ROLLBACK');
        return res
          .status(409)
          .json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
      const userResult = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [data.name, data.email, passwordHash]
      );

      const newUser = userResult.rows[0];
      await seedStarterEntriesForUser(client, newUser.id);
      await client.query('COMMIT');

      const token = signAuthToken(newUser);
      res.cookie(COOKIE_NAME, token, getCookieOptions());
      return res.status(201).json({ user: newUser });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      if (err && err.code === '23505') {
        return res
          .status(409)
          .json({ error: 'An account with this email already exists' });
      }
      return next(err);
    } finally {
      client.release();
    }
  });

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const { errors, data } = validateAuthPayload(req.body, { isRegister: false });
      if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
      }

      const result = await pool.query(
        'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
        [data.email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const row = result.rows[0];
      const matches = await bcrypt.compare(data.password, row.password_hash);
      if (!matches) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const user = {
        id: row.id,
        name: row.name,
        email: row.email,
        created_at: row.created_at
      };
      const token = signAuthToken(user);
      res.cookie(COOKIE_NAME, token, getCookieOptions());
      return res.status(200).json({ user });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: IS_PROD,
      path: '/'
    });
    return res.status(200).json({ message: 'Logged out successfully' });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    return res.status(200).json({ user: req.user });
  });

  // -------------------- Protected User-Scoped Fieldbook Routes --------------------

  app.get('/api/fieldbook', requireAuth, async (req, res, next) => {
    try {
      const conditions = ['user_id = $1'];
      const params = [req.user.id];

      const { category, visit_status: visitStatus } = req.query;

      if (typeof category === 'string' && category.trim() !== '') {
        const trimmedCat = category.trim();
        if (!ALLOWED_CATEGORIES.includes(trimmedCat)) {
          return res.status(400).json({
            error: 'Invalid category filter',
            allowed: ALLOWED_CATEGORIES
          });
        }
        params.push(trimmedCat);
        conditions.push(`category = $${params.length}`);
      }

      if (typeof visitStatus === 'string' && visitStatus.trim() !== '') {
        const trimmedStatus = visitStatus.trim();
        if (!ALLOWED_STATUSES.includes(trimmedStatus)) {
          return res.status(400).json({
            error: 'Invalid visit_status filter',
            allowed: ALLOWED_STATUSES
          });
        }
        params.push(trimmedStatus);
        conditions.push(`visit_status = $${params.length}`);
      }

      const sql = `
        SELECT * FROM fieldbook_entries
        WHERE ${conditions.join(' AND ')}
        ORDER BY id DESC
      `;
      const result = await pool.query(sql, params);
      return res.status(200).json(result.rows);
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/fieldbook/:id', requireAuth, async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }

      const result = await pool.query(
        'SELECT * FROM fieldbook_entries WHERE id = $1 AND user_id = $2',
        [id, req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/fieldbook', requireAuth, async (req, res, next) => {
    try {
      const { errors, data } = validateFieldbookPayload(req.body, {
        requireAll: true
      });
      if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
      }

      const result = await pool.query(
        `INSERT INTO fieldbook_entries (
          user_id, destination_name, state, category,
          visit_status, inquiry, personal_notes, best_season
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
          req.user.id,
          data.destination_name,
          data.state,
          data.category,
          data.visit_status,
          data.inquiry,
          data.personal_notes || '',
          data.best_season || ''
        ]
      );

      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  app.put('/api/fieldbook/:id', requireAuth, async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }

      const { errors, data } = validateFieldbookPayload(req.body, {
        requireAll: false
      });
      if (errors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
      }

      const keys = Object.keys(data);
      const setClause = keys
        .map((key, idx) => `${key} = $${idx + 1}`)
        .join(', ');
      const values = [
        ...keys.map((key) => data[key]),
        id,
        req.user.id
      ];

      const result = await pool.query(
        `UPDATE fieldbook_entries
         SET ${setClause}
         WHERE id = $${keys.length + 1} AND user_id = $${keys.length + 2}
         RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  });

  app.delete('/api/fieldbook/:id', requireAuth, async (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }

      const result = await pool.query(
        'DELETE FROM fieldbook_entries WHERE id = $1 AND user_id = $2 RETURNING *',
        [id, req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Fieldbook entry not found' });
      }
      return res.status(200).json({
        message: 'Fieldbook entry deleted',
        deleted: result.rows[0]
      });
    } catch (err) {
      return next(err);
    }
  });

  // Unknown API endpoints always return JSON 404
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve frontend from public/ (same origin -> zero CORS)
  app.use(express.static(path.join(__dirname, 'public')));

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

async function startServer() {
  getJwtSecret();
  const pool = createPool();
  await initDatabase(pool);
  const app = createApp(pool);
  const server = app.listen(PORT, () => {
    console.log(`ELSEWHERE Capstone listening on http://localhost:${PORT}`);
  });
  return { app, pool, server };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start ELSEWHERE Capstone:', err);
    process.exit(1);
  });
}

module.exports = {
  SAMPLE_USER,
  ALLOWED_CATEGORIES,
  ALLOWED_STATUSES,
  initDatabase,
  createApp,
  validateAuthPayload,
  validateFieldbookPayload
};
