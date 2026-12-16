import test from 'node:test';
import assert from 'node:assert/strict';
import { blockMongoOperators } from '../src/middleware/mongo-input.middleware.js';
import { isValidEmailAddress, validateContentPayload } from '../src/utils/validation.js';

function invoke(request) {
  let nextCalled = false;
  let statusCode = 200;
  let responseBody;
  const response = {
    status(code) { statusCode = code; return this; },
    json(body) { responseBody = body; return this; }
  };
  blockMongoOperators(request, response, () => { nextCalled = true; });
  return { nextCalled, statusCode, responseBody };
}

test('allows normal content and query input', () => {
  const result = invoke({
    body: { name: 'Arcange', technologies: ['C++', 'Python'], siteControls: { showHero: true } },
    query: { limit: '20', days: '30' }
  });
  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, 200);
});

test('rejects MongoDB operators at nested levels', () => {
  const result = invoke({ body: { profile: { settings: { $ne: null } } }, query: {} });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
});

test('rejects dotted update paths', () => {
  const result = invoke({ body: JSON.parse('{"profile.name":"changed"}'), query: {} });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
});

test('rejects bracketed query operator syntax', () => {
  const result = invoke({ body: {}, query: { 'filter[$gt]': '0' } });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
});

test('rejects prototype-pollution property names', () => {
  const result = invoke({ body: JSON.parse('{"constructor":{"prototype":{"admin":true}}}'), query: {} });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
});

test('rejects excessively nested objects', () => {
  let nested = 'value';
  for (let index = 0; index < 14; index += 1) nested = { child: nested };
  const result = invoke({ body: nested, query: {} });
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 400);
});

test('accepts a normal email and rejects malformed or oversized values', () => {
  assert.equal(isValidEmailAddress('admin@example.com'), true);
  assert.equal(isValidEmailAddress('not-an-email'), false);
  assert.equal(isValidEmailAddress('admin@localhost'), false);
  assert.equal(isValidEmailAddress({ $ne: null }), false);
  assert.equal(isValidEmailAddress('a'.repeat(250) + '@example.com'), false);
});

test('rejects object-shaped values for string content fields', () => {
  assert.throws(() => validateContentPayload('profiles', { name: { $ne: null } }), /name must be a string/);
  assert.throws(() => validateContentPayload('profiles', { name: ['unexpected'] }), /name must be a string/);
});

test('accepts correctly typed profile and structured settings fields', () => {
  assert.doesNotThrow(() => validateContentPayload('profiles', { name: 'Arcange', email: 'admin@example.com' }));
  assert.doesNotThrow(() => validateContentPayload('settings', { colors: { primary: '#10B981' } }));
});
