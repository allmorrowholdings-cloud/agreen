import type { Metadata, Viewport } from 'next';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';
import './design.css';
import './public-b03.css';
import './corporate-footer.css';
import { appPath, basePath } from '@/lib/app-path';
import { Nav } from '@/components/Nav';
import { Footer } from '@/components/Footer';
import { PwaRegister } from '@/components/PwaRegister';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: { default: 'aGreen — Value, before waste.', template: '%s · aGreen' },
  description: 'Resource intelligence and exchange network that keeps food, surplus goods and materials in productive circulation.',
  applicationName: 'aGreen',
  manifest: basePath ? appPath('/manifest.webmanifest') : undefined,
  icons: { icon: [{ url: appPath('/icon-192.png'), type: 'image/png', sizes: '192x192' }, { url: appPath('/icon-512.png'), type: 'image/png', sizes: '512x512' }], apple: appPath('/apple-touch-icon.png') },
  openGraph: { title: 'aGreen — Value, before waste.', description: 'Find the next market, buyer or productive use before value disappears.', type: 'website' },
  robots: { index: true, follow: true }
};
export const viewport: Viewport = {themeColor: '#fafafa', viewportFit: 'cover', colorScheme: 'light dark'};
const restoreTheme = "try{const installed=matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone===true;const t=installed&&localStorage.getItem('agreen.theme')==='dark'?'dark':'light';document.documentElement.dataset.installed=String(installed);document.documentElement.dataset.theme=t;document.documentElement.dataset.bsTheme=t}catch{}";
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html: restoreTheme}}/></head>
    <body><PwaRegister/><Nav/>{children}<Footer/></body></html>;
}
