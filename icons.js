const glyphs = {
  cams: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  temp: '<path d="M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0ZM12 9v9"/><circle cx="12" cy="17.8" r="1.2"/>',
  feels: '<path d="M5 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0ZM8 9v9M15 5h5m-5 4h7m-7 4h4"/>',
  precip: '<path d="M5 15a4.5 4.5 0 0 1 1-9 6.3 6.3 0 0 1 12 2 3.7 3.7 0 0 1 1 7M9 15l-2 4m6-2-2 4m6-6-2 4"/>',
  cloud: '<path d="M6.5 18a5 5 0 1 1-.4-10 6.5 6.5 0 0 1 12.6 2A4 4 0 0 1 18 18Z"/>',
  humidity: '<path d="M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12Z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
  storm: '<path d="M13 2 4 14h7l-1 8 10-13h-8l1-7Z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.3 2.3M18 18l2 2M4 20l2.3-2.3M18 6l2-2"/>',
  moon: '<path d="M11 2a10 10 0 1 0 11 12A10 10 0 0 1 11 2Z"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  star: '<path d="m12 2.4 3 6.2 6.9 1-5 4.8 1.2 6.9L12 18l-6.1 3.3 1.2-6.9-5-4.8 6.9-1z"/>',
  mountain: '<path d="m2 19 7.5-14 5.2 9.7 2.9-6L23 19z"/><path d="m6.8 10 2.4 1.5 2.5-2"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 12h18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  refresh: '<path d="M20 9A8.3 8.3 0 1 0 20 15M20 4v5h-5"/>',
  snow: '<path d="M12 2v20m-3-18 3 3 3-3M9 20l3-3 3 3M3.34 7l17.32 10M3.6 10.6l4-1.1-1.1-4m11 13L16.4 14.5l4-1.1M3.34 17 20.66 7M6.5 18.5l1.1-4-4-1.1m16.8-2.8-4-1.1 1.1-4"/>',
  weather: '<path d="M7.5 12A4.3 4.3 0 1 1 14 7.4M9.5 1v1.4M1 9h1.6M3.4 3l1.1 1.1M16 3l-1 1"/><path d="M9 20a4 4 0 1 1 .1-8 5.5 5.5 0 0 1 10.4 1A3.6 3.6 0 0 1 19 20z"/>',
  history: '<path d="M3 11a9 9 0 1 1 1.2 6m-1.4-11v5h5M12 7.5V13l3 2"/>',
  arrows: '<path d="M7 20V4L3 8m14-4v16l4-4"/>',
  wind: '<path d="M3 8h8a3 3 0 1 0-3-3m-6 7h17a2.5 2.5 0 1 0-2.5-2.5M4 16h9a2.8 2.8 0 1 1-2.8 2.8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
};

function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;
}

function conditions(code, day = true) {
  if (!Number.isFinite(code)) return { label: 'Unavailable', svg: '' };
  let type = 'snow', label = 'Snow';
  if (code <= 1) { type = 'clear'; label = code ? 'Mainly clear' : day ? 'Sunny' : 'Clear'; }
  else if (code === 2) { type = 'partly'; label = 'Partly cloudy'; }
  else if (code === 3) { type = 'cloud'; label = 'Overcast'; }
  else if (code <= 48) { type = 'fog'; label = 'Fog'; }
  else if (code <= 67 || (code >= 80 && code <= 82)) {
    type = 'rain';
    label = code <= 55 ? 'Drizzle' : code <= 57 ? 'Freezing drizzle' : code === 66 || code === 67 ? 'Freezing rain' : 'Rain';
  } else if (code >= 95) { type = 'storm'; label = 'Thunderstorm'; }
  else if (code === 75 || code === 86) label = 'Heavy snow';
  else if (code === 71) label = 'Light snow';
  else if (code === 85) label = 'Snow showers';
  const sun = '<circle cx="20" cy="20" r="10" fill="#ffbf32"/><path stroke="#f9ac15" stroke-width="2.6" d="M20 3v4m0 26v4M3 20h4m26 0h4M8 8l3 3m18 18 3 3M8 32l3-3m18-18 3-3"/>';
  const moon = '<path d="M21 4a16 16 0 1 0 15 21A15 15 0 0 1 21 4" fill="#7d91cf"/>';
  const cloud = '<path d="M9 27a7 7 0 0 1 .1-14A11 11 0 0 1 30 12a7.6 7.6 0 1 1 1 15Z" fill="#96aec9"/><path d="M9 26a7 7 0 0 1 0-14 11 11 0 0 1 21-1 7.7 7.7 0 0 1 6 12C28 25 18 20 9 26Z" fill="#c5d6e7"/><path d="M8 23a6 6 0 1 1 3-10c2-8 16-9 18 2-10-2-11 9-21 8Z" fill="#e6eff8"/>';
  let body = '';
  if (type === 'clear') body = day ? sun : moon;
  else if (type === 'partly') body = `<g transform="translate(0 -1) scale(.85)">${day ? sun : moon}</g><g transform="translate(6 12) scale(.87)">${cloud}</g>`;
  else {
    body = `<g transform="translate(0 ${type === 'cloud' ? 5 : 0})">${cloud}</g>`;
    if (type === 'rain') body += '<path stroke="#258bee" stroke-width="3" d="m12 31-2 5m11-5-2 5m11-5-2 5"/>';
    if (type === 'snow') body += [10,20,30].map(x => `<path transform="translate(${x} ${x === 20 ? 35 : 32})" stroke="#258bee" stroke-width="1.7" d="M0-3v6m-2.6-4.5 5.2 3m-5.2 0 5.2-3"/>`).join('');
    if (type === 'fog') body += '<path stroke="#819bb3" stroke-width="2" d="M6 31h25M10 36h25"/>';
    if (type === 'storm') body += '<path fill="#ffb300" d="M19 22h9l-6 7h5L15 40l3-9h-5Z"/>';
  }
  return { label, svg: `<svg viewBox="0 0 40 40" stroke-linecap="round" class="condition" role="img" aria-label="${label}">${body}</svg>` };
}
