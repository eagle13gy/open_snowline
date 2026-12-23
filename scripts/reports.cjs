// Only needed for reports which cannot be read directly by a static web app.
// Read each partner's public report once per build, even for multi-resort pages.
const { writeFile } = require('node:fs/promises');
const Mountains = require('../mountains.js');
const { pages, aspen, epic, hakuba, dolomiti, valleys } = Mountains;

function counts(match, kind = 'trails') {
  return match && { kind, open: Number(match[1]), total: Number(match[2]) };
}

function epicTrails(html) {
  const runs = html.match(/<div class="terrain_summary__tab_main" data-terrain-status-id="runs">([\s\S]{1,1800}?)trails\s+Open/i);
  return runs && counts(plainText(runs[1]).match(/(\d+)\s*\/\s*(\d+)/));
}

function aspenTrails(text) {
  const { trails } = JSON.parse(text);
  return { kind: 'trails', open: trails?.openCount, total: trails?.totalCount };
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
          if (Mountains.percentage({ ...row, checked }, checked) === null) continue;
          reports[id] = { ...row, checked };
          count++;
        }
        if (!count) throw Error('No valid counts');
      } catch (error) {
        console.warn('Report unavailable:', url, error.message);
      }
    });
  }
  for (const [id, [mountain]] of Object.entries(aspen)) {
    add('https://www.aspensnowmass.com/AspenSnowmass/SnowReport/Feed?mountain=' + mountain,
      text => ({ [id]: aspenTrails(text) }));
  }
  for (const id of Object.keys(epic)) add(pages[id], text => ({ [id]: epicTrails(text) }));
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

module.exports = { counts, epicTrails, aspenTrails, hakubaLifts, shigaLifts, dolomitiSlopes, threeValleys };
