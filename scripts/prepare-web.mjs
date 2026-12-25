import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const files = [
  'style.css', 'forecast.css', 'resorts.js', 'snow.js',
  'icons.js', 'mountains.js', 'mountain-view.js', 'forecast-view.js', 'app.js', 'assets/alpine.png',
  'assets/inter-latin.woff2', 'assets/Inter-OFL.txt', 'assets/mark.svg'
];

await rm('www', { recursive: true, force: true });
await mkdir('www/assets', { recursive: true });
// Keep native navigation and system bar handling out of the browser build.
const html = await readFile('index.html', 'utf8');
await writeFile('www/index.html', html.replace(', viewport-fit=cover', '')
  .replace('<script defer src="mountain-view.js">', '<script defer src="report-sources.js"></script>\n  <script defer src="mountain-view.js">')
  .replace('</head>', '  <script defer src="android-back.js"></script>\n</head>'));
await copyFile('scripts/report-sources.js', 'www/report-sources.js');
await copyFile('android/back.js', 'www/android-back.js');
for (const file of files) await copyFile(file, 'www/' + file);
