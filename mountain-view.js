// Resort reports have a separate lifetime from the half-hour weather refresh.
const MountainView = (() => {
  const { cams, feeds, pages, interval, percentage } = Mountains;
  const cache = new Map();
  const pendingReports = new Set();
  // Older shared snapshots lack snow readings for the new resorts.
  const reportKey = id => feeds[id] ? id : 'shared-v2';

  function snapshot(key) {
    if (!cache.has(key)) cache.set(key, load('operations.' + key, null));
    return cache.get(key);
  }

  function report(id) {
    if (pages[id] && isFavorite(id)) return snapshot(reportKey(id))?.rows?.[id];
  }

  function snowReport(id) {
    return Mountains.snowPages[id] ? Mountains.reportedSnow(report(id)) : null;
  }

  function badge(id, detail = false) {
    const row = report(id);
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
      const reportURL = hostedWebApp ? './reports.json' : 'https://eagle13gy.github.io/open_snowline/reports.json';
      const response = await fetch(feeds[key] || reportURL, {
        // A private host may require its session for reports.json. Never send it to resort feeds.
        cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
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
      refreshReportCards(id => reportKey(id) === key);
    }
  }

  function checkReports(ids) {
    if (!navigator.onLine) return;
    const supported = ids.filter(id => pages[id] && isFavorite(id));
    for (const key of new Set(supported.map(reportKey))) refresh(key);
  }

  function playerFrame(title, url) {
    return `<iframe loading="lazy" title="${title}" src="${url}" referrerpolicy="origin" allowfullscreen></iframe>`;
  }

  function cameraTile(id, view, index) {
    const { name, image, poster, player, link, wide } = view;
    const title = `${places.get(id).name} · ${name}`;
    // Let the browser honor the provider's HTTP cache lifetime. Keep the still
    // available if the live player needs an extra tap or cannot run in a WebView.
    if (poster) return `<div class="camera-tile">
      <button type="button" class="camera-toggle" data-id="${id}" data-view="${index}" aria-expanded="false">
        <span class="camera-image">
          <img loading="lazy" referrerpolicy="no-referrer" src="${poster}" alt="">
          <span role="status">Loading preview…</span>
        </span>
        <span class="camera-caption"><strong>${name}</strong><span>Open player</span></span>
      </button>
    </div>`;
    return `<div class="camera-tile">
      ${image ? `<a class="camera-image ${wide ? 'panorama' : ''}" href="${link || cams[id].url}" target="_blank" rel="noopener noreferrer">
        <img loading="lazy" referrerpolicy="no-referrer" alt="${title}" src="${image}">
        <span hidden>Image unavailable · Visit resort</span>
      </a>` : playerFrame(title, player)}
      <a class="camera-caption" href="${link || cams[id].url}" target="_blank" rel="noopener noreferrer">
        <strong>${name}</strong><span>${image ? 'Snapshot' : 'Camera player'} ${icon('right')}</span>
      </a>
    </div>`;
  }

  function camPanel(id) {
    const { url, views = [] } = cams[id];
    const official = `<a class="camera-link" href="${url}" target="_blank" rel="noopener noreferrer">
      ${icon('cams')} Resort webcams ${icon('right')}</a>`;
    if (!views.length) return official;
    return `<div class="camera-grid">${views.map((view, i) => cameraTile(id, view, i)).join('')}</div>${official}`;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('.camera-toggle');
    if (!button) return;
    const frame = button.parentElement.querySelector('iframe');
    if (frame) {
      frame.remove();
    } else {
      const { id, view } = button.dataset;
      const { name, player } = cams[id].views[view];
      button.insertAdjacentHTML('beforebegin', playerFrame(`${places.get(id).name} · ${name}`, player));
    }
    button.setAttribute('aria-expanded', String(!frame));
    button.querySelector('.camera-caption span').textContent = frame ? 'Open player' : 'Show preview';
  });

  document.addEventListener('load', event => {
    const img = event.target;
    if (img.matches?.('.camera-toggle img')) img.nextElementSibling.hidden = true;
  }, true);

  document.addEventListener('error', event => {
    const img = event.target;
    if (!img.matches?.('.camera-image img')) return;
    img.hidden = true;
    if (img.closest('.camera-toggle')) img.nextElementSibling.textContent = 'Preview unavailable · Try the player';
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
  return { badge, snowReport, checkReports, camPanel, camFavorites };
})();
