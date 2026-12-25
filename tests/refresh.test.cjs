const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const Mountains = require('../mountains.js');
const ReportSources = require('../scripts/report-sources.js');

const view = readFileSync(require.resolve('../mountain-view.js'), 'utf8');
const hour = 3600000;
const now = Date.now();
const counts = { kind: 'trails', checked: now - hour, open: 21, total: 30 };
const snow = Mountains.snowReading('resort', now - 8 * hour, { last24: 0, base: 28 });

function client({ favorites, native, response }) {
  const requests = [];
  const storage = new Map();
  const app = vm.runInNewContext(view + '\nMountainView', {
    Mountains, ReportSources, hostedWebApp: !native, AbortController, setTimeout, clearTimeout,
    document: { addEventListener() {} }, navigator: { onLine: true },
    window: native ? { Capacitor: { Plugins: { CapacitorHttp: { get: native } } } } : {},
    isFavorite: id => favorites.includes(id),
    load: key => storage.get(key), save: (key, value) => storage.set(key, value),
    refreshReportCards() {},
    fetch: async (url, options) => {
      requests.push({ url, options });
      return { ok: true, json: () => response(url) };
    },
  });
  return { app, requests };
}

test('web refresh bypasses four-hour caching, groups shared reports and keeps unstarred resorts out', async () => {
  const favorites = ['copper', 'snowbird', 'abasin'];
  const { app, requests } = client({ favorites, response: url => url === Mountains.feeds.abasin
    ? { LastUpdate: new Date(now).toISOString(), SnowReport: { TotalOpenTrails: 5, TotalTrails: 12 } }
    : { copper: { ...counts, snow }, snowbird: counts } });
  await app.checkReports(favorites);
  await app.checkReports(favorites);
  assert.equal(requests.length, 2);
  await app.checkReports(['aspen'], true);
  assert.equal(requests.length, 2);
  await app.checkReports(['copper'], true);
  assert.equal(requests.length, 3);
  assert.match(requests[2].url, /^\.\/reports\.json\?refresh=/);
  await app.checkReports(favorites, true);
  assert.equal(requests.length, 5);
  assert.equal(requests.filter(r => r.url === Mountains.feeds.abasin).length, 2);
  assert.ok(requests.every(r => r.options.cache === 'no-store' && r.options.credentials === 'same-origin'));
  assert.equal(app.snowReport('copper').last24, 0);
});

test('Android requests only the selected resort, skips duplicate taps and accepts native JSON', async () => {
  const calls = [];
  const gate = Promise.withResolvers();
  const { app, requests } = client({
    favorites: ['brighton', 'copper'],
    response: () => ({ brighton: counts }),
    native: async options => {
      calls.push(options);
      await gate.promise;
      return { status: 200, data: { name: 'Brighton', updated: new Date(now).toISOString(),
        currentConditions: { resortwide: { numTrailsOpen: 22, numTrailsTotal: 30 },
          resortLocations: { location: [{ name: 'Brighton', snow24Hours: { inches: 3 }, base: { inches: 48 } }] } } } };
    },
  });
  await app.checkReports(['brighton']);
  assert.equal(calls.length, 0);
  const refresh = app.checkReports(['brighton'], true);
  assert.ok(app.refreshing('brighton'));
  await app.checkReports(['brighton'], true);
  gate.resolve();
  await refresh;
  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0].url).hostname, 'www.brightonresort.com');
  assert.match(calls[0].headers['Cache-Control'], /no-cache/);
  assert.equal(requests.length, 1);
  assert.equal(app.refreshing('brighton'), false);
  assert.equal(app.snowReport('brighton').last24, 3 * 2.54);
  assert.match(app.badge('brighton'), /22\/30/);
});

test('a failed native snow feed uses the shared report without losing newer trail counts', async () => {
  const { app, requests } = client({
    favorites: ['copper'],
    native: async ({ url }) => url.endsWith('/trails')
      ? { status: 200, data: [{ type: 'alpine_trail', season: 'winter', include: true, status: 'open' }] }
      : { status: 503 },
    response: () => ({ copper: { ...counts, snow } }),
  });
  await app.checkReports(['copper'], true);
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /^https:\/\/eagle13gy\.github\.io\/open_snowline\/reports\.json\?refresh=/);
  assert.match(app.badge('copper'), /1\/1/);
  assert.equal(app.snowReport('copper').base, snow.base);
});

test('valid cached snow survives request failures and manual retries bypass the retry timer', async () => {
  let fail = false;
  const { app, requests } = client({
    favorites: ['copper'],
    native: async () => { throw Error('timeout'); },
    response: () => {
      if (fail) throw Error('offline');
      return { copper: { ...counts, snow } };
    },
  });
  await app.checkReports(['copper']);
  fail = true;
  await app.checkReports(['copper'], true);
  await app.checkReports(['copper']);
  assert.equal(requests.length, 2);
  assert.equal(app.snowReport('copper').base, snow.base);
  await app.checkReports(['copper'], true);
  assert.equal(requests.length, 3);
  assert.equal(app.refreshing('copper'), false);
});

test('snow and trail checks expire separately, even when an older snapshot arrives later', () => {
  const row = Mountains.mergeReport({ ...counts, snow }, { ...counts, checked: now, open: 24 }, now);
  assert.equal(Mountains.reportedSnow(row, now + 7 * hour), null);
  assert.equal(Mountains.percentage(row, now + 7 * hour), 80);
  const older = { ...counts, snow: { ...snow, reportedAt: snow.reportedAt - hour, last24: 8 } };
  assert.deepEqual(Mountains.mergeReport(row, older, now), row);
  const justSnow = Mountains.mergeReport(counts, { checked: now, snow }, now);
  assert.equal(Mountains.percentage(justSnow, now + 7 * hour), null);
  assert.equal(Mountains.reportedSnow(justSnow, now + 7 * hour), snow);
});

test('a multi-resort source is read just once and returns only selected areas', async () => {
  const calls = [];
  const ids = Object.keys(Mountains.hakuba).slice(0, 3);
  const selected = ids.slice(0, 2).map(id => Mountains.hakuba[id]);
  const rows = await ReportSources.collect(selected, async url => {
    calls.push(url);
    return ids.map(id => '<div class="lift-item item"><a href="/weather_en/detail_' + id +
      '_en/"></a><tr class="status_open"></tr></div>').join('');
  });
  assert.deepEqual(calls, [Mountains.pages.happo]);
  assert.deepEqual(Object.keys(rows), selected);
});
