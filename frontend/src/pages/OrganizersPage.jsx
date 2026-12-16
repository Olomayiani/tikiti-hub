import LoginForm from '@/features/auth/LoginForm';
import DashboardView from '@/features/auth/DashboardView';
import { useAuth } from '@/features/auth/useAuth';

export default function OrganizersPage() {
  const { isAuthenticated, user, tenants, currentTenant, token, login, createAccount, logout, switchTenant } = useAuth();

  return (
    <main className="pt-20 md:pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {isAuthenticated ? (
          <DashboardView
            onLogout={logout}
            userName={user?.name || 'Organizer'}
            token={token}
            tenants={tenants}
            currentTenant={currentTenant}
            onSwitchTenant={switchTenant}
          />
        ) : (
          <LoginForm onLogin={login} onCreateAccount={createAccount} />
        )}
      </div>
    </main>
  );
}
