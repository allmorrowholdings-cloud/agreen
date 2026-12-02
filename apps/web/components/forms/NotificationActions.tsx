'use client';
import { appPath } from "@/lib/app-path";
import{useRouter}from'next/navigation';
export function NotificationActions(){const router=useRouter();async function markAll(){await fetch(appPath('/api/notifications/read'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({all:true})});router.refresh()}return <button className="btn cq-btn-outline btn-sm" onClick={markAll}>Mark all read</button>}
