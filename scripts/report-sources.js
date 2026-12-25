// Shared by the Pages collector and Android's on-demand resort requests.
const ReportSources = (Mountains => {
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

  // Each URL is fixed by the catalog. Multiple bookmarked areas can share one source.
  function sources(selected) {
    const jobs = [];
    function group(ids, url, parse) {
      if (ids.some(id => selected.has(id))) jobs.push({ url, parse });
    }
    function one(id, url, parse) {
      group([id], url, text => ({ [id]: parse(text) }));
    }
    for (const [id, [mountain]] of Object.entries(aspen)) {
      one(id, 'https://www.aspensnowmass.com/AspenSnowmass/SnowReport/Feed?mountain=' + mountain, aspenTrails);
    }
    for (const [id, host] of Object.entries({ copper: 'coppercolorado', snowbird: 'snowbird' })) {
      const root = `https://api.${host}.com/api/v1/dor/drupal/`;
      one(id, root + 'snow-reports', powdrSnow);
      one(id, root + 'trails', powdrTrails);
    }
    for (const id of Object.keys(epic)) {
      one(id, pages[id], epicTrails);
      if (snowPages[id]) one(id, snowPages[id], tahoeEpicSnow);
    }
    one('sierra', snowPages.sierra, sierraSnow);
    one('sierra', pages.sierra, sierraTrails);
    one('brighton', 'https://www.brightonresort.com/api/reportpal?resortName=br&useReportPal=true', brightonReport);
    group(Object.values(hakuba), pages.happo, hakubaLifts);
    one('shiga-kogen', pages['shiga-kogen'], shigaLifts);
    group(Object.values(dolomiti), pages.cortina, dolomitiSlopes);
    group(Object.values(valleys), pages.courchevel, threeValleys);
    one('grandvalira', pages.grandvalira, text => counts(plainText(text).match(/Slopes (\d+) \/ (\d+)/)));
    one('solden', pages.solden, text => counts(plainText(text).match(/(\d+) of (\d+) Lifts/), 'lifts'));
    return jobs;
  }

  // A failure on one page must not discard data from another, even for the same resort.
  async function collect(ids, readText, onError = () => {}) {
    const selected = new Set(ids);
    const jobs = sources(selected);
    const reports = {};
    async function worker() {
      while (jobs.length) {
        const { url, parse } = jobs.shift();
        try {
          const rows = parse(await readText(url));
          const checked = Date.now();
          let found = false;
          for (const [id, row] of Object.entries(rows)) {
            if (!selected.has(id)) continue;
            const report = { ...row, checked };
            if (Mountains.percentage(report, checked) === null && !Mountains.reportedSnow(report, checked)) continue;
            reports[id] = { ...reports[id], ...report };
            found = true;
          }
          if (!found) onError(url, 'No valid reports');
        } catch (error) {
          onError(url, error.message);
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
    return reports;
  }

  return { collect, counts, epicTrails, aspenTrails, powdrSnow, powdrTrails, tahoeEpicSnow,
    sierraSnow, sierraTrails, brightonReport, hakubaLifts, shigaLifts, dolomitiSlopes, threeValleys };
})(typeof module === 'undefined' ? Mountains : require('../mountains.js'));
if (typeof module !== 'undefined') module.exports = ReportSources;
