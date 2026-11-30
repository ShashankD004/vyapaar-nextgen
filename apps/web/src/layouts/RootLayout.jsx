import React from 'react';
import { Outlet, Link, NavLink } from 'react-router-dom';
import { Layers, Users, Home, Package, FileText, CreditCard, Scale, ShieldAlert, MessageSquare, BrainCircuit, Shield, Bell, ShieldCheck, BarChart3, GitBranch, HardDrive, Sun, Moon } from 'lucide-react';
import { NotificationBell } from '../features/notifications/index.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function RootLayout() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, organizations, activeOrgId, setActiveOrgId, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Navigation bar */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--brand-primary)]/15 border border-[var(--accent-gold)]/40 flex items-center justify-center text-[var(--brand-primary)] font-bold">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <span className="font-heading font-bold text-lg text-[var(--text-primary)]">
                  Vyapaar <span className="text-[var(--accent-gold)]">NextGEN</span>
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs font-mono text-[var(--text-secondary)]">
                  v0.1.0
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-2 text-xs font-medium">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Home className="w-3.5 h-3.5" />
                <span>Platform</span>
              </NavLink>
              <NavLink
                to="/customers"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Users className="w-3.5 h-3.5" />
                <span>Customers</span>
              </NavLink>
              <NavLink
                to="/products"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Package className="w-3.5 h-3.5" />
                <span>Products</span>
              </NavLink>
              <NavLink
                to="/invoices"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Invoices</span>
              </NavLink>
              <NavLink
                to="/credit-notes"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Credit Notes</span>
              </NavLink>
              <NavLink
                to="/exports"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Exports</span>
              </NavLink>
              <NavLink
                to="/reports"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Reports</span>
              </NavLink>
              <NavLink
                to="/workflows"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Workflows</span>
              </NavLink>
              <NavLink
                to="/files"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Files</span>
              </NavLink>
              <NavLink
                to="/subscriptions"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Billing</span>
              </NavLink>
              <NavLink
                to="/platform-admin/dashboard"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Platform Admin</span>
              </NavLink>
              <NavLink
                to="/payments"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payments</span>
              </NavLink>
              <NavLink
                to="/reconciliation"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Reconciliation</span>
              </NavLink>
              <NavLink
                to="/collections"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Collections</span>
              </NavLink>
              <NavLink
                to="/communications"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Communications</span>
              </NavLink>
              <NavLink
                to="/intelligence"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Intelligence</span>
              </NavLink>
              <NavLink
                to="/audit"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Audit</span>
              </NavLink>
              <NavLink
                to="/notifications"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Notifications</span>
              </NavLink>
              <NavLink
                to="/access-control"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Access</span>
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-3 text-sm">
            {isAuthenticated && organizations.length > 0 && (
              <select
                aria-label="Select organization"
                value={activeOrgId || ''}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--accent-gold)]" /> : <Moon className="w-4 h-4 text-[var(--brand-primary)]" />}
            </button>
            <NotificationBell />
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Sign Out
              </button>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--brand-secondary)]"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main content body */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          Vyapaar NextGEN &copy; {new Date().getFullYear()} &mdash; Enterprise Distributed Microservices Platform.
        </div>
      </footer>
    </div>
  );
}
