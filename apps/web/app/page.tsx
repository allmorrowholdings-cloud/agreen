import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { appPath } from '@/lib/app-path';

const modules = [
  ['/marketplace','Exchange','Browse surplus food, reusable materials and by-products.'],
  ['/rescue','Rescue','List perishable supply while it can still reach a buyer.'],
  ['/trade-waste','Trade Waste','Submit a collection request for sorted materials.']
];
export default function Home() {
  return <main className="ag-home">
    <section className="ag-hero">
      <div><h1>Value, before waste.</h1><p>Find a buyer for surplus food and materials, arrange collection and track the recovered value.</p>
        <Link className="btn cq-btn-primary" href="/marketplace">Explore marketplace <ArrowUpRight size={18}/></Link>
      </div>
      <Image src={appPath('/cirquvo-resource-cta-ai.jpg')} alt="Agricultural produce ready for exchange" width={960} height={720} priority sizes="(max-width: 768px) 90vw, 45vw"/>
    </section>
    <section className="ag-directory" aria-label="Explore aGreen">{modules.map(([href,title,copy])=><Link href={href} key={href}><h2>{title}</h2><p>{copy}</p><ArrowUpRight aria-hidden="true"/></Link>)}</section>
  </main>;
}
