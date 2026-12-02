import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { appPath } from '@/lib/app-path';
import { InstallButton } from '@/components/InstallButton';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'aGreen | Circular Economy, Surplus Exchange & Waste Trading | Allmorrow' },
  description: 'aGreen by Allmorrow connects surplus food, agricultural by-products and reusable materials with buyers and collection opportunities. Explore resource exchange, surplus rescue and waste trading in Ghana.',
  alternates: { canonical: 'https://www.allmorrow.com/aGreen' },
  openGraph: { title: 'aGreen | Circular Economy & Resource Exchange', description: 'Find the next productive use for surplus food and materials.', url: 'https://www.allmorrow.com/aGreen', siteName: 'Allmorrow', type: 'website', images: [{url: 'https://www.allmorrow.com/social-b08/aGreen.jpg', width:1200,height:630,alt:'aGreen by Allmorrow'}] },
  twitter: {card:'summary_large_image',title:'aGreen | Circular Economy & Resource Exchange',description:'Exchange surplus resources, rescue food and trade waste.',images:['https://www.allmorrow.com/social-b08/aGreen.jpg']}
};

const modules = [
  {href:'/marketplace',title:'Exchange',copy:'Discover surplus food, reusable materials and by-products.',icon:'exchange'},
  {href:'/rescue',title:'Rescue',copy:'Find a productive use for time-sensitive surplus.',icon:'rescue'},
  {href:'/trade-waste',title:'Trade waste',copy:'Request collection of sorted materials.',icon:'waste'},
];
const paths: Record<string, React.ReactNode> = {
  exchange:<><path d="M5 8h14l-4-4m4 4-4 4M19 16H5l4 4m-4-4 4-4"/></>,
  rescue:<><path d="M12 21V11M12 16C4 16 3 11 3 5c6 0 10 3 9 11ZM12 12c0-6 4-9 9-9 0 6-3 9-9 9Z"/></>,
  waste:<><path d="m9 4 3-2 4 7m0-4v4h-4M20 12l2 4-3 4h-7m3-3-3 3 3 3M8 20H5l-3-5 4-7m-4 2 4-2 2 4"/></>,
};
export default function Home() {
  return <main className="ag-home ag-b03-home">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'WebApplication','@id':'https://www.allmorrow.com/aGreen#product',name:'aGreen',url:'https://www.allmorrow.com/aGreen',description:'Circular economy and resource exchange platform for surplus food and reusable materials.',applicationCategory:'BusinessApplication',operatingSystem:'Web',publisher:{'@type':'Organization','@id':'https://www.allmorrow.com/#organization',name:'Allmorrow',url:'https://www.allmorrow.com/'}},{'@type':'WebPage','@id':'https://www.allmorrow.com/aGreen#webpage',url:'https://www.allmorrow.com/aGreen',name:'aGreen | Circular Economy & Resource Exchange',mainEntity:{'@id':'https://www.allmorrow.com/aGreen#product'},isPartOf:{'@id':'https://www.allmorrow.com/#website'}}]})}}/>
    <section className="ag-b03-hero" aria-labelledby="ag-title">
      <div className="ag-b03-wrap ag-b03-hero-grid">
        <div className="ag-b03-copy"><h1 id="ag-title">Value, <span>before waste.</span></h1><p>Find the next buyer or productive use for surplus food and materials.</p>
          <div className="ag-b03-actions"><Link className="btn cq-btn-primary" href="/marketplace">Explore marketplace <ArrowUpRight size={18} aria-hidden="true"/></Link><InstallButton/></div>
        </div>
        <figure className="ag-b03-art"><Image src={appPath('/cirquvo-resource-cta-ai.jpg')} alt="Agricultural produce ready for exchange" width={960} height={720} priority sizes="(max-width: 767px) 89vw, 45vw"/></figure>
      </div>
    </section>
    <section className="ag-b03-wrap ag-b03-services" aria-labelledby="ag-services-title">
      <div className="ag-b03-section-head"><h2 id="ag-services-title">Keep resources in circulation.</h2><p>From surplus to supply, find the next opportunity.</p></div>
      <div className="ag-b03-module-grid">{modules.map(({href,title,copy,icon})=><Link className="ag-b03-module" href={href} key={href}><svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[icon]}</svg><h3>{title}</h3><p>{copy}</p><ArrowUpRight className="ag-b03-arrow" size={20} aria-hidden="true"/></Link>)}</div>
    </section>
    <section className="ag-b03-closing"><div className="ag-b03-wrap"><h2>Make resources count.</h2><p>Connect with the aGreen network.</p><Link className="btn cq-btn-primary" href="/signup">Join aGreen <ArrowUpRight size={18} aria-hidden="true"/></Link><Link className="ag-b03-textlink" href="/about">About aGreen</Link></div></section>
  </main>;
}
