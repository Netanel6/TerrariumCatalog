import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-orstinyverse',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'plants/p1'), {
      title: 'Seed plant',
      price: 80,
    });
    await setDoc(doc(context.firestore(), 'slugIndex/seed-plant'), {
      plantId: 'p1',
    });
  });
});

describe('public content', () => {
  it('lets an anonymous visitor read plants', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'plants/p1')));
  });

  it('blocks an anonymous visitor from writing plants', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(db, 'plants/p2'), { title: 'x' }));
  });

  it('blocks a signed-in user without the admin claim from writing', async () => {
    const db = env.authenticatedContext('user-1').firestore();
    await assertFails(setDoc(doc(db, 'plants/p2'), { title: 'x' }));
  });

  it('allows the admin claim to write plants', async () => {
    const db = env.authenticatedContext('owner', { admin: true }).firestore();
    await assertSucceeds(setDoc(doc(db, 'plants/p2'), { title: 'x' }));
  });

  it('blocks an anonymous visitor from writing site settings', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(
      setDoc(doc(db, 'siteSettings/main'), { whatsappUrl: 'https://x' }),
    );
  });

  it('allows an anonymous visitor to read site settings', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'siteSettings/main'), {
        aboutText: 'x',
      });
    });
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'siteSettings/main')));
  });
});

describe('slug index', () => {
  it('blocks anonymous reads of the slug index', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'slugIndex/seed-plant')));
  });

  it('blocks non-admin writes to the slug index', async () => {
    const db = env.authenticatedContext('user-1').firestore();
    await assertFails(setDoc(doc(db, 'slugIndex/new'), { plantId: 'p2' }));
  });
});

describe('default deny', () => {
  it('denies reads of unknown collections', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'orders/o1')));
  });
});
