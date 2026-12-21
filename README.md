# Snowline

Open [index.html](index.html) in Edge or Chrome. Double-clicking the file in File Explorer works on this PC. Keep the adjacent scripts, style sheet and assets together. The first forecast needs an internet connection. No package installation, API key or Android Studio is needed for this prototype.

## Try it

- Start with Palisades Tahoe, Aspen Mountain and Mammoth Mountain. Use **Add resort** or the **+** on a phone, search for a mountain, then select its star. Searching for “Aspen” finds all four Aspen Snowmass mountains. Alpine Meadows is separate from Palisades Tahoe.
- In **All resorts** or **Add resort**, filter by **Epic** or **Ikon**. Try “Tahoe” with Epic selected for Heavenly, Kirkwood and Northstar. Your existing favorites stay the same.
- Select **Weather** to open the [15-day weather view](preview/weather.png). Swipe the dates or use the arrows. On a phone, swipe the chart sideways for other hours. Choose **Hourly details** for a table of all the weather readings.
- Select a mountain name to see its full forecast and snowfall history. Select a forecast day to see hourly weather. On a phone, tap the three forecast totals to switch between five-day periods.
- Select **History** to compare favorites. Choose **Last 5 days**, **Last 30 days** or **Season since Oct 1**. Expand **Daily snowfall** for the individual dates. A dash means data is missing. A zero is an actual model value.
- Switch between inches and centimeters at the top right. Favorites, units, and cached weather are stored in the current browser. Opening a different copy, browser or web origin may use a separate store.

## Try Android without deploying

For a quick preview, open the HTML on this PC and use the browser's device toolbar. To test with a physical Android phone, serve the project only on the PC's loopback address. From PowerShell in this folder run

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8080/) on the PC. Press Ctrl+C in PowerShell to stop the server.

For a phone connected by USB, follow [Chrome's port forwarding instructions, case 2](https://developer.chrome.com/docs/devtools/remote-debugging/local-server). Use a trusted PC, enable USB debugging on the phone, and approve its prompt. In Chrome on the PC open `chrome://inspect/#devices`. Forward device port `8080` to `127.0.0.1:8080`. Open [localhost on the phone](http://localhost:8080/) in Android Chrome. Disable USB debugging after testing if you don't otherwise use it.

For independent use away from the PC, put the static project files on an HTTPS host you control. Open the site on Android and use Chrome's install or home screen option. The included [manifest](manifest.webmanifest) and [service worker](sw.js) run on HTTPS or loopback, following [PWA installation requirements](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable). A local file opens as a web page. The project does not include an Android APK or a Play Store listing.

## How to interpret the numbers

- Each mountain uses a single, approximate ski terrain point and a target elevation. Palisades Tahoe uses 8,200 ft and Aspen Mountain uses 10,750 ft. The point is shown at the bottom of the mountain page. These are model estimates. Resorts may measure different amounts at snow stakes or groomed bases. Lift and trail opening percentages are unavailable here.
- The [Open-Meteo Forecast API](https://open-meteo.com/en/docs) supplies daily totals, recent snow, hourly forecasts, modeled snow depth and weather. “Next 5 days” means today through the fourth day after today at the resort, including any snow earlier today. Days 6–10 and 11–15 are progressively more uncertain. The displayed daily forecast can differ from the sum of the remaining hours.
- The hourly chart starts at local midnight. Outlines indicate hours already elapsed. The blue wind bars show sustained speed, red marks the peak gust (G), and compass letters show where the wind comes from. Temperature, feels-like temperature, precipitation chance, cloud cover, and humidity each have their own chart. The illuminated fraction of the moon is estimated from the returned phase, with rise and set times in resort time.
- **Lightning** fetches [National Weather Service gridpoint data](https://weather-gov.github.io/api/gridpoints) when opened. It shows the probability of thunder for the forecast interval covering each hour, plus the [lightning activity level](https://forecast.weather.gov/glossary.php?word=LALs) where available. It does not detect strikes. Coverage is often shorter than the 15-day forecast. A dash or an unavailable message indicates missing coverage.
- The 24-hour figure sums the last 24 complete hourly intervals. The last five days cover the five complete local calendar days before today. Snow depth is a modeled amount on the ground, separate from snowfall. Open-Meteo uses a fixed UTC offset for daily boundaries, so days around daylight saving changes may differ by an hour.
- The [Historical Forecast API](https://open-meteo.com/en/docs/historical-forecast-api) supplies archived model estimates. The most recent five completed days use the same series as the favorites page. Season totals run from October 1 through yesterday. Totals are computed before rounding. Any missing day makes its total unavailable.
- Visible forecasts refresh 30 minutes after loading. Returning to a tab checks for expired forecasts. The circular arrow fetches the displayed forecasts immediately. “Updated” is the oldest fetch time among visible forecasts, in the browser's time zone. The model run can stay the same across fetches. Lightning data has a separate 30-minute cache, and history loads on demand once per resort-local day. The app can fall back to stored forecasts if a request fails. The web version can also reopen its cached interface offline after a successful first load. It cannot generate new forecasts offline.

## Sources and maintenance

The 84 U.S. forecast points include 47 [Ikon Pass locations](https://www.ikonpass.com/en/destinations) and 37 [Epic locations](https://www.epicpass.com/regions.aspx), including [Telluride](https://www.epicpass.com/regions/us/rockies/telluride.aspx). Boston Mills and Brandywine are separate points. Some destinations have multiple mountains. The catalog does not determine pass eligibility or blackout dates. Change the names, coordinates, aliases and target heights in [resorts.js](resorts.js). Points were checked against terrain using the [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api) based on Copernicus DEM GLO-90.

Weather data by [Open-Meteo](https://open-meteo.com/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with unit conversion, rounding, and rolling and calendar aggregation by Snowline. Requests go directly to Open-Meteo for the selected coordinates. The hosted free API is for non-commercial use and has request limits. Review the [service terms](https://open-meteo.com/en/terms) before a commercial or high-traffic release.

[Inter](assets/Inter-OFL.txt) is bundled under the SIL Open Font License. The [banner](assets/alpine.png) was generated with the built-in ImageGen tool using [this prompt](assets/banner-prompt.txt). The app is independent of Ikon Pass, Epic Pass, the resorts, and OpenSnow.

[Snow calculations](snow.js) are independent of the UI. Run the tests with Node.js using `node --test tests/snow.test.cjs`. No dependencies are needed.
