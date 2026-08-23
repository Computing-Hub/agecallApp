import type { NextConfig } from 'next'

/**
 * Security headers are set here rather than in middleware: middleware is a routing
 * convenience, not a security boundary, and these must apply to every response including
 * static assets.
 */
const isDevelopment = process.env.NODE_ENV !== 'production'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  {
    // No external scripts, styles or frames. Relaxed only for the inline styles Next emits.
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // React's development build needs eval() to reconstruct callstacks. It is never
      // needed in a production build, so the allowance stops at the dev server.
      `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // This app is a subdirectory of a repository that has its own lockfile at the root,
  // so the workspace root has to be stated rather than inferred.
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
