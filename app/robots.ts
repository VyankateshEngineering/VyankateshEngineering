import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vyankateshengg.com';
  const baseUrl = rawUrl.includes('vyankateshengg.com') ? 'https://www.vyankateshengg.com' : (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/catalogue-print/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
