// Find a local Chrome or Chromium for the PDF and QA tools.
// Set CHROME_PATH to use a particular browser; otherwise the usual install locations are tried.
import fs from 'node:fs';

const CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];

export function chromePath() {
  const env = process.env.CHROME_PATH;
  if (env) {
    if (!fs.existsSync(env)) throw new Error(`CHROME_PATH is set but nothing is there: ${env}`);
    return env;
  }
  const found = CANDIDATES.find(p => fs.existsSync(p));
  if (!found) throw new Error('No Chrome or Chromium found. Install one, or set CHROME_PATH to its executable.');
  return found;
}
