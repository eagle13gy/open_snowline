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
  assert.equal(resorts.filter(r => r.pass === 'Epic').length, 37);
  assert.equal(resorts.filter(r => r.pass === 'Ikon').length, 47);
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
