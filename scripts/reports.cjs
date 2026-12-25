// Publish a snapshot for automatic checks and browser clients without direct resort access.
const { writeFile } = require('node:fs/promises');
const Mountains = require('../mountains.js');
const { collect } = require('./report-sources.js');

async function readText(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'Snowline/1.0 (+https://github.com/eagle13gy/open_snowline)' },
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.text();
}

const ids = Object.keys(Mountains.pages).filter(id => !Mountains.feeds[id]);
collect(ids, readText, (url, message) => console.warn('Report unavailable:', url, message))
  .then(async reports => {
    await writeFile(process.argv[2] || 'reports.json', JSON.stringify(reports));
    console.log('Collected', Object.keys(reports).length, 'resort reports');
  })
  .catch(error => { console.error(error); process.exitCode = 1; });
