import type { ReactNode } from 'react';
export function AuthPanel({title, children}: {title: string; children: ReactNode}) {
  return <main className="ag-auth"><section><h1>{title}</h1>{children}</section></main>;
}
