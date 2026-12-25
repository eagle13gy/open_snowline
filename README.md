<h1 align="center">
  <img src="assets/mark.svg" width="40" alt=""> Snowline
</h1>

<p align="center">
  <strong>Compare 15-day snow forecasts across 165 Ikon and Epic locations in the U.S., Japan and Europe.</strong><br>
  Check overnight snowfall, find the next storm, and see when the wind picks up at your favorite mountains.
</p>

<h2 align="center"><a href="https://eagle13gy.github.io/open_snowline/">Launch Snowline</a></h2>

<p align="center">Bookmark the site or add it to your phone’s home screen. Favorites stay in the browser you use.</p>

<p align="center">
  <a href="https://github.com/eagle13gy/open_snowline/releases/latest/download/Snowline.apk"><strong>Download latest Android APK</strong></a>
  &nbsp; · &nbsp; <a href="https://github.com/eagle13gy/open_snowline/releases/latest/download/Snowline.html"><strong>Download latest HTML</strong></a>
  &nbsp; · &nbsp; <a href="https://eagle13gy.github.io/open_snowline/"><strong>Launch Snowline</strong></a>
</p>

The [latest release](https://github.com/eagle13gy/open_snowline/releases/latest) updates when both downloads pass their checks on `main`. While a build is running, these links serve the previous release. [Check build progress](https://github.com/eagle13gy/open_snowline/actions/workflows/android.yml) or [browse older releases](https://github.com/eagle13gy/open_snowline/releases).

<p align="center">
  <a href="#install-the-android-test-app">Android setup</a>
  &nbsp; · &nbsp; <a href="#run-on-a-windows-pc">Windows setup</a>
  &nbsp; · &nbsp; <a href="preview/weather.png">Hourly forecast</a>
  &nbsp; · &nbsp; <a href="preview/weather-phone.png">Phone preview</a>
</p>

![Snowline comparing snowfall at Palisades Tahoe and Aspen Mountain across three five-day periods](preview/desktop.png)

## Run on a Windows PC

1. [**Download Snowline.html**](https://github.com/eagle13gy/open_snowline/releases/latest/download/Snowline.html) from the latest verified build.
2. Open your **Downloads** folder and double-click **`Snowline.html`**. If Windows opens an editor, right-click the file and choose **Open with → Microsoft Edge** or **Google Chrome**.

The file includes all the app code, fonts, and artwork. You’ll need an internet connection for fresh forecasts. No API key is required.

Weather refreshes automatically. For **app updates**, download the latest file again. Keeping the same filename, folder, and browser profile helps preserve your favorites.

<details>
<summary>Prefer the source files or want to run a local server?</summary>

[Download the source ZIP](https://github.com/eagle13gy/open_snowline/archive/refs/heads/main.zip), right-click it in File Explorer, and choose **Extract All**. Open the extracted folder and double-click `index.html`. Keep the JavaScript, CSS, and `assets/` files beside it. Only the standalone file `Snowline.html` works by itself.

</details>

<details>
<summary>Having trouble opening Snowline?</summary>

- **Only the header appears, or the page looks unstyled.** Check that you opened `Snowline.html`. If you saved just `index.html` from the source code, use the standalone download above.
- **The page opens but there’s no forecast.** Check your connection and use the circular arrow next to **Updated**. If your browser blocks requests from local files, try the [optional local server](#optional-local-server) with the source ZIP.
- **Your favorites disappeared.** Open the same file in the same browser profile. Moving the folder, changing browsers, or clearing site data can give you a different set of saved preferences.

</details>

## Install the Android test app

1. On your Android phone, [**download Snowline.apk**](https://github.com/eagle13gy/open_snowline/releases/latest/download/Snowline.apk) from the latest verified build.
2. Open **Downloads**, tap **Snowline.apk**, and choose **Install** or **Update**. If Android asks, allow installs for the app opening the file and turn that permission off afterward.

The APK bundles the interface and needs internet for new forecasts. Favorites and units are stored separately from the browser. Install newer builds over the existing app to keep your settings.

Use Android’s **Back** button or swipe gesture to dismiss a dialog or return to the previous screen. On **Favorites → Snowfall**, Back asks whether to exit. Tap **Cancel** to stay or **Exit** to close Snowline.

Each push to `main` runs the tests and builds the debug APK with Capacitor and Java 21. The workflow uses the repository secret `SNOWLINE_DEBUG_KEYSTORE` so updates use the same signature. This key is for testing only. To refresh the Android project locally with Node 24 and npm, run `npm ci` and `npm run sync:android`. Edit the original web files, as the sync step rebuilds `www/`.

## Plan a ski day

Snowline starts with **Palisades Tahoe**, **Aspen Mountain**, and **Mammoth Mountain**. To compare Tahoe resorts, select **Add resort**, filter by **Epic**, and search for **Tahoe**. Star Heavenly, Kirkwood, or Northstar to see them alongside Palisades.

Use the region menu in **Add resort** or **All resorts** to narrow the list to the U.S., Japan or Europe. Search for a country, a ski area such as Hakuba Valley, or a mountain such as Kitzbühel. Typing **Kitzbuhel** also works.

| What you want to know | Where to look |
| --- | --- |
| Where is the most snow expected? | Open **Snowfall** and sort by **Most snow · 5 days**. Select a bar for that day’s hourly weather. |
| How much fell in 24 hours? | Sort **Snowfall** by **Most snow · 24h**. Select **Resort report** for the original reading, or look for **Open-Meteo** where only a model estimate is available. |
| Will the wind pick up in the afternoon? | Choose **Weather → Wind**. Blue shows sustained speed, red shows gusts, and the letters show where the wind comes from. |
| How much is open? | Look under a favorite’s name for its open percentage and count. Select the percentage for the resort report. |
| Can I see the snow? | Open **Cams** to compare favorites. A camera icon in search identifies resorts with camera pages. Each supported resort also has a **Cams** shortcut on its detail page. |
| How cold will it feel? | Select **Feels like** or expand **Hourly details** to see temperature, wind, snow, and precipitation chance together. |
| How has the season been? | Open **History** for the past 5 days, past 30 days, or the season since October 1. Expand **Daily snowfall** for individual dates. |

On a phone, tap **+** to add a resort, tap a five-day total to switch periods, and swipe the hourly chart sideways. The Weather tab shows five days at a time on a phone. Swipe to see later days. The units menu at the top right includes **°C / in / mph** for Celsius temperatures with snow in inches, wind in miles per hour and elevation in feet. The original U.S. and metric modes are also available.

<details>
<summary>See the weather charts and mobile views</summary>

![Palisades Tahoe hourly wind direction, sustained speed, gusts, sunrise and sunset](preview/weather.png)

<p align="center">
  <img src="preview/phone.png" width="30%" alt="Snow forecasts on a phone">
  <img src="preview/weather-phone.png" width="30%" alt="Hourly weather on a phone">
  <img src="preview/epic.png" width="30%" alt="Searching for Epic resorts near Tahoe">
</p>

</details>

## Forecasts and refresh timing

**Visible forecasts refresh every 30 minutes.** Snowline checks for expired forecasts when you return to the tab. Click the circular arrow to refresh immediately. **Updated** shows the oldest fetch time among visible forecasts in your browser’s time zone. The provider may still be serving the same model run.

Favorites, units, and cached data stay in your browser. If a request fails, Snowline can show a saved forecast with its timestamp. History loads on demand once per resort-local day. The U.S. Lightning view has its own 30-minute cache.

**Recent snowfall and base depth use resort reports for supported favorites.** Forecasts, history and fallback estimates use Open-Meteo at the elevation shown. A snow stake can be at a different elevation, and the resort’s reporting day may end at a different hour.

<details>
<summary>How to read the numbers</summary>

- **Resort report** shows the resort’s last 24 hours of snow, its 72-hour total (48 hours when 72 is unavailable) and reported base depth. Open the mountain for all available periods, including 7 days. The timestamp comes from the report. [Aspen Mountain](https://www.aspensnowmass.com/four-mountains/aspen-mountain/snow-and-grooming-report) and [Snowmass](https://www.aspensnowmass.com/four-mountains/snowmass/snow-and-grooming-report) have separate reports.
- **Open-Meteo** sums the last 24 completed hourly intervals. **Last 5 days** covers the five completed local calendar days before today. **Snow depth** estimates how much snow is on the ground.
- **Next 5 days** includes all of today at the resort, even hours that have already passed. Days 6–15 are a less certain outlook. Use the numbers to compare mountains because each chart scales independently.
- **Season** runs from October 1 through yesterday. Totals use the unrounded daily amounts. A dash means missing data, and any missing day makes its total unavailable.
- **Hourly weather**, sunrise and sunset use the resort’s local time. Outlined bars show elapsed hours. Daily boundaries can differ by an hour around daylight saving changes.
- **Lightning** shows the [National Weather Service’s thunderstorm forecast](https://weather-gov.github.io/api/gridpoints) and [lightning activity level](https://forecast.weather.gov/glossary.php?word=LALs) where available. It does not track live strikes. Coverage can end before day 15.

</details>

## Automatic builds and downloads

The [Snowline APK workflow](https://github.com/eagle13gy/open_snowline/actions/workflows/android.yml) builds Android and [standalone HTML](https://github.com/eagle13gy/open_snowline/actions/workflows/standalone.yml) from the same commit. It verifies the APK signature, package and bundled files and opens the standalone resort list in Chrome. A successful push build at the tip of `main` publishes both files as `build-<run number>` and marks it **Latest**. Manual builds and pull request checks leave releases unchanged.

GitHub Pages publishes [the current standalone file](https://eagle13gy.github.io/open_snowline/Snowline.html) with each site deployment. Older GitHub Releases keep their original downloads. To build locally, run `npm run build:html` with Node.js 24. The output is `dist/Snowline.html`. No package installation is required.

## Optional local server

To test the installable web app or use a browser that restricts local files, [download the source ZIP](https://github.com/eagle13gy/open_snowline/archive/refs/heads/main.zip) and extract it. Open PowerShell in the folder containing `index.html`. With Python installed, run

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Open [Snowline on this PC](http://127.0.0.1:8080/) and leave PowerShell running. Press **Ctrl+C** to stop the server.

<details>
<summary>Test on Android or install as a web app</summary>

For a USB test, connect your phone to a trusted PC and follow [Chrome’s Android port forwarding guide, case 2](https://developer.chrome.com/docs/devtools/remote-debugging/local-server). In desktop Chrome, go to `chrome://inspect/#devices` and forward device port `8080` to `127.0.0.1:8080`. Open [localhost on the phone](http://localhost:8080/) in Android Chrome. Disable USB debugging afterward if you no longer need it.

Open [Snowline](https://eagle13gy.github.io/open_snowline/) in Android Chrome and choose **Add to Home screen**. After the first successful load, the installed app can reopen its cached interface offline. Fresh data still requires internet access.

</details>

## Resort reports and cameras

Opening reports are available for up to 82 forecast points. The percentage is the open count divided by the reported total. The label identifies **trails**, **kilometers of pistes** or **operating lifts**. A lift count can fall to zero overnight. Combined areas such as Palisades and Alpine may share one report. The resort detail page shows the check or update time in your time zone. Verify conditions and safety notices with the resort.

- Snowline checks reports about every four hours when a supported favorite is visible. The weather refresh button leaves this schedule alone. Checks expire after eight hours. Snow reports also require a 24-hour total, a base depth and a reading less than 36 hours old, since many resorts measure snow once each morning.
- **24 resorts** support reported snowfall and base depth. For 13 of these, including [Arapahoe Basin](https://www.arapahoebasin.com/snow-report/), the browser reads each resort’s public MountainPowder feed and uses a single mid-mountain or base station.
- The GitHub Pages workflow checks the other 69 locations with opening reports on deployment and every four hours. The shared `reports.json` includes snow for the four Aspen Snowmass mountains, Copper Mountain, Snowbird, Brighton (Utah), Sierra-at-Tahoe, Heavenly, Northstar California and Kirkwood. Sierra uses the base column. Snow and trail data expire independently. The workflow has no access to anyone’s favorites.
- Reports load in the background while forecasts appear. If the resort reading is unavailable or out of date, **Check resort report** opens the official page alongside the labeled Open-Meteo estimate.
- To generate the shared report for local HTTP testing, run `node scripts/reports.cjs` with Node 24 before starting the server. File and Android builds read the shared report from the published Snowline site. Weather, cameras and direct feeds work independently of the shared report.
- **Cams** shows supported favorites only. The catalog links to 75 resort or regional camera pages, including 18 with inline snapshots or players. Images can be delayed, especially after dark. Cameras load from third parties when the view is opened. At Palisades Tahoe, opening **Cams** loads the base and Siberia preview images. The browser can reuse them for up to 15 minutes under the provider’s cache policy. Tap an image to open its player and **Show preview** to return. Use **Resort webcams** if a player is unavailable.

## Data and credits

- **Weather** comes from [Open-Meteo forecasts](https://open-meteo.com/en/docs) and [archived forecasts](https://open-meteo.com/en/docs/historical-forecast-api) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Snowline converts units, rounds values, and calculates totals. The hosted free API has [noncommercial use and rate limits](https://open-meteo.com/en/terms).
- **U.S. thunder forecasts** come from the [U.S. National Weather Service](https://weather-gov.github.io/api/gridpoints). Your browser requests data directly from the providers for the selected mountain coordinates.
- **Resorts** include 84 U.S. locations, 21 in Japan and 60 in Europe. These are representative forecast points from the [Ikon](https://www.ikonpass.com/en/destinations) and [Epic](https://www.epicpass.com/regions.aspx) directories, including Epic’s [Japan](https://www.epicpass.com/regions/japan.aspx) and [Europe](https://www.epicpass.com/regions/europe.aspx) partners. Some pass destinations have several points, and some connected resorts share a point. Check the pass provider for access rules and blackout dates. Forecast points were checked against [Open-Meteo elevation data](https://open-meteo.com/en/docs/elevation-api) from Copernicus DEM GLO-90.
- **Design** uses [Inter](assets/Inter-OFL.txt) under the SIL Open Font License and an [alpine illustration](assets/alpine.png) generated with [this ImageGen prompt](assets/banner-prompt.txt).

Snowline is independent of Ikon Pass, Epic Pass, the resorts, and OpenSnow.

To add a forecast point, edit [resorts.js](resorts.js). To check the [forecast calculations](snow.js), run `node --test tests/snow.test.cjs` with Node.js. No package installation is required.
