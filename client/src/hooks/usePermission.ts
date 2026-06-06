import { useAuthStore } from '../stores/authStore';
import { UserRole } from '../types/common';

export function usePermission() {
  const user = useAuthStore((state) => state.user);

  const hasRole = (...roles: UserRole[]) => {
    return user ? roles.includes(user.role as UserRole) : false;
  };

  const isSuperAdmin = () => hasRole(UserRole.SUPER_ADMIN);
  const isDeptManager = () => hasRole(UserRole.DEPT_MANAGER);
  const isFinance = () => hasRole(UserRole.FINANCE);
  const canEdit = () => isSuperAdmin() || isDeptManager();
  const canViewAll = () => isSuperAdmin();
  const canManageSystem = () => isSuperAdmin();

  return { hasRole, isSuperAdmin, isDeptManager, isFinance, canEdit, canViewAll, canManageSystem };
}
