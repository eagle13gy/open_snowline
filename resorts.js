// Representative ski terrain points. Heights in feet are forecast targets,
// not base stations, summit surveys, or snow-stake locations.
const ikonResorts = [
  // Sierra Nevada and Southern California
  ['palisades', 'Palisades Tahoe', 'California', 39.192, -120.270, 8200, 'Olympic Valley Squaw Valley'],
  ['alpine', 'Alpine Meadows', 'California', 39.153, -120.246, 8000, 'Palisades Tahoe'],
  ['mammoth', 'Mammoth Mountain', 'California', 37.637, -119.027, 9700, 'Mammoth Lakes'],
  ['june', 'June Mountain', 'California', 37.756, -119.088, 9250],
  ['sierra', 'Sierra-at-Tahoe', 'California', 38.792, -120.079, 8000],
  ['bear', 'Bear Mountain', 'California', 34.220, -116.861, 8000, 'Big Bear'],
  ['snow-summit', 'Snow Summit', 'California', 34.228, -116.891, 7700, 'Big Bear'],
  ['snow-valley', 'Snow Valley', 'California', 34.217, -117.036, 7400, 'Big Bear'],
  // Colorado
  ['aspen', 'Aspen Mountain', 'Colorado', 39.158, -106.820, 10750, 'Ajax Aspen Snowmass'],
  ['snowmass', 'Snowmass', 'Colorado', 39.178, -106.959, 10750, 'Aspen Snowmass'],
  ['highlands', 'Aspen Highlands', 'Colorado', 39.150, -106.869, 10900, 'Aspen Snowmass'],
  ['buttermilk', 'Buttermilk', 'Colorado', 39.193, -106.878, 9000, 'Aspen Snowmass'],
  ['abasin', 'Arapahoe Basin', 'Colorado', 39.635, -105.866, 11700, 'A-Basin'],
  ['copper', 'Copper Mountain', 'Colorado', 39.486, -106.156, 11000],
  ['eldora', 'Eldora', 'Colorado', 39.935, -105.592, 10000],
  ['steamboat', 'Steamboat', 'Colorado', 40.454, -106.761, 9200],
  ['winter-park', 'Winter Park', 'Colorado', 39.875, -105.779, 10800, 'Mary Jane'],
  // Utah and the Rockies
  ['alta', 'Alta Ski Area', 'Utah', 40.580, -111.631, 9600],
  ['brighton', 'Brighton', 'Utah', 40.591, -111.579, 9600],
  ['deer-valley', 'Deer Valley', 'Utah', 40.623, -111.490, 8750, 'Park City'],
  ['snowbasin', 'Snowbasin', 'Utah', 41.210, -111.875, 8000],
  ['snowbird', 'Snowbird', 'Utah', 40.568, -111.655, 9700],
  ['solitude', 'Solitude', 'Utah', 40.611, -111.593, 9200],
  ['big-sky', 'Big Sky', 'Montana', 45.282, -111.429, 9300],
  ['jackson', 'Jackson Hole', 'Wyoming', 43.598, -110.855, 8700, 'Teton Village'],
  ['taos', 'Taos Ski Valley', 'New Mexico', 36.588, -105.452, 10800],
  ['sun-valley', 'Sun Valley', 'Idaho', 43.668, -114.396, 8100, 'Bald Mountain'],
  ['schweitzer', 'Schweitzer', 'Idaho', 48.371, -116.630, 5600],
  // Pacific Northwest and Alaska
  ['bachelor', 'Mt. Bachelor', 'Oregon', 43.986, -121.687, 7500],
  ['crystal', 'Crystal Mountain', 'Washington', 46.931, -121.485, 5900],
  ['snoqualmie', 'The Summit at Snoqualmie', 'Washington', 47.417, -121.415, 3500],
  ['alyeska', 'Alyeska', 'Alaska', 60.965, -149.067, 2000, 'Girdwood'],
  // Midwest and East
  ['blue', 'Blue Mountain', 'Pennsylvania', 40.811, -75.513, 1200],
  ['boyne', 'Boyne Mountain', 'Michigan', 45.160, -84.930, 1000],
  ['camelback', 'Camelback', 'Pennsylvania', 41.049, -75.355, 1800],
  ['granite', 'Granite Peak', 'Wisconsin', 44.923, -89.687, 1600],
  ['killington', 'Killington', 'Vermont', 43.611, -72.812, 3300],
  ['pico', 'Pico Mountain', 'Vermont', 43.650, -72.841, 3000, 'Killington'],
  ['loon', 'Loon Mountain', 'New Hampshire', 44.029, -71.621, 2200],
  ['lutsen', 'Lutsen Mountains', 'Minnesota', 47.659, -90.713, 1300],
  ['snowriver', 'Snowriver', 'Michigan', 46.502, -89.974, 1500, 'Indianhead'],
  ['snowshoe', 'Snowshoe', 'West Virginia', 38.411, -79.997, 4500],
  ['stratton', 'Stratton', 'Vermont', 43.100, -72.911, 3100],
  ['sugarbush', 'Sugarbush', 'Vermont', 44.134, -72.923, 3000],
  ['sugarloaf', 'Sugarloaf', 'Maine', 45.039, -70.313, 3150],
  ['sunday-river', 'Sunday River', 'Maine', 44.469, -70.877, 2100],
  ['the-highlands', 'The Highlands', 'Michigan', 45.469, -84.929, 1100, 'Boyne'],
];

const epicResorts = [
  // Tahoe, Pacific Northwest, and the Rockies
  ['heavenly', 'Heavenly', 'California / Nevada', 38.936, -119.914, 9000, 'South Lake Tahoe Stateline'],
  ['kirkwood', 'Kirkwood', 'California', 38.672, -120.072, 8800, 'Lake Tahoe'],
  ['northstar', 'Northstar California', 'California', 39.251, -120.132, 7600, 'Truckee Lake Tahoe'],
  ['stevens', 'Stevens Pass', 'Washington', 47.734, -121.087, 4600],
  ['vail', 'Vail', 'Colorado', 39.611, -106.360, 10700],
  ['beaver-creek', 'Beaver Creek', 'Colorado', 39.580, -106.517, 9500, 'Avon'],
  ['breck', 'Breckenridge', 'Colorado', 39.473, -106.084, 11000, 'Breck'],
  ['keystone', 'Keystone', 'Colorado', 39.585, -105.948, 10800],
  ['crested-butte', 'Crested Butte', 'Colorado', 38.895, -106.951, 10500],
  ['telluride', 'Telluride', 'Colorado', 37.917, -107.837, 10500, 'Mountain Village'],
  ['park-city', 'Park City Mountain', 'Utah', 40.637, -111.540, 8700, 'Canyons'],
  // Northeast
  ['stowe', 'Stowe', 'Vermont', 44.525, -72.799, 2600, 'Mount Mansfield'],
  ['okemo', 'Okemo', 'Vermont', 43.403, -72.742, 2500, 'Ludlow'],
  ['mount-snow', 'Mount Snow', 'Vermont', 42.956, -72.910, 3000, 'West Dover'],
  ['attitash', 'Attitash', 'New Hampshire', 44.075, -71.232, 1200, 'Bartlett Bear Peak'],
  ['crotched', 'Crotched Mountain', 'New Hampshire', 43.006, -71.872, 1500, 'Bennington'],
  ['wildcat', 'Wildcat Mountain', 'New Hampshire', 44.260, -71.223, 3100],
  ['sunapee', 'Mount Sunapee', 'New Hampshire', 43.320, -72.077, 1900, 'Newbury'],
  ['hunter', 'Hunter Mountain', 'New York', 42.198, -74.228, 2500, 'Catskills'],
  // Midwest
  ['afton', 'Afton Alps', 'Minnesota', 44.856, -92.787, 850],
  ['mt-brighton', 'Mt. Brighton', 'Michigan', 42.541, -83.811, 1000, 'Mount Brighton'],
  ['mad-river', 'Mad River Mountain', 'Ohio', 40.318, -83.678, 1300, 'Zanesfield'],
  ['wilmot', 'Wilmot Mountain', 'Wisconsin', 42.499, -88.188, 850],
  ['alpine-valley', 'Alpine Valley', 'Ohio', 41.527, -81.260, 1230, 'Chesterland'],
  ['snow-creek', 'Snow Creek', 'Missouri', 39.467, -94.970, 950, 'Weston'],
  ['boston-mills', 'Boston Mills', 'Ohio', 41.265, -81.564, 780, 'Brandywine Peninsula'],
  ['brandywine', 'Brandywine', 'Ohio', 41.285, -81.555, 760, 'Boston Mills Sagamore Hills'],
  ['hidden-valley-mo', 'Hidden Valley', 'Missouri', 38.536, -90.651, 710, 'Wildwood Eureka'],
  ['paoli', 'Paoli Peaks', 'Indiana', 38.556, -86.513, 760],
  // Mid-Atlantic
  ['seven-springs', 'Seven Springs', 'Pennsylvania', 40.024, -79.299, 2700, 'Champion'],
  ['laurel', 'Laurel Mountain', 'Pennsylvania', 40.162, -79.168, 2500, 'Ligonier'],
  ['liberty', 'Liberty Mountain', 'Pennsylvania', 39.757, -77.375, 700, 'Carroll Valley'],
  ['hidden-valley-pa', 'Hidden Valley', 'Pennsylvania', 40.060, -79.258, 2600, 'Somerset'],
  ['jack-frost', 'Jack Frost', 'Pennsylvania', 41.112, -75.654, 1700, 'Big Boulder Poconos'],
  ['big-boulder', 'Big Boulder', 'Pennsylvania', 41.050, -75.593, 2000, 'Jack Frost Poconos'],
  ['roundtop', 'Roundtop Mountain', 'Pennsylvania', 40.104, -76.929, 1000, 'Lewisberry'],
  ['whitetail', 'Whitetail', 'Pennsylvania', 39.741, -77.942, 1300, 'Mercersburg'],
];

// Regional pass partners can span several mountains. Keep a forecast point
// per ski area and let visitors search using either the area or partner name.
function area(pass, country, partner, rows) {
  const region = country === 'Japan' ? 'Japan' : 'Europe';
  return rows.map(([id, name, lat, lon, ft, aliases = '']) =>
    ({ id, name, state: country, region, lat, lon, ft, aliases: partner + ' ' + aliases, pass }));
}

const resorts = [
  ...Object.entries({ Ikon: ikonResorts, Epic: epicResorts }).flatMap(([pass, rows]) =>
    rows.map(([id, name, state, lat, lon, ft, aliases = '']) =>
      ({ id, name, state, region: 'U.S.', lat, lon, ft, aliases, pass }))),

  ...area('Ikon', 'Japan', '', [
    ['niseko', 'Niseko United', 42.862, 140.674, 3000, 'Hokkaido Grand Hirafu Hanazono Annupuri Niseko Village ニセコ'],
    ['furano', 'Furano', 43.322, 142.329, 2500, 'Hokkaido Kitanomine 富良野'],
    ['appi', 'Appi Kogen', 39.991, 140.943, 2800, 'Appi Resort Iwate 安比高原'],
    ['zao', 'Zao Onsen', 38.156, 140.422, 4600, 'Zao Yamagata 蔵王温泉'],
    ['nekoma', 'Nekoma Mountain', 37.635, 140.036, 3450, 'Alts Bandai Fukushima 猫魔'],
    ['arai', 'Arai Mountain Resort', 36.987, 138.146, 3450, 'Lotte Myoko Niigata アライ'],
    ['myoko', 'Myoko Suginohara', 36.863, 138.126, 4450, 'Niigata 妙高杉ノ原'],
    ['madarao', 'Madarao Mountain Resort', 36.844, 138.280, 3650, 'Nagano Niigata 斑尾'],
    ['shiga-kogen', 'Shiga Kogen', 36.736, 138.517, 5550, 'Nagano Yakebitai Ichinose 志賀高原'],
    ['mt-t', 'Mt. T', 36.834, 138.941, 4250, 'Tanigawadake Tenjindaira Gunma Minakami 谷川岳 天神平'],
  ]),
  ...area('Epic', 'Japan', '', [
    ['rusutsu', 'Rusutsu Resort', 42.720, 140.923, 2450, 'Hokkaido Isola ルスツ'],
  ]),
  ...area('Epic', 'Japan', 'Hakuba Valley Nagano 白馬', [
    ['jigatake', 'Jigatake', 36.554, 137.795, 3500, 'Jiigatake 爺ガ岳'],
    ['kashimayari', 'Kashimayari', 36.592, 137.817, 4300, '鹿島槍'],
    ['sanosaka', 'Hakuba Sanosaka', 36.624, 137.837, 3300, 'White Resort さのさか'],
    ['goryu', 'Hakuba Goryu', 36.656, 137.816, 4700, 'ABLE Iimori 五竜'],
    ['hakuba47', 'Hakuba 47', 36.673, 137.811, 3650, 'Winter Sports Park'],
    ['happo', 'Hakuba Happo-One', 36.701, 137.805, 5100, '八方尾根'],
    ['iwatake', 'Hakuba Iwatake', 36.727, 137.840, 4150, '岩岳'],
    ['tsugaike', 'Tsugaike', 36.757, 137.842, 4200, 'Kogen 栂池'],
    ['norikura', 'Hakuba Norikura Onsen', 36.768, 137.868, 3550, 'Hakuba Norikura 温泉'],
    ['hakuba-cortina', 'Hakuba Cortina', 36.781, 137.878, 3600, 'コルチナ'],
  ]),

  ...area('Ikon', 'Switzerland', '', [
    ['zermatt', 'Zermatt Matterhorn', 46.000, 7.774, 8050, 'Gornergrat Sunnegga Rothorn'],
    ['st-moritz', 'St. Moritz – Corviglia', 46.506, 9.818, 8050, 'Engadin Piz Nair'],
    ['corvatsch', 'Corvatsch', 46.432, 9.824, 8850, 'St Moritz Engadin Furtschellas'],
    ['diavolezza', 'Diavolezza – Lagalb', 46.421, 9.973, 8500, 'St Moritz Engadin'],
  ]),
  ...area('Ikon', 'Austria', '', [
    ['kitzbuhel', 'Kitzbühel', 47.423, 12.368, 5500, 'Kitzbuehel KitzSki Kirchberg'],
    ['ischgl', 'Ischgl', 46.971, 10.303, 7000, 'Silvretta Arena Samnaun'],
  ]),
  ...area('Ikon', 'France', 'Chamonix Mont Blanc Valley', [
    ['chamonix', 'Chamonix – Brévent', 45.939, 6.847, 7150, 'Flégère Planpraz'],
    ['grands-montets', 'Grands Montets', 45.968, 6.951, 6650, 'Argentière'],
    ['balme', 'Domaine de Balme', 46.016, 6.963, 6550, 'Le Tour Vallorcine'],
    ['les-houches', 'Les Houches', 45.879, 6.756, 5750, 'Saint Gervais'],
  ]),
  ...area('Ikon', 'Andorra', 'Grandvalira Resorts', [
    ['grandvalira', 'Grandvalira', 42.556, 1.670, 7200, 'Soldeu El Tarter Pas de la Casa Grau Roig'],
    ['pal-arinsal', 'Pal Arinsal', 42.559, 1.456, 7250, 'Vallnord'],
    ['ordino', 'Ordino Arcalís', 42.629, 1.485, 7450, 'Vallnord'],
  ]),
  ...area('Ikon', 'Italy', "Valle d'Aosta Aosta Valley", [
    ['courmayeur', 'Courmayeur', 45.800, 6.944, 6650, 'Mont Blanc'],
    ['la-thuile', 'La Thuile', 45.693, 6.930, 7500, 'Espace San Bernardo'],
    ['pila', 'Pila', 45.671, 7.315, 6950],
    ['cervinia', 'Cervino – Breuil-Cervinia', 45.940, 7.657, 8300, 'Valtournenche'],
    ['monterosa', 'Monterosa Ski', 45.863, 7.792, 8200, 'Champoluc Gressoney Alagna'],
  ]),
  ...area('Ikon', 'Italy', 'Dolomiti Superski Dolomites', [
    ['cortina', "Cortina d’Ampezzo", 46.536, 12.089, 6550, 'Tofana'],
    ['kronplatz', 'Kronplatz', 46.746, 11.960, 6400, 'Plan de Corones'],
    ['alta-badia', 'Alta Badia', 46.551, 11.901, 6550, 'Corvara'],
    ['val-gardena', 'Val Gardena', 46.540, 11.752, 7050, 'Seiser Alm Alpe di Siusi Selva Gröden'],
    ['val-di-fassa', 'Val di Fassa', 46.485, 11.799, 6850, 'Carezza Canazei'],
    ['arabba', 'Arabba – Marmolada', 46.480, 11.868, 7150],
    ['tre-cime', '3 Zinnen Dolomites', 46.723, 12.376, 6450, 'Tre Cime Sexten'],
    ['val-di-fiemme', 'Val di Fiemme', 46.371, 11.528, 5900, 'Obereggen Latemar'],
    ['san-martino', 'San Martino di Castrozza', 46.254, 11.772, 6100, 'Passo Rolle'],
    ['gitschberg', 'Gitschberg Jochtal', 46.845, 11.674, 6350, 'Brixen Rio Pusteria Bressanone'],
    ['alpe-lusia', 'Alpe Lusia', 46.361, 11.701, 5750, 'San Pellegrino'],
    ['civetta', 'Civetta', 46.406, 12.060, 6050, 'Alleghe'],
  ]),

  ...area('Epic', 'Switzerland', 'Andermatt Sedrun Disentis', [
    ['andermatt', 'Andermatt', 46.615, 8.604, 7100, 'Gemsstock Nätschen'],
    ['sedrun', 'Sedrun', 46.668, 8.715, 6450, 'Oberalp'],
    ['disentis', 'Disentis', 46.720, 8.821, 7350],
  ]),
  ...area('Epic', 'Switzerland', '', [
    ['crans-montana', 'Crans-Montana', 46.338, 7.483, 7400, 'Aminona'],
  ]),
  ...area('Epic', 'Switzerland', 'Verbier 4 Vallées Four Valleys', [
    ['verbier', 'Verbier', 46.096, 7.270, 8500, 'Les Ruinettes La Tzoumaz Bruson'],
    ['nendaz', 'Nendaz', 46.155, 7.280, 6850, 'Veysonnaz Thyon'],
  ]),
  ...area('Epic', 'Italy', 'Skirama Dolomiti Adamello Brenta', [
    ['campiglio', 'Madonna di Campiglio', 46.238, 10.859, 6000, 'Trentino'],
    ['pinzolo', 'Pinzolo', 46.178, 10.810, 6250],
    ['folgarida', 'Folgarida Marilleva', 46.285, 10.827, 6650],
    ['pejo', 'Pejo', 46.374, 10.650, 6750, 'Peio'],
    ['tonale', 'Ponte di Legno – Tonale', 46.246, 10.575, 6900, 'Passo Tonale Presena'],
    ['paganella', 'Paganella', 46.149, 11.018, 5150, 'Andalo Fai'],
    ['monte-bondone', 'Monte Bondone', 46.030, 11.053, 5850],
    ['alpe-cimbra', 'Alpe Cimbra', 45.899, 11.206, 4600, 'Folgaria Lavarone'],
  ]),
  ...area('Epic', 'France', 'Les 3 Vallées Les Trois Vallées Three Valleys', [
    ['courchevel', 'Courchevel', 45.392, 6.633, 6800, 'La Tania'],
    ['meribel', 'Méribel', 45.373, 6.596, 6900, 'Mottaret Brides-les-Bains'],
    ['les-menuires', 'Les Menuires', 45.319, 6.554, 6950, 'Saint Martin de Belleville'],
    ['val-thorens', 'Val Thorens', 45.284, 6.600, 8750, 'Orelle'],
  ]),
  ...area('Epic', 'Austria', 'Ski Arlberg', [
    ['st-anton', 'St. Anton am Arlberg', 47.139, 10.224, 6600, 'Sankt Anton St Christoph Stuben'],
    ['lech', 'Lech Zürs', 47.193, 10.127, 6300, 'Zuers'],
    ['warth', 'Warth-Schröcken', 47.254, 10.141, 6650],
  ]),
  ...area('Epic', 'Austria', 'Zillertal', [
    ['hochzillertal', 'Hochzillertal', 47.261, 11.837, 6400, 'Hochfügen Spieljoch Kaltenbach'],
    ['zillertal-arena', 'Zillertal Arena', 47.235, 11.948, 6400, 'Zell am Ziller Gerlos Königsleiten'],
    ['mayrhofen', 'Mayrhofen', 47.165, 11.811, 5900, 'Penken Ahorn Finkenberg'],
    ['hintertux', 'Hintertux Glacier', 47.072, 11.679, 8800, 'Tux Zillertal 3000'],
  ]),
  ...area('Epic', 'Austria', 'Saalbach Zell am See Kaprun Ski Alpin Card', [
    ['saalbach', 'Saalbach Hinterglemm', 47.365, 12.579, 5300, 'Skicircus Leogang Fieberbrunn'],
    ['zell-am-see', 'Zell am See', 47.326, 12.742, 5850, 'Schmittenhöhe'],
    ['kaprun', 'Kaprun – Kitzsteinhorn', 47.201, 12.684, 8450, 'Maiskogel'],
  ]),
  ...area('Epic', 'Austria', '', [
    ['solden', 'Sölden', 46.968, 10.967, 8050, 'Soelden Ötztal'],
    ['montafon', 'Silvretta Montafon', 47.071, 10.006, 6500, 'Schruns Gaschurn'],
  ]),
];

// Both search views share the same alphabetical tie-break and accent handling.
const searchResorts = (() => {
  const compact = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');
  const index = [...resorts].sort((a, b) => a.name.localeCompare(b.name)).map(resort => {
    const { name, state, region, aliases, pass } = resort;
    const fields = [name, state, region, aliases, pass].map(compact);
    return { resort, name: fields[0], text: fields.join(' ') };
  });

  return (query, region = 'All') => {
    const words = query.split(/[\s,/\p{Pd}]+/u).map(compact).filter(Boolean);
    const phrase = words.join('');
    const exact = [], prefix = [], nameMatches = [], other = [];
    for (const { resort, name, text } of index) {
      if (region !== 'All' && resort.region !== region) continue;
      if (name === phrase) exact.push(resort);
      else if (name.startsWith(phrase)) prefix.push(resort);
      else if (words.every(word => name.includes(word))) nameMatches.push(resort);
      else if (words.every(word => text.includes(word))) other.push(resort);
    }
    return [...exact, ...prefix, ...nameMatches, ...other];
  };
})();

if (typeof module !== 'undefined') module.exports = resorts;
