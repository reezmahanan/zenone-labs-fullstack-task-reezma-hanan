import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, Shield, Calendar, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ROUTES } from '../utils/constants';
import { formatDateTime } from '../utils/formatters';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleLogout() {
    await logout();
    toast.info('You have been signed out.');
    navigate(ROUTES.LOGIN, { replace: true });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile & Account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your authenticated TaskFlow account details.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-sm">
            {initials}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <dl className="divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <dt className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
              <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Full Name
            </dt>
            <dd className="text-sm font-semibold text-slate-900">{user?.name}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <dt className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
              <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Email Address
            </dt>
            <dd className="text-sm font-semibold text-slate-900">{user?.email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <dt className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
              <Shield className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Account Role
            </dt>
            <dd>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                {user?.role}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <dt className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Member Since
            </dt>
            <dd className="text-sm font-semibold text-slate-900">
              {formatDateTime(user?.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-6 py-4">
          <p className="text-xs text-slate-500">
            Sessions are authenticated using stateless Bearer JWT tokens.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
