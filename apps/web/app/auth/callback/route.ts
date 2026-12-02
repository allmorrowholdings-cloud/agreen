
import { appPath } from "@/lib/app-path";
import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {postAuthEntryPath,safeNextPath} from '@/lib/navigation';

export async function GET(request:Request){
  const url=new URL(request.url);
  const code=url.searchParams.get('code');
  const requested=safeNextPath(url.searchParams.get('next'));
  const next=requested.startsWith('/entry')?requested:postAuthEntryPath(requested);
  if(code){
    const supabase=await createClient();
    const{error}=await supabase.auth.exchangeCodeForSession(code);
    if(!error)return NextResponse.redirect(new URL(appPath(next),url.origin));
  }
  return NextResponse.redirect(new URL(appPath('/signin?error=auth_callback'),url.origin));
}
