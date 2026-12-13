// One-time copy of the old site texts (settings/landingPage in terrariumplantscatalog)
// into siteSettings/landingPage in orstinyverse. Values are copied as they are, without
// interpretation. Dry run by default: pass --apply and ACCESS_TOKEN to write.
const OLD = 'https://firestore.googleapis.com/v1/projects/terrariumplantscatalog/databases/(default)/documents/settings/landingPage';
const NEW = 'https://firestore.googleapis.com/v1/projects/orstinyverse/databases/(default)/documents/siteSettings/landingPage';
const apply = process.argv.includes('--apply');
const token = process.env.ACCESS_TOKEN ?? '';

function fromValue(v) {
  if (v === undefined || v === null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromValue);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, fromValue(x)]));
  return null;
}
function toValue(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(toValue) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, y]) => [k, toValue(y)])) } };
}
// Old gallery images are download URLs. Keep only the Storage path; the files were copied to the same path.
function storagePath(url) {
  const m = /\/o\/([^?]+)/.exec(url);
  if (!m) throw new Error(`no storage path in ${url}`);
  return decodeURIComponent(m[1]);
}

const res = await fetch(OLD);
if (!res.ok) throw new Error(`old read: HTTP ${res.status}`);
const raw = (await res.json()).fields ?? {};
const data = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, fromValue(v)]));
const { heroImageUrls = [], heroImageUrl, ...texts } = data;
const heroUrls = [...new Set([...heroImageUrls, heroImageUrl].filter(Boolean))];
const doc = { ...texts, heroImagePaths: heroUrls.map(storagePath) };

console.log(JSON.stringify({ mode: apply ? 'APPLY' : 'DRY RUN', fields: Object.keys(doc), doc }, null, 2));
if (!apply) process.exit(0);
if (!token) throw new Error('ACCESS_TOKEN is required with --apply');
const write = await fetch(NEW, {
  method: 'PATCH',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
  body: JSON.stringify({ fields: Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, toValue(v)])) }),
});
if (!write.ok) throw new Error(`write: HTTP ${write.status} ${await write.text()}`);
console.log('written: siteSettings/landingPage');
