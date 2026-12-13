// Adds an empty salePrice (null) to every plant document that lacks one, so the owner can fill it in.
// null means "no sale": the app reads null as missing (see plant-mapper.ts).
// Dry run by default. Usage: ACCESS_TOKEN=$(gcloud auth print-access-token) node scripts/migration/add-sale-price.mjs --apply
// Writes only the salePrice field. Every other field is left alone.

const PROJECT = 'orstinyverse';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const token = process.env.ACCESS_TOKEN;
if (!token) {
  console.error('ACCESS_TOKEN is required.');
  process.exit(1);
}
const apply = process.argv.includes('--apply');
const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

async function listPlants() {
  const docs = [];
  let pageToken = '';
  do {
    const url = `${BASE}/plants?pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`list failed: ${res.status}`);
    const body = await res.json();
    docs.push(...(body.documents ?? []));
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  return docs;
}

const plants = await listPlants();
const missing = plants.filter(
  (doc) => !doc.fields || !('salePrice' in doc.fields),
);
console.log(`plants: ${plants.length}, without salePrice: ${missing.length}`);
for (const doc of missing) console.log(`  ${doc.name.split('/').pop()}`);

if (!apply) {
  console.log(
    'Dry run. Nothing written. Add --apply to write salePrice: null.',
  );
  process.exit(0);
}

for (const doc of missing) {
  const id = doc.name.split('/').pop();
  const url = `${BASE}/plants/${id}?updateMask.fieldPaths=salePrice`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields: { salePrice: { nullValue: null } } }),
  });
  if (!res.ok) throw new Error(`patch ${id} failed: ${res.status}`);
  console.log(`written: ${id}`);
}
console.log(`done: ${missing.length} written`);
