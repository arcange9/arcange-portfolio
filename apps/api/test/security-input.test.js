import test from 'node:test';
import assert from 'node:assert/strict';
import { blockMongoOperators } from '../src/middleware/mongo-input.middleware.js';
import { isValidEmailAddress, validateContentPayload } from '../src/utils/validation.js';
import { createDatedUploadFolder } from '../src/utils/storage.js';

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

test('accepts education levels as text and keeps skill levels numeric', () => {
  assert.doesNotThrow(() => validateContentPayload('education', {
    institution: 'Karenge Adventist Secondary School',
    program: 'Computer Systems & Architecture — Level 3',
    level: 'Level 3 (L3)',
    startYear: 2025,
    endYear: 2026
  }));
  assert.doesNotThrow(() => validateContentPayload('skills', {
    name: 'Python', category: 'Programming Languages', level: 40
  }));
  assert.throws(() => validateContentPayload('skills', {
    name: 'Python', category: 'Programming Languages', level: 'Intermediate'
  }), /level must be a whole number/);
});

test('validates project galleries and rich content arrays', () => {
  assert.doesNotThrow(() => validateContentPayload('projects', {
    title: 'Project', slug: 'project', description: 'Short summary',
    fullDescription: 'Longer project overview',
    imageUrl: 'https://cdn.example.com/hero.webp',
    galleryImages: ['https://cdn.example.com/one.webp', 'https://cdn.example.com/two.webp'],
    technologies: ['React', 'Node.js'],
    features: ['Admin dashboard', 'Responsive layout'],
    challenges: 'Integrating the API.',
    outcomes: 'A working CMS.'
  }));
  assert.throws(() => validateContentPayload('projects', {
    title: 'Project', slug: 'project', galleryImages: ['javascript:alert(1)']
  }), /must use HTTP or HTTPS/);
});

test('creates safe, shared date folders for gallery and project image batches', () => {
  const date = new Date('2026-12-17T10:30:00.000Z');
  assert.deepEqual(createDatedUploadFolder('gallery', date), {
    name: '2026-12-17', path: 'gallery/2026/12/17'
  });
  assert.deepEqual(createDatedUploadFolder('projects', date), {
    name: '2026-12-17', path: 'projects/2026/12/17'
  });
  assert.throws(() => createDatedUploadFolder('../secret', date), /Invalid upload folder/);
});
