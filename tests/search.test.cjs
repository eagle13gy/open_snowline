const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const catalog = readFileSync(require.resolve('../resorts.js'), 'utf8');
const searchResorts = vm.runInNewContext(catalog + '\nsearchResorts');
const ids = (query, region) => Array.from(searchResorts(query, region), r => r.id);

test('resort names rank ahead of aliases and location matches', () => {
  assert.equal(ids('Snowmass')[0], 'snowmass');
  assert.equal(ids('Palisades')[0], 'palisades');
  assert.equal(ids('park city')[0], 'park-city');
  assert.deepEqual(ids('Tahoe').slice(0, 2), ['palisades', 'sierra']);
  assert.ok(ids('Tahoe').includes('heavenly'));
  assert.equal(ids('Brighton')[0], 'brighton');
});

test('all words can match in any order, including partial names, locations and passes', () => {
  assert.deepEqual(ids('  TAHOE  Sier  '), ['sierra']);
  assert.deepEqual(ids('Sierra-Tahoe'), ['sierra']);
  assert.deepEqual(ids('Utah Brighton'), ['brighton']);
  assert.deepEqual(ids('Epic Brighton'), ['mt-brighton']);
  assert.deepEqual(ids('Japan Brighton'), []);
  assert.deepEqual(ids('North star'), ['northstar']);
});

test('search retains aliases, local spelling, region filters and alphabetical browsing', () => {
  assert.equal(ids('A-Basin')[0], 'abasin');
  assert.equal(ids('Kitzbuhel')[0], 'kitzbuhel');
  assert.equal(ids('ニセコ')[0], 'niseko');
  assert.deepEqual(ids('Cortina', 'Japan'), ['hakuba-cortina']);
  assert.deepEqual(ids('Cortina', 'Europe'), ['cortina']);
  const all = [...require('../resorts.js')].sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(ids('  '), all.map(r => r.id));
  for (const r of all) assert.equal(searchResorts(r.name)[0].name, r.name);
});
