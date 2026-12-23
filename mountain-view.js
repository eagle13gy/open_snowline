// Resort reports have a separate lifetime from the half-hour weather refresh.
const MountainView = (() => {
  const { cams, feeds, pages, interval, percentage } = Mountains;
  const cache = new Map();
  const pendingReports = new Set();
  const reportKey = id => feeds[id] ? id : 'shared';
  const reportURL = location.protocol === 'file:' || window.Capacitor?.isNativePlatform?.()
    ? 'https://eagle13gy.github.io/open_snowline/reports.json' : './reports.json';

  function snapshot(key) {
    if (!cache.has(key)) cache.set(key, load('operations.' + key, null));
    return cache.get(key);
  }

  function badge(id, detail = false) {
    if (!pages[id] || !isFavorite(id)) return '';
    const row = snapshot(reportKey(id))?.rows?.[id];
    const value = percentage(row);
    if (value === null) return '';
    const time = new Date(row.checked).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    });
    const checked = (feeds[id] ? 'Updated ' : 'Checked ') + time;
    const area = id === 'palisades' ? 'Palisades + Alpine · ' : '';
    const label = `${value}% of ${row.kind} open`;
    return `<a class="open-report ${value ? '' : 'none-open'}" href="${pages[id]}" target="_blank" rel="noopener noreferrer"
        title="${area}${row.open}/${row.total} ${row.kind} · ${checked} · Resort report">
      <span class="open-ring" style="--open:${value}%"></span>${label}
      <span>${row.open}/${row.total}</span>
    </a>${detail ? `<span class="report-time">${area}${checked}</span>` : ''}`;
  }

  async function refresh(key) {
    const old = snapshot(key);
    if (pendingReports.has(key) || Date.now() < old?.nextCheck) return;
    pendingReports.add(key);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(feeds[key] || reportURL, {
        cache: 'no-store', credentials: 'omit', signal: controller.signal,
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const data = await response.json();
      const rows = feeds[key] ? { [key]: Mountains.mountainReport(data) } : data;
      if (!rows || typeof rows !== 'object') throw Error('Invalid resort report');
      const saved = { rows, nextCheck: Date.now() + interval };
      cache.set(key, saved);
      save('operations.' + key, saved);
    } catch {
      // Even a failed request should not repeat on every weather refresh.
      cache.set(key, { rows: old?.rows, nextCheck: Date.now() + 30 * 60000 });
    } finally {
      clearTimeout(timer);
      pendingReports.delete(key);
      // Do not reset chart scroll, open dialogs or camera players on receipt.
      for (const el of document.querySelectorAll('[data-report]')) {
        const id = el.dataset.report;
        if (reportKey(id) === key) el.innerHTML = badge(id, !!route.id);
      }
    }
  }

  function checkReports(ids) {
    if (!navigator.onLine) return;
    const supported = ids.filter(id => pages[id] && isFavorite(id));
    for (const key of new Set(supported.map(reportKey))) refresh(key);
  }

  function camPanel(id) {
    const { url, views = [] } = cams[id];
    const official = `<a class="camera-link" href="${url}" target="_blank" rel="noopener noreferrer">
      ${icon('cams')} Resort webcams ${icon('right')}</a>`;
    if (!views.length) return official;
    return `<div class="camera-grid">${views.map(({ name, image, player, link, wide }) => `
      <div class="camera-tile">
        ${image ? `<a class="camera-image ${wide ? 'panorama' : ''}" href="${link || url}" target="_blank" rel="noopener noreferrer">
          <img loading="lazy" referrerpolicy="no-referrer" alt="${places.get(id).name} · ${name}" src="${image}">
          <span hidden>Image unavailable · Visit resort</span>
        </a>` : `<iframe loading="lazy" title="${places.get(id).name} · ${name}" src="${player}"
          referrerpolicy="origin" allowfullscreen></iframe>`}
        <a class="camera-caption" href="${link || url}" target="_blank" rel="noopener noreferrer">
          <strong>${name}</strong><span>${image ? 'Snapshot' : 'Camera player'} ${icon('right')}</span>
        </a>
      </div>`).join('')}</div>${official}`;
  }

  document.addEventListener('error', event => {
    const img = event.target;
    if (!img.matches?.('.camera-image img')) return;
    img.hidden = true;
    img.nextElementSibling.hidden = false;
  }, true);

  function camFavorites() {
    const ids = favorites.filter(id => cams[id]);
    if (!ids.length) return `<div class="card empty"><h2>No cameras in Favorites</h2>
      <p>Star a resort marked with a camera to see it here.</p>
      <button class="primary" data-action="search">${icon('plus')}Add resort</button></div>`;
    return ids.map(id => `<article class="card cam-card" data-resort="${id}">
      <div class="card-heading">${favoriteButton(places.get(id))}
        <div class="place"><h2><a href="${detailURL(id)}">${places.get(id).name}</a></h2>
          ${locationLine(places.get(id))}</div>
      </div>${camPanel(id)}</article>`).join('');
  }
  return { badge, checkReports, camPanel, camFavorites };
})();
