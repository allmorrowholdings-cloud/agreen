'use client';
import { useEffect } from 'react';

export function PwaRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Explicit opt-in after deployment at the dedicated mount has been verified.
    if (process.env.NEXT_PUBLIC_ENABLE_AGREEN_WORKER !== 'true' ||
        process.env.NEXT_PUBLIC_AGREEN_MOUNT !== 'true' ||
        !/^\/aGreen(?:\/|$)/.test(location.pathname)) return;
    navigator.serviceWorker.register('/aGreen/sw.js', {scope: '/aGreen/'}).catch(() => undefined);
  }, []);
  return null;
}
