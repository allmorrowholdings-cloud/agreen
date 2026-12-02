import Link from 'next/link';
import {Bell,CheckCircle2} from 'lucide-react';
import {createAdminClient} from '@/lib/supabase/admin';
import {getWorkspaceContext} from '@/lib/workspace';
import {NotificationActions} from '@/components/forms/NotificationActions';
import {notificationActionLabel,notificationDestination} from '@/lib/notification-destination';

export const metadata={title:'Notifications'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const ctx=await getWorkspaceContext();const admin=createAdminClient();
  const[{data:items},params]=await Promise.all([admin.from('notifications').select('*').eq('user_id',ctx.user.id).order('created_at',{ascending:false}).limit(100),searchParams]);
  const missing=params.missing==='1';
  return <div className="notifications-page"><div className="page-head"><div><div className="cq-kicker">Notifications</div><h1>Your signal feed.</h1><p>Offers, orders, movement and settlement updates.</p></div><NotificationActions/></div>
    {missing&&<div className="notification-recovered"><CheckCircle2 size={18}/><span>That linked record is no longer available. You stayed in Notifications instead of hitting a dead 404.</span></div>}
    <div className="notification-list">{items?.length?items.map((n:any)=>{const destination=notificationDestination(n.data),action=notificationActionLabel(n.data);const content=<article className={`notification-item ${!n.read_at?'unread':''}`}><div className="notification-leading"><span className="notification-icon"><Bell size={16}/></span><div><h3>{n.title}</h3><p>{n.body}</p>{destination&&<strong className="notification-action">{action||'Open'} →</strong>}</div></div><time>{new Date(n.created_at).toLocaleString()}</time></article>;return destination?<Link key={n.id} href={`/notifications/open?id=${encodeURIComponent(n.id)}`} className="notification-link">{content}</Link>:<div key={n.id}>{content}</div>}):<div className="cq-empty"><div className="cq-empty-mark">N</div><h3>Nothing waiting.</h3><p>Your account is caught up.</p></div>}</div>
  </div>;
}
