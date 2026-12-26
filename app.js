'use strict';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const modal = $('#modal');
const hostedWebApp = ['https:', 'http:'].includes(location.protocol) && !window.Capacitor?.isNativePlatform?.();
const places = new Map(resorts.map(r => [r.id, r]));
const sortedResorts = [...resorts].sort((a, b) => a.name.localeCompare(b.name));
const weather = new Map();
const archives = new Map();
const pending = new Set();
const errors = new Set();
const periods = new Map();
const ranges = new Map();
const lifetime = 30 * 60000;
const prefix = 'snowline.v1.';
let storageOK = true;
let toastTimer;
let refreshTimer;
const filters = {
  directory: { pass: 'All', region: 'All' },
  search: { pass: 'All', region: 'All' },
};
let sorting = 'newest';
let tab = 'snow';
let route;
let back = '#favorites';

function load(key, fallback) {
  try {
    const data = localStorage.getItem(prefix + key);
    return data === null ? fallback : JSON.parse(data);
  } catch {
    storageOK = false;
    return fallback;
  }
}

function save(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); }
  catch { storageOK = false; }
}

let favorites = load('favorites', ['palisades', 'aspen', 'mammoth']).filter(id => places.has(id));
// Older versions stored a boolean under "metric".
let units = load('units', load('metric', false) ? 'metric' : 'us');
if (!['us', 'mixed', 'metric'].includes(units)) units = 'us';

for (const el of document.querySelectorAll('[data-icon]')) {
  el.outerHTML = icon(el.dataset.icon);
}

const snowUnit = () => units === 'metric' ? 'cm' : 'in';
const snowValue = cm => units === 'metric' ? cm : cm / 2.54;
function snow(cm, showUnit = true) {
  if (!Number.isFinite(cm)) return '—';
  const x = snowValue(cm);
  const number = x > 0 && x < 0.05 ? '&lt;0.1' : Number(x.toFixed(1));
  return number + (showUnit ? units === 'metric' ? ' cm' : '″' : '');
}
const sum = days => Snow.total(days.map(d => d.snow));
const temperatureUnit = () => units === 'us' ? '°F' : '°C';
const temperatureValue = c => Math.round(units === 'us' ? c * 1.8 + 32 : c);
const temp = (c, unit = false) => Number.isFinite(c)
  ? temperatureValue(c) + (unit ? temperatureUnit() : '°') : '—';
const wind = kph => Number.isFinite(kph) ? Math.round(units === 'metric' ? kph : kph / 1.609344) + (units === 'metric' ? ' km/h' : ' mph') : '—';
const elevation = r => (units === 'metric' ? Math.round(r.ft * 0.3048) : r.ft).toLocaleString('en-US') + (units === 'metric' ? ' m' : ' ft');
const dateText = (key, format = { month: 'short', day: 'numeric' }) =>
  new Date(key + 'T12:00:00Z').toLocaleDateString('en-US', { ...format, timeZone: 'UTC' });
const clock = (ms, zone) => new Date(ms).toLocaleTimeString('en-US', {
  timeZone: zone, hour: 'numeric', minute: '2-digit',
});
const isFavorite = id => favorites.includes(id);
const detailURL = id => '#resort/' + id;
const getPeriod = id => periods.get(id) || 0;
const visibleIds = () => route.id ? [route.id] : route.page === 'resorts' || tab === 'cams' ? [] : [...favorites];

function notify(text, undoId) {
  const el = $('#notice');
  clearTimeout(toastTimer);
  el.textContent = text;
  if (undoId) {
    const undo = document.createElement('button');
    undo.dataset.action = 'undo';
    undo.dataset.id = undoId;
    undo.textContent = 'Undo';
    el.append(undo);
  }
  el.hidden = false;
  toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

function toggleFavorite(id) {
  const remove = isFavorite(id);
  favorites = remove ? favorites.filter(x => x !== id) : [...favorites, id];
  save('favorites', favorites);
  if (!modal.open) notify(places.get(id).name + (remove ? ' removed' : ' added'), remove ? id : null);
  if (route.page !== 'resorts') display();
  if ($('#resort-list')) updateList();
  if ($('#search-list')) updateList(true);
}

function cacheKey(id) {
  const { lat, lon, ft } = places.get(id);
  return `${id}.${lat}.${lon}.${ft}`;
}

function stale(data) {
  return !data?.series || Date.now() - data.saved >= lifetime ||
    Snow.localDay(Date.now() / 1000, data.zone) !== data.today;
}

function hydrate(ids) {
  for (const id of ids) {
    if (!weather.has(id)) {
      const snapshot = load('forecast.' + cacheKey(id));
      if (snapshot) weather.set(id, snapshot);
    }
    if (!archives.has(id)) {
      const archive = load('history.' + cacheKey(id));
      if (archive) archives.set(id, archive);
    }
  }
}

async function loadForecast(ids) {
  ids.forEach(id => { pending.add(id); errors.delete(id); });
  try {
    const data = await Snow.forecast(ids.map(id => places.get(id)));
    data.forEach((w, i) => {
      const id = ids[i];
      w.saved = Date.now();
      weather.set(id, w);
      save('forecast.' + cacheKey(id), w);
    });
  } catch (error) {
    console.warn('Forecast unavailable', error);
    ids.forEach(id => errors.add(id));
  } finally {
    ids.forEach(id => pending.delete(id));
    if (modal.open) ForecastView.updateDialog(modal, ids);
    if (visibleIds().some(id => ids.includes(id))) {
      render();
      ensureHistory();
    }
  }
}

async function loadHistory(id, w) {
  const key = 'archive-' + id;
  pending.add(key);
  errors.delete(key);
  try {
    const daily = await Snow.history(places.get(id), w);
    const archive = { daily, today: w.today };
    archives.set(id, archive);
    save('history.' + cacheKey(id), archive);
  } catch (error) {
    console.warn('History unavailable', error);
    errors.add(key);
  } finally {
    pending.delete(key);
    if (visibleIds().includes(id)) render();
  }
}

function ensureHistory(force = false) {
  if (!route.id && tab !== 'history') return;
  for (const id of visibleIds()) {
    const w = weather.get(id);
    if (!w || pending.has(id) || pending.has('archive-' + id)) continue;
    if (force || (archives.get(id)?.today !== w.today && !errors.has('archive-' + id))) loadHistory(id, w);
  }
}

function display(force = false) {
  if (force) ForecastView.clearStorms(visibleIds());
  const ids = visibleIds();
  hydrate(ids);
  MountainView.checkReports(ids, force);
  const need = ids.filter(id => !pending.has(id) && (force || (stale(weather.get(id)) && !errors.has(id))));
  for (let i = 0; i < need.length; i += 6) loadForecast(need.slice(i, i + 6));
  ensureHistory();
  render();
}

function navigate() {
  const [page, id] = location.hash.slice(1).split('/');
  if (modal.open) modal.close();
  if (page === 'resort' && places.has(id)) {
    if (route?.page !== 'resort') back = route?.page === 'resorts' ? '#resorts' : '#favorites';
    route = { page, id };
  } else {
    route = { page: page === 'resorts' ? 'resorts' : 'favorites' };
  }
  window.scrollTo(0, 0);
  display();
}

function refreshStatus() {
  const ids = visibleIds();
  const checkingReports = ids.some(MountainView.refreshing);
  const busy = checkingReports || ids.some(id => pending.has(id));
  const stamps = ids.map(id => weather.get(id)?.saved).filter(Boolean);
  const last = Math.min(...stamps);
  const old = !navigator.onLine || ids.some(id => errors.has(id) || stale(weather.get(id)));
  let text = 'Forecast unavailable';
  if (checkingReports) text = 'Refreshing…';
  else if (busy) text = 'Updating forecasts…';
  else if (stamps.length) {
    const date = new Date(last);
    const when = date.toDateString() === new Date().toDateString() ? '' :
      date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ';
    text = (!navigator.onLine ? 'Offline · ' : old ? 'Saved ' : 'Updated ') + when + clock(last);
  }
  return ids.length ? `<div class="sync ${old || busy ? 'waiting' : ''}">
    <span class="dot"></span><span role="status">${text}</span>
    <button class="icon-btn ${busy ? 'spinning' : ''}" data-action="refresh" aria-label="Refresh forecast and resort reports" title="Refresh forecast and resort reports" ${busy ? 'disabled' : ''}>${icon('refresh')}</button>
  </div>` : '';
}

function banner(title) {
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return `<section class="banner">
    <p class="banner-date">${icon('calendar')}${date}</p><h1>${title}</h1>${refreshStatus()}
  </section>`;
}

function toolbar() {
  const tabs = [['snow', 'Snowfall'], ['weather', 'Weather'], ['history', 'History'], ['cams', 'Cams']];
  const opts = [
    ['newest', 'Newest first'], ['saved', 'Oldest first'],
    ['snow', 'Most snow · 5 days'], ['recent', 'Most snow · 24h'], ['name', 'Name A–Z'],
  ];
  return `<div class="toolbar">
    <div class="tabs" role="group" aria-label="Compare resorts by">
      ${tabs.map(([key, label]) => `<button data-action="tab" data-key="${key}" aria-pressed="${tab === key}">${icon(key)}${label}</button>`).join('')}
    </div>
    ${tab === 'cams' ? '' : `<label class="sort">${icon('arrows')}<span>${sorting === 'newest' ? 'Sort by' : opts.find(o => o[0] === sorting)[1]}</span>${icon('down')}
      <select id="sort" aria-label="Sort resorts">${opts.map(([key, label]) => `<option value="${key}" ${sorting === key ? 'selected' : ''}>${label}</option>`).join('')}</select>
    </label>`}
    <button class="primary" data-action="search" aria-label="Add resort">${icon('plus')}<span>Add resort</span></button>
  </div>`;
}

function favoriteButton(r) {
  const saved = isFavorite(r.id);
  return `<button class="favorite ${saved ? 'saved' : ''}" data-action="favorite" data-id="${r.id}" aria-pressed="${saved}" aria-label="${saved ? 'Remove' : 'Add'} ${r.name} ${saved ? 'from' : 'to'} favorites">${icon('star')}</button>`;
}

function locationLine(r) {
  return `<span class="location">${r.state} <span>·</span> ${icon('mountain')} ${elevation(r)}</span>`;
}

function cardHeading(r, w, detail = false) {
  const c = w?.current;
  const wx = c && conditions(c.weather_code, c.is_day);
  return `<div class="card-heading">
    ${favoriteButton(r)}
    <div class="place">
      <div class="place-name">${detail ? `<h1>${r.name}</h1>` : `<h2><a href="${detailURL(r.id)}">${r.name}</a></h2>`}
        <span class="pass-label ${r.pass.toLowerCase()}">${r.pass}</span></div>
      ${locationLine(r)}
      <div data-report="${r.id}">${MountainView.badge(r.id, detail)}</div>
    </div>
    ${c ? `<div class="now" title="${wx.label} at ${clock(c.time * 1000, w.zone)} local time">${wx.svg}<strong>${temp(c.temperature_2m, true)}</strong>
      <div class="condition-text">${wx.label}<span>${icon('wind')}${wind(c.wind_speed_10m)}</span></div>
    </div>` : ''}
    ${detail ? '' : `<a href="${detailURL(r.id)}" class="details" aria-label="View details for ${r.name}"><span>View details</span> ${icon('right')}</a>`}
  </div>`;
}

function recentBlock(id, w) {
  const report = MountainView.snowReport(id);
  if (!report && !w) return '<div data-recent hidden></div>';
  let stats, source;
  if (report) {
    const { last24, last48, last72, last7, base, reportedAt, station } = report;
    const recentTotal = last72 == null && last48 != null
      ? ['Last 48 hours', last48] : ['Last 72 hours', last72];
    stats = route.id
      ? [['Last 24h', last24], ['Last 48h', last48], ['Last 72h', last72], ['Last 7d', last7], ['Base', base]]
      : [['Last 24 hours', last24], recentTotal, ['Base depth', base]];
    const date = new Date(reportedAt);
    const time = date.toLocaleString('en-US', {
      timeZone: w?.zone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    });
    const stationName = { resort: '', mid: ' · Mid-mountain', base: ' · Base' }[station];
    source = `<a href="${Mountains.snowPages[id]}" target="_blank" rel="noopener noreferrer">Resort report</a>${stationName}
      <time datetime="${date.toISOString()}">${time}</time>`;
  } else {
    stats = [['Last 24 hours', w.last24], ['Last 5 days', sum(w.past)], ['Snow depth', w.depth]];
    source = 'Open-Meteo · Model estimate';
    const page = Mountains.snowPages[id];
    if (page) {
      source += isFavorite(id)
        ? `<br><a href="${page}" target="_blank" rel="noopener noreferrer">Check resort report</a>`
        : '<br>Star this mountain to check its snow report.';
    }
  }
  return `<div data-recent class="recent${report ? ' reported' : ''}">
    ${stats.map(([label, value], i) => `<div${i ? '' : ' class="headline-stat"'}>
      ${i ? '' : icon('snow')}<span>${label}</span><strong>${snow(value)}</strong></div>`).join('')}
    <span class="snow-source">${source}</span>
  </div>`;
}

const periodNames = ['Next 5 days', 'Days 6–10', 'Days 11–15'];
function bars(days, max, id, options = {}) {
  const localMax = Math.max(0.1, ...days.map(d => d.snow || 0));
  return `<div class="bars">${days.map(d => {
    const when = dateText(d.date, { weekday: 'short', month: 'short', day: 'numeric' });
    const isToday = d.date === options.today;
    const weekday = dateText(d.date, { weekday: 'short' });
    const height = d.snow > 0 ? Math.max(4, d.snow / max * 100) : 0;
    const compactHeight = d.snow > 0 ? Math.max(4, d.snow / localMax * 100) : 0;
    const label = `${when} · ${snow(d.snow)}`;
    const tag = options.interactive ? 'button' : 'div';
    const action = options.interactive ? `data-action="day" data-id="${id}" data-date="${d.date}" aria-label="${label}"` : '';
    return `<${tag} class="bar-col ${isToday ? 'today' : ''}" ${action} title="${label}">
      <span class="plot"><span class="column ${height ? '' : 'dry'}" style="--amount:${height}%;--compact:${compactHeight}%"><span>${snow(d.snow, false)}</span></span></span>
      <span class="day-label">${options.months ? dateText(d.date, { month: 'short' }) : isToday ? 'Today' : weekday}</span>
      ${options.months ? '' : `<span class="day-num">${Number(d.date.slice(-2))}</span>`}
    </${tag}>`;
  }).join('')}</div>`;
}

function forecastChart(id, w) {
  if (!w) return recentBlock(id, w);
  const max = Math.max(0.1, ...w.forecast.map(d => d.snow || 0));
  const selected = getPeriod(id);
  const groups = periodNames.map((label, i) => {
    const days = w.forecast.slice(i * 5, i * 5 + 5);
    return {
      heading: `<span>${label}</span><strong>${snow(sum(days))}</strong>`,
      chart: bars(days, max, id, { interactive: true, today: w.today }),
    };
  });
  return `<div class="forecast-grid">
    ${recentBlock(id, w)}
    <div class="period-tabs" role="group" aria-label="Forecast period">
      ${groups.map((g, i) => `<button data-action="period" data-id="${id}" data-index="${i}" aria-pressed="${i === selected}">${g.heading}</button>`).join('')}
    </div>
    ${groups.map((g, i) => `<section class="period group${i} ${i === selected ? 'chosen' : ''}">
      <h3>${g.heading}</h3>${g.chart}
    </section>`).join('')}
  </div>`;
}

function monthly(days) {
  const months = new Map();
  for (const day of days) {
    const month = day.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(day);
  }
  return Array.from(months, ([month, rows]) => ({ date: month + '-01', snow: sum(rows) }));
}

function historyPanel(id, w) {
  const archive = archives.get(id);
  const available = archive?.today === w.today;
  const days = Snow.mergeHistory(w, available ? archive.daily : null);
  const start = Snow.seasonStart(w.today);
  const season = days.filter(d => d.date >= start);
  const range = ranges.get(id) || '5';
  const selected = range === 'season' ? season : days.slice(-Number(range));
  const rows = range === 'season' ? monthly(selected) : selected;
  const max = Math.max(0.1, ...rows.map(d => d.snow || 0));
  const failed = errors.has('archive-' + id);
  const metrics = [['5', 'Last 5 days', days.slice(-5)], ['30', 'Last 30 days', days.slice(-30)], ['season', 'Season since Oct 1', season]];
  const missing = selected.filter(d => d.snow === null).length;
  return `<section class="history-panel">
    <div class="panel-title"><h3>Snowfall history</h3><span>Open-Meteo · Through ${dateText(days.at(-1).date, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
    <div class="history-choices">
      ${metrics.map(([key, label, list]) => `<button data-action="range" data-id="${id}" data-range="${key}" aria-pressed="${key === range}">
        <span>${label}</span><strong>${key !== '5' && !available && !failed ? '…' : snow(sum(list))}</strong>
      </button>`).join('')}
    </div>
    ${failed ? `<p class="warning">Older snowfall data unavailable. <button data-action="retry-history" data-id="${id}">Retry history</button></p>` : ''}
    ${!rows.length ? '<p class="note">The new season starts today. The first full day will appear tomorrow.</p>' :
      `<div class="history-scroll range-${range}" aria-label="Snowfall (${snowUnit()})">
        ${bars(rows, max, id, { months: range === 'season' })}
      </div>
      ${missing && (available || range === '5') ? `<p class="note">${missing} missing day(s). Totals with gaps are unavailable.</p>` : ''}
      <details><summary>Daily snowfall · ${dateText(selected[0].date)} – ${dateText(selected.at(-1).date)}</summary>
        <div class="records">${[...selected].reverse().map(day => `<div><span>${dateText(day.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span><b>${snow(day.snow)}</b></div>`).join('')}</div>
      </details>`}
  </section>`;
}

function alertFor(id, w) {
  if (!errors.has(id) && !w) return '<div class="placeholder">Loading mountain forecast…</div>';
  if (!errors.has(id) && !stale(w)) return '';
  const saved = w ? 'Showing saved data from ' + dateText(w.today, { month:'short',day:'numeric',year:'numeric' }) +
    ' at ' + clock(w.saved, w.zone) + ' resort time. Dates are relative to this update.' : 'No forecast available. Check your connection.';
  return `<p class="warning">${saved} ${pending.has(id) ? '' : `<button data-action="refresh">Retry</button>`}</p>`;
}

function card(id) {
  const r = places.get(id);
  const w = weather.get(id);
  return `<article class="card" data-resort="${id}">
    ${cardHeading(r, w)}${alertFor(id, w)}
    ${tab === 'snow' ? forecastChart(id, w) : !w ? '' : tab === 'weather' ? ForecastView.panel(id, w) : historyPanel(id, w)}
  </article>`;
}

function cameraShortcut(id) {
  const camera = Mountains.cams[id];
  if (!camera) return '';
  const label = icon('cams') + 'Cams';
  return camera.views
    ? `<button class="show-cams" data-action="cams" data-id="${id}">${label}</button>`
    : `<a class="show-cams" href="${camera.url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

function detail(id) {
  const r = places.get(id);
  const w = weather.get(id);
  return `<div class="detail-top"><a href="${back}">${icon('back')}${back === '#resorts' ? 'All resorts' : 'Favorites'}</a>
      ${cameraShortcut(id)}
      ${refreshStatus()}</div>
    <article class="card detail">${cardHeading(r, w, true)}${alertFor(id, w)}
      ${w ? `<div class="panel-title"><h3>Snow &amp; 15-day forecast</h3><span>${snowUnit()} · ${dateText(w.today)} – ${dateText(w.forecast.at(-1).date)}</span></div>
        ${forecastChart(id, w)}
        <p class="note">Select a day for hourly weather. Day 1 includes all of today at the resort. Longer-range estimates can change substantially.</p>` : recentBlock(id, w)}
    </article>
    ${w ? `<article class="card">${ForecastView.panel(id, w)}</article>
      <article class="card">${historyPanel(id, w)}</article>
      <p class="note point">Forecast point · ${r.lat.toFixed(3)}° N, ${Math.abs(r.lon).toFixed(3)}° ${r.lon < 0 ? 'W' : 'E'} · ${elevation(r)} · ${w.zone.replaceAll('_',' ')}<br>
      Open-Meteo models forecasts and history at this elevation. Resort reports can cover a different location and time.</p>` : ''}`;
}

function orderedIds() {
  const ids = [...favorites];
  if (sorting === 'newest') return ids.reverse();
  if (sorting === 'saved' || tab === 'cams') return ids;
  if (sorting === 'name') return ids.sort((a,b) => places.get(a).name.localeCompare(places.get(b).name));
  function score(id) {
    const w = weather.get(id);
    if (sorting === 'recent') return MountainView.snowReport(id)?.last24 ?? w?.last24 ?? -1;
    return w ? sum(w.forecast.slice(0, 5)) ?? -1 : -1;
  }
  return ids.sort((a,b) => score(b) - score(a));
}

// Leave chart scroll, open dialogs and camera players intact when reports arrive.
function refreshReportCards(matches) {
  const sync = main.querySelector('.sync');
  if (sync) sync.outerHTML = refreshStatus();
  for (const el of main.querySelectorAll('[data-report]')) {
    const id = el.dataset.report;
    if (!matches(id)) continue;
    el.innerHTML = MountainView.badge(id, !!route.id);
    const recent = el.closest('article').querySelector('[data-recent]');
    if (recent) recent.outerHTML = recentBlock(id, weather.get(id));
  }
  if (route.page !== 'favorites' || sorting !== 'recent' || tab === 'cams') return;
  const cards = [...main.querySelectorAll('[data-resort]')];
  const byId = new Map(cards.map(el => [el.dataset.resort, el]));
  let next = cards[0];
  for (const id of orderedIds()) {
    const card = byId.get(id);
    if (card === next) next = next.nextElementSibling;
    else next.before(card);
  }
}

function normalize(value) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
}

function searchBox(id) {
  const scope = id === 'directory-input' ? 'directory' : 'search';
  const { pass, region } = filters[scope];
  return `<label class="search-box">${icon('search')}<input type="search" id="${id}" placeholder="Resort, state or country" aria-label="Search by resort, state or country" autocomplete="off"></label>
    <div class="filter-row">
      <div class="pass-filters" role="group" aria-label="Filter by pass">
        ${['All','Ikon','Epic'].map(key => `<button data-action="pass" data-scope="${scope}" data-pass="${key}" aria-pressed="${pass === key}">${key}<span></span></button>`).join('')}
      </div>
      <select class="region-filter" data-scope="${scope}" aria-label="Filter by region">
        ${['All', 'U.S.', 'Japan', 'Europe'].map(key => `<option value="${key}" ${key === region ? 'selected' : ''}>${key === 'All' ? 'All regions' : key}</option>`).join('')}
      </select>
    </div>`;
}

function updateList(inDialog = false) {
  const target = $(inDialog ? '#search-list' : '#resort-list');
  if (!target) return;
  const q = normalize($(inDialog ? '#search-input' : '#directory-input').value);
  const scope = inDialog ? 'search' : 'directory';
  const { pass, region } = filters[scope];
  const candidates = sortedResorts.filter(r => (region === 'All' || r.region === region) &&
    normalize([r.name, r.state, r.region, r.aliases, r.pass].join(' ')).includes(q));
  const matchPass = key => candidates.filter(r => key === 'All' || r.pass === key);
  for (const button of document.querySelectorAll(`[data-pass][data-scope="${scope}"]`)) {
    button.querySelector('span').textContent = matchPass(button.dataset.pass).length;
  }
  const matches = matchPass(pass);
  const before = target.scrollTop;
  target.innerHTML = matches.map(r => `<div class="list-row">
    ${favoriteButton(r)}
    <a href="${detailURL(r.id)}"><div><b>${r.name}</b>${locationLine(r)}</div>
        ${Mountains.cams[r.id] ? `<span class="has-camera" role="img" aria-label="Cameras available" title="Cameras available">${icon('cams')}</span>` : ''}
        <span class="pass-label ${r.pass.toLowerCase()}">${r.pass}</span>${icon('right')}</a></div>`).join('')
    || '<div class="placeholder">No resorts found. Try a different name or filter.</div>';
  target.scrollTop = before;
}

function render() {
  $('#unit-label').textContent = temperatureUnit() + ' / ' + snowUnit();
  $('#units').value = units;
  const directory = route.page === 'resorts';
  const activeNav = directory || (route.id && back === '#resorts') ? 'all-nav' : 'fav-nav';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.id === activeNav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const title = route.id ? places.get(route.id).name : directory ? 'All resorts' :
    { snow: 'Snow forecast', weather: 'Mountain weather', history: 'Snowfall history', cams: 'Mountain cams' }[tab];
  document.title = 'Snowline · ' + title;
  const warnings = storageOK ? '' : '<p class="warning">Browser storage is unavailable. Changes may only last until this page closes.</p>';
  if (directory) {
    const value = $('#directory-input')?.value || '';
    main.innerHTML = `<div class="directory-title"><h1>All resorts</h1><p>${resorts.length} Ikon and Epic locations across the U.S., Japan and Europe. Star a mountain to add it to Favorites.</p>${searchBox('directory-input')}</div>
      ${warnings}<div class="card" id="resort-list"></div>`;
    $('#directory-input').value = value;
    updateList();
  } else if (route.id) {
    main.innerHTML = warnings + detail(route.id);
  } else if (tab === 'cams') {
    main.innerHTML = banner(title) + toolbar() + warnings + MountainView.camFavorites() +
      '<p class="note point">Snapshots can be delayed or pause overnight. Open the resort’s page for its latest view.</p>';
  } else {
    main.innerHTML = banner(title) + toolbar() + warnings + (favorites.length ?
      orderedIds().map(card).join('') + `<p class="note point">${tab === 'history' ? 'History covers completed local days. Season totals start October 1.' :
        'Day 1 includes today at each resort. Select a day for hourly weather. Longer-range forecasts are less certain.'}
        <br>Forecasts and history use Open-Meteo estimates at the listed elevation. Snow totals are in ${units === 'metric' ? 'centimeters' : 'inches'}.</p>` :
      `<div class="card empty"><h2>No favorites yet</h2><p>Add a mountain to see its snow forecast.</p><button class="primary" data-action="search">${icon('plus')}Add resort</button></div>`);
  }
  ForecastView.mount(main);
  scheduleRefresh();
}

function openModal(title, html) {
  modal.innerHTML = `<div class="modal-heading"><h2 id="modal-title">${title}</h2>
    <button class="icon-btn" data-action="close" aria-label="Close">${icon('close')}</button></div>${html}`;
  modal.showModal();
}

function search(initial = { pass: 'All', region: 'All' }) {
  filters.search = initial;
  openModal('Find a resort', `${searchBox('search-input')}<p class="note">Star a mountain to compare it in Favorites.</p>
    <div id="search-list"></div><div class="modal-foot"><a href="#resorts">Browse all resorts</a><button class="primary" data-action="close">Done</button></div>`);
  updateList(true);
  $('#search-input').focus();
}

function showDay(id, date) {
  const w = weather.get(id);
  ForecastView.selectDay(id, date);
  modal.classList.add('weather-dialog');
  openModal(places.get(id).name, ForecastView.panel(id, w));
  ForecastView.mount(modal);
}

modal.addEventListener('close', () => {
  modal.classList.remove('weather-dialog');
  modal.innerHTML = '';
});

function about() {
  openModal('How estimates work', `<div class="about">
    <p>Snowline uses <a href="https://open-meteo.com/en/docs" target="_blank" rel="noopener">Open-Meteo forecasts</a> and
    <a href="https://open-meteo.com/en/docs/historical-forecast-api" target="_blank" rel="noopener">archived weather models</a>. Weather data is licensed under
    <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Snowline converts units, rounds values and sums periods before rounding.</p>
    <h3>One point per mountain</h3>
    <p>For U.S. resorts, the Lightning view uses <a href="https://weather-gov.github.io/api/gridpoints" target="_blank" rel="noopener">National Weather Service forecasts</a> of thunderstorm probability and lightning activity where available. Sunrise and sunset come from Open-Meteo and use the resort’s local time.</p>
    <p>The elevation shown is the forecast target. Weather models can miss local terrain and snow levels. Snow depth estimates refer to snow on the ground and can differ from a resort’s reported base.</p>
    <h3>Resort reports and cameras</h3>
    <p>For favorites with reports, the percentage compares open trails, kilometers of pistes or operating lifts with the reported total. Lifts can be closed overnight. Counts may cover a connected ski area. Select the percentage for the official report.</p>
    <p>For supported favorites, recent snowfall and base depth come from the linked resort report. The time shown is the resort’s update. Select the mountain for 48-hour and 7-day totals where available.</p>
    <p>Reports refresh automatically about every four hours. The circular arrow checks the visible favorites now. Android requests reports from the resorts first. When direct access is unavailable, Snowline checks the latest shared report.</p>
    <p>After eight hours without a successful check or 36 hours without a new snow reading, Snowline falls back to labeled model estimates. Cameras load when you open Cams and may show an earlier image.</p>
    <h3>Dates and totals</h3>
    <p>Day 1 covers the full local day, including hours already past. Days 6–15 are a longer-range outlook. Modeled 24-hour totals end at the latest complete model hour. History uses modeled daily totals through yesterday, starting October 1 for the season.</p>
    <p>Bar heights scale to each mountain’s visible range. Use the numbers to compare resorts. A dash means missing data.</p>
    <h3>Refresh timing</h3>
    <p>Visible forecasts refresh after 30 minutes. Reopening a tab checks for expired data. “Updated” shows the oldest fetch time among the displayed forecasts in this browser’s time zone. A new fetch can return the same model run.</p>
    <p>History is cached through the resort’s local day. Favorites, units and cached data stay in this browser.</p>
    <p>Independent prototype. Resort names are for identification. See the <a href="https://www.ikonpass.com/en/destinations" target="_blank" rel="noopener">Ikon</a> and <a href="https://www.epicpass.com/regions.aspx" target="_blank" rel="noopener">Epic</a> directories for access information.</p>
  </div>`);
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (e.target === modal || e.target.closest('#modal a[href^="#"]')) modal.close();
  if (e.target.closest('#fav-nav') && route.page === 'favorites') {
    tab = 'snow';
    display();
  }
  if (!el) return;
  const { action, id, key, index, range, date } = el.dataset;
  switch (action) {
    case 'close': modal.close(); break;
    case 'about': about(); break;
    case 'search': search(); break;
    case 'cams': openModal(places.get(id).name + ' · Cams', MountainView.camPanel(id)); break;
    case 'pass': {
      const { scope, pass } = el.dataset;
      filters[scope].pass = pass;
      for (const button of el.parentElement.children) button.setAttribute('aria-pressed', String(button === el));
      updateList(scope === 'search');
      if (scope === 'search') $('#search-list').scrollTop = 0;
      break;
    }
    case 'favorite': toggleFavorite(id); break;
    case 'undo': if (!isFavorite(id)) toggleFavorite(id); break;
    case 'tab': tab = key; display(); break;
    case 'period': periods.set(id, Number(index)); render(); break;
    case 'range': ranges.set(id, range); render(); break;
    case 'day': showDay(id, date); break;
    case 'refresh': display(true); break;
    case 'retry-history': loadHistory(id, weather.get(id)); render(); break;
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'search-input') updateList(true);
  if (e.target.id === 'directory-input') updateList();
});
document.addEventListener('change', e => {
  if (e.target.id === 'units') {
    units = e.target.value;
    save('units', units);
    render();
  }
  if (e.target.matches('.region-filter')) {
    const scope = e.target.dataset.scope;
    filters[scope].region = e.target.value;
    updateList(scope === 'search');
    if (scope === 'search') $('#search-list').scrollTop = 0;
  }
  if (e.target.id === 'sort') { sorting = e.target.value; render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === '/' && !modal.open && !e.target.matches('input,select')) { e.preventDefault(); search(); }
});
window.addEventListener('hashchange', navigate);
window.addEventListener('offline', render);
window.addEventListener('online', () => { errors.clear(); display(); });
function checkFreshness() {
  if (!document.hidden && visibleIds().some(id => stale(weather.get(id)) && !pending.has(id))) {
    errors.clear();
    display();
  } else scheduleRefresh();
}
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  if (document.hidden) return;
  const delays = visibleIds().filter(id => !pending.has(id)).map(id =>
    errors.has(id) ? 5 * 60000 : (weather.get(id)?.saved || 0) + lifetime - Date.now());
  if (delays.length) refreshTimer = setTimeout(checkFreshness, Math.max(100, Math.min(...delays)));
}
document.addEventListener('visibilitychange', checkFreshness);
navigate();

if (hostedWebApp) {
  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = './manifest.webmanifest';
  document.head.appendChild(manifest);
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline shell unavailable', error));
  }
}
