import {CheckCircle2} from 'lucide-react';import {titleCase} from '@/lib/format';
export function StatusBadge({status}:{status?:string|null}){const s=status||'unknown';return <span className={`cq-status cq-status-${s}`}>{s==='verified'&&<CheckCircle2 size={13} strokeWidth={2.6}/>}<span>{titleCase(s)}</span></span>}
