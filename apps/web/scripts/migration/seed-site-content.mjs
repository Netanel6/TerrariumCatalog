// Adds the About and Pickup fields to siteSettings/landingPage. Dry run by default.
// Usage: node scripts/migration/seed-site-content.mjs --project dev|prod            (dry run)
//        ACCESS_TOKEN=$(gcloud auth print-access-token) node scripts/migration/seed-site-content.mjs --project dev|prod --apply
// --project is required; there is no default, so a write never targets a project by accident.
// Writes only these fields; every other field in the document is left alone.

const PROJECTS = { dev: 'orstinyverse-dev', prod: 'orstinyverse' };
const flagIndex = process.argv.indexOf('--project');
const projectName = flagIndex === -1 ? undefined : process.argv[flagIndex + 1];
if (!Object.hasOwn(PROJECTS, projectName ?? '')) {
  console.error('--project dev|prod is required (no default).');
  process.exit(2);
}
const PROJECT = PROJECTS[projectName];
const DOC = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/siteSettings/landingPage`;

const str = (value) => ({ stringValue: value });
const item = (title, subtitle, icon) => ({
  mapValue: {
    fields: { title: str(title), subtitle: str(subtitle), icon: str(icon) },
  },
});

const WHATSAPP_URL =
  'https://wa.me/972525381565?text=' +
  encodeURIComponent('שלום, אשמח לשמוע עוד');

const fields = {
  whatsappUrl: str(WHATSAPP_URL),
  orderGreeting: str('שלום, אשמח להזמין:'),
  catalogTitle: str('הקטלוג'),
  catalogIntro: str('סמנו צמחים שמעניינים אתכם ושלחו את הרשימה לווטסאפ.'),
  aboutText: str(''),
  aboutCallText: str('ראיתם צמח שמעניין אתכם? רוצים להתייעץ?'),
  aboutCallButton: str('דברו איתי בוואטסאפ'),
  aboutCatalogButton: str('לקטלוג הצמחים'),
  pickupTitle: str('איסוף'),
  pickupOptionsTitle: str('אפשרויות איסוף'),
  pickupOptions: {
    arrayValue: {
      values: [
        item('איסוף מרמת גן', 'בתיאום מראש', 'pin'),
        item('איסוף מאזור הבורסה', 'קו רכבת, בהזמנה ותשלום מראש', 'box'),
        item('איסוף מראשון לציון', 'בסופ״ש, בהזמנה ותשלום מראש', 'calendar'),
      ],
    },
  },
  goodToKnowTitle: str('טוב לדעת'),
  goodToKnow: {
    arrayValue: {
      values: [
        item('ניתן לבקש תמונה', 'של הצמח הספציפי שתקבלו בפרטי', 'photo'),
        item(
          'רוצים לשמור צמח?',
          'שמירת צמחים מתאפשרת לאחר תשלום מראש',
          'bookmark',
        ),
      ],
    },
  },
  pickupCallButton: str('דברו איתי בוואטסאפ'),
};

const apply = process.argv.includes('--apply');
const names = Object.keys(fields);
const mask = names
  .map((n) => `updateMask.fieldPaths=${encodeURIComponent(n)}`)
  .join('&');

console.log(`Target project: ${PROJECT} (${projectName})`);
if (!apply) {
  console.log('Dry run. Would write:', names.join(', '));
  console.log(JSON.stringify(fields, null, 2));
  process.exit(0);
}

const token = process.env.ACCESS_TOKEN;
if (!token) throw new Error('ACCESS_TOKEN is required with --apply');

const response = await fetch(`${DOC}?${mask}`, {
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ fields }),
});
if (!response.ok) {
  console.error(response.status, await response.text());
  process.exit(1);
}
console.log('Written:', names.join(', '));
