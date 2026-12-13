/* icp — data snapshot builder.

   Rebuilds data/prices.json from two public sources:
     - regional monthly price lists published by the vendor's support page
     - a public CNY-based exchange rate snapshot

   This script is a maintenance tool, never loaded by the site. The site reads
   the generated JSON at runtime, so it stays a pure static HTML/CSS/JS + JSON
   app with no build step.

   Usage:
     node tools/refresh.mjs            # fetch both sources, write data/prices.json
     node tools/refresh.mjs --check    # validate the existing JSON, no network
*/

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'prices.json');

const PRICE_URL = 'https://support.apple.com/en-us/108047';
const RATE_URL = 'https://open.er-api.com/v6/latest/CNY';
const TIERS = ['50GB', '200GB', '2TB', '6TB', '12TB'];

/* Regions shown in the table. `apple` overrides the name used on the source
   page when the two differ. ISO codes are used only to draw flag emoji. */
const REGIONS = [
  { name: 'Bahamas', iso: 'BS' },
  { name: 'Barbados', iso: 'BB' },
  { name: 'Brazil', iso: 'BR' },
  { name: 'Canada', iso: 'CA' },
  { name: 'Chile', iso: 'CL' },
  { name: 'Colombia', iso: 'CO' },
  { name: 'Mexico', iso: 'MX' },
  { name: 'Peru', iso: 'PE' },
  { name: 'Suriname', iso: 'SR' },
  { name: 'United States', iso: 'US' },
  { name: 'Albania', iso: 'AL' },
  { name: 'Armenia', iso: 'AM' },
  { name: 'Azerbaijan', iso: 'AZ' },
  { name: 'Bahrain', iso: 'BH' },
  { name: 'Belarus', iso: 'BY' },
  { name: 'Benin', iso: 'BJ' },
  { name: 'Bulgaria', iso: 'BG' },
  { name: 'Cameroon', iso: 'CM' },
  { name: 'Croatia', iso: 'HR' },
  { name: 'Czechia', iso: 'CZ' },
  { name: 'Denmark', iso: 'DK' },
  { name: 'Egypt', iso: 'EG' },
  { name: 'Eurozone', iso: 'EU', apple: 'Euro' },
  { name: 'Georgia', iso: 'GE' },
  { name: 'Ghana', iso: 'GH' },
  { name: 'Hungary', iso: 'HU' },
  { name: 'Iceland', iso: 'IS' },
  { name: 'Israel', iso: 'IL' },
  { name: 'Ivory Coast', iso: 'CI', apple: "Cote D'Ivoire" },
  { name: 'Moldova', iso: 'MD' },
  { name: 'Nigeria', iso: 'NG' },
  { name: 'Norway', iso: 'NO' },
  { name: 'Pakistan', iso: 'PK' },
  { name: 'Poland', iso: 'PL' },
  { name: 'Romania', iso: 'RO' },
  { name: 'Russia', iso: 'RU' },
  { name: 'Saudi Arabia', iso: 'SA' },
  { name: 'Senegal', iso: 'SN' },
  { name: 'South Africa', iso: 'ZA' },
  { name: 'Sweden', iso: 'SE' },
  { name: 'Switzerland', iso: 'CH' },
  { name: 'Tanzania', iso: 'TZ' },
  { name: 'Türkiye', iso: 'TR' },
  { name: 'Uganda', iso: 'UG' },
  { name: 'United Arab Emirates', iso: 'AE' },
  { name: 'United Kingdom', iso: 'GB' },
  { name: 'Zambia', iso: 'ZM' },
  { name: 'Zimbabwe', iso: 'ZW' },
  { name: 'Australia', iso: 'AU' },
  { name: 'Cambodia', iso: 'KH' },
  { name: 'China mainland', iso: 'CN' },
  { name: 'Hong Kong', iso: 'HK' },
  { name: 'India', iso: 'IN' },
  { name: 'Indonesia', iso: 'ID' },
  { name: 'Japan', iso: 'JP' },
  { name: 'Kazakhstan', iso: 'KZ' },
  { name: 'Malaysia', iso: 'MY' },
  { name: 'Nepal', iso: 'NP' },
  { name: 'New Zealand', iso: 'NZ' },
  { name: 'Philippines', iso: 'PH' },
  { name: 'Republic of Korea', iso: 'KR' },
  { name: 'Singapore', iso: 'SG' },
  { name: 'Taiwan', iso: 'TW' },
  { name: 'Tajikistan', iso: 'TJ' },
  { name: 'Thailand', iso: 'TH' },
  { name: 'Uzbekistan', iso: 'UZ' },
  { name: 'Vietnam', iso: 'VN' }
];

const CURRENCY_ALIAS = { Euro: 'EUR' };

function curl(url) {
  return execFileSync('curl', ['-sSL', '--max-time', '30', '-A',
    'Mozilla/5.0 (compatible; icp-snapshot/1.0)', url],
    { encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 });
}

/* ---------- source parsing ---------- */

/* Accented letters appear as named entities; footnotes (&sup2; etc.) and
   other entity noise should just disappear. */
const NAMED_ENTITIES = {
  aacute: '\u00e1', agrave: '\u00e0', acirc: '\u00e2', auml: '\u00e4',
  aring: '\u00e5', atilde: '\u00e3', aelig: '\u00e6',
  eacute: '\u00e9', egrave: '\u00e8', ecirc: '\u00ea', euml: '\u00eb',
  iacute: '\u00ed', igrave: '\u00ec', icirc: '\u00ee', iuml: '\u00ef',
  oacute: '\u00f3', ograve: '\u00f2', ocirc: '\u00f4', ouml: '\u00f6',
  otilde: '\u00f5', uacute: '\u00fa', ugrave: '\u00f9',
  ucirc: '\u00fb', uuml: '\u00fc', ccedil: '\u00e7',
  ntilde: '\u00f1', szlig: '\u00df', yacute: '\u00fd'
};

const decode = (s) => s
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '\u0001')       // protect literal ampersands
  .replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z][a-z0-9]{1,7});/gi,
    (_, name) => NAMED_ENTITIES[name.toLowerCase()] || '')
  .replace(/\u0001/g, '&')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

/* Footnotes on that page are superscript digits plus a musical-symbol marker.
   Keeping only Latin letters / brackets drops them without mangling names
   such as "Türkiye" or "Cote D'Ivoire". */
const cleanName = (s) => s
  .replace(/[^\p{Script=Latin}\s()\-'’.]/gu, ' ')
  .replace(/\s+\d(?=\s|\()/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const norm = (s) => s.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

function parsePrices(html) {
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)];
  const byName = new Map();
  for (const [, row] of rows) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)]
      .map((m) => decode(m[1]));
    if (cells.length < 6) continue;

    const head = cleanName(cells[0]);
    if (/^Country \(Currency\)$/i.test(head)) continue;
    const match = head.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (!match) continue;
    const name = match[1].trim();
    const currency = (CURRENCY_ALIAS[match[2].trim()] || match[2].trim()).toUpperCase();
    const prices = {};
    let ok = true;
    TIERS.forEach((tier, i) => {
      const raw = cells[i + 1].replace(/,/g, '');
      const num = raw.match(/\d+(?:\.\d+)?/);
      if (!num) { ok = false; return; }
      prices[tier] = Number(num[0]);
    });
    if (ok && name) byName.set(norm(name), { currency, prices });
  }
  return byName;
}

function parseRates(text) {
  const payload = JSON.parse(text);
  if (payload.result !== 'success' || !payload.rates) {
    throw new Error('unexpected exchange-rate payload');
  }
  /* the API quotes "1 CNY = n foreign units"; invert for "1 unit -> CNY" */
  const toCNY = { CNY: 1 };
  for (const [code, value] of Object.entries(payload.rates)) {
    if (/^[A-Z]{3}$/.test(code) && Number(value) > 0) {
      toCNY[code] = 1 / Number(value);
    }
  }
  return { toCNY, asOf: payload.time_last_update_utc || '' };
}

/* ---------- build / validate ---------- */

function build(priceHtml, rateText) {
  const table = parsePrices(priceHtml);
  const { toCNY, asOf } = parseRates(rateText);

  const regions = [];
  const missing = [];
  for (const r of REGIONS) {
    const row = table.get(norm(r.apple || r.name));
    if (!row) { missing.push(r.name); continue; }
    if (!(row.currency in toCNY)) { missing.push(`${r.name} (${row.currency})`); continue; }
    regions.push({
      name: r.name,
      iso: r.iso,
      currency: row.currency,
      prices: row.prices
    });
  }
  if (missing.length) throw new Error('unresolved regions: ' + missing.join(', '));
  if (regions.length < 50) throw new Error('price table parsed too few rows: ' + regions.length);

  const used = [...new Set(regions.map((r) => r.currency))];
  const rates = { CNY: 1 };
  for (const c of used) rates[c] = Number(toCNY[c].toFixed(8));

  return {
    meta: {
      title: 'Cloud Storage Price Index',
      tiers: TIERS,
      base: 'CNY',
      pricesSource: PRICE_URL,
      ratesSource: RATE_URL,
      pricesUpdated: new Date().toISOString().slice(0, 10),
      ratesUpdated: asOf,
      note: 'Prices are monthly list prices gathered from public regional price lists. Rates are a dated snapshot.'
    },
    rates,
    regions
  };
}

function check(data) {
  const problems = [];
  if (!data || !Array.isArray(data.regions) || !data.meta || !data.rates) {
    throw new Error('bad JSON shape');
  }
  if (data.meta.base !== 'CNY' || data.rates.CNY !== 1) problems.push('base currency');
  if (data.meta.tiers.join() !== TIERS.join()) problems.push('tiers');
  if (data.regions.length < 50) problems.push('too few regions');
  for (const r of data.regions) {
    if (!/^[A-Z]{2}$/.test(r.iso)) problems.push(`iso ${r.name}`);
    if (!(r.currency in data.rates)) problems.push(`rate ${r.name}/${r.currency}`);
    for (const t of TIERS) {
      const v = r.prices[t];
      if (typeof v !== 'number' || !isFinite(v) || v <= 0) problems.push(`price ${r.name}/${t}`);
    }
  }
  if (problems.length) throw new Error('validation failed: ' + problems.join(', '));
  return data.regions.length;
}

/* ---------- cli ---------- */

if (process.argv.includes('--check')) {
  const n = check(JSON.parse(readFileSync(OUT, 'utf8')));
  console.log(`OK ${n} regions, ${Object.keys(JSON.parse(readFileSync(OUT, 'utf8')).rates).length} rates`);
} else {
  const priceHtml = curl(PRICE_URL);
  const rateText = curl(RATE_URL);
  const data = build(priceHtml, rateText);
  check(data);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`Wrote ${data.regions.length} regions / ${Object.keys(data.rates).length} rates -> ${OUT}`);
}
