import Loading from '../loading';
import { Suspense } from 'react';
import { AuthPanel } from '@/components/AuthPanel';
import { SignInForm } from '@/components/forms/AuthForms';

export const metadata = { title: 'Sign in' };
export default function Page() {
  return <AuthPanel title="Sign in"><Suspense fallback={<Loading/>}><SignInForm/></Suspense></AuthPanel>;
}
