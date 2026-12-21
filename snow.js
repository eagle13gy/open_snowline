// All internal snow amounts are in cm. Temperatures are °C, winds are km/h.
const Snow = (() => {
  const forecastURL = 'https://api.open-meteo.com/v1/forecast';
  const archiveURL = 'https://historical-forecast-api.open-meteo.com/v1/forecast';
  const hour = 3600;
  const valid = Number.isFinite;
  const amount = x => valid(x) && x >= 0 ? x : null;

  // Do arithmetic on calendar keys, independent of the user's local time zone.
  function shift(date, days) {
    return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
  }

  function localDay(seconds, zone) {
    const parts = new Intl.DateTimeFormat('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit', timeZone: zone,
    }).formatToParts(seconds * 1000);
    const part = key => parts.find(p => p.type === key).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }

  function total(numbers) {
    if (!numbers.length || !numbers.every(valid)) return null;
    return numbers.reduce((a, b) => a + b, 0);
  }

  // The API timestamps snowfall at the END of the preceding hour.
  function recent(hourly, now) {
    const end = Math.floor(now / hour) * hour;
    const index = hourly.time.indexOf(end);
    const values = [];
    for (let i = 0; i < 24; i++) {
      if (hourly.time[index - i] !== end - i * hour) break;
      values.push(amount(hourly.snowfall[index - i]));
    }
    const depth = amount(hourly.snow_depth[index]);
    return { last24: values.length === 24 ? total(values) : null, depth: depth === null ? null : depth * 100 };
  }

  function parseForecast({ current, daily, hourly, timezone: zone }) {
    if (!valid(current?.time) || !daily?.time || !hourly?.time || !zone) throw Error('Incomplete forecast');
    const today = localDay(current.time, zone);
    // Noon keeps the calendar key stable across DST changes in the forecast.
    const start = localDay(daily.time[0] + 12 * hour, zone);
    const first = daily.time.findIndex((_, i) => shift(start, i) === today);
    if (first < 0) throw Error('Forecast dates unavailable');
    const days = Array.from({ length: 20 }, (_, i) => {
      const j = first + i - 5;
      return {
        date: shift(today, i - 5), snow: amount(daily.snowfall_sum[j]),
        min: daily.temperature_2m_min[j], max: daily.temperature_2m_max[j],
        code: daily.weather_code[j], wind: daily.wind_speed_10m_max[j],
        sunrise: daily.sunrise?.[j], sunset: daily.sunset?.[j],
        moonrise: daily.moonrise?.[j], moonset: daily.moonset?.[j], phase: daily.moon_phase?.[j],
      };
    });
    // Keep compact arrays for the display range, including today's earlier hours.
    const from = Math.max(0, hourly.time.indexOf(daily.time[first]) - 2);
    const series = Object.fromEntries(Object.entries(hourly)
      .filter(([field]) => field !== 'snow_depth')
      .map(([field, values]) => [field, values.slice(from, from + 15 * 24 + 6)]));
    return {
      zone, today, current, ...recent(hourly, current.time),
      past: days.slice(0, 5), forecast: days.slice(5), series,
    };
  }

  // Label each local hour by its start. Precipitation and peak gusts use the
  // preceding-hour interval ending at the next timestamp. DST days can have 23 or 25 slots.
  function hoursForDay(w, date) {
    const s = w.series;
    const result = [];
    const midnightUTC = Date.parse(date) / 1000;
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: w.zone, hour: '2-digit', hourCycle: 'h23' });
    for (let i = 0; i < s.time.length; i++) {
      const time = s.time[i];
      if (Math.abs(time - midnightUTC - 12 * hour) > 26 * hour) continue;
      const hourLocal = Number(fmt.format(time * 1000));
      if (time - hourLocal * hour < midnightUTC - 12 * hour ||
          time - hourLocal * hour > midnightUTC + 12 * hour) continue;
      const end = s.time[i + 1] === time + hour ? i + 1 : -1;
      result.push({
        time, hourLocal, temp: s.temperature_2m[i], feels: s.apparent_temperature[i],
        humidity: s.relative_humidity_2m[i], cloud: s.cloud_cover[i],
        code: s.weather_code[i], wind: amount(s.wind_speed_10m[i]),
        direction: s.wind_direction_10m[i], gust: amount(s.wind_gusts_10m[end]),
        precip: s.precipitation_probability[end], snow: amount(s.snowfall[end]),
      });
    }
    return result;
  }

  function compass(degrees) {
    if (!valid(degrees) || degrees < 0 || degrees > 360) return '—';
    return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(degrees / 22.5) % 16];
  }

  function moon(phase) {
    if (!valid(phase) || phase < 0 || phase > 1) return null;
    const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
      'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const quarter = Math.round(phase * 4);
    const index = Math.abs(phase - quarter / 4) <= 0.018 ? quarter * 2 : Math.floor(phase * 4) * 2 + 1;
    return { name: names[index % 8], illumination: Math.round(50 * (1 - Math.cos(2 * Math.PI * phase))) };
  }

  function seasonStart(today) {
    const year = Number(today.slice(0, 4)) - (today.slice(5) < '10-01' ? 1 : 0);
    return year + '-10-01';
  }

  function archiveStart(today) {
    return [seasonStart(today), shift(today, -30)].sort()[0];
  }

  function mergeHistory(weather, archive) {
    // Use the same five completed days on the comparison and history screens.
    const byDate = new Map();
    archive?.time.forEach((date, i) => byDate.set(date, amount(archive.snowfall_sum[i])));
    for (const day of weather.past) byDate.set(day.date, day.snow);
    const days = [];
    for (let date = archiveStart(weather.today); date < weather.today; date = shift(date, 1)) {
      days.push({ date, snow: byDate.get(date) ?? null });
    }
    return days;
  }

  async function request(endpoint, params) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch(endpoint + (params ? '?' + new URLSearchParams(params) : ''), {
        signal: controller.signal, cache: 'no-store', credentials: 'omit',
      });
      if (!response.ok) throw Error('Open-Meteo HTTP ' + response.status);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function points(places) {
    return {
      latitude: places.map(p => p.lat).join(','),
      longitude: places.map(p => p.lon).join(','),
      elevation: places.map(p => Math.round(p.ft * 0.3048)).join(','),
    };
  }

  async function forecast(places) {
    const raw = await request(forecastURL, {
      ...points(places), timezone: 'auto', timeformat: 'unixtime',
      // The extra midnight supplies the last hour of forecast day 15.
      past_days: 5, forecast_days: 16,
      current: 'temperature_2m,weather_code,wind_speed_10m,is_day',
      hourly: 'snowfall,snow_depth,temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,apparent_temperature,precipitation_probability,cloud_cover,relative_humidity_2m',
      daily: 'snowfall_sum,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max,sunrise,sunset,moonrise,moonset,moon_phase',
    });
    const rows = Array.isArray(raw) ? raw : [raw];
    if (rows.length !== places.length) throw Error('Missing locations');
    return rows.map(parseForecast);
  }

  async function history(place, weather) {
    const { daily } = await request(archiveURL, {
      ...points([place]), daily: 'snowfall_sum', timezone: weather.zone,
      start_date: archiveStart(weather.today), end_date: shift(weather.today, -1),
    });
    if (!daily?.time?.length || !daily.snowfall_sum) throw Error('Missing history');
    return daily;
  }

  // NWS gridpoints compress consecutive equal values into ISO 8601 intervals.
  function intervals(values = []) {
    const rows = [];
    for (const { validTime, value } of values) {
      const [timestamp, duration] = validTime.split('/');
      const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(duration);
      const start = Date.parse(timestamp) / 1000;
      if (!match || !valid(start) || !valid(value)) continue;
      const [, days = 0, hours = 0, minutes = 0, seconds = 0] = match;
      const end = start + days * 86400 + hours * hour + minutes * 60 + Number(seconds);
      if (end > start) rows.push({ start, end, value });
    }
    return rows;
  }

  async function storms(place) {
    const point = await request(`https://api.weather.gov/points/${place.lat},${place.lon}`);
    const grid = point.properties.forecastGridData;
    if (!/^https:\/\/api\.weather\.gov\/gridpoints\/[A-Z]{3}\/\d+,\d+$/.test(grid)) throw Error('Grid unavailable');
    const { properties } = await request(grid);
    return {
      probability: intervals(properties.probabilityOfThunder?.values),
      activity: intervals(properties.lightningActivityLevel?.values),
      updated: properties.updateTime, grid,
    };
  }

  return { shift, localDay, total, recent, parseForecast, seasonStart, mergeHistory, forecast, history,
    hoursForDay, compass, moon, intervals, storms };
})();
if (typeof module !== 'undefined') module.exports = Snow;
