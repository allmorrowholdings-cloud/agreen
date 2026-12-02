import Link from 'next/link';
import { appPath } from '@/lib/app-path';

export function Brand({compact = false}: {compact?: boolean}) {
  return <Link href="/" className="am-product-mark" aria-label="aGreen home">
    <img src={appPath('/favicon.png')} alt="" width={compact ? 32 : 40} height={compact ? 32 : 40} />
    <span>aGreen</span>
  </Link>;
}
