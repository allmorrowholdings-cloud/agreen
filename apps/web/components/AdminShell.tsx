import Link from 'next/link';
import {redirect} from 'next/navigation';
import {Bell,Building2,CircleDollarSign,ClipboardCheck,Headphones,LayoutDashboard,ListChecks,MapPinned,Settings,ShieldCheck,Users} from 'lucide-react';
import {Brand} from '@/components/Brand';
import {SignOutButton} from '@/components/forms/SignOutButton';
import {createClient} from '@/lib/supabase/server';
import {ensurePlatformRole,getWorkspaceContext} from '@/lib/workspace';
import {isPlatformStaff,permissionsFor} from '@/lib/platform-access';
import {initials} from '@/lib/format';

export async function AdminShell({children}:{children:React.ReactNode}){
  const ctx=await getWorkspaceContext({requireOrganization:false});
  await ensurePlatformRole(ctx.user.id,ctx.user.email);
  const supabase=await createClient();
  const {data:profile}=await supabase.from('profiles').select('*').eq('id',ctx.user.id).maybeSingle();
  if(!isPlatformStaff(profile))redirect('/dashboard');
  const permissions=permissionsFor(profile);
  const {count}=await supabase.from('notifications').select('*',{count:'exact',head:true}).eq('user_id',ctx.user.id).is('read_at',null);
  const avatar=profile?.avatar_url;
  return <div className="app-shell admin-shell">
    <aside className="app-sidebar admin-sidebar">
      <div className="app-brand"><Brand compact/></div>
      <div className="org-chip"><span className="avatar-sm"><ShieldCheck size={17}/></span><span><strong>aGreen Control</strong><small>{profile?.platform_role?.replaceAll('_',' ')||'staff'}</small></span></div>
      <div className="admin-nav-label">Control plane</div>
      <nav className="app-nav">
        <Link href="/admin"><LayoutDashboard size={18}/><span>Operations overview</span></Link>
        {permissions.includes('verification')&&<Link href="/admin#verification"><ClipboardCheck size={18}/><span>Verification queue</span></Link>}
        {permissions.includes('listings')&&<Link href="/admin#listings"><ListChecks size={18}/><span>Listing control</span></Link>}
        {permissions.includes('disputes')&&<Link href="/admin#disputes"><ShieldCheck size={18}/><span>Disputes</span></Link>}
        {permissions.includes('support')&&<Link href="/admin#support"><Headphones size={18}/><span>Support inbox</span></Link>}
        {permissions.includes('settlements')&&<Link href="/admin/settlements"><CircleDollarSign size={18}/><span>Settlements</span></Link>}
        {permissions.includes('team')&&<Link href="/admin/team"><Users size={18}/><span>Operations team</span></Link>}
      </nav>
      <div className="app-sidebar-foot">
        {ctx.membership&&<Link href="/dashboard?workspace=1" className="app-market-link"><Building2 size={18}/>My workspace</Link>}
        <Link href="/marketplace" className="app-market-link"><MapPinned size={18}/>Public exchange</Link>
        <SignOutButton/>
      </div>
    </aside>
    <div className="app-main">
      <header className="app-topbar"><div><span className="app-parent">aGreen · Operations & control</span></div><div className="app-user-actions"><Link href="/notifications" className="icon-btn" aria-label="Notifications"><Bell size={19}/>{(count||0)>0&&<span className="notification-dot">{count}</span>}</Link><Link href="/settings" className="user-chip user-chip-link"><span className="avatar-sm">{avatar?<img src={avatar} alt=""/>:initials(profile?.full_name||ctx.user.email)}</span><span><strong>{profile?.full_name||'aGreen staff'}</strong><small>{ctx.user.email}</small></span></Link></div></header>
      <main className="app-content">{children}</main>
    </div>
    <nav className="admin-mobile-nav"><Link href="/admin"><LayoutDashboard size={19}/><span>Control</span></Link>{permissions.includes('settlements')&&<Link href="/admin/settlements"><CircleDollarSign size={19}/><span>Settlements</span></Link>}{permissions.includes('team')&&<Link href="/admin/team"><Users size={19}/><span>Team</span></Link>}<Link href="/settings"><Settings size={19}/><span>Profile</span></Link></nav>
  </div>
}
