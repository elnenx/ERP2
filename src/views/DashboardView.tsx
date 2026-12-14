import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  CalendarClock,
  CreditCard,
  KeyRound,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { MONTHLY_SALES_SERIES, SALES_FUNNEL_DATA } from '../data/seedData';
import { ROLE_DEFINITIONS } from '../data/sitemap';
import {
  canRoleAccessPath,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  getDashboardPermissions,
} from '../utils/erpLogic';
import {
  AppleSection,
  MetricStrip,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusText,
} from '../components/ui/ApplePrimitives';

export function DashboardView() {
  const {
    role,
    navigate,
    projects,
    units,
    customers,
    installments,
    receipts,
    banks,
    employees,
    activities,
    badges,
    setActiveModal,
    openModalWithContext,
  } = useErp();

  const roleDef = ROLE_DEFINITIONS[role];
  const perms = useMemo(() => getDashboardPermissions(role), [role]);

  const totalBankBalance = useMemo(() => banks.reduce((s, b) => s + b.balance, 0), [banks]);
  const totalCollected = useMemo(
    () => projects.reduce((s, p) => s + p.collectedRevenue, 0) + receipts.reduce((s, r) => s + r.amount, 0),
    [projects, receipts]
  );
  const totalSalesVolume = useMemo(
    () => projects.reduce((s, p) => s + p.projectedRevenue * 0.72, 0),
    [projects]
  );

  const inventoryStats = useMemo(() => {
    const available = units.filter((u) => u.status === 'available').length;
    const reserved = units.filter((u) => u.status === 'reserved').length;
    const sold = units.filter((u) => u.status === 'sold').length;
    return { available, reserved, sold, total: units.length };
  }, [units]);

  const overdueList = useMemo(
    () =>
      installments
        .filter((i) => i.status === 'overdue')
        .sort((a, b) => b.amount - b.paidAmount - (a.amount - a.paidAmount)),
    [installments]
  );

  const salesTeam = useMemo(
    () => employees.filter((e) => e.salesAchieved > 0).sort((a, b) => b.salesAchieved - a.salesAchieved),
    [employees]
  );

  const canSeeUnits = canRoleAccessPath(role, '/units');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`مرحباً، ${roleDef.userName}`}
        subtitle={`لوحة التحكم التنفيذية · ${roleDef.name}${perms.isReadOnly ? ' · وضع الاطلاع والتدقيق فقط' : ''}`}
        actions={
          <>
            {perms.showAddCustomer && (
              <PrimaryButton
                icon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
                onClick={() => setActiveModal('add_customer')}
              >
                إضافة عميل
              </PrimaryButton>
            )}
            {perms.showRecordCollection &&
              (perms.showAddCustomer ? (
                <SecondaryButton
                  icon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
                  onClick={() => setActiveModal('record_collection')}
                >
                  تسجيل تحصيل
                </SecondaryButton>
              ) : (
                <PrimaryButton
                  icon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
                  onClick={() => setActiveModal('record_collection')}
                >
                  تسجيل تحصيل
                </PrimaryButton>
              ))}
          </>
        }
      />

      {/* Primary KPI Strip — with real query-param deep links per sitemap */}
      <MetricStrip
        columns={4}
        items={[
          {
            label: 'إجمالي المبيعات التعاقدية',
            value: formatCompactCurrency(totalSalesVolume),
            sublabel: `${formatNumber(customers.length)} عميل مسجل · نمو +14.2%`,
            tone: 'accent',
            onClick: () => navigate('/contracts?status=active'),
          },
          {
            label: 'إجمالي التحصيلات المعتمدة',
            value: formatCompactCurrency(totalCollected),
            sublabel: `${formatNumber(receipts.length)} إيصال قبض · نسبة تحصيل 86.4%`,
            tone: 'positive',
            onClick: () => navigate(role === 'sales_rep' ? '/installments' : '/collections'),
          },
          {
            label: 'المستحق اليوم',
            value: `${formatNumber(badges.dueToday)} أقساط`,
            sublabel: '300,000 ر.س · استحقاق 14 ديسمبر',
            tone: 'warning',
            onClick: () => navigate('/collection/today?window=today'),
          },
          {
            label: 'المتأخرات القائمة',
            value: `${formatNumber(badges.overdue)} قسط`,
            sublabel: 'يتطلب متابعة وتحصيل فوري',
            tone: 'danger',
            onClick: () => navigate('/collection/overdue'),
          },
        ]}
      />

      {/* Role-Gated Financial Position (4 Cards) — Owner, GM, Accountant, Auditor ONLY */}
      {perms.showFinancialPosition && (
        <div className="space-y-2.5" data-testid="financial-position-section">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              الموقف المالي
            </h2>
            <button
              type="button"
              onClick={() => navigate('/accounting')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline flex items-center gap-1"
            >
              <span>لوحة الحسابات</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <MetricStrip
            columns={4}
            items={[
              {
                label: 'السيولة النقدية بالبنوك',
                value: formatCompactCurrency(totalBankBalance),
                sublabel: `${banks.length} حسابات بنكية نشطة`,
                onClick: () => navigate('/banks'),
              },
              {
                label: 'الذمم المدينة (العملاء)',
                value: formatCompactCurrency(48_600_000),
                sublabel: 'مستحقات عقود قيد السداد',
                onClick: () => navigate('/accounting/receivables'),
              },
              {
                label: 'الذمم الدائنة (المقاولون)',
                value: formatCompactCurrency(29_400_000),
                sublabel: 'مستخلصات وفواتير جارية',
                onClick: () => navigate('/accounting/payables'),
              },
              {
                label: 'صافي الربح التشغيلي (YTD)',
                value: formatCompactCurrency(45_800_000),
                sublabel: 'هامش ربح 32.1% · قائمة الدخل',
                tone: 'positive',
                onClick: () => navigate('/accounting/income-statement'),
              },
            ]}
          />
        </div>
      )}

      {/* Quick Actions Strip — includes "إضافة حجز" only for Owner, GM, Sales Manager, Sales Rep */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <span className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D] ml-1">
          الإجراءات السريعة:
        </span>
        {perms.showAddReservation && (
          <SecondaryButton
            icon={<KeyRound className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={() => setActiveModal('add_reservation')}
          >
            إضافة حجز
          </SecondaryButton>
        )}
        {canSeeUnits && (
          <SecondaryButton onClick={() => navigate('/unit-map')}>
            مخطط الوحدات التفاعلي
          </SecondaryButton>
        )}
        <SecondaryButton
          icon={<CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />}
          onClick={() => navigate('/followups')}
        >
          المتابعات ({badges.followups})
        </SecondaryButton>
        <SecondaryButton onClick={() => navigate('/reports')}>
          مركز التقارير
        </SecondaryButton>
      </div>

      {/* Row 2: Sales & Collection Chart + Sales Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection
          className="lg:col-span-8"
          title="أداء المبيعات والتحصيل"
          subtitle="مقارنة شهرية بين المبيعات التعاقدية والتحصيل الفعلي (بالمليون ريال)"
          action={
            <button
              type="button"
              onClick={() => navigate('/sales')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              التفاصيل
            </button>
          }
        >
          <div className="h-[270px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_SALES_SERIES} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0071E3" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0071E3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.18)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#86868B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} unit="M" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                    fontSize: '12px',
                    direction: 'rtl',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="المبيعات (مليون)"
                  stroke="#0071E3"
                  strokeWidth={2.2}
                  fill="url(#salesGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="التحصيل (مليون)"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#colGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#98989D]">
            <span>المبيعات (ديسمبر): <strong className="font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7]">34.9M ر.س</strong></span>
            <span>التحصيل الفعلي: <strong className="font-mono-num text-[#16A34A] dark:text-[#30D158]">29.5M ر.س</strong></span>
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-4"
          title="قمع المبيعات"
          subtitle="معدل التحويل من عميل محتمل إلى عقد نهائي"
        >
          <div className="space-y-4">
            {SALES_FUNNEL_DATA.map((stage) => (
              <div key={stage.stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{stage.stage}</span>
                  <span className="font-mono-num text-[#6E6E73] dark:text-[#98989D]">
                    {stage.count} · {stage.rate}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0071E3] dark:bg-[#0A84FF] transition-all duration-300"
                    style={{ width: `${stage.rate}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono-num text-[#86868B]">
                  {formatCompactCurrency(stage.value)}
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>

      {/* Row 3: Top Overdue + Inventory Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection
          className="lg:col-span-7"
          title="أكبر المتأخرات"
          subtitle="أقساط متجاوزة تاريخ الاستحقاق حسب الأولوية"
          noPadding
          action={
            <button
              type="button"
              onClick={() => navigate('/collection/overdue')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              عرض الكل ({badges.overdue})
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">العميل / الوحدة</th>
                  <th className="py-3 px-4 font-medium">أيام التأخير</th>
                  <th className="py-3 px-4 font-medium text-left">المتبقي</th>
                  {perms.showRecordCollection && <th className="py-3 px-5 font-medium text-left">إجراء</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {overdueList.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${item.customerId}`)}
                        className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] text-right block"
                      >
                        {item.customerName}
                      </button>
                      <span className="text-xs text-[#6E6E73] dark:text-[#98989D] font-mono-num">
                        {item.unitId} · {item.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText label={`${item.daysOverdue} يوم`} tone="danger" />
                    </td>
                    <td className="py-3 px-4 text-left font-mono-num font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {formatCurrency(item.amount - item.paidAmount)}
                    </td>
                    {perms.showRecordCollection && (
                      <td className="py-3 px-5 text-left">
                        <button
                          type="button"
                          onClick={() =>
                            openModalWithContext('record_collection', {
                              customerId: item.customerId,
                              unitId: item.unitId,
                            })
                          }
                          className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline whitespace-nowrap"
                        >
                          تحصيل
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-5"
          title="حالة المخزون العقاري"
          subtitle="توزيع الوحدات حسب الحالة الفعلية"
          action={
            canSeeUnits ? (
              <button
                type="button"
                onClick={() => navigate('/units')}
                className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
              >
                قائمة الوحدات
              </button>
            ) : null
          }
        >
          <div className="space-y-4">
            {/* Segmented proportion bar */}
            <div className="h-3 rounded-full overflow-hidden flex bg-black/[0.06] dark:bg-white/[0.08]">
              <div
                className="bg-[#16A34A] h-full"
                style={{ width: `${(inventoryStats.available / inventoryStats.total) * 100}%` }}
                title="متاح"
              />
              <div
                className="bg-[#D97706] h-full"
                style={{ width: `${(inventoryStats.reserved / inventoryStats.total) * 100}%` }}
                title="محجوز"
              />
              <div
                className="bg-[#0071E3] h-full"
                style={{ width: `${(inventoryStats.sold / inventoryStats.total) * 100}%` }}
                title="مباع"
              />
            </div>

            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {[
                { label: 'وحدات متاحة للبيع', count: inventoryStats.available, status: 'available', tone: 'positive' as const },
                { label: 'وحدات محجوزة مؤقتاً', count: inventoryStats.reserved, status: 'reserved', tone: 'warning' as const },
                { label: 'وحدات مباعة ومتعاقد عليها', count: inventoryStats.sold, status: 'sold', tone: 'accent' as const },
              ].map((row) => (
                <div key={row.status} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <StatusText label={row.label} tone={row.tone} />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {row.count}
                    </span>
                    {canSeeUnits && (
                      <button
                        type="button"
                        onClick={() => navigate(`/units?status=${row.status}`)}
                        className="text-xs text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                      >
                        تصفية
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AppleSection>
      </div>

      {/* Row 4: Projects Performance + Sales Team Performance + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection
          className="lg:col-span-5"
          title="أداء المشروعات"
          subtitle="نسب البيع والإنجاز عبر المحفظة العقارية"
          action={
            canSeeUnits ? (
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
              >
                كل المشروعات
              </button>
            ) : null
          }
        >
          <div className="space-y-4">
            {projects.slice(0, 5).map((p) => {
              const soldPct = Math.round((p.soldUnits / p.totalUnits) * 100);
              return (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {canSeeUnits ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/projects/${p.id}`)}
                        className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] truncate"
                      >
                        {p.name}
                      </button>
                    ) : (
                      <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">{p.name}</span>
                    )}
                    <span className="font-mono-num text-[#6E6E73] dark:text-[#98989D] shrink-0">
                      مباع {soldPct}% · إنجاز {p.completionRate}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7]"
                      style={{ width: `${soldPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-3"
          title="أداء فريق المبيعات"
          subtitle="أعلى المستشارين مبيعاً"
        >
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {salesTeam.map((emp) => (
              <div key={emp.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {emp.name}
                  </div>
                  <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-mono-num">
                    {emp.dealsClosed} صفقة مغلقة
                  </div>
                </div>
                <div className="font-mono-num text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0">
                  {formatCompactCurrency(emp.salesAchieved)}
                </div>
              </div>
            ))}
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-4"
          title="آخر النشاطات"
          subtitle="أحدث الحركات في النظام"
          action={
            <button
              type="button"
              onClick={() => navigate('/activity')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              السجل الكامل
            </button>
          }
        >
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {activities.slice(0, 5).map((act) => (
              <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="text-xs text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                  {act.action}
                </div>
                <div className="mt-1 text-[11px] text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 flex-wrap">
                  <span>{act.actor}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{act.entityRef}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{act.timestamp.slice(5)}</span>
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    </div>
  );
}
