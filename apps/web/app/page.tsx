import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { appPath } from '@/lib/app-path';

const modules = [
  {href:'/marketplace',title:'Exchange',copy:'Discover surplus food, reusable materials and by-products.',icon:'exchange'},
  {href:'/rescue',title:'Rescue',copy:'Find a productive use for time-sensitive surplus.',icon:'rescue'},
  {href:'/trade-waste',title:'Trade waste',copy:'Request collection of sorted materials.',icon:'waste'},
  {href:'/exchange/new',title:'List a resource',copy:'Make available resources visible to potential buyers.',icon:'list'},
  {href:'/move',title:'Logistics',copy:'Coordinate the movement of resources.',icon:'move'},
  {href:'/listings',title:'Your listings',copy:'Manage your organisation’s listed resources.',icon:'manage'},
];
const paths: Record<string, React.ReactNode> = {
  exchange:<><path d="M5 8h14l-4-4m4 4-4 4M19 16H5l4 4m-4-4 4-4"/></>,
  rescue:<><path d="M12 21V11M12 16C4 16 3 11 3 5c6 0 10 3 9 11ZM12 12c0-6 4-9 9-9 0 6-3 9-9 9Z"/></>,
  waste:<><path d="m9 4 3-2 4 7m0-4v4h-4M20 12l2 4-3 4h-7m3-3-3 3 3 3M8 20H5l-3-5 4-7m-4 2 4-2 2 4"/></>,
  list:<><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 9h8m-8 4h4m3 3h6m-3-3v6"/></>,
  move:<><path d="M3 6h12v12H3zM15 10h4l3 4v4h-7"/><circle cx="7" cy="18" r="2" fill="var(--ag-paper)"/><circle cx="18" cy="18" r="2" fill="var(--ag-paper)"/></>,
  manage:<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></>,
};
export default function Home() {
  return <main className="ag-home ag-b03-home">
    <section className="ag-b03-hero" aria-labelledby="ag-title">
      <div className="ag-b03-wrap ag-b03-hero-grid">
        <div className="ag-b03-copy"><h1 id="ag-title">Value, <em>before waste.</em></h1><p>Find the next buyer or productive use for surplus food and materials.</p>
          <div className="ag-b03-actions"><Link className="btn cq-btn-primary" href="/marketplace">Explore marketplace <ArrowUpRight size={18} aria-hidden="true"/></Link><Link className="btn cq-btn-outline" href="/exchange/new">List a resource</Link></div>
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
