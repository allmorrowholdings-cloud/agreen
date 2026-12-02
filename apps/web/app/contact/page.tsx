import { ContactForm } from '@/components/forms/ContactForm';
export const metadata={title:'Contact'};
export default function Contact(){return <main className="content-page"><div className="container-xl"><div className="row g-5"><div className="col-lg-5"><div className="cq-kicker">Contact</div><h1>Talk to the aGreen team.</h1><p className="cq-lead-sm">For pilot corridors, enterprise partnerships, processors, buyers, logistics operators and funding conversations.</p></div><div className="col-lg-7"><ContactForm/></div></div></div></main>}
