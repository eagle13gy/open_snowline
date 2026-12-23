import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const types = { '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

function embed(file) {
  const type = types[extname(file)];
  if (!type) throw new Error('Unknown asset type: ' + file);
  const bytes = readFileSync(new URL(file, root));
  return `data:${type};base64,${bytes.toString('base64')}`;
}

export function standaloneHTML() {
  const scripts = [];
  const license = read('assets/Inter-OFL.txt');
  const html = read('index.html')
    .replace('<html ', '<html data-standalone ')
    .replaceAll(/(href|src)="(assets\/[^"]+)"/g, (_, attr, file) => `${attr}="${embed(file)}"`)
    .replaceAll(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => {
      const css = read(file).replaceAll(/url\((assets\/[^)]+)\)/g, (_, path) => `url(${embed(path)})`);
      return `<style>\n${css}\n</style>`;
    })
    .replaceAll(/<script defer src="([^"]+)"><\/script>/g, (_, file) => {
      const source = read(file);
      if (/<\/script/i.test(source)) throw new Error(`Cannot inline a closing script tag in ${file}`);
      scripts.push(`<script>\n${source}\n</script>`);
      return '';
    });

  // Inline scripts ignore defer. Keep index.html's execution order after the DOM exists.
  return html.replace('</head>', () => `<!--\n${license}\n-->\n</head>`)
    .replace('</body>', () => scripts.join('\n') + '\n</body>');
}

if (import.meta.main) {
  const html = standaloneHTML();
  mkdirSync(new URL('dist/', root), { recursive: true });
  writeFileSync(new URL('dist/Snowline.html', root), html);
  console.log('Built dist/Snowline.html (' + Buffer.byteLength(html) + ' bytes)');
}
