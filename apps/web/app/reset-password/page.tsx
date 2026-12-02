import Loading from '../loading';
import { Suspense } from 'react';
import { AuthPanel } from '@/components/AuthPanel';
import { ResetForm } from '@/components/forms/AuthForms';

export const metadata = { title: 'Choose a new password' };
export default function Page() {
  return <AuthPanel title="Choose a new password"><Suspense fallback={<Loading/>}><ResetForm/></Suspense></AuthPanel>;
}
