const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

const REQUIRED_FIELDS = ['name', 'state', 'category', 'title', 'inquiry'];

/**
 * In-memory pre-seeded dataset of 6 Indian heritage destinations.
 */
const destinations = [
  {
    id: 1,
    name: 'Dholavira',
    state: 'Gujarat',
    category: 'Ancient Engineering',
    title: 'The Desert City That Mastered Rain',
    inquiry:
      'How did a Bronze Age Harappan city stranded in a seasonal salt desert engineer 16+ cascading reservoirs—and leave behind a monumental 10-sign Indus script board?'
  },
  {
    id: 2,
    name: 'Sivasagar',
    state: 'Assam',
    category: 'Forgotten Kingdoms',
    title: 'Six Centuries of the Ahom Dynasty',
    inquiry:
      'How did a Southeast Asian-rooted dynasty rule Assam for 600 years, chronicling events in Buranjis and raising royal pavilions with duck-egg and sticky-rice mortar?'
  },
  {
    id: 3,
    name: 'Bishnupur',
    state: 'West Bengal',
    category: 'Living Traditions',
    title: 'Stories Fired in Alluvial Clay',
    inquiry:
      'Without local stone quarries, how did Malla-era artisans turn fired river clay into intricate temple facades blending Ramayana epics with 17th-century river trade?'
  },
  {
    id: 4,
    name: 'Chitradurga Fort',
    state: 'Karnataka',
    category: 'Ancient Engineering / Forgotten Kingdoms',
    title: 'Seven Walls Woven into Granite',
    inquiry:
      'How did Nayaka military builders weave seven concentric defensive walls and interconnected rainwater harvesting tanks directly into natural granite boulders?'
  },
  {
    id: 5,
    name: 'Majuli',
    state: 'Assam',
    category: 'Living Traditions',
    title: 'A Shifting Island of Masks & Satras',
    inquiry:
      'How do Neo-Vaishnavite Satras and bamboo mukha mask-makers keep centuries-old performance lineages alive on a river island reshaped every monsoon?'
  },
  {
    id: 6,
    name: 'Khasi & Jaintia Hills',
    state: 'Meghalaya',
    category: 'Living Traditions / Ancient Engineering',
    title: 'Bridges Grown, Never Quarried',
    inquiry:
      'How do Khasi and Jaintia villagers guide aerial Ficus elastica roots across steep gorges—creating living suspension bridges that strengthen with every monsoon?'
  }
];

let nextId = destinations.length + 1;

/**
 * Parse a route parameter into a strictly positive integer ID.
 * Returns null if the value is not a valid positive integer string.
 */
function parseDestinationId(rawId) {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Locate the index of a destination by route ID parameter.
 */
function findDestinationIndex(rawId) {
  const id = parseDestinationId(rawId);
  if (id === null) {
    return -1;
  }
  return destinations.findIndex((item) => item.id === id);
}

/**
 * Check whether value is a non-null plain JSON object.
 */
function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate required string fields on a POST payload and return missing keys.
 */
function findMissingFields(body) {
  if (!isPlainObject(body)) {
    return [...REQUIRED_FIELDS];
  }
  return REQUIRED_FIELDS.filter(
    (field) => typeof body[field] !== 'string' || body[field].trim() === ''
  );
}

/**
 * Extract and validate updatable fields from a PUT payload.
 */
function parseUpdatePayload(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  const updates = {};
  for (const field of REQUIRED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (typeof body[field] !== 'string' || body[field].trim() === '') {
        return { error: `Field "${field}" must be a non-empty string` };
      }
      updates[field] = body[field].trim();
    }
  }

  if (Object.keys(updates).length === 0) {
    return {
      error: `Provide at least one updatable field: ${REQUIRED_FIELDS.join(', ')}`
    };
  }

  return { updates };
}

app.use(express.json());

// Handle malformed JSON bodies with a consistent JSON 400 response.
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  return next(err);
});

// Root API metadata endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    service: 'ELSEWHERE Cultural Discovery API',
    level: 'Level 2: Single Resource CRUD',
    resource: '/api/destinations',
    endpoints: {
      list: 'GET /api/destinations?category=engineering',
      getById: 'GET /api/destinations/:id',
      create: 'POST /api/destinations',
      update: 'PUT /api/destinations/:id',
      remove: 'DELETE /api/destinations/:id'
    }
  });
});

// 1. GET /api/destinations (with optional ?category= query filter)
app.get('/api/destinations', (req, res) => {
  const { category } = req.query;
  if (typeof category === 'string' && category.trim() !== '') {
    const query = category.trim().toLowerCase();
    const filtered = destinations.filter((item) =>
      item.category.toLowerCase().includes(query)
    );
    return res.status(200).json(filtered);
  }
  return res.status(200).json(destinations);
});

// 2. GET /api/destinations/:id
app.get('/api/destinations/:id', (req, res) => {
  const index = findDestinationIndex(req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Destination not found' });
  }
  return res.status(200).json(destinations[index]);
});

// 3. POST /api/destinations
app.post('/api/destinations', (req, res) => {
  const missing = findMissingFields(req.body);
  if (missing.length > 0) {
    return res.status(400).json({
      error: 'Missing or invalid required fields',
      missing
    });
  }

  const created = {
    id: nextId++,
    name: req.body.name.trim(),
    state: req.body.state.trim(),
    category: req.body.category.trim(),
    title: req.body.title.trim(),
    inquiry: req.body.inquiry.trim()
  };

  destinations.push(created);
  return res.status(201).json(created);
});

// 4. PUT /api/destinations/:id
app.put('/api/destinations/:id', (req, res) => {
  const index = findDestinationIndex(req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Destination not found' });
  }

  const { error, updates } = parseUpdatePayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  destinations[index] = {
    ...destinations[index],
    ...updates
  };

  return res.status(200).json(destinations[index]);
});

// 5. DELETE /api/destinations/:id
app.delete('/api/destinations/:id', (req, res) => {
  const index = findDestinationIndex(req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Destination not found' });
  }

  const [deleted] = destinations.splice(index, 1);
  return res.status(200).json({
    message: 'Destination deleted',
    deleted
  });
});

// Global JSON 404 fallback for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global JSON 500 fallback
app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`ELSEWHERE API listening on http://localhost:${PORT}`);
  });
}

module.exports = app;

