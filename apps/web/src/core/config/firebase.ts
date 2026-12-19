// Public Firebase web configs for the two projects, copied from the Firebase console:
// dev = orstinyverse-dev, prod = orstinyverse. These values identify the project and are
// not secrets; Firestore and Storage rules control access.
// The build picks one with NEXT_PUBLIC_APP_ENV. Fail closed: only the exact value
// 'prod' selects prod; missing, empty or 'dev' selects dev; anything else throws.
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

export const FIREBASE_DEV: FirebaseWebConfig = {
  apiKey: 'AIzaSyBttX4ubYYnTM0CxAHog5GW0u1K5U23aqw',
  authDomain: 'orstinyverse-dev.firebaseapp.com',
  projectId: 'orstinyverse-dev',
  storageBucket: 'orstinyverse-dev.firebasestorage.app',
  appId: '1:696666751191:web:ec2c11c42ea0eda774b092',
};

export const FIREBASE_PROD: FirebaseWebConfig = {
  apiKey: 'AIzaSyBCMI2DG5_7g_GQexpcO5jcWkqvenW9Ukk',
  authDomain: 'orstinyverse.firebaseapp.com',
  projectId: 'orstinyverse',
  storageBucket: 'orstinyverse.firebasestorage.app',
  appId: '1:962427703278:web:046b1826e2a95b83ab08ff',
};

function assertAppEnv(appEnv: string | undefined): void {
  if (
    appEnv !== undefined &&
    appEnv !== '' &&
    appEnv !== 'dev' &&
    appEnv !== 'prod'
  ) {
    throw new Error(
      `Invalid NEXT_PUBLIC_APP_ENV "${appEnv}": use "dev" or "prod" exactly`,
    );
  }
}

export function selectFirebaseConfig(
  env: Readonly<Record<string, string | undefined>>,
): FirebaseWebConfig {
  const appEnv = env.NEXT_PUBLIC_APP_ENV;
  assertAppEnv(appEnv);
  return appEnv === 'prod' ? FIREBASE_PROD : FIREBASE_DEV;
}

// The runtime export repeats the selection inline on purpose: Next inlines the literal
// process.env.NEXT_PUBLIC_APP_ENV, and the bundler can then drop the unused project's
// config so a prod bundle holds no dev ids (and the reverse). Tests keep both in sync.
const appEnv = process.env.NEXT_PUBLIC_APP_ENV;
assertAppEnv(appEnv);
export const firebaseWebConfig: FirebaseWebConfig =
  appEnv === 'prod' ? FIREBASE_PROD : FIREBASE_DEV;

// True only for a prod build. Inlined like firebaseWebConfig, so UI that depends on it
// (the DEV banner) is removed from a prod bundle.
export const isProdBuild: boolean = appEnv === 'prod';
