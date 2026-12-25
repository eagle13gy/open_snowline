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
      temperature_2m_max: series, weather_code: series, wind_speed_10m_max: series,
      sunrise: time.map(t => t + 7 * 3600), sunset: time.map(t => t + 17 * 3600) },
    hourly: { time: [], snow_depth: [], snowfall: [] },
  });
  assert.equal(w.today, '2026-11-04');
  assert.equal(w.past.at(-1).date, '2026-11-03');
  assert.equal(w.forecast.length, 15);
  assert.equal(w.forecast[0].sunrise, time[5] + 7 * 3600);
  assert.equal(w.forecast[0].sunset, time[5] + 17 * 3600);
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

test('16-point wind compass', () => {
  assert.deepEqual([0, 90, 135, 247.5, 359, 360, null].map(Snow.compass), ['N','E','SE','WSW','N','N','—']);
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
const Reports = require('../scripts/report-sources.js');

test('camera and report sources match real catalog IDs and use HTTPS', () => {
  const ids = new Set(require('../resorts.js').map(r => r.id));
  for (const [id, url] of Object.entries(Mountains.pages)) {
    assert.ok(ids.has(id), id);
    assert.equal(new URL(url).protocol, 'https:');
  }
  for (const [id, url] of Object.entries(Mountains.snowPages)) {
    assert.ok(Mountains.pages[id], id);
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

test('Aspen reports preserve each mountain’s snow totals and local update time', () => {
  const feed = {
    lastUpdated: '06:42 AM Dec 24, 2026', trails: { openCount: 82, totalCount: 104 },
    snow24Hours: { inches: '0' }, snow48Hours: { inches: '2' }, snow72Hours: { inches: '9' },
    snow7Days: { inches: '9' }, snowBase: { inches: '28' },
  };
  const parse = changes => Reports.aspenTrails(JSON.stringify({ ...feed, ...changes }));
  const checked = Date.parse('2026-12-25T02:00:00Z');
  const aspen = { ...parse(), checked };
  assert.equal(Mountains.percentage(aspen, checked), 79);
  assert.deepEqual(Mountains.reportedSnow(aspen, checked), {
    reportedAt: Date.parse('2026-12-24T13:42:00Z'), station: 'resort',
    last24: 0, last48: 2 * 2.54, last72: 9 * 2.54, last7: 9 * 2.54, base: 28 * 2.54,
  });
  const snowmass = { ...parse({ snow24Hours: { inches: '1' }, snowBase: { inches: '33' }, trails: null }), checked };
  assert.equal(Mountains.percentage(snowmass, checked), null);
  assert.equal(Mountains.reportedSnow(snowmass, checked).last24, 2.54);
  assert.equal(Mountains.reportedSnow(snowmass, checked).base, 33 * 2.54);
  assert.equal(parse({ lastUpdated: '6:42 AM Apr 04, 2026' }).snow.reportedAt, Date.parse('2026-04-04T12:42:00Z'));
  for (const lastUpdated of [undefined, 'Yesterday', '02:15 AM Mar 8, 2026', '06:42 AM Feb 30, 2026']) {
    assert.equal(parse({ lastUpdated }).snow, undefined);
  }
});

test('Copper and Snowbird use the newest primary report, its local time and computed snowfall windows', () => {
  const daily = { date: '2026-12-24 05:00:00', location: { name: 'Primary' }, unit_of_measurement: 'in',
    overnight_amount: 0, amount: 4, base_depth: 26,
    computed: { '24_hour': 1, '48_hour': 3, '72_hour': 10, '7_day': 10, total: 57 } };
  const parse = changes => Reports.powdrSnow(JSON.stringify([
    { ...daily, date: '2026-12-23 05:00:00', base_depth: 23 },
    { ...daily, date: '2026-12-25 05:00:00', location: { name: 'Other' }, base_depth: 31 },
    { ...daily, ...changes },
  ]));
  assert.deepEqual(parse().snow, {
    station: 'resort', reportedAt: Date.parse('2026-12-24T12:00:00Z'),
    last24: 2.54, last48: 3 * 2.54, last72: 10 * 2.54, last7: 10 * 2.54, base: 26 * 2.54,
  });
  const spring = parse({ date: '2027-04-08 05:00:00', computed: { '24_hour': 0 } }).snow;
  assert.equal(spring.reportedAt, Date.parse('2027-04-08T11:00:00Z'));
  assert.equal(spring.last24, 0);
  assert.equal(spring.last72, null);
  for (const changes of [{ base_depth: null }, { computed: {} }, { unit_of_measurement: 'cm' },
    { date: '2027-03-14 02:30:00' }]) assert.equal(parse(changes), null);
  assert.equal(Reports.powdrSnow('[]'), null);
  assert.match(Mountains.snowPages.copper, /conditions-weather\/snow-report/);
  assert.match(Mountains.pages.copper, /winter-trail-report/);
});

test('Copper and Snowbird count only listed winter and year-round downhill trails', () => {
  const trail = { type: 'alpine_trail', season: 'winter', include: true, status: 'open' };
  const parse = rows => Reports.powdrTrails(JSON.stringify(rows));
  const report = parse([trail, { ...trail, season: 'all', status: 'closed' },
    { ...trail, include: false }, { ...trail, season: 'summer' }, { ...trail, type: 'terrain_park_trail' }]);
  assert.deepEqual(report, { kind: 'trails', open: 1, total: 2 });
  assert.equal(parse([{ ...trail, status: 'unknown' }]), null);
  assert.equal(parse([]), null);
});

test('Tahoe Epic uses the snow timestamp even when a newer forecast is available', () => {
  const parse = stamp => Reports.tahoeEpicSnow(`<script>
    FR.snowReportData = ${JSON.stringify({
      TwentyFourHourSnowfall: { Inches: '0' }, FortyEightHourSnowfall: { Inches: '2' },
      SevenDaySnowfall: { Inches: '13' }, BaseDepth: { Inches: '20' }, LastUpdatedText: stamp,
    })};
    FR.forecast = {"LastUpdatedText":"Updated December 24, 2026 at 9:00 PM PST"};
  </script>`);
  const row = parse('Updated December 23, 2026 at 6:18 AM PST');
  assert.deepEqual(row.snow, {
    station: 'resort', reportedAt: Date.parse('2026-12-23T14:18:00Z'), last24: 0,
    last48: 2 * 2.54, last72: null, last7: 13 * 2.54, base: 20 * 2.54,
  });
  const checked = Date.parse('2026-12-25T05:00:00Z');
  assert.equal(Mountains.reportedSnow({ ...row, checked }, checked), null);
  assert.equal(parse('Updated April 1, 2026 at 6:18 AM PDT').snow.reportedAt, Date.parse('2026-04-01T13:18:00Z'));
  assert.equal(parse('Updated April 1, 2026 at 6:18 AM PST'), null);
  assert.equal(parse('Not updated'), null);
  assert.equal(Reports.tahoeEpicSnow('No report'), null);
  for (const id of ['heavenly', 'northstar', 'kirkwood']) {
    assert.match(Mountains.snowPages[id], /snow-and-weather-report\.aspx$/);
    assert.notEqual(Mountains.pages[id], Mountains.snowPages[id]);
  }
});

test('Sierra keeps summit and base separate and reads the dedicated trails page', () => {
  const html = '24 Hour Snowfall <p>Summit</p> <p>Base</p> 12 Hour 2″ 0″ ' +
    '24 Hour 4&#8243; 1&#8243; 48 Hour 8″ 3″ 7-Day 13″ 9″ Depth 37″ 26″ YTD 79″ 74″ ' +
    'Thu Dec 24, 2026 7:00 AM Snow Reporter’s Message';
  assert.deepEqual(Reports.sierraSnow(html).snow, {
    station: 'base', reportedAt: Date.parse('2026-12-24T15:00:00Z'),
    last24: 2.54, last48: 3 * 2.54, last72: null, last7: 9 * 2.54, base: 26 * 2.54,
  });
  assert.equal(Reports.sierraSnow(html.replace('Summit', 'Base')), null);
  assert.equal(Reports.sierraSnow(html.replace('26″', '')), null);
  assert.equal(Reports.sierraSnow(html.replace('7:00 AM', '')), null);
  assert.deepEqual(Reports.sierraTrails('Lifts Open 6 / 14 Trails Open 31 / 50 Trails Groomed 23 / 50'),
    { kind: 'trails', open: 31, total: 50 });
});

test('Brighton uses the named Utah location and resort-wide trail counts', () => {
  const brighton = { name: 'Brighton', snow24Hours: { inches: '0' }, snow7Days: { inches: '15' }, base: { inches: '48' } };
  const data = {
    name: 'Brighton', updated: '2026-12-25T04:00:00Z',
    currentConditions: {
      resortwide: { numTrailsOpen: 64, numTrailsTotal: 76, numLiftsOpen: 0 },
      resortLocations: { location: [{ ...brighton, name: 'Other', base: { inches: '85' } }, brighton] },
    },
  };
  const parse = changes => Reports.brightonReport(JSON.stringify({ ...data, ...changes }));
  assert.deepEqual(parse(), {
    kind: 'trails', open: 64, total: 76,
    snow: { station: 'resort', reportedAt: Date.parse(data.updated), last24: 0,
      last48: null, last72: null, last7: 15 * 2.54, base: 48 * 2.54 },
  });
  assert.equal(parse({ name: 'Mt. Brighton' }), null);
  assert.equal(parse({ updated: null }).snow, undefined);
  assert.equal(Mountains.snowPages['mt-brighton'], undefined);
});

test('Arapahoe Basin uses its own MountainPowder feed and mid-mountain report', () => {
  assert.equal(Mountains.feeds.abasin, 'https://www.mtnpowder.com/feed?resortId=93');
  assert.equal(Mountains.snowPages.abasin, 'https://www.arapahoebasin.com/snow-report/');
  const row = Mountains.mountainReport({
    LastUpdate: '2026-12-24T22:24:39-0700',
    SnowReport: { LastUpdate: '2026-12-24T05:37:28-0700', TotalOpenTrails: 16, TotalTrails: 147,
      MidMountainArea: { Last24HoursIn: '1', Last48HoursIn: '2', Last72HoursIn: '5', Last7DaysIn: '5', BaseIn: '25' } },
  });
  assert.equal(Mountains.percentage(row, row.checked), 11);
  assert.equal(Mountains.reportedSnow(row, row.checked).base, 25 * 2.54);
});

test('snow requires a fresh check and a recent reading, independently of open counts', () => {
  const now = Date.parse('2026-12-24T17:00:00Z');
  const snow = Mountains.snowReading('resort', now, { last24: 0, base: 0, last48: '--', last72: '0.5' });
  const row = { kind: 'trails', open: 0, total: 10, checked: now, snow };
  assert.equal(Mountains.reportedSnow(row, now).last48, null);
  assert.equal(Mountains.reportedSnow(row, now).last72, 1.27);
  assert.equal(Mountains.reportedSnow({ ...row, checked: now - 8 * 3600000 }, now), null);
  assert.equal(Mountains.reportedSnow({ ...row, checked: now + 3600000 }, now), null);
  for (const patch of [{ reportedAt: now - 36 * 3600000 }, { reportedAt: now + 3600000 },
    { reportedAt: null }, { base: -1 }, { last24: null }, { last72: '9' }, { station: 'unknown' }]) {
    const invalid = { ...row, snow: { ...snow, ...patch } };
    assert.equal(Mountains.reportedSnow(invalid, now), null);
    assert.equal(Mountains.percentage(invalid, now), 0);
  }
  for (const bad of [null, undefined, '', '  ', -1, '--', '3-4', 'N/A', '1in', false, Infinity]) {
    assert.equal(Mountains.snowReading('resort', now, { last24: bad, base: 30 }), null);
    assert.equal(Mountains.snowReading('resort', now, { last24: 0, base: bad }), null);
  }
});

test('MountainPowder uses one station and the snow timestamp, even when the feed refreshed later', () => {
  const feed = {
    LastUpdate: '2026-12-24T17:00:00-0800',
    SnowReport: {
      LastUpdate: '2026-12-24T06:15:00-0800',
      MidMountainArea: { Last24HoursIn: '7', Last48HoursIn: '--', Last72HoursIn: '17', BaseIn: '40' },
      BaseArea: { Last24HoursIn: '3', Last48HoursIn: '5', BaseIn: '29' },
    },
  };
  const report = Mountains.mountainReport(feed);
  assert.deepEqual(Mountains.reportedSnow(report, report.checked), {
    reportedAt: Date.parse('2026-12-24T14:15:00Z'), station: 'mid',
    last24: 7 * 2.54, last48: null, last72: 17 * 2.54, last7: null, base: 40 * 2.54,
  });
  for (const BaseIn of ['--', '0']) {
    feed.SnowReport.MidMountainArea.BaseIn = BaseIn;
    const { snow } = Mountains.mountainReport(feed);
    assert.equal(snow.station, 'base');
    assert.equal(snow.last24, 3 * 2.54);
    assert.equal(snow.last72, null);
  }
  delete feed.SnowReport.LastUpdate;
  assert.equal(Mountains.mountainReport(feed).snow, undefined);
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
