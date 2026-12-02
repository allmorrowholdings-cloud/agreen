// Next Link and router methods apply basePath automatically. Use this for raw URLs.
export const basePath = process.env.NEXT_PUBLIC_AGREEN_MOUNT === 'true' ? '/aGreen' : '';
export function appPath(path: string) {
  return basePath + path;
}
