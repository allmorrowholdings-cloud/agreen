import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
 const root='https://www.allmorrow.com/aGreen';
 return ['', '/about', '/marketplace', '/contact'].map(path=>({url:root+path}));
}
