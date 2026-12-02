'use client';
import { appPath } from "@/lib/app-path";

import {LogOut} from 'lucide-react';import {createClient} from '@/lib/supabase/client';
export function SignOutButton(){return <button className="app-signout" onClick={async()=>{await createClient().auth.signOut();window.location.href=appPath('/')}}><LogOut size={18}/>Sign out</button>}
