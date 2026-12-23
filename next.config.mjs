/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

// Note: Content-Security-Policy (with upgrade-insecure-requests) and HSTS are applied
// dynamically in middleware.ts based on actual request protocol so local HTTP LAN previews
// on phones (e.g. http://192.168.x.x:3000) aren't upgraded to HTTPS and stripped of CSS/JS.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-origin',
  },
  {
    key: 'X-Permitted-Cross-Domain-Policies',
    value: 'none',
  },
];

const nextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    loader: 'custom',
    loaderFile: './lib/cf-image-loader.js',
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    deviceSizes: [640, 1280],
    imageSizes: [384],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/api/(auth|inquiries)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      ...(isProd
        ? [
            {
              source: '/:path*.(jpg|jpeg|png|webp|avif|svg|ico|woff|woff2|css|js)',
              headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
              ],
            },
            {
              source: '/:path*.pdf',
              headers: [
                { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
                { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
              ],
            },
          ]
        : []),
    ];
  },
};

export default nextConfig;
