import { Permission, Permissions, PermissionTarget, Role, Row } from './models';
import { permissionTargets } from './navigation';

export const permissionLevels: { id: Permission; label: string }[] = [
  { id: 'read', label: 'Consulta' }, { id: 'create', label: 'Criação' }, { id: 'update', label: 'Atualização' }
];
const levels = permissionLevels.map(level => level.id);

export function allowed(role: Role, target: PermissionTarget): Permission[] {
  if (role === 'Superusuário') return levels;
  if (target === 'automations' || target === 'errors' || target === 'users.root' || target === 'users.admin') return [];
  if (role === 'Administrador') return target === 'punches' ? ['read'] : levels;
  if (target === 'users.manager') return [];
  return target === 'vacancies' ? ['read', 'create'] : ['read'];
}

export function defaultsFor(role: Role): Permissions {
  return Object.fromEntries(permissionTargets.map(target => [target.id, [...allowed(role, target.id)]]));
}

export function can(user: Row | undefined, target: PermissionTarget, permission: Permission): boolean {
  if (!user || user.values['active'] === false) return false;
  const role = user.values['role'] as Role;
  return allowed(role, target).includes(permission) &&
    (role === 'Superusuário' || (user.permissions?.[target] ?? allowed(role, target)).includes(permission));
}

export function temporaryPassword(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const max = 256 - 256 % alphabet.length;
  let password = '';
  while (password.length < 8) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    for (const byte of bytes) {
      if (byte < max && password.length < 8) password += alphabet[byte % alphabet.length];
    }
  }
  return password;
}
