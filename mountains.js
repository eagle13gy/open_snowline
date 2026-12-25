// Public resort pages are the source of the camera links and report attribution.
// The Pages build and browser share these IDs. No URLs come from the downloaded report.
const Mountains = (() => {
  const pages = {};
  const cams = {};
  const feeds = {};
  const aspen = {
    aspen: ['AspenMountain', 'aspen-mountain', '5c8193f8ba576', 91, 'Summit Sundeck'],
    snowmass: ['Snowmass', 'snowmass', '5c6d8ba5a8388', 88, 'Elk Camp'],
    highlands: ['AspenHighlands', 'aspen-highlands', '5fb419457d74f', 89, 'Highlands'],
    buttermilk: ['Buttermilk', 'buttermilk', '613a4e47724d8', 87, 'Buttermilk'],
  };
  const panorama = id => `https://backend.roundshot.com/cams/${id}/medium`;
  for (const [id, [, slug, alias, roundshot, name]] of Object.entries(aspen)) {
    const root = 'https://www.aspensnowmass.com/four-mountains/' + slug;
    pages[id] = root + '/snow-and-grooming-report';
    const url = root + '/mountain-cams';
    const stake = { snowmass: 'snow-stake-time-lapse', highlands: 'highlands-snow-stake' }[id] || slug + '-snow-stake';
    const host = id === 'highlands' ? 'g3' : 'g1';
    cams[id] = { url, views: [
      { name: 'Snow stake', image: `https://${host}.ipcamlive.com/player/snapshot.php?alias=${alias}`, link: url + '/' + stake },
      { name, image: panorama(roundshot), wide: true },
    ] };
  }

  // MountainPowder serves these resort feeds with cross-origin access.
  for (const [id, number, page] of [
    ['palisades', 61, 'www.palisadestahoe.com/mountain-information/mountain-report'],
    ['mammoth', 60, 'www.mammothmountain.com/on-the-mountain/mountain-report'],
    ['june', 59, 'www.junemountain.com/mountain-information/mountain-report'],
    ['winter-park', 5, 'www.winterparkresort.com/the-mountain/mountain-report'],
    ['steamboat', 6, 'www.steamboat.com/the-mountain/mountain-report'],
    ['abasin', 93, 'www.arapahoebasin.com/snow-report/'],
    ['stratton', 1, 'www.stratton.com/the-mountain/mountain-report'],
    ['snowshoe', 2, 'www.snowshoemtn.com/mountain-info/mountain-report'],
    ['sugarbush', 70, 'www.sugarbush.com/mountain/conditions'],
    ['solitude', 65, 'www.solitudemountain.com/mountain-and-village/conditions-and-maps'],
    ['deer-valley', 49, 'www.deervalley.com/explore-the-mountain/mountain-report'],
    ['crystal', 80, 'www.crystalmountainresort.com/the-mountain/mountain-report'],
    ['schweitzer', 168, 'www.schweitzer.com/mountain-info/mountain-report'],
  ]) {
    feeds[id] = 'https://www.mtnpowder.com/feed?resortId=' + number;
    pages[id] = 'https://' + page;
  }

  // Some resorts publish trail status and snow totals on separate pages.
  pages.copper = 'https://www.coppercolorado.com/the-mountain/trail-lift-info/winter-trail-report/';
  pages.snowbird = 'https://www.snowbird.com/the-mountain/mountain-report/lift-trail-report/';
  pages.sierra = 'https://sierraattahoe.com/lifts-trails-grooming/';
  pages.brighton = 'https://www.brightonresort.com/conditions';
  const snowPages = {
    copper: 'https://www.coppercolorado.com/the-mountain/conditions-weather/snow-report/',
    snowbird: 'https://www.snowbird.com/the-mountain/mountain-report/current-conditions-weather/',
    sierra: 'https://sierraattahoe.com/weather-snow-report/',
    brighton: pages.brighton,
  };
  for (const id of [...Object.keys(aspen), ...Object.keys(feeds)]) snowPages[id] = pages[id];

  const epic = {
    heavenly: 'skiheavenly', kirkwood: 'kirkwood', northstar: 'northstarcalifornia',
    stevens: 'stevenspass', vail: 'vail', 'beaver-creek': 'beavercreek', breck: 'breckenridge',
    keystone: 'keystoneresort', 'crested-butte': 'skicb', 'park-city': 'parkcitymountain',
    stowe: 'stowe', okemo: 'okemo', 'mount-snow': 'mountsnow', attitash: 'attitash',
    crotched: 'crotchedmtn', wildcat: 'skiwildcat', sunapee: 'mountsunapee', hunter: 'huntermtn',
    afton: 'aftonalps', 'mt-brighton': 'mtbrighton', 'mad-river': 'skimadriver',
    wilmot: 'wilmotmountain', 'alpine-valley': 'alpinevalleyohio', 'snow-creek': 'skisnowcreek',
    'hidden-valley-mo': 'hiddenvalleyski', paoli: 'paolipeaks', 'seven-springs': '7springs',
    laurel: 'laurelmountainski', liberty: 'libertymountainresort', 'hidden-valley-pa': 'hiddenvalleyresort',
    roundtop: 'skiroundtop', whitetail: 'skiwhitetail',
  };
  const terrainFirst = ['heavenly', 'kirkwood', 'northstar', 'vail', 'beaver-creek', 'breck', 'keystone', 'park-city', 'stowe'];
  for (const [id, site] of Object.entries(epic)) {
    const root = `https://www.${site}.com/the-mountain/mountain-conditions/`;
    pages[id] = root + (terrainFirst.includes(id) ? 'terrain-and-lift-status.aspx' : 'lift-and-terrain-status.aspx');
    if (['heavenly', 'northstar', 'kirkwood'].includes(id)) snowPages[id] = root + 'snow-and-weather-report.aspx';
    cams[id] = { url: root + 'mountain-cams.aspx' };
  }

  const hakuba = {
    jiigatake: 'jigatake', kashimayari: 'kashimayari', sanosaka: 'sanosaka', goryu: 'goryu',
    hakuba47: 'hakuba47', happo: 'happo', iwatake: 'iwatake', tsugaike: 'tsugaike',
    norikura: 'norikura', cortina: 'hakuba-cortina',
  };
  const dolomiti = {
    'cortina-d-ampezzo': 'cortina', 'plan-de-corones': 'kronplatz', 'alta-badia': 'alta-badia',
    'groden-seiser-alm': 'val-gardena', 'val-di-fassa-carezza': 'val-di-fassa',
    'arabba-marmolada': 'arabba', '3-zinnen': 'tre-cime', 'val-di-fiemme-and-obereggen': 'val-di-fiemme',
    'san-martino-di-castrozza-and-passo-rolle': 'san-martino', 'gitschberg-jochtal-brixen': 'gitschberg',
    'alpe-lusia-and-san-pellegrino': 'alpe-lusia', civetta: 'civetta',
  };
  const valleys = {
    'Courchevel Valley': 'courchevel', 'Meribel Valley': 'meribel',
    'Les Menuires - Saint-Martin': 'les-menuires', 'Val Thorens - Orelle': 'val-thorens',
  };
  for (const id of Object.values(hakuba)) pages[id] = 'https://www.hakubavalley.com/en/weather_en/#lift';
  for (const id of Object.values(dolomiti)) {
    pages[id] = 'https://www.dolomitisuperski.com/en/live-info/lifts';
    cams[id] = { url: 'https://www.dolomitisuperski.com/en/live-info/webcam' };
  }
  for (const id of Object.values(valleys)) {
    pages[id] = 'https://www.les3vallees.com/en/live/lifts-and-trails-opening';
    cams[id] = { url: 'https://www.les3vallees.com/en/live/webcams' };
  }
  pages['shiga-kogen'] = 'https://www.shigakogen-ski.or.jp/lift/index-en.php';
  pages.grandvalira = 'https://www.grandvalira.com/en/resort/open-slopes';
  pages.solden = 'https://www.soelden.com/en';

  function ozolio(name, id) {
    const endpoint = 'https://relay.ozolio.com/pub.api';
    return { name, poster: `${endpoint}?cmd=poster&oid=${id}`, player: `${endpoint}?cmd=embed&oid=${id}` };
  }
  cams.palisades = { url: 'https://www.palisadestahoe.com/mountain-information/webcams', views: [
    ozolio('Palisades base', 'EMB_ZIGI00000147'),
    ozolio('Siberia', 'EMB_OBCE00000ECB'),
  ] };
  cams.alpine = { url: cams.palisades.url, views: [
    { name: 'Alpine panorama', image: panorama(250), wide: true },
  ] };
  for (const [id, player] of Object.entries({
    attitash: 'attitash4', 'beaver-creek': 'bcsnowstake2', 'crested-butte': 'crestedbuttesnowstake',
    kirkwood: 'kirkwoodsnowstake', 'mount-snow': 'mountsnowsnowstake', northstar: 'northstarsnowstake',
    okemo: 'okemosnowstake', 'park-city': 'parkcitymvsnowstake', stevens: 'stevenspasssnowstake', wildcat: 'wildcat3',
  })) {
    cams[id].views = [{ name: 'Snow stake', player: 'https://player.brownrice.com/embed/' + player }];
  }
  cams.vail.views = [
    { name: 'Summit snow stake', player: 'https://player.brownrice.com/embed/vailsnowsummit' },
    { name: 'The Back Bowls', player: 'https://player.brownrice.com/embed/vailch21' },
  ];
  cams.mammoth = { url: 'https://www.mammothmountain.com/on-the-mountain/mammoth-webcam' };
  cams['winter-park'] = { url: 'https://www.winterparkresort.com/the-mountain/mountain-cams' };
  cams['deer-valley'] = { url: 'https://www.deervalley.com/explore-the-mountain/webcams' };
  cams.june = { url: 'https://www.junemountain.com/mountain-information/live-cams' };
  cams.sugarbush = { url: 'https://www.sugarbush.com/mountain/webcams' };
  cams.solitude = { url: 'https://www.solitudemountain.com/mountain-and-village/webcams' };
  cams.snowbird = { url: 'https://www.snowbird.com/the-mountain/webcams/view-all-webcams/' };
  cams.schweitzer = { url: 'https://www.schweitzer.com/mountain-info/webcam' };
  cams.zermatt = { url: 'https://zermatt.swiss/en/info/webcams' };
  cams.ischgl = { url: 'https://www.ischgl.com/en/plan-your-trip/webcams' };
  cams.niseko = { url: 'https://www.niseko.ne.jp/en/livecamera/' };
  cams.rusutsu = { url: 'https://rusutsu.com/en/live-mountain-cams/', views: [
    { name: 'Mt. Isola snow stake', image: 'https://kamori.co.jp/rusutsu-sys/camera/steamB.jpg' },
  ] };
  cams.grandvalira = { url: 'https://www.grandvalira.com/en/resort/live-webcams' };
  cams.solden = { url: 'https://www.soelden.com/en/live-information/livecams' };
  cams.kitzbuhel = { url: 'https://www.kitzski.at/en/current-info/webcams.html' };
  for (const id of ['andermatt', 'sedrun', 'disentis']) {
    cams[id] = { url: 'https://www.andermatt-sedrun-disentis.ch/en/stories/webcams' };
  }
  for (const id of ['st-anton', 'lech', 'warth']) {
    cams[id] = { url: 'https://www.skiarlberg.at/en/live-info/webcams' };
  }

  const interval = 4 * 3600000;
  const fresh = (time, now, limit) => Number.isFinite(time) && time <= now + 300000 && now - time < limit;
  function percentage(row, now = Date.now()) {
    if (!row || !['trails', 'lifts', 'piste km'].includes(row.kind) ||
        !fresh(row.checked, now, interval * 2) ||
        !Number.isInteger(row.open) || !Number.isInteger(row.total) ||
        row.total <= 0 || row.open < 0 || row.open > row.total) return null;
    return Math.round(100 * row.open / row.total);
  }

  // Normalize resort readings in inches to the same centimeters as forecasts.
  function snowReading(station, reportedAt, inches) {
    function cm(value) {
      if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim())) value = Number(value);
      return Number.isFinite(value) && value >= 0 && value <= 1000 ? value * 2.54 : null;
    }
    if (!Number.isFinite(reportedAt)) return null;
    const last24 = cm(inches.last24);
    const base = cm(inches.base);
    if (last24 === null || base === null) return null;
    return { station, reportedAt, last24, base, last48: cm(inches.last48),
      last72: cm(inches.last72), last7: cm(inches.last7) };
  }

  function reportedSnow(row, now = Date.now()) {
    const snow = row?.snow;
    // The feed is checked throughout the day, but snow stakes are often read once each morning.
    if (!snow || !fresh(row.snowChecked ?? row.checked, now, interval * 2) || !fresh(snow.reportedAt, now, 36 * 3600000) ||
        !['resort', 'mid', 'base'].includes(snow.station)) return null;
    const valid = value => Number.isFinite(value) && value >= 0 && value <= 2540;
    if (!valid(snow.last24) || !valid(snow.base) ||
        [snow.last48, snow.last72, snow.last7].some(v => v != null && !valid(v))) return null;
    return snow;
  }

  // A scheduled snapshot can arrive after a newer manual refresh. Keep the two
  // check times separate so a trail update never extends an old snow reading.
  function mergeReport(previous, incoming, now = Date.now()) {
    const result = {};
    for (const row of [previous, incoming]) {
      if (percentage(row, now) !== null && (!result.checked || row.checked >= result.checked)) {
        const { kind, open, total, checked } = row;
        Object.assign(result, { kind, open, total, checked });
      }
      const snow = reportedSnow(row, now);
      if (!snow) continue;
      const checked = row.snowChecked ?? row.checked;
      if (!result.snow || snow.reportedAt > result.snow.reportedAt ||
          (snow.reportedAt === result.snow.reportedAt && checked >= result.snowChecked)) {
        result.snow = snow;
        result.snowChecked = checked;
      }
    }
    return result;
  }

  function mountainReport(data) {
    const report = data.SnowReport;
    const row = { kind: 'trails', open: report?.TotalOpenTrails, total: report?.TotalTrails,
      checked: Date.parse(data.LastUpdate) };
    function reading(station, area) {
      return area && snowReading(station, Date.parse(report.LastUpdate), {
        last24: area.Last24HoursIn, last48: area.Last48HoursIn, last72: area.Last72HoursIn,
        last7: area.Last7DaysIn, base: area.BaseIn,
      });
    }
    // Some resorts only populate the base station. Never combine two different stakes.
    const mid = reading('mid', report?.MidMountainArea);
    const base = reading('base', report?.BaseArea);
    const snow = mid?.base ? mid : base || mid;
    if (snow) row.snow = snow;
    return row;
  }
  return { pages, snowPages, cams, feeds, epic, aspen, hakuba, dolomiti, valleys, percentage, mountainReport,
    snowReading, reportedSnow, mergeReport, interval };
})();
if (typeof module !== 'undefined') module.exports = Mountains;
