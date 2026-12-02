import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/aGreen/', scope: '/aGreen/', start_url: '/aGreen/dashboard',
    name: 'aGreen', short_name: 'aGreen', description: 'Value, before waste.',
    display: 'standalone', background_color: '#fafafa', theme_color: '#fafafa',
    icons: [192, 512].map(size => ({src: `/aGreen/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png'}))
  };
}
