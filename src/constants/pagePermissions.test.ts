import { hasPageAccess, normalizePermissions } from './pagePermissions';

describe('Sudo page access', () => {
  const sudo = { username: 'Sudo', role: 'admin', permissions: ['all'] };

  it('allows Sudo into every page', () => {
    expect(hasPageAccess(sudo, 'tutorials')).toBe(true);
    expect(hasPageAccess(sudo, 'logs')).toBe(true);
    expect(hasPageAccess(sudo, 'home')).toBe(true);
    expect(hasPageAccess(sudo, 'users')).toBe(true);
  });

  it('keeps ordinary administrators out of CEE management and Journal', () => {
    const admin = { username: 'admin', role: 'admin' };
    expect(hasPageAccess(admin, 'tutorials')).toBe(false);
    expect(hasPageAccess(admin, 'logs')).toBe(false);
    expect(hasPageAccess(admin, 'home')).toBe(true);
  });

  it('preserves Sudo full page permissions', () => {
    expect(normalizePermissions(sudo)).toEqual(['all']);
  });
});
