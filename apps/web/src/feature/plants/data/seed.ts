import type { PlantDocument } from './plant-mapper';

// Reference data ported from the approved mockup. Enter these in Firestore by hand
// (or import them once with the owner's admin tooling). The web app does not write.
// Plants 1 and 2 share a name, so their slugs differ by size.
// Images are not included yet: the owner adds photos in Storage later.

export const seedCategories: ReadonlyArray<{
  id: string;
  name: string;
  order: number;
}> = [
  { id: 'orchids', name: 'סחלבים', order: 1 },
  { id: 'mosses', name: 'טחבים', order: 2 },
  { id: 'ferns', name: 'שרכים', order: 3 },
  { id: 'climbers', name: 'מטפסים', order: 4 },
  { id: 'miniatures', name: 'מיניאטוריים', order: 5 },
  { id: 'other', name: 'אחר', order: 6 },
  { id: 'misc', name: 'שונות', order: 7 },
];

export const seedPlants: ReadonlyArray<{ id: string; doc: PlantDocument }> = [
  {
    id: '1',
    doc: {
      slug: 'macodes-petola-small',
      name: 'סחלב תכשיט Macodes Petola',
      categoryId: 'orchids',
      price: 100,
      salePrice: 80,
      available: true,
      size: 'גודל קטן',
      description:
        'סחלב תכשיט בעל עלים קטיפתיים המעוטרים ברשת עורקים זהובים ומבריקים המזכירים ברקים. בשונה מסחלבים רבים, הוא מגודל בעיקר בזכות מראה העלווה ולא בזכות הפריחה. ארץ מקור: תאילנד, מלזיה, אינדונזיה, הפיליפינים ודרום יפן.',
    },
  },
  {
    id: '2',
    doc: {
      slug: 'macodes-petola-large',
      name: 'סחלב תכשיט Macodes Petola',
      categoryId: 'orchids',
      price: 150,
      available: true,
      description:
        'סחלב תכשיט בעל עלים קטיפתיים המעוטרים ברשת עורקים זהובים ומבריקים המזכירים ברקים. גודל גדול.',
    },
  },
  {
    id: '3',
    doc: {
      slug: 'ludisia-spiderman',
      name: 'סחלב תכשיט Ludisia Spiderman',
      categoryId: 'orchids',
      price: 80,
      available: true,
      description:
        'סחלב תכשיט בעל עלים כהים וקטיפתיים המעוטרים ברשת עורקים בהירים. הניגוד בין צבע העלים לעורקים מדגיש את הדוגמה הייחודית שלהם. ארץ מקור: דרום סין ודרום־מזרח אסיה.',
    },
  },
  {
    id: '4',
    doc: {
      slug: 'marcgravia-umbellata',
      name: 'Marcgravia Umbellata',
      categoryId: 'climbers',
      price: 40,
      available: true,
      description:
        'צמח מטפס מיערות הגשם הטרופיים, בעל שורשי אחיזה המאפשרים לו לטפס על גזעים, ענפים, קליפות שעם וקירות טרריום מחוספסים. מתאים גם לכיסוי הקרקע. ארץ מקור: האנטילים הקטנים.',
    },
  },
  {
    id: '5',
    doc: {
      slug: 'pyrrosia-nummularifolia',
      name: 'Pyrrosia Nummularifolia',
      categoryId: 'ferns',
      price: 45,
      salePrice: 35,
      available: true,
      description:
        'שרך אפיפיטי זוחל בעל עלים קטנים, מעוגלים ובשרניים, המכוסים בשערות זעירות המעניקות להם מרקם ייחודי. בטבע הוא גדל על עצים וסלעים, וניתן לגדל אותו על קליפות שעם, ענפים ומשטחי סלע.',
    },
  },
  {
    id: '6',
    doc: {
      slug: 'ficus-quercifolia',
      name: 'Ficus quercifolia',
      categoryId: 'climbers',
      price: 30,
      available: false,
      description:
        'פיקוס מיניאטורי זוחל ומטפס בעל עלים זעירים ומפורצים המזכירים בצורתם עלי אלון. מתאים הן ליצירת מרבד ירוק וצפוף על הקרקע והן לטיפוס באמצעות שורשי אחיזה.',
    },
  },
  {
    id: '7',
    doc: {
      slug: 'begonia-negrosensis',
      name: 'Begonia Negrosensis',
      categoryId: 'other',
      price: 35,
      available: true,
      description:
        'בגוניה טרופית בעלת עלים ירוקים כהים ומבריקים, המעוטרים לרוב בנקודות לבנות או ורודות. דוגמת הנקודות יוצרת ניגוד בולט על רקע העלווה הכהה. ארץ מקור: הפיליפינים.',
    },
  },
  {
    id: '8',
    doc: {
      slug: 'saxifraga-yakushima',
      name: "Saxifraga stolonifera 'yakushima'",
      categoryId: 'other',
      price: 80,
      available: true,
      description:
        'סקסיפרגה מיניאטורית בעלת צמיחה נמוכה וצפופה, בעלת עלים מעוגלים המשלבים גווני ירוק, זהב, ברונזה ובורדו, המעוטרים ברשת עורקים כסופים. מתפשטת ויוצרת מרבד צמחי.',
    },
  },
  {
    id: '9',
    doc: {
      slug: 'labisia-riau',
      name: 'Labisia sp riau',
      categoryId: 'other',
      price: 55,
      available: true,
      size: 'גודל קטן',
      description:
        'צמח קרקעי טרופי המתאפיין בעלווה המשנה את צבעה במהלך התפתחותה. העלים הצעירים מופיעים בגווני ורוד ואדמדם, ובהתבגרותם מקבלים גוון ירוק כהה. גדל בסביבות מוצלות ולחות.',
    },
  },
  {
    id: '10',
    doc: {
      slug: 'sinningia-pusilla',
      name: 'Sinningia Pusilla',
      categoryId: 'other',
      price: 30,
      available: true,
      description:
        '5 יחידות בעציץ. צמח פקעתי מיקרו־מיניאטורי, השייך למשפחת הגסנריים. הוא גדל לגובה של 2-5 ס״מ בלבד, ומפתח עלים ירוקים זעירים ופרחים קטנים.',
    },
  },
  {
    id: '11',
    doc: {
      slug: 'sphagnum-moss',
      name: 'ספגנום מוס חי',
      categoryId: 'mosses',
      price: 30,
      available: true,
      description: '',
    },
  },
  {
    id: '12',
    doc: {
      slug: 'cushion-moss',
      name: 'טחב כריות',
      categoryId: 'mosses',
      price: 30,
      available: true,
      description: '',
    },
  },
  {
    id: '13',
    doc: {
      slug: 'lemmaphyllum-microphyllum',
      name: 'Lemmaphyllum Microphyllum',
      categoryId: 'ferns',
      price: 55,
      available: true,
      description:
        'שרך אפיפיטי מיניאטורי עם עלים קטנים ועגולים. מתאים לגידול על קליפות שעם, גזעים, ענפים וסלעים, וכן על פני מצע מאוורר.',
    },
  },
  {
    id: '14',
    doc: {
      slug: 'green-marcgravia',
      name: 'Green Marcgravia',
      categoryId: 'climbers',
      price: 30,
      available: true,
      description:
        'צמח טרופי מטפס וזוחל בעל עלים ירוקים המסודרים לאורך הגבעול ונצמדים למשטח במהלך הצמיחה. מתאים הן לכיסוי הקרקע והן לטיפוס.',
    },
  },
  {
    id: '15',
    doc: {
      slug: 'rabbit-foot-fern',
      name: 'שרך רגל ארנב',
      categoryId: 'ferns',
      price: 25,
      available: false,
      description:
        'שרך אפיפיטי בעל עלווה ירוקה. קני השורש השעירים הזוחלים מעל פני המצע מזכירים כפות רגליים של ארנב.',
    },
  },
];
