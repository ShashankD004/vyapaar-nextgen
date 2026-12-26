import React, { useMemo, useState } from 'react';
import { Outlet, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
  Layers,
  Users,
  Home,
  Package,
  FileText,
  CreditCard,
  Scale,
  ShieldAlert,
  MessageSquare,
  BrainCircuit,
  Shield,
  Bell,
  ShieldCheck,
  BarChart3,
  GitBranch,
  HardDrive,
  Building2,
  LogOut,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';
import { NotificationBell } from '../features/notifications/index.js';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/', label: 'Executive Dashboard', icon: Home, end: true },
      { to: '/intelligence', label: 'Recovery Copilot', icon: BrainCircuit },
      { to: '/notifications', label: 'Notifications', icon: Bell }
    ]
  },
  {
    title: 'Commercial',
    items: [
      { to: '/customers', label: 'Customers', icon: Users },
      { to: '/products', label: 'Products & Services', icon: Package },
      { to: '/invoices', label: 'Invoices', icon: FileText },
      { to: '/credit-notes', label: 'Credit Notes', icon: FileText }
    ]
  },
  {
    title: 'Receivables & Cash',
    items: [
      { to: '/payments', label: 'Payments', icon: CreditCard },
      { to: '/reconciliation', label: 'Reconciliation', icon: Scale },
      { to: '/collections', label: 'Collections', icon: ShieldAlert },
      { to: '/communications', label: 'Communications', icon: MessageSquare }
    ]
  },
  {
    title: 'Operations & Data',
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/exports', label: 'Exports', icon: FileText },
      { to: '/workflows', label: 'Workflows', icon: GitBranch },
      { to: '/files', label: 'File Storage', icon: HardDrive }
    ]
  },
  {
    title: 'Governance',
    items: [
      { to: '/access-control', label: 'Access Control', icon: ShieldCheck },
      { to: '/audit', label: 'Audit Trail', icon: Shield },
      { to: '/subscriptions', label: 'Billing & Plan', icon: CreditCard },
      { to: '/platform-admin/dashboard', label: 'Platform Admin', icon: Shield }
    ]
  }
];

export function RootLayout() {
  const {
    isAuthenticated,
    user,
    organizations,
    activeOrgId,
    orgsLoaded,
    setActiveOrgId,
    createShop,
    logout
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopName, setShopName] = useState('');
  const [businessType, setBusinessType] = useState('Grocery / Kirana');
  const [businessPhone, setBusinessPhone] = useState('');
  const [city, setCity] = useState('');
  const [shopState, setShopState] = useState('');
  const [pincode, setPincode] = useState('');
  const [shopSetupLoading, setShopSetupLoading] = useState(false);
  const [shopSetupError, setShopSetupError] = useState('');
  const location = useLocation();

  const currentSection = useMemo(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)) {
          return item.label;
        }
      }
    }
    return 'Workspace';
  }, [location.pathname]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isPlatformSuperAdmin = Boolean(user?.platformRoles?.includes('PLATFORM_SUPER_ADMIN'));
  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0] || null;

  const handleCompleteShopSetup = async (e) => {
    e.preventDefault();
    setShopSetupError('');
    setShopSetupLoading(true);
    try {
      await createShop({
        orgName: shopName,
        businessEmail: user?.email || '',
        businessPhone,
        businessAddress: {
          city,
          state: shopState,
          pincode,
          business_type: businessType
        }
      });
    } catch (err) {
      setShopSetupError(err.message || 'Failed to set up your shop');
    } finally {
      setShopSetupLoading(false);
    }
  };

  const userInitials = (
    `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.trim() ||
    user?.email?.[0] ||
    'V'
  ).toUpperCase();

  const renderNavGroups = (onNavigate) => (
    <nav className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B7280]">
            {group.title}
          </div>
          <div className="flex flex-col gap-0.5">
            {group.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all ${
                    isActive
                      ? 'bg-[#E8F3EF] text-[#0D5C46] font-semibold shadow-[inset_3px_0_0_#0D5C46]'
                      : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#EAE8E1] font-medium'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0 opacity-80 group-hover:opacity-100" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#111827]">
      {/* Global Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#E5E4DF] bg-white/95 backdrop-blur-md">
        <div className="h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] text-[#111827] hover:bg-[#EFECE6] shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-[#0D5C46] text-white flex items-center justify-center shadow-sm shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-heading font-bold text-sm sm:text-base tracking-tight text-[#111827]">
                  Vyapaar <span className="text-[#0D5C46]">NextGEN</span>
                </span>
                <span className="hidden sm:block text-[10px] font-medium text-[#6B7280] mt-0.5">
                  Financial Operations
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[#E5E4DF] text-xs text-[#6B7280]">
              <span>Workspace</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-[#111827]">{currentSection}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {organizations.length > 0 &&
              (isPlatformSuperAdmin && organizations.length > 1 ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-2.5 py-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#0D5C46] shrink-0 hidden sm:block" />
                  <select
                    aria-label="Select organization"
                    value={activeOrgId || ''}
                    onChange={(e) => setActiveOrgId(e.target.value)}
                    className="max-w-[115px] sm:max-w-[200px] truncate bg-transparent text-xs font-medium text-[#111827] focus:outline-none"
                  >
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div
                  title={activeOrg?.name || 'Private Shop'}
                  className="flex items-center gap-1.5 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-2.5 py-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0D5C46] shrink-0" />
                  <span className="max-w-[130px] sm:max-w-[220px] truncate text-xs font-semibold text-[#111827]">
                    {activeOrg?.name || 'My Shop'}
                  </span>
                </div>
              ))}

            <NotificationBell />

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#E5E4DF]">
              <div
                title={user?.email || ''}
                className="w-8 h-8 rounded-full bg-[#E8F3EF] border border-[#0D5C46]/25 text-[#0D5C46] text-xs font-bold flex items-center justify-center"
              >
                {userInitials}
              </div>
              <div className="hidden xl:block leading-tight">
                <div className="text-xs font-semibold text-[#111827] max-w-[140px] truncate">
                  {user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.email || 'Account'}
                </div>
                <div className="text-[10px] text-[#6B7280] max-w-[140px] truncate">
                  {user?.email || ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E4DF] bg-white hover:bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#F3F2EE] border-r border-[#E5E4DF] p-4 overflow-y-auto z-10 flex flex-col shadow-xl">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#E5E4DF]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#0D5C46] text-white flex items-center justify-center">
                  <Layers className="w-3.5 h-3.5" />
                </div>
                <span className="font-heading font-bold text-sm text-[#111827]">
                  Vyapaar NextGEN
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg border border-[#E5E4DF] bg-white text-[#4B5563] hover:text-[#111827]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavGroups(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Body */}
      <div className="flex flex-1 min-h-0">
        <aside className="w-60 shrink-0 border-r border-[#E5E4DF] bg-[#F3F2EE] hidden md:flex flex-col py-5 px-3 overflow-y-auto">
          {renderNavGroups()}
        </aside>

        <main className="flex-1 min-w-0 bg-[#F8F7F4]">
          {orgsLoaded && organizations.length === 0 ? (
            <div className="max-w-lg mx-auto my-10 px-4">
              <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#E8F3EF] text-[#0D5C46] flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="font-heading text-lg font-bold text-[#111827]">
                      Complete Your Shop Setup
                    </h1>
                    <p className="text-xs text-[#6B7280]">
                      Create your private shop ledger to start managing customers, bills, and payments.
                    </p>
                  </div>
                </div>

                {shopSetupError && (
                  <div role="alert" className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-medium text-[#9F1239]">
                    {shopSetupError}
                  </div>
                )}

                <form onSubmit={handleCompleteShopSetup} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                      Shop / Business Name
                    </label>
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="Sri Lakshmi Provision Stores"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                        Business Type
                      </label>
                      <select
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                      >
                        <option value="Grocery / Kirana">Grocery / Kirana</option>
                        <option value="General Store">General Store</option>
                        <option value="Wholesale & Distribution">Wholesale & Distribution</option>
                        <option value="Medical / Pharmacy">Medical / Pharmacy</option>
                        <option value="Hardware & Electrical">Hardware & Electrical</option>
                        <option value="Other Retail">Other Retail</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                        Shop Phone
                      </label>
                      <input
                        type="tel"
                        value={businessPhone}
                        onChange={(e) => setBusinessPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bengaluru"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">State</label>
                      <input
                        type="text"
                        value={shopState}
                        onChange={(e) => setShopState(e.target.value)}
                        placeholder="Karnataka"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">Pincode</label>
                      <input
                        type="text"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="560001"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={shopSetupLoading}
                    className="w-full rounded-xl bg-[#0D5C46] hover:bg-[#094534] text-white font-semibold py-2.5 text-sm transition-colors disabled:opacity-60 shadow-xs"
                  >
                    {shopSetupLoading ? 'Creating your private shop...' : 'Create My Private Shop'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#E5E4DF] bg-white py-4 px-4 sm:px-6 text-xs text-[#6B7280]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Vyapaar NextGEN &copy; {new Date().getFullYear()} &mdash; Enterprise Receivables &amp; Financial Operations
          </span>
          <span className="text-[11px] font-mono text-[#6B7280]">
            Sovereign Ledger UI
          </span>
        </div>
      </footer>
    </div>
  );
}
