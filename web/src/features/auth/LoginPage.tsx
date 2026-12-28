import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../../design-system/components/BrandLogo';
import { Button } from '../../design-system/components/Button';
import { FormField, inputBaseClass } from '../../design-system/components/FormField';

const BIR_STATUTORY_SCHEDULE = [
  { code: '2550Q', title: 'Quarterly Value-Added Tax Return', due: '25th after quarter close' },
  { code: '1601-EQ', title: 'Quarterly Expanded Withholding Tax', due: 'Last day after quarter close' },
  { code: '1601-C', title: 'Monthly Compensation Withholding Tax', due: '10th of following month' },
  { code: '0619-E', title: 'Monthly EWT Remittance (Months 1 & 2)', due: '10th of following month' },
  { code: '1702Q', title: 'Quarterly Corporate Income Tax Return', due: '60 days after quarter close' },
];

const DEV_ACCOUNTS = [
  { role: 'Client', label: 'Acme Manufacturing Corp.', email: 'client@acme.ph', secret: 'Client@123' },
  { role: 'Staff', label: 'Clarisse Mendoza', email: 'staff@doublev.ph', secret: 'Staff@123' },
  { role: 'Admin', label: 'Marco Villanueva', email: 'admin@doublev.ph', secret: 'Admin@123' },
  { role: 'SuperAdmin', label: 'Victoria Velasquez', email: 'superadmin@doublev.ph', secret: 'SuperAdmin@123' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevSignIn = async (demoEmail: string, demoSecret: string) => {
    setEmail(demoEmail);
    setPassword(demoSecret);
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoSecret);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas">
      {/* Left Advisory Ledger Panel */}
      <div className="lg:col-span-6 bg-brand-navySurface text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between gap-10">
        <div>
          <BrandLogo subtitle="Business Support Services" inverted />

          <div className="mt-12 max-w-lg">
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight leading-[1.12] text-white">
              Philippine BIR compliance, organized in one ledger
            </h1>
            <p className="mt-4 text-[15px] text-slate-300 leading-relaxed">
              Monitor quarterly VAT and withholding filings, review supporting schedules, and manage client approvals across Double V advisory teams.
            </p>
          </div>
        </div>

        {/* Crafted Product Moment: Statutory BIR Reference Ledger */}
        <div className="rounded-xl border border-white/10 bg-[#152d54] p-5 max-w-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-[13px] font-medium text-white">
              Statutory BIR filing schedule
            </span>
            <span className="text-xs font-mono text-slate-300">
              eFPS · eBIRForms
            </span>
          </div>
          <ul className="mt-3 divide-y divide-white/10">
            {BIR_STATUTORY_SCHEDULE.map((item) => (
              <li
                key={item.code}
                className="py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[12px] font-medium text-sky-200 w-16 shrink-0">
                    {item.code}
                  </span>
                  <span className="text-slate-200 truncate">{item.title}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-300 shrink-0 dv-num">
                  {item.due}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-6 flex flex-col justify-center items-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md space-y-6">
          <div className="rounded-xl border border-surface-border bg-surface-card p-7 shadow-card">
            <h2 className="text-xl font-medium text-ink-primary">Sign in to Double V</h2>
            <p className="text-sm text-ink-muted mt-1">
              Use your Double V Business Support Services account credentials.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-status-danger/25 bg-status-dangerBg px-3.5 py-2.5 text-[13px] text-status-danger"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <FormField label="Email address" required>
                {(id) => (
                  <input
                    id={id}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.ph"
                    className={inputBaseClass}
                  />
                )}
              </FormField>

              <FormField label="Password" required>
                {(id) => (
                  <div className="relative">
                    <input
                      id={id}
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputBaseClass} pr-9`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                )}
              </FormField>

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full h-10 mt-2"
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </div>

          {import.meta.env.DEV && (
            <div className="rounded-xl border border-surface-border bg-surface-card p-5 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-medium text-ink-primary">
                  Local workspace accounts
                </span>
                <span className="text-xs text-ink-muted">Development only</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEV_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDevSignIn(acc.email, acc.secret)}
                    className="text-left rounded-lg border border-surface-border bg-surface-raised/60 hover:bg-surface-raised px-3 py-2.5 transition-colors disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-brand-navy">{acc.role}</span>
                    </div>
                    <div className="text-[13px] font-medium text-ink-primary truncate mt-0.5">
                      {acc.label}
                    </div>
                    <div className="text-xs font-mono text-ink-muted truncate">
                      {acc.email}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
