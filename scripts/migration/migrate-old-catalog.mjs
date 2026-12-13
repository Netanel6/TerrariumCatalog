// One-time migration: old Firebase project (terrariumplantscatalog) -> new (orstinyverse).
// Default is a dry run: it reads the old project and prints the plan, and writes nothing.
// Pass --apply to write Firestore docs and copy images to the new Storage bucket.
// Writes need an access token with admin rights on orstinyverse:
//   ACCESS_TOKEN=$(gcloud auth print-access-token) node scripts/migration/migrate-old-catalog.mjs --apply
// Flags: --apply, --exclude-hidden (skip plants with showOnWebsite=false; default keeps them).

const OLD_PROJECT = 'terrariumplantscatalog';
const OLD_BUCKET = 'terrariumplantscatalog.firebasestorage.app';
const NEW_PROJECT = 'orstinyverse';
const NEW_BUCKET = 'orstinyverse.firebasestorage.app';
// Temporary category for every migrated plant. The owner assigns real categories later.
const PLACEHOLDER_CATEGORY = 'other';
const CATEGORIES = [
  { id: 'orchids', name: 'סחלבים', order: 1 },
  { id: 'mosses', name: 'טחבים', order: 2 },
  { id: 'ferns', name: 'שרכים', order: 3 },
  { id: 'climbers', name: 'מטפסים', order: 4 },
  { id: 'miniatures', name: 'מיניאטוריים', order: 5 },
  { id: 'other', name: 'אחר', order: 6 },
  { id: 'misc', name: 'שונות', order: 7 },
];

const apply = process.argv.includes('--apply');
const excludeHidden = process.argv.includes('--exclude-hidden');
const oldDocs = `https://firestore.googleapis.com/v1/projects/${OLD_PROJECT}/databases/(default)/documents`;
const newDocs = `https://firestore.googleapis.com/v1/projects/${NEW_PROJECT}/databases/(default)/documents`;
const token = process.env.ACCESS_TOKEN ?? '';

function fromValue(v) {
  if (v === undefined || v === null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(fromValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields ?? {});
  return null;
}
const fromFields = (fields) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromValue(v)]));

function toValue(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'string') return { stringValue: x };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(toValue) } };
  return { mapValue: { fields: toFields(x) } };
}
const toFields = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)]));

async function listOld(collection) {
  const out = [];
  let pageToken = '';
  do {
    const url = `${oldDocs}/${collection}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`old read ${collection}: HTTP ${res.status}`);
    const body = await res.json();
    out.push(...(body.documents ?? []));
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  return out;
}

function slugify(name, fallback) {
  const ascii = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return ascii || fallback;
}

// Old image URLs look like https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encoded path>?alt=media&token=...
function storagePathFromUrl(url) {
  const m = /\/o\/([^?]+)/.exec(url);
  if (!m) throw new Error(`cannot read storage path from ${url}`);
  return decodeURIComponent(m[1]);
}

async function buildPlan() {
  const oldPlants = await listOld('plants');
  const settingsRes = await fetch(`${oldDocs}/settings/landingPage`);
  const settings = settingsRes.ok ? fromFields((await settingsRes.json()).fields ?? {}) : {};

  const usedSlugs = new Set();
  const plants = [];
  const warnings = [];
  for (const doc of oldPlants) {
    const id = doc.name.split('/').pop();
    const f = fromFields(doc.fields ?? {});
    if (!f.name) { warnings.push(`${id}: no name, skipped`); continue; }
    if (excludeHidden && f.showOnWebsite === false) continue;
    const priceNumber = Number(String(f.price ?? '').trim());
    if (!Number.isInteger(priceNumber) || priceNumber < 0) warnings.push(`${id} (${f.name}): price "${f.price}" is not a whole number, set to 0`);
    let slug = slugify(f.name, `plant-${id.slice(0, 8).toLowerCase()}`);
    if (usedSlugs.has(slug)) slug = `${slug}-${id.slice(0, 8).toLowerCase()}`;
    usedSlugs.add(slug);
    const imageUrl = f.imageUrl ?? '';
    plants.push({
      id,
      slug,
      name: f.name,
      categoryId: PLACEHOLDER_CATEGORY,
      price: Number.isInteger(priceNumber) && priceNumber >= 0 ? priceNumber : 0,
      available: f.isAvailable === true,
      description: f.description ?? '',
      // Kept from the old document; the site does not read it yet. Owner to decide.
      showOnWebsite: f.showOnWebsite !== false,
      images: imageUrl ? [{ storagePath: storagePathFromUrl(imageUrl), alt: f.name }] : [],
      sourceUrl: imageUrl,
    });
  }

  // About-gallery images from the old settings (landing/hero/...).
  const heroUrls = [...(settings.heroImageUrls ?? []), settings.heroImageUrl].filter(Boolean);
  const heroImages = [...new Set(heroUrls)].map((url) => ({ storagePath: storagePathFromUrl(url), sourceUrl: url }));
  return { plants, heroImages, warnings };
}

async function writeDoc(collection, id, fields) {
  const res = await fetch(`${newDocs}/${collection}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ fields: toFields(fields) }),
  });
  if (!res.ok) throw new Error(`write ${collection}/${id}: HTTP ${res.status} ${await res.text()}`);
}

async function copyImage({ storagePath, sourceUrl }) {
  const src = await fetch(sourceUrl);
  if (!src.ok) throw new Error(`download ${storagePath}: HTTP ${src.status}`);
  const bytes = await src.arrayBuffer();
  const contentType = src.headers.get('content-type') ?? 'application/octet-stream';
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${NEW_BUCKET}/o?uploadType=media&name=${encodeURIComponent(storagePath)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': contentType, authorization: `Bearer ${token}` },
    body: bytes,
  });
  if (!res.ok) throw new Error(`upload ${storagePath}: HTTP ${res.status} ${await res.text()}`);
  return { storagePath, bytes: bytes.byteLength };
}

const { plants, heroImages, warnings } = await buildPlan();
const imageCount = plants.reduce((n, p) => n + p.images.length, 0);
console.log(JSON.stringify({
  mode: apply ? 'APPLY' : 'DRY RUN',
  categories: CATEGORIES.length,
  plants: plants.length,
  plantImages: imageCount,
  aboutGalleryImages: heroImages.length,
  hiddenPlantsIncluded: !excludeHidden,
  warnings,
}, null, 2));

if (!apply) {
  console.log('\nDry run: nothing written. Plants:');
  for (const p of plants) console.log(`${p.slug} | ${p.name} | ${p.price} | available=${p.available} | show=${p.showOnWebsite} | ${p.images[0]?.storagePath ?? 'NO IMAGE'}`);
  process.exit(0);
}

if (!token) throw new Error('ACCESS_TOKEN is required with --apply');
for (const c of CATEGORIES) await writeDoc('categories', c.id, { name: c.name, order: c.order });
for (const p of plants) {
  const { sourceUrl, id, ...data } = p;
  await writeDoc('plants', id, { ...data, images: p.images.map(({ storagePath, alt }) => ({ storagePath, alt })) });
}
for (const img of [...plants.flatMap((p) => p.images), ...heroImages]) {
  const source = img.sourceUrl ?? plants.find((p) => p.images.some((i) => i.storagePath === img.storagePath))?.sourceUrl;
  const result = await copyImage({ storagePath: img.storagePath, sourceUrl: source });
  console.log(`copied ${result.storagePath} (${result.bytes} bytes)`);
}
console.log(`done: ${CATEGORIES.length} categories, ${plants.length} plants, ${imageCount + heroImages.length} files`);
