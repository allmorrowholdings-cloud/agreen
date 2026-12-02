import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { appPath } from '@/lib/app-path';

export const metadata: Metadata = {
  title: { absolute: 'About aGreen | Circular Economy and Resource Exchange | Allmorrow' },
  description: 'aGreen connects businesses, farmers, buyers and recovery partners to exchange surplus food, rescue perishable goods and trade recyclable materials in Ghana.',
  alternates: { canonical: 'https://www.allmorrow.com/aGreen/about' },
  openGraph: { title: 'About aGreen | Allmorrow', description: 'Making it easier to keep valuable resources in circulation.', url: 'https://www.allmorrow.com/aGreen/about', siteName: 'Allmorrow', images: ['https://www.allmorrow.com/social-b08/aGreen.jpg'] },
};

export default function About() {
  return <main className="ag-about-next">
    <section className="ag-b03-wrap ag-about-opening">
      <div><h1>More value.<br/>Less waste.</h1><p>Good resources should not go to waste simply because the right buyer, collection partner or market is out of reach.</p><p>aGreen brings those connections together.</p></div>
      <Image src={appPath('/cirquvo-resource-cta-ai.jpg')} width={960} height={720} alt="Agricultural produce ready for exchange" sizes="(max-width: 767px) 89vw, 45vw" priority/>
    </section>
    <section className="ag-about-band"><div className="ag-b03-wrap ag-about-split"><h2>Built for a circular economy.</h2><div><p>From farms and food businesses to processors and recovery partners, aGreen helps people find a productive next use for surplus goods and materials.</p><p>Our technology connects resource discovery, exchange, collection and tracking, making it easier to coordinate recovery instead of disposal.</p></div></div></section>
    <section className="ag-b03-wrap ag-about-services"><h2>Three ways to keep value moving.</h2><div className="ag-about-grid">
      <Link href="/marketplace"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-4-4m4 4-4 4M19 16H5l4 4m-4-4 4-4"/></svg><h3>Exchange</h3><p>Connect surplus food, by-products and reusable materials with buyers.</p></Link>
      <Link href="/rescue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V11M12 16C4 16 3 11 3 5c6 0 10 3 9 11ZM12 12c0-6 4-9 9-9 0 6-3 9-9 9Z"/></svg><h3>Rescue</h3><p>Help time-sensitive resources find a productive use before they spoil.</p></Link>
      <Link href="/trade-waste"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 3-2 4 7m0-4v4h-4M20 12l2 4-3 4h-7m3-3-3 3 3 3M8 20H5l-3-5 4-7m-4 2 4-2 2 4"/></svg><h3>Trade waste</h3><p>Request collection of sorted materials and track their recovery.</p></Link>
    </div></section>
    <section className="ag-about-band"><div className="ag-b03-wrap ag-about-split"><h2>Technology with purpose.</h2><div><p>Developed by Allmorrow, aGreen starts in Ghana with a vision for resource exchange that can serve communities and businesses across borders.</p><Link className="btn cq-btn-primary" href="/marketplace">Explore marketplace</Link></div></div></section>
  </main>;
}
