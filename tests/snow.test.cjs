const test = require('node:test');
const assert = require('node:assert/strict');
const Snow = require('../snow.js');

test('the calendar depends on the mountain and handles leap days', () => {
  const seconds = Date.parse('2026-12-20T07:30:00Z') / 1000;
  assert.equal(Snow.localDay(seconds, 'America/Denver'), '2026-12-20');
  assert.equal(Snow.localDay(seconds, 'America/Los_Angeles'), '2026-12-19');
  assert.equal(Snow.shift('2028-03-01', -1), '2028-02-29');
});

test('missing amounts and empty ranges are distinct from zero', () => {
  assert.equal(Snow.total([0, 0]), 0);
  assert.equal(Snow.total([1, null]), null);
  assert.equal(Snow.total([1, undefined]), null);
  assert.equal(Snow.total([]), null);
  assert.equal(Snow.total([0.4, 0.1]), 0.5);
});

test('uses exactly 24 completed hours and converts depth in meters to cm', () => {
  const time = Array.from({ length: 27 }, (_, i) => i * 3600);
  const hourly = {
    time, snowfall: time.map((_, i) => i), snow_depth: time.map(() => 0.34),
  };
  const now = time[25] + 2700;
  assert.deepEqual(Snow.recent(hourly, now), { last24: 324, depth: 34 });
  hourly.snowfall[2] = null;
  assert.equal(Snow.recent(hourly, now).last24, null);
  assert.equal(Snow.recent(hourly, time[1]).last24, null);
  hourly.snowfall[2] = 2;
  hourly.time[20] += 3600;
  assert.equal(Snow.recent(hourly, now).last24, null);
});

test('season begins October 1 and daily history ends yesterday', () => {
  assert.equal(Snow.seasonStart('2026-09-30'), '2025-10-01');
  assert.equal(Snow.seasonStart('2026-10-01'), '2026-10-01');
  const today = '2026-12-20';
  const past = [-5, -4, -3, -2, -1].map(offset => ({ date: Snow.shift(today, offset), snow: 2 }));
  const days = Snow.mergeHistory({ today, past }, {
    time: ['2026-10-01', '2026-12-19'], snowfall_sum: [3, 10],
  });
  assert.equal(days.length, 80);
  assert.equal(days[0].snow, 3);
  assert.equal(days[1].snow, null);
  assert.deepEqual(days.slice(-5), past);
  assert.equal(Snow.mergeHistory({ today: '2026-10-01', past: [] }).length, 30);
});

test('five past days precede three five-day windows even over a DST change', () => {
  const start = Date.parse('2026-10-30T07:00:00Z') / 1000;
  const time = Array.from({ length: 21 }, (_, i) => start + i * 86400);
  const series = time.map((_, i) => i);
  const w = Snow.parseForecast({
    current: { time: time[5] + 7200 },
    timezone: 'America/Los_Angeles',
    daily: { time, snowfall_sum: series, temperature_2m_min: series,
      temperature_2m_max: series, weather_code: series, wind_speed_10m_max: series },
    hourly: { time: [], snow_depth: [], snowfall: [] },
  });
  assert.equal(w.today, '2026-11-04');
  assert.equal(w.past.at(-1).date, '2026-11-03');
  assert.equal(w.forecast.length, 15);
  assert.equal(w.forecast.at(-1).date, '2026-11-18');
  assert.deepEqual([0, 5, 10].map(i => Snow.total(w.forecast.slice(i, i + 5).map(d => d.snow))), [35, 60, 85]);
});

test('catalog includes the U.S. Epic and Ikon points with unique IDs', () => {
  const resorts = require('../resorts.js');
  assert.equal(new Set(resorts.map(r => r.id)).size, resorts.length);
  assert.equal(resorts.filter(r => r.region === 'U.S.' && r.pass === 'Epic').length, 37);
  assert.equal(resorts.filter(r => r.region === 'U.S.' && r.pass === 'Ikon').length, 47);
  for (const id of ['heavenly', 'kirkwood', 'northstar', 'telluride', 'park-city', 'vail']) {
    assert.equal(resorts.find(r => r.id === id).pass, 'Epic');
  }
});

test('the hourly chart uses local clock time on both DST transitions', () => {
  function chart(date) {
    const start = Date.parse(date) / 1000;
    const time = Array.from({ length: 48 }, (_, i) => start + i * 3600);
    const series = { time };
    for (const key of ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
      'cloud_cover', 'weather_code', 'wind_speed_10m', 'wind_direction_10m',
      'wind_gusts_10m', 'precipitation_probability', 'snowfall']) {
      series[key] = time.map((t, i) => i);
    }
    return Snow.hoursForDay({ series, zone: 'America/Los_Angeles' }, date);
  }
  const spring = chart('2026-03-08');
  assert.equal(spring.length, 23);
  assert.deepEqual(spring.slice(0, 3).map(h => h.hourLocal), [0, 1, 3]);
  const fall = chart('2026-11-01');
  assert.equal(fall.length, 25);
  assert.deepEqual(fall.slice(0, 4).map(h => h.hourLocal), [0, 1, 1, 2]);
  assert.equal(fall.at(-1).hourLocal, 23);
  assert.equal(fall[0].wind, 7);
  assert.equal(fall[0].gust, 8);
  assert.equal(fall[0].precip, 8);
  assert.equal(fall[0].snow, 8);
});

test('a null event or gap in NWS coverage is never treated as 0%', () => {
  const events = Snow.intervals([
    { validTime: '2026-12-20T15:00:00+00:00/P1DT6H', value: 0 },
    { validTime: '2026-12-21T21:00:00+00:00/PT30M', value: null },
    { validTime: '2026-12-21T21:30:00+00:00/PT2H30M', value: 17 },
  ]);
  assert.equal(events.length, 2);
  assert.equal(events[0].value, 0);
  assert.equal(events[0].end - events[0].start, 30 * 3600);
  assert.equal(events[1].start - events[0].end, 1800);
  assert.equal(events[1].end - events[1].start, 9000);
});

test('16-point wind compass, lunar phase and approximate illumination', () => {
  assert.deepEqual([0, 90, 135, 247.5, 359, 360, null].map(Snow.compass), ['N','E','SE','WSW','N','N','—']);
  assert.deepEqual(Snow.moon(0.375), { name: 'Waxing gibbous', illumination: 85 });
  assert.deepEqual(Snow.moon(0.75), { name: 'Last quarter', illumination: 50 });
  assert.equal(Snow.moon(0.5).illumination, 100);
  assert.equal(Snow.moon(null), null);
});

test('international catalog covers both passes with valid forecast coordinates', () => {
  const resorts = require('../resorts.js');
  const expected = { Japan: [10, 11], Europe: [30, 30] };
  for (const [region, counts] of Object.entries(expected)) {
    const rows = resorts.filter(r => r.region === region);
    assert.deepEqual(['Ikon', 'Epic'].map(p => rows.filter(r => r.pass === p).length), counts);
    for (const r of rows) {
      assert.match(r.id, /^[a-z0-9-]+$/);
      assert.ok(r.ft > 1000 && r.ft < 14000, r.id);
      if (region === 'Japan') assert.ok(r.lat > 35 && r.lat < 45 && r.lon > 136 && r.lon < 143, r.id);
      else assert.ok(r.lat > 42 && r.lat < 48 && r.lon > 1 && r.lon < 13, r.id);
    }
  }
  assert.equal(resorts.filter(r => r.aliases.includes('Hakuba Valley')).length, 10);
  for (const [id, pass] of [['niseko','Ikon'], ['zermatt','Ikon'], ['happo','Epic'], ['verbier','Epic']]) {
    assert.equal(resorts.find(r => r.id === id).pass, pass);
  }
});

test('Japanese local midnight and European summer time use the resort calendar', () => {
  const time = Date.parse('2026-07-01T15:00:00Z') / 1000;
  assert.equal(Snow.localDay(time, 'Asia/Tokyo'), '2026-07-02');
  assert.equal(Snow.localDay(time, 'Europe/Zurich'), '2026-07-01');
  assert.equal(Snow.localDay(time + 7 * 3600, 'Europe/Zurich'), '2026-07-02');
});

const Mountains = require('../mountains.js');
const Reports = require('../scripts/reports.cjs');

test('camera and report sources match real catalog IDs and use HTTPS', () => {
  const ids = new Set(require('../resorts.js').map(r => r.id));
  for (const [id, url] of Object.entries(Mountains.pages)) {
    assert.ok(ids.has(id), id);
    assert.equal(new URL(url).protocol, 'https:');
  }
  for (const [id, cam] of Object.entries(Mountains.cams)) {
    assert.ok(ids.has(id), id);
    assert.equal(new URL(cam.url).protocol, 'https:');
    for (const view of cam.views || []) {
      assert.ok(view.name && (view.image || view.player));
      assert.equal(new URL(view.image || view.player).protocol, 'https:');
      if (view.poster) assert.equal(new URL(view.poster).protocol, 'https:');
      if (view.link) assert.equal(new URL(view.link).protocol, 'https:');
    }
  }
  assert.ok(Mountains.cams.aspen.views.some(v => v.name === 'Snow stake'));
});

test('Palisades previews open the player for the same camera', () => {
  const cameras = new Set();
  for (const view of Mountains.cams.palisades.views) {
    const poster = new URL(view.poster);
    const player = new URL(view.player);
    assert.equal(poster.searchParams.get('cmd'), 'poster');
    assert.equal(player.searchParams.get('cmd'), 'embed');
    const id = poster.searchParams.get('oid');
    assert.ok(id);
    assert.equal(player.searchParams.get('oid'), id);
    cameras.add(id);
  }
  assert.equal(cameras.size, 2);
});

test('missing, invalid or expired counts never appear as closures', () => {
  const now = Date.parse('2026-12-23T12:00:00Z');
  const row = { kind: 'trails', checked: now, total: 104, open: 71 };
  assert.equal(Mountains.percentage(row, now), 68);
  assert.equal(Mountains.percentage({ ...row, open: 0 }, now), 0);
  for (const patch of [{ open: null }, { open: -1 }, { open: 105 }, { total: 0 }, { checked: NaN },
    { kind: 'unknown' }, { checked: now - 8 * 3600000 }]) {
    assert.equal(Mountains.percentage({ ...row, ...patch }, now), null);
  }
  assert.equal(Mountains.percentage(undefined), null);
});

test('resort feeds distinguish trail counts from acreage and closed overnight lifts', () => {
  const checked = Date.parse('2026-12-22T23:38:21-08:00');
  const report = Mountains.mountainReport({
    LastUpdate: '2026-12-22T23:38:21-0800',
    SnowReport: { TotalOpenTrails: 167, TotalTrails: 181, TotalOpenLifts: 0, TotalLifts: 25 },
  });
  assert.deepEqual(report, { kind: 'trails', open: 167, total: 181, checked });
  assert.equal(Mountains.percentage(report, checked), 92);
  assert.equal(Mountains.percentage(Mountains.mountainReport({})), null);
  const feed = JSON.stringify({ trails: { openCount: 25, totalCount: 50 }, acres: { openCount: 99 } });
  assert.deepEqual(Reports.aspenTrails(feed), { kind: 'trails', open: 25, total: 50 });
  const runs = '<div class="terrain_summary__tab_main" data-terrain-status-id="runs">' +
    '<div><span>83</span><span>/ 84</span></div><div>trails Open</div></div>';
  assert.deepEqual(Reports.epicTrails('0 / 34 Lifts Open' + runs), { kind: 'trails', open: 83, total: 84 });
  assert.equal(Reports.epicTrails('0 / 34 Lifts Open'), null);
});

test('reports retain the correct ski area and measure on shared pages', () => {
  const row = '<tr><a href="/en/live-info/lifts/cortina-d-ampezzo">Cortina</a>' +
    '<i class="icon-dss-cable-car"></i>22/33<i class="icon-dss-skier"></i>37/120</tr>';
  const summer = '<tr><a href="/en/live-info/lifts/cortina-d-ampezzo">Cortina</a></tr>';
  assert.deepEqual(Reports.dolomitiSlopes(row + summer).cortina, { kind: 'piste km', open: 37, total: 120 });
  const area = name => name + ' + See more - See less Lifts 21/38 Alpine ski slopes ';
  const french = Reports.threeValleys(area('Courchevel Valley') + '99/115 ' + area('Meribel Valley') + '77/92');
  assert.deepEqual(french.meribel, { kind: 'trails', open: 77, total: 92 });
  assert.equal(french.courchevel.open, 99);
  const japan = status => '<div class="lift-item example"><tr class="status_open"></tr>' +
    '<tr class="status_' + status + '"></tr><a href="/en/weather_en/detail_happo_en/">State</a></div>';
  assert.deepEqual(Reports.hakubaLifts(japan('standby')).happo, { kind: 'lifts', open: 1, total: 2 });
  assert.equal(Reports.hakubaLifts(japan('unknown')).happo, null);
  assert.equal(Reports.shigaLifts('<h1>Maintenance</h1>'), null);
});
