// Public Firebase web config. These values identify the project and are not secrets;
// access is controlled by Firestore and Storage rules. Missing values throw, so a
// build without them fails loudly instead of showing an empty catalog.
export type FirebaseWebConfig = Readonly<{
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  appId: string;
}>;

const REQUIRED = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
] as const;

export function readFirebaseConfig(
  env: Readonly<Record<string, string | undefined>>,
): FirebaseWebConfig {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing Firebase config: ${missing.join(', ')}`);
  }
  return {
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY as string,
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN as string,
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID as string,
    storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET as string,
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID as string,
  };
}
