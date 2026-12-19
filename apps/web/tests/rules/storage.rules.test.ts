import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

let env: RulesTestEnvironment;
const bytes = new Uint8Array([1, 2, 3]);
const image = { contentType: 'image/jpeg' };

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-orstinyverse',
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (context) => {
    await uploadBytes(ref(context.storage(), 'plants/seed.jpg'), bytes, image);
  });
});

describe('reads', () => {
  it('lets an anonymous visitor read an image', async () => {
    const storage = env.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(storage, 'plants/seed.jpg')));
  });
});

describe('writes', () => {
  it('blocks an anonymous visitor from uploading', async () => {
    const storage = env.unauthenticatedContext().storage();
    await assertFails(
      uploadBytes(ref(storage, 'plants/new.jpg'), bytes, image),
    );
  });

  it('blocks a signed-in user without the admin claim from uploading', async () => {
    const storage = env.authenticatedContext('user-1').storage();
    await assertFails(
      uploadBytes(ref(storage, 'plants/new.jpg'), bytes, image),
    );
  });

  it('allows the admin claim to upload an image', async () => {
    const storage = env
      .authenticatedContext('owner', { admin: true })
      .storage();
    await assertSucceeds(
      uploadBytes(ref(storage, 'plants/new.jpg'), bytes, image),
    );
  });

  it('blocks the admin claim from uploading a non-image file', async () => {
    const storage = env
      .authenticatedContext('owner', { admin: true })
      .storage();
    await assertFails(
      uploadBytes(ref(storage, 'plants/new.txt'), bytes, {
        contentType: 'text/plain',
      }),
    );
  });

  it('blocks anonymous deletes', async () => {
    const storage = env.unauthenticatedContext().storage();
    await assertFails(deleteObject(ref(storage, 'plants/seed.jpg')));
  });

  it('blocks a signed-in user without the admin claim from deleting', async () => {
    const storage = env.authenticatedContext('user-1').storage();
    await assertFails(deleteObject(ref(storage, 'plants/seed.jpg')));
  });

  it('allows the admin claim to delete an image', async () => {
    const storage = env
      .authenticatedContext('owner', { admin: true })
      .storage();
    await assertSucceeds(deleteObject(ref(storage, 'plants/seed.jpg')));
  });
});
