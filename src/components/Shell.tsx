import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  FileText,
  Home,
  Info,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  Moon,
  Package,
  PieChart,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { BRANDING } from '../config/branding';
import { NAV_GROUPS, ROLE_DEFINITIONS, ROLE_ORDER, SITEMAP_ROUTES } from '../data/sitemap';
import { getMobileNavForRole, getRoutesForRole } from '../utils/erpLogic';
import { NavGroupId, RoleId } from '../types/erp';

const GROUP_ICONS: Record<NavGroupId, React.ComponentType<{ className?: string }>> = {
  main: LayoutDashboard,
  crm: Users,
  sales: Briefcase,
  projects: Building2,
  collections: Wallet,
  banks: Landmark,
  accounting: BookOpen,
  costing: PieChart,
  operations: Package,
  reports: BarChart3,
  admin: ShieldCheck,
};

export function Shell({ children }: { children: React.ReactNode }) {
  const {
    pathname,
    navigate,
    role,
    setRole,
    theme,
    toggleTheme,
    badges,
    businessSettings,
    setSpotlightOpen,
    toastMessage,
    user,
  } = useErp();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [introNotifOpen, setIntroNotifOpen] = useState(() => {
    try {
      return window.sessionStorage.getItem('vortx_intro_notif_dismissed') !== '1';
    } catch {
      return true;
    }
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  const brandName = businessSettings.companyTradeName || BRANDING.tradeName;

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRoleMenuOpen(false);
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!introNotifOpen) return;
    const t = window.setTimeout(() => {
      setIntroNotifOpen(false);
    }, 8000);
    return () => window.clearTimeout(t);
  }, [introNotifOpen]);

  const dismissIntroNotif = () => {
    setIntroNotifOpen(false);
    try {
      window.sessionStorage.setItem('vortx_intro_notif_dismissed', '1');
    } catch {
      // ignore storage errors
    }
  };

  const totalNotifCount = badges.dueToday + badges.overdue + badges.reconciliation;

  const visibleRoutes = useMemo(() => getRoutesForRole(role), [role]);
  const roleDef = ROLE_DEFINITIONS[role];
  const mobileNav = useMemo(() => getMobileNavForRole(role), [role]);

  const groupedNav = useMemo(() => {
    const groups: { id: NavGroupId; label: string; items: typeof visibleRoutes }[] = [];
    for (const grp of NAV_GROUPS) {
      const items = visibleRoutes.filter((r) => r.group === grp.id);
      if (items.length > 0) {
        groups.push({ id: grp.id, label: grp.label, items });
      }
    }
    return groups;
  }, [visibleRoutes]);

  const breadcrumb = useMemo(() => {
    if (pathname === '/') return { group: brandName, page: 'الرئيسية' };
    if (pathname.startsWith('/customers/')) return { group: 'العملاء · CRM', page: `ملف العميل ${pathname.split('/')[2]}` };
    if (pathname.startsWith('/projects/')) return { group: 'المشروعات والوحدات', page: `تفاصيل المشروع ${pathname.split('/')[2]}` };
    if (pathname.startsWith('/units/')) return { group: 'المشروعات والوحدات', page: `وحدة ${pathname.split('/')[2]}` };
    if (pathname.startsWith('/receipts/')) return { group: 'التحصيل', page: `إيصال ${pathname.split('/')[2]}` };

    const route = SITEMAP_ROUTES.find((r) => r.path === pathname);
    if (!route) return { group: brandName, page: 'الإعدادات' };
    const grp = NAV_GROUPS.find((g) => g.id === route.group);
    return { group: grp?.label || brandName, page: route.label };
  }, [brandName, pathname]);

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleNavClick = (path: string) => {
    navigate(path);
    setMobileDrawerOpen(false);
  };

  const isRouteActive = (routePath: string) => {
    if (routePath === '/') return pathname === '/';
    return pathname === routePath || pathname.startsWith(`${routePath}/`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand header — VORTX Real Estate ERP */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('/')}
          className="flex items-center gap-2.5 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] rounded-lg"
        >
          <span className="w-7 h-7 rounded-[8px] bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap">
            {brandName}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          aria-label="إغلاق القائمة الجانبية"
          className="lg:hidden p-1.5 rounded-lg text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Navigation Groups with crisp section icons */}
      <nav aria-label="القائمة الرئيسية" className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5">
        {groupedNav.map((grp) => {
          const isCollapsed = !!collapsedGroups[grp.id];
          const isSingleMain = grp.id === 'main' || grp.id === 'reports';
          const SectionIcon = GROUP_ICONS[grp.id];

          return (
            <div key={grp.id}>
              {!isSingleMain && (
                <button
                  type="button"
                  onClick={() => toggleGroup(grp.id)}
                  aria-expanded={!isCollapsed}
                  className="group w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors rounded-lg"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <SectionIcon
                      className="w-3.5 h-3.5 shrink-0 text-[#86868B] group-hover:text-[#0071E3] dark:group-hover:text-[#0A84FF] transition-colors"
                      aria-hidden="true"
                    />
                    <span className="truncate">{grp.label}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${isCollapsed ? 'rotate-90' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}

              {!isCollapsed && (
                <ul className="mt-0.5 space-y-0.5">
                  {grp.items.map((item) => {
                    const active = isRouteActive(item.path);
                    const badgeVal = item.badgeKey ? badges[item.badgeKey] : undefined;
                    return (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.path)}
                          aria-current={active ? 'page' : undefined}
                          className={`w-full px-2.5 py-2 rounded-[10px] text-[13px] flex items-center justify-between gap-2 transition-colors duration-150 text-right ${
                            active
                              ? 'bg-[#0071E3] text-white font-medium'
                              : 'text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 hover:bg-black/[0.045] dark:hover:bg-white/[0.07]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {isSingleMain && (
                              <SectionIcon
                                className={`w-4 h-4 shrink-0 ${
                                  active ? 'text-white' : 'text-[#6E6E73] dark:text-[#98989D]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {badgeVal !== undefined && badgeVal > 0 && (
                            <span
                              className={`font-mono-num text-[11px] font-medium shrink-0 ${
                                active
                                  ? 'text-white/90'
                                  : item.badgeKey === 'overdue'
                                  ? 'text-[#DC2626] dark:text-[#FF453A]'
                                  : 'text-[#6E6E73] dark:text-[#98989D]'
                              }`}
                            >
                              {badgeVal}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom User Card — opens /settings for all roles */}
      <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('/settings')}
          aria-label="إعدادات الحساب والنظام"
          className="w-full p-2.5 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center justify-between gap-2.5 transition-colors text-right"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#1D1D1F]/10 dark:bg-white/15 text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center text-xs font-semibold shrink-0">
              {roleDef.userName.slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {user?.displayName || roleDef.userName}
              </div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                {roleDef.name} · <span className="font-mono-num">{visibleRoutes.length}</span> صفحة
              </div>
            </div>
          </div>
          <Settings className="w-4 h-4 text-[#86868B] shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  const mobileIconForKey = (key: string) => {
    switch (key) {
      case 'home':
        return <Home className="w-5 h-5" aria-hidden="true" />;
      case 'customers':
        return <Users className="w-5 h-5" aria-hidden="true" />;
      case 'units':
        return <LayoutGrid className="w-5 h-5" aria-hidden="true" />;
      case 'collections':
        return <Wallet className="w-5 h-5" aria-hidden="true" />;
      default:
        return <FileText className="w-5 h-5" aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F5F7] dark:bg-black text-[#1D1D1F] dark:text-[#F5F5F7]">
      {/* Desktop Frosted Glass Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[264px] shrink-0 sticky top-0 h-screen bg-[#FBFBFD]/90 dark:bg-[#111113]/90 backdrop-blur-xl border-l border-black/[0.06] dark:border-white/[0.08]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full bg-[#FBFBFD] dark:bg-[#1C1C1E] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Apple Toolbar — single row */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#F5F5F7]/85 dark:bg-black/80 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="lg:hidden p-2 -mr-2 rounded-lg text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-[13px] min-w-0">
              <span className="text-[#6E6E73] dark:text-[#98989D] hidden sm:inline whitespace-nowrap">
                {breadcrumb.group}
              </span>
              <ChevronLeft className="w-3.5 h-3.5 text-[#86868B] hidden sm:inline shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {breadcrumb.page}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            aria-label="بحث سريع في النظام"
            className="hidden md:flex items-center justify-between gap-4 h-9 w-72 lg:w-80 px-3.5 rounded-xl bg-white/80 hover:bg-white dark:bg-[#1C1C1E]/85 dark:hover:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] text-xs text-[#6E6E73] dark:text-[#98989D] transition-colors shrink-0"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0 text-[#86868B]" aria-hidden="true" />
              <span>بحث في الصفحات والعملاء والوحدات…</span>
            </span>
            <kbd className="font-code-mono text-[10px] px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D] shrink-0">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              aria-label="بحث سريع"
              className="md:hidden p-2 rounded-lg text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'التبديل إلى الوضع الداكن' : 'التبديل إلى الوضع الفاتح'}
              className="p-2 rounded-xl text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setRoleMenuOpen(false);
                  setNotifMenuOpen((prev) => !prev);
                }}
                aria-haspopup="dialog"
                aria-expanded={notifMenuOpen}
                aria-label="الإشعارات ومعلومات النظام"
                className="relative p-2 rounded-xl text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {totalNotifCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0071E3] ring-2 ring-[#F5F5F7] dark:ring-black" />
                )}
              </button>

              {notifMenuOpen && (
                <div
                  role="dialog"
                  aria-label="الإشعارات ومعلومات النظام"
                  className="fixed inset-x-3 top-16 sm:inset-auto sm:top-full sm:absolute sm:left-0 sm:mt-2 sm:w-80 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      الإشعارات ومعلومات النظام
                    </span>
                    <span className="font-mono-num text-[11px] text-[#0071E3] dark:text-[#0A84FF] font-semibold">
                      {BRANDING.shortName} ERP
                    </span>
                  </div>

                  <div className="p-3 space-y-2 max-h-72 overflow-y-auto">
                    <div className="p-3 rounded-xl bg-[#0071E3]/8 dark:bg-[#0A84FF]/12 border border-[#0071E3]/15 dark:border-[#0A84FF]/20 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0071E3] dark:text-[#0A84FF]">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>{brandName}</span>
                      </div>
                      <p className="text-[11px] text-[#1D1D1F]/80 dark:text-[#F5F5F7]/80 leading-relaxed">
                        {BRANDING.tagline}
                      </p>
                      <div className="text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] pt-0.5">
                        {BRANDING.developerCredit}
                      </div>
                    </div>

                    {badges.dueToday > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/collection/today');
                          setNotifMenuOpen(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-between text-xs text-right transition-colors"
                      >
                        <span>أقساط مستحقة اليوم</span>
                        <span className="font-mono-num font-semibold text-[#0071E3]">{badges.dueToday}</span>
                      </button>
                    )}

                    {badges.overdue > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/collection/overdue');
                          setNotifMenuOpen(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-between text-xs text-right transition-colors"
                      >
                        <span>أقساط متأخرة تحتاج متابعة</span>
                        <span className="font-mono-num font-semibold text-[#DC2626] dark:text-[#FF453A]">{badges.overdue}</span>
                      </button>
                    )}

                    {badges.reconciliation > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/banks/reconciliation');
                          setNotifMenuOpen(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] flex items-center justify-between text-xs text-right transition-colors"
                      >
                        <span>حركات بنكية بانتظار المطابقة</span>
                        <span className="font-mono-num font-semibold text-[#D97706] dark:text-[#FF9F0A]">{badges.reconciliation}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={roleMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen(false);
                  setRoleMenuOpen((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={roleMenuOpen}
                aria-label={`تبديل الدور الوظيفي — الدور الحالي: ${roleDef.name}`}
                className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] hover:border-black/20 dark:hover:border-white/25 flex items-center gap-2 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0"
              >
                <span className="truncate max-w-[120px]">{roleDef.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#86868B] shrink-0" aria-hidden="true" />
              </button>

              {roleMenuOpen && (
                <div
                  role="menu"
                  aria-label="اختيار الدور الوظيفي"
                  className="fixed inset-x-3 top-16 sm:inset-auto sm:top-full sm:absolute sm:left-0 sm:mt-2 sm:w-72 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-xl py-2 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-black/[0.05] dark:border-white/[0.08]">
                    <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      تبديل الدور والصلاحيات
                    </div>
                    <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                      وضع العرض: تبديل الدور للتجربة · يطبّق الصلاحيات فوراً
                    </div>
                  </div>
                  <div className="py-1">
                    {ROLE_ORDER.map((rId: RoleId) => {
                      const def = ROLE_DEFINITIONS[rId];
                      const active = rId === role;
                      return (
                        <button
                          key={rId}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            setRole(rId);
                            setRoleMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2 text-right flex items-center justify-between gap-3 transition-colors ${
                            active
                              ? 'bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF]'
                              : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#1D1D1F] dark:text-[#F5F5F7]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium flex items-center gap-1.5">
                              <span>{def.name}</span>
                              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </div>
                            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                              {def.userName}
                            </div>
                          </div>
                          <span className="font-mono-num text-[11px] text-[#86868B] shrink-0">
                            {def.expectedRouteCount} صفحة
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Scrollable Viewport + Global Page Footer */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 flex flex-col">
          <div className="flex-1">{children}</div>

          <footer className="mt-10 pt-5 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6E6E73] dark:text-[#98989D] text-center sm:text-right">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{brandName}</span>
              <span aria-hidden="true">·</span>
              <span>{BRANDING.tagline}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>{BRANDING.developerCredit}</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar — 5 items (4 for Accountant without الوحدات) */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#FBFBFD]/92 dark:bg-[#1C1C1E]/92 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.1] flex items-center justify-around px-2"
      >
        {mobileNav.map((item) => {
          const active = isRouteActive(item.path);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.path)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-11 rounded-lg transition-colors ${
                active
                  ? 'text-[#0071E3] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              {mobileIconForKey(item.key)}
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Developer & System Info Toast Notification */}
      {introNotifOpen && !toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:right-auto sm:w-96 z-40 p-3.5 rounded-2xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-xl flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-right">
              <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {brandName} — {BRANDING.shortName} ERP
              </div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 leading-relaxed">
                {BRANDING.tagline}
              </div>
              <div className="text-[11px] font-semibold text-[#0071E3] dark:text-[#0A84FF] mt-1">
                {BRANDING.developerCredit}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissIntroNotif}
            aria-label="إغلاق الإشعار"
            className="p-1 rounded-lg text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Subtle Apple Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F] text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
