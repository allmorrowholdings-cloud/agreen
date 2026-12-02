'use client';
import Link from 'next/link';
import Script from 'next/script';
import { createElement, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Compass, House, Menu, Moon, Plus, ShoppingBag, Sun, User, X } from 'lucide-react';
import { appPath } from '@/lib/app-path';
import { Brand } from './Brand';

const primary = [
  ['/dashboard', 'Home', House], ['/marketplace', 'Explore', Compass],
  ['/exchange/new', 'List', Plus], ['/orders', 'Orders', ShoppingBag], ['/settings', 'Account', User]
] as const;
const modules = [
  ['/exchange','Exchange'], ['/rescue','Rescue'], ['/trade-waste','Trade Waste'],
  ['/orders','Orders and offers'], ['/move','Logistics'], ['/notifications','Notifications'],
  ['/listings','My listings'], ['/organization','Organization'], ['/matches','Matches'],
  ['/demand','Buyer demand'], ['/impact','Impact'], ['/learn','Learn'],
  ['/wallet','Wallet'], ['/collector','Collector'], ['/hubs','Recovery hubs'],
  ['/events','Events'], ['/city','City'], ['/producer','Producer'], ['/missions','Missions'],
  ['/infrastructure','Infrastructure'], ['/trace-center','Trace']
];
export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [installed, setInstalled] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const media = matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
    const sync = () => {
      const value = media.matches || (navigator as Navigator & {standalone?: boolean}).standalone === true;
      document.documentElement.dataset.installed = String(value);
      setInstalled(value);
      let theme = 'light';
      try { if (value && localStorage.getItem('agreen.theme') === 'dark') theme = 'dark'; } catch {}
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.bsTheme = theme;
      setDark(theme === 'dark');
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    dialog.current?.close();
    if (installed && path === '/') router.replace('/dashboard');
  }, [installed, path, router]);
  function toggleTheme() {
    if (!installed) return;
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.bsTheme = theme;
    try { localStorage.setItem('agreen.theme', theme); } catch {}
    setDark(!dark);
  }
  const themeButton = <button type="button" aria-label="Dark theme" aria-pressed={dark} onClick={toggleTheme}>{dark ? <Sun/> : <Moon/>}</button>;
  const routes = primary.map(([href,label,Icon]) => <Link key={href} href={href} aria-current={path === href || path.startsWith(href+'/') ? 'page' : undefined}><Icon size={20}/><span>{label}</span></Link>);
  return <>
    <div className="ag-corporate"><Script src={appPath('/allmorrow-navigation.js')} strategy="afterInteractive"/>
      {createElement('allmorrow-navigation', {logo: appPath('/allmorrow-navigation-logo.png')},
        <nav aria-label="Allmorrow"><a href="https://www.allmorrow.com/">Allmorrow</a> <a href="https://www.allmorrow.com/products/">Products</a></nav>)}
    </div>
    <header className="ag-product-bar ag-installed"><Brand compact/><div>
      <Link className="ag-browser-link" href="/marketplace">Explore</Link><Link className="ag-browser-link" href="/entry">Workspace</Link>
      {themeButton}
      <Link className="ag-installed" href="/notifications" aria-label="Notifications"><Bell/></Link>
      <button aria-label="Open product navigation" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Menu/></button>
    </div></header>
    <dialog ref={dialog} aria-labelledby="ag-menu-title" className="ag-dialog" onClick={e => {if(e.target===dialog.current)dialog.current.close();}}>
      <header><h2 id="ag-menu-title">aGreen</h2><button autoFocus aria-label="Close navigation" onClick={()=>dialog.current?.close()}><X/></button></header>
      <nav aria-label="Product navigation" onClick={()=>dialog.current?.close()}>{modules.map(([href,label])=><Link key={label} href={href}>{label}</Link>)}<Link href="/about">About aGreen</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
    </dialog>
    <nav className="ag-primary ag-installed" aria-label="Application">{routes}</nav>
  </>;
}
