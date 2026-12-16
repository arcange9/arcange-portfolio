import test from 'node:test';
import assert from 'node:assert/strict';
import { blockMongoOperators } from '../src/middleware/mongo-input.middleware.js';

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
