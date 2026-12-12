import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';
import { parseEnvironment } from './src/core/config/environment';

// Validate configuration during build/start without making a network request.
parseEnvironment(process.env);

const isDevelopment = process.env.NODE_ENV !== 'production';

// Content Security Policy, kept to what the app loads: same-origin scripts,
// styles, images and fonts, and same-origin fetches (the catalog reads
// /api/catalog). No third-party origins are used.
//
// - script-src 'unsafe-inline': Next.js injects inline bootstrap scripts.
//   A nonce-based policy needs per-request middleware and gives up static
//   caching, so it is not used here.
// - script-src 'unsafe-eval' (dev only): React and Next dev tooling need eval.
// - style-src 'unsafe-inline': Next.js and React emit inline style tags/attrs.
// - frame-ancestors 'none': the app cannot be embedded in other sites
//   (clickjacking). This is the only directive that needs an HTTP header;
//   a <meta> tag cannot carry it.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};
export default config;
