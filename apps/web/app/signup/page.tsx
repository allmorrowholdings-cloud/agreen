import Loading from '../loading';
import { Suspense } from 'react';
import { AuthPanel } from '@/components/AuthPanel';
import { SignUpForm } from '@/components/forms/AuthForms';

export const metadata = { title: 'Create an account' };
export default function Page() {
  return <AuthPanel title="Create an account"><Suspense fallback={<Loading/>}><SignUpForm/></Suspense></AuthPanel>;
}
