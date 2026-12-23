// Shared by the Weather tab, resort pages and the day dialog.
const ForecastView = (() => {
  const selections = new Map();
  const stormCache = new Map();
  const requesting = new Set();
  const failed = new Set();
  const fields = [
    ['temp', 'Temp'], ['feels', 'Feels like'], ['precip', 'Precip'],
    ['wind', 'Wind'], ['cloud', 'Cloud'], ['humidity', 'Humidity'], ['storm', 'Lightning'],
  ];
  const real = Number.isFinite;
  const unit = () => units === 'metric' ? 'km/h' : 'mph';
  const speed = value => real(value) ? Math.round(value / (units === 'metric' ? 1 : 1.609344)) : null;
  const percent = value => real(value) ? Math.round(value) + '%' : '—';
  const label = n => (n % 12 || 12) + (n < 12 ? 'a' : 'p');
  const pick = id => {
    if (!selections.has(id)) selections.set(id, { field: 'wind' });
    return selections.get(id);
  };
  const selectDay = (id, date) => { pick(id).date = date; };

  function stormKey(id) { return 'thunder.' + cacheKey(id); }
  function readStorms(id) {
    if (!stormCache.has(id)) stormCache.set(id, load(stormKey(id), null));
    return stormCache.get(id);
  }

  function clearStorms(ids) {
    for (const id of ids) {
      failed.delete(id);
      const snapshot = readStorms(id);
      if (snapshot) snapshot.expired = true;
    }
  }

  async function ensureStorms(id) {
    if (requesting.has(id)) return;
    const old = readStorms(id);
    if (failed.has(id) || (old && !old.expired && Date.now() - old.saved < lifetime)) return;
    requesting.add(id);
    try {
      const data = await Snow.storms(places.get(id));
      data.saved = Date.now();
      stormCache.set(id, data);
      save(stormKey(id), data);
    } catch (error) {
      console.warn('Thunderstorm forecast unavailable', error);
      failed.add(id);
    } finally {
      requesting.delete(id);
      if (pick(id).field === 'storm') {
        document.querySelectorAll(`.wx[data-id="${id}"]`).forEach(el => repaint(el, id));
      }
    }
  }

  function strip(id, w, d) {
    const index = w.forecast.indexOf(d);
    return `<div class="wx-header">
      <h3>Daily forecast</h3>
      <div><span>${dateText(d.date, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        <button data-wx-day="${index - 1}" aria-label="Previous day" ${index ? '' : 'disabled'}>${icon('left')}</button>
        <button data-wx-day="${index + 1}" aria-label="Next day" ${index < w.forecast.length - 1 ? '' : 'disabled'}>${icon('right')}</button>
      </div>
    </div>
    <div class="wx-days" role="group" aria-label="Select forecast day">${w.forecast.map((day, i) => {
      const wx = conditions(day.code);
      return `<button data-wx-day="${i}" aria-pressed="${day === d}" title="${dateText(day.date)} · ${wx.label} · Snow ${snow(day.snow)}">
        <span>${day.date === w.today ? 'Today' : dateText(day.date, { weekday:'short' }) + ' ' + Number(day.date.slice(-2))}</span>
        ${wx.svg}<span class="wx-temps"><b>${temp(day.max)}</b> ${temp(day.min)}</span>
        <span class="wx-snow">${icon('snow')}${snow(day.snow)}</span>
      </button>`;
    }).join('')}</div>`;
  }

  function controls(field, id) {
    const available = places.get(id).region === 'U.S.' ? fields : fields.filter(([key]) => key !== 'storm');
    return `<div class="wx-tools" role="group" aria-label="Hourly weather metric">${available.map(([key, name]) => {
      const suffix = key === 'storm' ? '' : key === 'wind' ? unit() :
        ['temp', 'feels'].includes(key) ? temperatureUnit() : '%';
      return `<button data-wx-field="${key}" aria-pressed="${key === field}">${icon(key)}<span>${name} ${suffix}</span></button>`;
    }).join('')}</div>`;
  }

  function sky(w, d) {
    const event = time => real(time) && time > 0 ? clock(time * 1000, w.zone) : '—';
    const moon = Snow.moon(d.phase);
    return `<div class="wx-sky">
      <div>${icon('sun')}<span>Sunrise<b>${event(d.sunrise)}</b></span><span>Sunset<b>${event(d.sunset)}</b></span></div>
      <div>${icon('moon')}<span>Moonrise<b>${event(d.moonrise)}</b></span><span>Moonset<b>${event(d.moonset)}</b></span>
      <span>${moon?.name || 'Moon phase'}<b>${moon ? moon.illumination + '% illuminated' : '—'}</b></span></div>
    </div>`;
  }

  function table(w, d, hours) {
    return `<details class="wx-details"><summary>Hourly details</summary>
      <div class="wx-table"><table><thead><tr><th>Time</th><th>Weather</th><th>Temp</th><th>Feels like</th><th>Snow</th><th>Precip</th><th>Wind</th><th>Gusts</th><th>Cloud</th><th>Humidity</th></tr></thead>
        <tbody>${hours.map(h => {
          const daylight = h.time >= d.sunrise && h.time < d.sunset;
          const wx = conditions(h.code, daylight);
          return `<tr><th>${clock(h.time * 1000, w.zone)}</th><td>${wx.svg} ${wx.label}</td>
            <td>${temp(h.temp, true)}</td><td>${temp(h.feels, true)}</td><td>${snow(h.snow)}</td>
            <td>${percent(h.precip)}</td><td>${Snow.compass(h.direction)} ${wind(h.wind)}</td>
            <td>${wind(h.gust)}</td><td>${percent(h.cloud)}</td><td>${percent(h.humidity)}</td></tr>`;
        }).join('')}</tbody>
      </table></div>
      <p class="note">Each row starts at the listed local time. Snow, precipitation chance and peak gusts cover the following hour.</p>
    </details>`;
  }

  function lightning(id, hours) {
    const data = readStorms(id);
    const retry = '<button data-wx-retry>Retry</button>';
    const unavailable = failed.has(id);
    if (!data) return { message: unavailable ? `National Weather Service data unavailable. ${retry}` : 'Loading National Weather Service forecast…' };
    const at = (rows, t) => rows.find(r => t >= r.start && t < r.end)?.value;
    const values = hours.map(h => at(data.probability, h.time));
    const activity = hours.map(h => at(data.activity, h.time));
    const staleText = unavailable ? `Refresh failed. Showing saved data. ${retry} ` : '';
    const source = 'National Weather Service';
    if (!values.some(real) && !activity.some(real)) {
      const last = Math.max(...data.probability.concat(data.activity).map(row => row.end));
      const until = real(last) ? ' Coverage ends ' + dateText(Snow.localDay(last - 1, weather.get(id).zone)) + '.' : '';
      return { message: `${staleText}No ${source} thunder forecast for this day.${until}` };
    }
    const hasProb = values.some(real);
    return {
      values: hasProb ? values : activity,
      max: hasProb ? 100 : 6,
      title: hasProb ? 'Thunderstorm probability' : 'Lightning activity level (1–6)',
      unit: hasProb ? '%' : '',
      note: `${staleText}${source} forecast for the local grid. Dashes mark hours without coverage. Values do not represent detected strikes.`,
      extra: hasProb ? activity : [],
    };
  }

  function chart(id, w, hours, field) {
    const isWind = field === 'wind';
    const isTemp = field === 'temp' || field === 'feels';
    const thunder = field === 'storm' ? lightning(id, hours) : null;
    if (thunder?.message) return `<p class="wx-empty" role="status">${thunder.message}</p>`;
    const values = thunder?.values || hours.map(h => {
      if (!real(h[field])) return null;
      if (isWind) return speed(h.wind);
      if (isTemp) return temperatureValue(h[field]);
      return Math.round(h[field]);
    });
    if (!values.some(real) && !(isWind && hours.some(h => real(h.gust)))) {
      return '<p class="wx-empty">No hourly values available for this day.</p>';
    }
    const numeric = values.filter(real);
    const ceiling = isWind ? Math.max(1, ...numeric, ...hours.map(h => speed(h.gust) || 0))
      : isTemp ? Math.max(...numeric) : thunder?.max || 100;
    const floor = isTemp ? Math.min(...numeric) - 4 : 0;
    const height = value => real(value) && value > floor ? Math.max(2, (value - floor) * 100 / (ceiling - floor)) : 0;
    const suffix = thunder?.unit ?? (isTemp ? '°' : isWind ? '' : '%');
    const metricName = thunder?.title || fields.find(([key]) => key === field)[1];
    const columns = hours.map((h, i) => {
      const early = h.time + 3600 <= w.current.time;
      const now = !early && h.time <= w.current.time;
      const v = values[i];
      const g = isWind ? speed(h.gust) : null;
      const high = Math.max(height(v), height(g));
      const valueText = real(v) ? v + suffix : '—';
      const dir = Snow.compass(h.direction);
      const text = isWind ? `<small>${dir}</small><b>${valueText}</b><small>G${g ?? '—'}</small>` :
        `<b>${valueText}</b>${real(thunder?.extra?.[i]) ? `<small>LAL ${thunder.extra[i]}</small>` : ''}`;
      const tip = isWind ? `${dir} ${wind(h.wind)} · Gusts ${wind(h.gust)}` : `${metricName} ${valueText}`;
      return `<div class="wx-slot ${early ? 'elapsed' : ''} ${now ? 'current' : ''}" title="${clock(h.time * 1000, w.zone)} · ${tip}">
        <div class="wx-bars">
          <span class="wx-number" style="bottom:${high}%">${text}</span>
          ${height(g) ? `<i class="wx-gust" style="height:${height(g)}%"></i>` : ''}
          ${height(v) ? `<i class="wx-value" style="height:${height(v)}%"></i>` : ''}
        </div><span class="wx-hour">${label(h.hourLocal)}</span>
      </div>`;
    }).join('');
    const tz = new Intl.DateTimeFormat('en-US', { timeZone: w.zone, timeZoneName: 'short' })
      .formatToParts(hours[0].time * 1000).find(p => p.type === 'timeZoneName').value;
    return `<div class="wx-graph field-${field}">
      <div class="wx-plot" tabindex="0" role="region" aria-label="${metricName} by hour, ${tz}">
        <div class="wx-track" style="--hours:${hours.length}">${columns}</div>
      </div>
      <div class="wx-footer"><div class="wx-legend">
        ${isWind ? `<span><i></i>Sustained</span><span><i class="red"></i>Gusts (G)</span><span class="wind-origin">Direction from · ${unit()}</span>` :
          `<span><i></i>${metricName}${isTemp ? ' ' + temperatureUnit() : ''}</span>`}
        ${hours.some(h => h.time + 3600 <= w.current.time) ? '<span><i class="outline"></i>Earlier</span>' : ''}
      </div><span class="wx-timezone">Resort time · ${tz}</span></div>
      ${thunder ? `<p class="note">${thunder.note}</p>` : ''}
    </div>`;
  }

  function panel(id, w) {
    if (!w.series) return '<p class="note">Refresh this saved forecast to load detailed weather.</p>';
    const ui = pick(id);
    const d = w.forecast.find(day => day.date === ui.date) || w.forecast[0];
    const hours = Snow.hoursForDay(w, d.date);
    return `<section class="wx" data-id="${id}" aria-label="Daily forecast for ${places.get(id).name}">
      ${strip(id, w, d)}${controls(ui.field, id)}
      ${chart(id, w, hours, ui.field)}
      ${sky(w, d)}${table(w, d, hours)}
    </section>`;
  }

  function reveal(container, selector, center = false) {
    const child = container?.querySelector(selector);
    if (!child) return;
    const offset = child.getBoundingClientRect().left - container.getBoundingClientRect().left;
    if (center || offset < -1 || offset + child.offsetWidth > container.clientWidth + 1) {
      container.scrollLeft += offset - (container.clientWidth - child.offsetWidth) / 2;
    }
  }

  function setup(el) {
    const id = el.dataset.id;
    reveal(el.querySelector('.wx-days'), '[aria-pressed=true]');
    reveal(el.querySelector('.wx-plot'), '.current', true);
    if (pick(id).field === 'storm') ensureStorms(id);
  }

  function repaint(el, id, focusButton) {
    const keyboard = focusButton?.matches(':focus-visible');
    const node = document.createElement('template');
    node.innerHTML = panel(id, weather.get(id));
    const next = node.content.firstElementChild;
    const left = el.querySelector('.wx-days').scrollLeft;
    const scroll = el.querySelector('.wx-plot')?.scrollLeft;
    const opened = el.querySelector('details').open;
    el.replaceWith(next);
    next.querySelector('.wx-days').scrollLeft = left;
    next.querySelector('details').open = opened;
    setup(next);
    const plot = next.querySelector('.wx-plot');
    if (focusButton?.hasAttribute('data-wx-field') && plot && scroll != null) plot.scrollLeft = scroll;
    if (keyboard) {
      const key = focusButton.hasAttribute('data-wx-day') ? 'day' : 'field';
      next.querySelector(`[data-wx-${key}][aria-pressed=true]`)?.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', event => {
    const btn = event.target.closest('.wx button');
    if (!btn) return;
    const el = btn.closest('.wx');
    const id = el.dataset.id;
    if (btn.hasAttribute('data-wx-day')) selectDay(id, weather.get(id).forecast[Number(btn.dataset.wxDay)].date);
    if (btn.dataset.wxField) pick(id).field = btn.dataset.wxField;
    if (btn.hasAttribute('data-wx-retry')) failed.delete(id);
    repaint(el, id, btn);
  });

  function updateDialog(root, ids) {
    const el = root.querySelector('.wx');
    if (el && ids.includes(el.dataset.id)) repaint(el, el.dataset.id);
  }

  return { panel, mount: root => root.querySelectorAll('.wx').forEach(setup), selectDay, clearStorms, updateDialog };
})();
