import { useAuthStore } from '../stores/authStore';

export function useAuth() {
  const { user, isAuthenticated, login, logout, loading, error, checkAuth, clearError } = useAuthStore();
  return { user, isAuthenticated, login, logout, loading, error, checkAuth, clearError };
}
