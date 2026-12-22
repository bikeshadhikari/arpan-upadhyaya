// Next.js settings: the static admin dashboard lives in public/admin.
const security = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
];
const adminHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Cache-Control', value: 'no-store' }
];

export default {
  poweredByHeader: false,
  reactStrictMode: true,
  async rewrites() {
    return [{ source: '/admin', destination: '/admin/index.html' }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/admin', headers: adminHeaders },
      { source: '/admin/:path*', headers: adminHeaders },
      { source: '/lib/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] }
    ];
  }
};
