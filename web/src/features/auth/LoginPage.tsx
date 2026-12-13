import React, { useState } from 'react';
import { ArrowRight, Building2, Lock, Mail, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { BrandLogo } from '../../design-system/components/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Client',
    label: 'Client Portal',
    company: 'Acme Manufacturing Corp.',
    email: 'client@acme.ph',
    pass: 'Client@123',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Building2,
  },
  {
    role: 'Staff',
    label: 'Staff Workbench',
    company: 'Clarisse Mendoza (BIR Team A)',
    email: 'staff@doublev.ph',
    pass: 'Staff@123',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: UserCheck,
  },
  {
    role: 'Admin',
    label: 'Admin Operations',
    company: 'Marco Villanueva (Operations)',
    email: 'admin@doublev.ph',
    pass: 'Admin@123',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Users,
  },
  {
    role: 'SuperAdmin',
    label: 'SuperAdmin Suite',
    company: 'Victoria Velasquez (Governance)',
    email: 'superadmin@doublev.ph',
    pass: 'SuperAdmin@123',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: ShieldCheck,
  },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('client@acme.ph');
  const [password, setPassword] = useState('Client@123');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas">
      {/* Left Architectural Brand Panel */}
      <div className="lg:col-span-6 dv-glass-hero text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <BrandLogo inverted subtitle="Business Support Services" />

          <div className="mt-14 max-w-lg">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-blue-100">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              BIR Tax Compliance Management System
            </span>
            <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Client &amp; Admin Tax Compliance Portal
            </h1>
            <p className="mt-4 text-sm sm:text-base text-blue-100/90 leading-relaxed">
              Centralized compliance workspace for Double V Business Support Services. Monitor BIR
              filing deadlines, reconcile VAT and withholding tax returns, collect client
              supporting documents, and track approvals across four secure role workspaces.
            </p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { k: '4 Roles', v: 'RBAC Dashboards' },
            { k: 'BIR Ready', v: '2550Q / 1601EQ' },
            { k: 'T-SQL', v: 'SQL Server / SSMS' },
            { k: 'Modular UI', v: 'React + Tailwind' },
          ].map((item) => (
            <div
              key={item.k}
              className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-3 backdrop-blur-sm"
            >
              <div className="text-sm font-bold text-white">{item.k}</div>
              <div className="text-[11px] text-blue-200 mt-0.5">{item.v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-white rounded-2xl border border-surface-border shadow-card p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in to Portal</h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your Double V credentials to access your role dashboard.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-indigo/30 focus:border-brand-indigo"
                    placeholder="name@doublev.ph"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-indigo/30 focus:border-brand-indigo"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#1c355e] hover:bg-[#14294d] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition flex items-center justify-center gap-2"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* One-Click Demo Role Switcher */}
          <div className="bg-white rounded-2xl border border-surface-border shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Quick Demo Access (4 Dashboards)
              </span>
              <span className="text-[11px] text-slate-400">Click any role</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin(acc.email, acc.pass)}
                    className="text-left p-3 rounded-xl border border-slate-200 hover:border-brand-indigo/60 hover:bg-slate-50/80 transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${acc.badgeClass}`}
                      >
                        <Icon className="w-3 h-3" />
                        {acc.role}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-indigo transition" />
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-slate-800 truncate">
                      {acc.company}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{acc.email}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
