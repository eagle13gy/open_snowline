// Only needed for reports which cannot be read directly by a static web app.
// Read each partner's public report once per build, even for multi-resort pages.
const { writeFile } = require('node:fs/promises');
const Mountains = require('../mountains.js');
const { pages, snowPages, aspen, epic, hakuba, dolomiti, valleys } = Mountains;

function counts(match, kind = 'trails') {
  return match && { kind, open: Number(match[1]), total: Number(match[2]) };
}

function epicTrails(html) {
  const runs = html.match(/<div class="terrain_summary__tab_main" data-terrain-status-id="runs">([\s\S]{1,1800}?)trails\s+Open/i);
  return runs && counts(plainText(runs[1]).match(/(\d+)\s*\/\s*(\d+)/));
}

const aspenDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const pacificDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
// Copper and Snowbird use YYYY-MM-DD HH:mm:ss in local mountain time.
const powdrDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Denver', dateStyle: 'short', timeStyle: 'medium',
});

function localTime(local, format) {
  // Round-trip the possible Mountain and Pacific offsets to reject invalid dates and DST gaps.
  for (const offset of ['-0800', '-0700', '-0600']) {
    const ms = Date.parse(`${local} GMT${offset}`);
    if (Number.isFinite(ms) && format.format(ms) === local) return ms;
  }
  return NaN;
}

function aspenTime(value) {
  const match = /^(\d{1,2}:\d{2} [AP]M) ([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec(value);
  if (!match) return NaN;
  const [, time, month, day, year] = match;
  return localTime(`${month} ${Number(day)}, ${year}, ${time.padStart(8, '0')}`, aspenDate);
}

function aspenTrails(text) {
  const data = JSON.parse(text);
  const row = { kind: 'trails', open: data.trails?.openCount, total: data.trails?.totalCount };
  const snow = Mountains.snowReading('resort', aspenTime(data.lastUpdated), {
    last24: data.snow24Hours?.inches, last48: data.snow48Hours?.inches, last72: data.snow72Hours?.inches,
    last7: data.snow7Days?.inches, base: data.snowBase?.inches,
  });
  if (snow) row.snow = snow;
  return row;
}

function powdrSnow(text) {
  const reports = JSON.parse(text);
  if (!Array.isArray(reports)) return null;
  const latest = reports.filter(r => r?.location?.name === 'Primary' &&
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r.date))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (latest?.unit_of_measurement !== 'in') return null;
  const totals = latest.computed;
  const snow = Mountains.snowReading('resort', localTime(latest.date, powdrDate), {
    last24: totals?.['24_hour'], last48: totals?.['48_hour'], last72: totals?.['72_hour'],
    last7: totals?.['7_day'], base: latest.base_depth,
  });
  return snow && { snow };
}

function powdrTrails(text) {
  const data = JSON.parse(text);
  if (!Array.isArray(data)) return null;
  const trails = data.filter(t => t?.include === true && t.type === 'alpine_trail' &&
    ['winter', 'all'].includes(t.season));
  if (!trails.length || trails.some(t => !['open', 'closed'].includes(t.status))) return null;
  return { kind: 'trails', open: trails.filter(t => t.status === 'open').length, total: trails.length };
}

function tahoeEpicSnow(html) {
  // Only read the resort's snow JSON. The nearby weather forecast has its own timestamp.
  const raw = html.match(/FR\.snowReportData\s*=\s*(\{[^\r\n]+?\})\s*;/)?.[1];
  if (!raw) return null;
  const data = JSON.parse(raw);
  const stamp = /^Updated ([A-Z][a-z]+) (\d{1,2}), (\d{4}) at (\d{1,2}:\d{2} [AP]M) (P[SD]T)$/.exec(data.LastUpdatedText);
  if (!stamp) return null;
  const [, month, day, year, time, zone] = stamp;
  const local = `${month.slice(0, 3)} ${Number(day)}, ${year}, ${time.padStart(8, '0')}`;
  const ms = Date.parse(`${local} GMT${zone === 'PST' ? '-0800' : '-0700'}`);
  if (!Number.isFinite(ms) || pacificDate.format(ms) !== local) return null;
  const snow = Mountains.snowReading('resort', ms, {
    last24: data.TwentyFourHourSnowfall?.Inches, last48: data.FortyEightHourSnowfall?.Inches,
    last7: data.SevenDaySnowfall?.Inches, base: data.BaseDepth?.Inches,
  });
  return snow && { snow };
}

function sierraSnow(html) {
  const text = plainText(html).replace(/&#8243;|&Prime;|&quot;/g, '″');
  const table = text.match(/Snowfall Summit Base (.{1,220}?) YTD /)?.[1];
  const stamp = text.match(/([A-Z][a-z]{2}) (\d{1,2}), (\d{4}) (\d{1,2}:\d{2} [AP]M) Snow Reporter/);
  if (!table || !stamp) return null;
  // Each row has two stakes, summit first and base second. Require both columns.
  const base = label => table.match(new RegExp(label + ' [0-9.]+[″"] ([0-9.]+)[″"]'))?.[1];
  const [, month, day, year, clock] = stamp;
  const time = localTime(`${month} ${Number(day)}, ${year}, ${clock.padStart(8, '0')}`, pacificDate);
  const snow = Mountains.snowReading('base', time, {
    last24: base('24 Hour'), last48: base('48 Hour'), last7: base('7-Day'), base: base('Depth'),
  });
  return snow && { snow };
}

function sierraTrails(html) {
  return counts(plainText(html).match(/Trails Open (\d+)\s*\/\s*(\d+) Trails Groomed/));
}

function brightonReport(text) {
  const data = JSON.parse(text);
  if (data?.name !== 'Brighton') return null;
  const area = data.currentConditions?.resortwide;
  const row = { kind: 'trails', open: area?.numTrailsOpen, total: area?.numTrailsTotal };
  const location = data.currentConditions?.resortLocations?.location?.find(l => l.name === 'Brighton');
  if (!location) return row;
  const snow = Mountains.snowReading('resort', Date.parse(data.updated), {
    last24: location.snow24Hours?.inches, last48: location.snow48Hours?.inches,
    last72: location.snow72Hours?.inches, last7: location.snow7Days?.inches, base: location.base?.inches,
  });
  if (snow) row.snow = snow;
  return row;
}

function lifts(statuses) {
  if (!statuses.length || statuses.some(value => !['open', 'closed', 'standby'].includes(value))) return null;
  return { kind: 'lifts', open: statuses.filter(s => s === 'open').length, total: statuses.length };
}

function hakubaLifts(html) {
  const result = {};
  for (const section of html.split('class="lift-item ').slice(1)) {
    const slug = section.match(/weather_en\/detail_(\w+)_en\//)?.[1];
    if (!Object.hasOwn(hakuba, slug)) continue;
    const rows = [...section.matchAll(/<tr class="status_([^"]+)"/g)];
    result[hakuba[slug]] = lifts(rows.map(m => m[1]));
  }
  return result;
}

function shigaLifts(html) {
  const rows = [...html.matchAll(/<p class="live-list-\w+"><span>[^<]*<\/span>([^<]+)<\/p>/g)];
  return lifts(rows.map(m => m[1].trim().toLowerCase()));
}

function dolomitiSlopes(html) {
  const result = {};
  for (const row of html.split('<tr>')) {
    const slug = row.match(/href="\/en\/live-info\/lifts\/([^"/]+)"/)?.[1];
    if (Object.hasOwn(dolomiti, slug)) {
      result[dolomiti[slug]] ??= counts(row.match(/icon-dss-skier"><\/i>(\d+)\/(\d+)/), 'piste km');
    }
  }
  return result;
}

function plainText(html) {
  return html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g, ' ');
}

function threeValleys(html) {
  const result = {};
  const sections = plainText(html).split(' + See more - See less Lifts ');
  for (let i = 1; i < sections.length; i++) {
    const name = Object.keys(valleys).find(key => sections[i - 1].endsWith(key));
    if (name) result[valleys[name]] = counts(sections[i].match(/Alpine ski slopes (\d+)\/(\d+)/));
  }
  return result;
}

async function collect() {
  const jobs = [];
  const reports = {};
  function add(url, parse) {
    jobs.push(async () => {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(12000),
          headers: { 'User-Agent': 'Snowline/1.0 (+https://github.com/eagle13gy/open_snowline)' },
        });
        if (!response.ok) throw Error('HTTP ' + response.status);
        const rows = parse(await response.text());
        const checked = Date.now();
        let count = 0;
        for (const [id, row] of Object.entries(rows)) {
          const report = { ...row, checked };
          if (Mountains.percentage(report, checked) === null && !Mountains.reportedSnow(report, checked)) continue;
          // Some resorts publish snow and trails independently. Keep either if the other fails.
          reports[id] = { ...reports[id], ...report };
          count++;
        }
        if (!count) throw Error('No valid reports');
      } catch (error) {
        console.warn('Report unavailable:', url, error.message);
      }
    });
  }
  for (const [id, [mountain]] of Object.entries(aspen)) {
    add('https://www.aspensnowmass.com/AspenSnowmass/SnowReport/Feed?mountain=' + mountain,
      text => ({ [id]: aspenTrails(text) }));
  }
  for (const [id, host] of Object.entries({ copper: 'coppercolorado', snowbird: 'snowbird' })) {
    const root = `https://api.${host}.com/api/v1/dor/drupal/`;
    add(root + 'snow-reports', text => ({ [id]: powdrSnow(text) }));
    add(root + 'trails', text => ({ [id]: powdrTrails(text) }));
  }
  for (const id of Object.keys(epic)) {
    add(pages[id], text => ({ [id]: epicTrails(text) }));
    if (snowPages[id]) add(snowPages[id], text => ({ [id]: tahoeEpicSnow(text) }));
  }
  add(snowPages.sierra, text => ({ sierra: sierraSnow(text) }));
  add(pages.sierra, text => ({ sierra: sierraTrails(text) }));
  add('https://www.brightonresort.com/api/reportpal?resortName=br&useReportPal=true',
    text => ({ brighton: brightonReport(text) }));
  add(pages.happo, hakubaLifts);
  add(pages['shiga-kogen'], text => ({ 'shiga-kogen': shigaLifts(text) }));
  add(pages.cortina, dolomitiSlopes);
  add(pages.courchevel, threeValleys);
  add(pages.grandvalira, text => ({ grandvalira: counts(plainText(text).match(/Slopes (\d+) \/ (\d+)/)) }));
  add(pages.solden, text => ({ solden: counts(plainText(text).match(/(\d+) of (\d+) Lifts/), 'lifts') }));

  async function worker() {
    while (jobs.length) await jobs.shift()();
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return reports;
}

if (require.main === module) {
  collect().then(async reports => {
    const path = process.argv[2] || 'reports.json';
    await writeFile(path, JSON.stringify(reports));
    console.log('Collected', Object.keys(reports).length, 'resort reports');
  }).catch(error => { console.error(error); process.exitCode = 1; });
}

module.exports = { counts, epicTrails, aspenTrails, powdrSnow, powdrTrails, tahoeEpicSnow,
  sierraSnow, sierraTrails, brightonReport, hakubaLifts, shigaLifts, dolomitiSlopes, threeValleys };
