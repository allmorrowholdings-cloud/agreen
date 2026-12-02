import { redirect } from 'next/navigation';
import './onboarding.css';
import { createClient } from '@/lib/supabase/server';
import { ensurePlatformRole } from '@/lib/workspace';
import { createAdminClient } from '@/lib/supabase/admin';
import { OnboardingForm } from '@/components/forms/OnboardingForm';
import { AuthPanel } from '@/components/AuthPanel';

export const metadata = { title: 'Set up your workspace' };

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect('/signin');

  await ensurePlatformRole(user.id, user.email);
  const { data: profile } = await supabase.from('profiles').select('platform_role').eq('id', user.id).maybeSingle();
  if (profile?.platform_role === 'admin') redirect('/admin');

  const membershipClient=process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminClient()
    : supabase;
  const { data: existing, error: membershipError } = await membershipClient
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    console.error('onboarding membership',membershipError.message);
    throw new Error('Unable to verify your workspace. Please try again.');
  }
  if (existing) redirect('/dashboard');

  return <AuthPanel title="Set up your organization">
    <OnboardingForm fullName={String(user.user_metadata?.full_name || '')}/>
  </AuthPanel>;
}
