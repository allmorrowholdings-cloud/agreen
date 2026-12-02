import Loading from '../loading';
import { Suspense } from 'react';
import { AuthPanel } from '@/components/AuthPanel';
import { ForgotForm } from '@/components/forms/AuthForms';

export const metadata = { title: 'Reset your password' };
export default function Page() {
  return <AuthPanel title="Reset your password"><Suspense fallback={<Loading/>}><ForgotForm/></Suspense></AuthPanel>;
}
