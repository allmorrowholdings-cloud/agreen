import type { NextConfig } from 'next';
import path from 'node:path';
import { withSentryConfig } from '@sentry/nextjs';

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_AGREEN_MOUNT === 'true' ? '/aGreen' : '',
  output: process.env.VERCEL === '1' ? undefined : 'standalone',
  outputFileTracingRoot: path.join(process.cwd(), '../..'),
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '8mb' } },
  async headers() {
    return [{source: '/api/:path*', headers: [{key: 'Cache-Control', value: 'private, no-store'}, {key: 'X-Robots-Tag', value: 'noindex, nofollow'}]}, ...['dashboard','listings','matches','demand','orders','move','impact','organization','settings','admin','rescue','exchange','onboarding','notifications','trade-waste','city','collector','events','hubs','infrastructure','learn','missions','producer','trace-center','wallet','entry','signin','signup','forgot-password','reset-password'].map(route=>({source: `/${route}/:path*`,headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]})), {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }
      ]
    }];
  }
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  disableLogger: true
});
