const BLOCKED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_DEPTH = 12;
const MAX_NODES = 5000;

function inspect(value, depth, state) {
  if (depth > MAX_DEPTH) throw new Error('Request object is too deeply nested');
  if (!value || typeof value !== 'object') return;

  state.nodes += 1;
  if (state.nodes > MAX_NODES) throw new Error('Request object is too large');

  if (Array.isArray(value)) {
    for (const item of value) inspect(item, depth + 1, state);
    return;
  }

  for (const [key, nested] of Object.entries(value)) {
    if (BLOCKED_KEYS.has(key) || key.startsWith('$') || /[.\[\]]/.test(key)) {
      throw new Error('Unsafe object key');
    }
    inspect(nested, depth + 1, state);
  }
}

/**
 * Reject MongoDB query/update operators and prototype-pollution-shaped keys
 * from untrusted JSON bodies and URL query objects. Application queries are
 * constructed server-side from fixed, allowlisted fields.
 */
export function blockMongoOperators(req, res, next) {
  try {
    const state = { nodes: 0 };
    inspect(req.body, 0, state);
    inspect(req.query, 0, state);
    return next();
  } catch {
    return res.status(400).json({ error: 'Invalid request structure.' });
  }
}
