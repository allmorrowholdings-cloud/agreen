export const PLATFORM_PERMISSIONS = ['verification','listings','disputes','support','settlements','team'] as const;
export type PlatformPermission = typeof PLATFORM_PERMISSIONS[number];

const ROLE_DEFAULTS: Record<string, PlatformPermission[]> = {
  admin: [...PLATFORM_PERMISSIONS],
  operator: ['verification','listings','disputes','support'],
  finance: ['settlements'],
  user: []
};

export function permissionsFor(profile:any): PlatformPermission[] {
  if (!profile) return [];
  if (profile.platform_role === 'admin') return [...PLATFORM_PERMISSIONS];
  const explicit = Array.isArray(profile.platform_permissions)
    ? profile.platform_permissions.filter((x:string):x is PlatformPermission => (PLATFORM_PERMISSIONS as readonly string[]).includes(x))
    : [];
  return explicit.length ? explicit : (ROLE_DEFAULTS[profile.platform_role] || []);
}

export function canPlatform(profile:any, permission:PlatformPermission) {
  return permissionsFor(profile).includes(permission);
}

export function isPlatformStaff(profile:any) {
  return profile?.platform_role === 'admin' || permissionsFor(profile).length > 0;
}
