import { Inbox } from 'lucide-react';
import Link from 'next/link';
export function EmptyState({title,body,href,label}:{title:string;body:string;href?:string;label?:string}){return <div className="cq-empty"><div className="cq-empty-mark"><Inbox aria-hidden="true"/></div><h3>{title}</h3><p>{body}</p>{href&&label&&<Link href={href} className="btn cq-btn-primary">{label}</Link>}</div>}
