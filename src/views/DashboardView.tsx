import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowUpLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ROLE_DEFINITIONS } from '../data/sitemap';
import { formatArabicDate } from '../config/branding';
import {
  formatCompactCurrency,
  formatCurrency,
  getDashboardPermissions,
} from '../utils/erpLogic';
import { selectDashboardMetrics } from '../utils/selectors';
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
    todayIso,
    businessSettings,
    navigate,
    openModalWithContext,
    projects,
    units,
    customers,
    followups,
    reservations,
    contracts,
    installments,
    receipts,
    banks,
    bankTransactions,
    accounts,
    journals,
    accountingPeriods,
    vendors,
    vendorInvoices,
    employees,
    budgets,
  } = useErp();

  const perms = getDashboardPermissions(role);
  const roleDef = ROLE_DEFINITIONS[role];

  const metrics = useMemo(
    () =>
      selectDashboardMetrics({
        todayIso,
        graceDays: businessSettings.graceDays || 0,
        customers,
        followups,
        reservations,
        contracts,
        projects,
        units,
        installments,
        receipts,
        banks,
        bankTxns: bankTransactions,
        accounts,
        journals,
        periods: accountingPeriods,
        vendors,
        vendorInvoices,
        employees,
        budgets,
      }),
    [
      accountingPeriods,
      accounts,
      bankTransactions,
      banks,
      budgets,
      businessSettings.graceDays,
      contracts,
      customers,
      employees,
      followups,
      installments,
      journals,
      projects,
      receipts,
      reservations,
      todayIso,
      units,
      vendorInvoices,
      vendors,
    ]
  );

  const overdueInstallments = useMemo(
    () =>
      installments
        .filter((i) => (i.status === 'overdue' || (i.status === 'partial' && i.daysOverdue > 0)) && i.amount > i.paidAmount)
        .sort((a, b) => b.daysOverdue - a.daysOverdue)
        .slice(0, 5),
    [installments]
  );

  const dueTodayInstallments = useMemo(
    () => installments.filter((i) => i.status === 'due_today'),
    [installments]
  );

  return (
    <div className="space-y-6">
      {/* Header with dynamic date & role-aware quick actions */}
      <PageHeader
        title={`مرحباً، ${roleDef.userName}`}
        subtitle={`${roleDef.userTitle} · ${businessSettings.companyTradeName} · ${formatArabicDate(todayIso)}`}
        actions={
          <>
            {perms.showAddCustomer && (
              <PrimaryButton
                icon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_customer')}
              >
                عميل جديد
              </PrimaryButton>
            )}
            {perms.showRecordCollection && (
              <PrimaryButton
                icon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('record_collection')}
              >
                تسجيل تحصيل
              </PrimaryButton>
            )}
            {perms.showAddReservation && (
              <SecondaryButton
                icon={<KeyRound className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_reservation')}
              >
                حجز وحدة
              </SecondaryButton>
            )}
            {perms.isReadOnly && (
              <span className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D] px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
                وضع المراجعة · قراءة فقط
              </span>
            )}
          </>
        }
      />

      {/* Primary KPI Strip — 100% live from selectors */}
      <MetricStrip
        columns={4}
        items={[
          {
            label: 'إجمالي المبيعات التعاقدية',
            value: formatCompactCurrency(metrics.totalSales),
            sublabel: `${metrics.activeContractsCount} عقداً نشطاً · ${metrics.soldUnits} وحدة مباعة`,
            tone: 'accent',
          },
          {
            label: 'إجمالي التحصيلات الفعلية',
            value: formatCompactCurrency(metrics.totalCollected),
            sublabel: `نسبة التحصيل من المستحق ${metrics.collectionRatePct}%`,
            tone: 'positive',
          },
          {
            label: 'الذمم المدينة (مطابقة 1102)',
            value: formatCompactCurrency(metrics.receivablesTotal),
            sublabel: `${metrics.overdueCount} قسطاً متأخراً (${formatCompactCurrency(metrics.overdueAmount)})`,
            tone: metrics.overdueCount > 0 ? 'warning' : 'neutral',
          },
          {
            label: 'مخزون الوحدات المتاحة',
            value: `${metrics.availableUnits} / ${metrics.totalUnits}`,
            sublabel: `${metrics.reservedUnits} محجوزة · ${metrics.soldUnits} مباعة`,
          },
        ]}
      />

      {/* Financial Position Strip (visible to Owner, GM, Accountant, Auditor) */}
      {perms.showFinancialPosition && (
        <div className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                المركز المالي اللحظي (مشتق من الأستاذ العام)
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                الأرصدة النقدية، الأصول، وصافي الربح محسوبة مباشرة من القيود المرحّلة
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A] dark:text-[#30D158]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {metrics.isEquationBalanced && metrics.isTrialBalanced ? 'الميزانية متوازنة 100%' : 'مراجعة التوازن'}
              </span>
              <button
                type="button"
                onClick={() => navigate('/accounting/balance-sheet')}
                className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline flex items-center gap-1"
              >
                <span>المركز المالي الكامل</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.07]">
            <div>
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">السيولة في البنوك</div>
              <div className="mt-1 text-lg font-semibold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7]">
                {formatCompactCurrency(metrics.totalBankCash)}
              </div>
              <div className="text-[11px] text-[#86868B]">{banks.length} حسابات بنكية فعالة</div>
            </div>
            <div>
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">إجمالي الأصول</div>
              <div className="mt-1 text-lg font-semibold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7]">
                {formatCompactCurrency(metrics.totalAssets)}
              </div>
              <div className="text-[11px] text-[#86868B]">ذمم 1102: {formatCompactCurrency(metrics.glReceivables)}</div>
            </div>
            <div>
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">مستحقات المقاولين (2101)</div>
              <div className="mt-1 text-lg font-semibold font-mono-num text-[#D97706] dark:text-[#FF9F0A]">
                {formatCompactCurrency(metrics.payablesBalance)}
              </div>
              <div className="text-[11px] text-[#86868B]">التزامات الموردين القائمة</div>
            </div>
            <div>
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">صافي الربح التشغيلي</div>
              <div
                className={`mt-1 text-lg font-semibold font-mono-num ${
                  metrics.netIncome >= 0 ? 'text-[#16A34A] dark:text-[#30D158]' : 'text-[#DC2626]'
                }`}
              >
                {formatCompactCurrency(metrics.netIncome)}
              </div>
              <div className="text-[11px] text-[#86868B]">هامش صافي {metrics.netMarginPct}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Alerts & Immediate Operational Attention */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('/collection/today')}
          className="text-right p-4 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/40 transition-colors flex items-start gap-3"
        >
          <CalendarClock className="w-5 h-5 text-[#0071E3] dark:text-[#0A84FF] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              أقساط مستحقة اليوم (<span className="font-mono-num">{metrics.dueTodayCount}</span>)
            </div>
            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 font-mono-num">
              {formatCurrency(metrics.dueTodayAmount)} · {formatArabicDate(todayIso)}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/collection/overdue')}
          className="text-right p-4 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#DC2626]/40 transition-colors flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-[#DC2626] dark:text-[#FF453A] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              أقساط متأخرة (<span className="font-mono-num">{metrics.overdueCount}</span>)
            </div>
            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 font-mono-num">
              إجمالي المتأخرات {formatCurrency(metrics.overdueAmount)}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/followups')}
          className="text-right p-4 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#D97706]/40 transition-colors flex items-start gap-3"
        >
          <CalendarClock className="w-5 h-5 text-[#D97706] dark:text-[#FF9F0A] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              متابعات مفتوحة وحجوزات قريبة الانتهاء
            </div>
            <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 font-mono-num">
              {metrics.openFollowups} متابعة · {metrics.expiringReservationsCount} حجز خلال 3 أيام
            </div>
          </div>
        </button>
      </div>

      {/* Main Analytics Row: Monthly Sales vs Collections + Live Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection
          className="lg:col-span-8"
          title="أداء المبيعات والتحصيل (آخر 6 أشهر)"
          subtitle="مشتق مباشرة من العقود المبرمة وسندات القبض المرحّلة (مليون ر.س)"
        >
          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlySeries} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.16)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} width={38} />
                <Tooltip
                  cursor={{ fill: 'rgba(0,113,227,0.06)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(0,0,0,0.08)',
                    fontSize: 12,
                    direction: 'rtl',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    `${value}M ر.س`,
                    name === 'sales' ? 'المبيعات التعاقدية' : 'التحصيلات الفعلية',
                  ]}
                />
                <Bar dataKey="sales" name="sales" fill="#0071E3" radius={[6, 6, 0, 0]} maxBarSize={26} />
                <Bar dataKey="collections" name="collections" fill="#34C759" radius={[6, 6, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-4"
          title="قمع التحويل البيعي"
          subtitle="إحصاء حي من سجل العملاء والحجوزات والعقود"
          action={
            <button
              type="button"
              onClick={() => navigate('/leads')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              لوحة الكانبان
            </button>
          }
        >
          <div className="space-y-4">
            {metrics.funnel.map((step, idx) => {
              const base = Math.max(1, metrics.funnel[0].count);
              const pct = Math.min(100, Math.round((step.count / base) * 100));
              return (
                <div key={step.stage}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{step.stage}</span>
                    <span className="font-mono-num text-[#6E6E73] dark:text-[#98989D]">
                      {step.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: idx === 3 ? '#16A34A' : '#0071E3',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>
      </div>

      {/* Bottom Operational Row: Projects Portfolio + Overdue Priority / Top Reps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection
          className="lg:col-span-7"
          title="أداء المشروعات العقارية"
          subtitle="نسبة المبيعات والإنجاز والمحصّل الفعلي لكل مشروع"
          noPadding
          action={
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              كل المشروعات
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">المشروع</th>
                  <th className="py-3 px-3 font-medium">المباعة</th>
                  <th className="py-3 px-3 font-medium">المتاحة</th>
                  <th className="py-3 px-3 font-medium">الإنجاز</th>
                  <th className="py-3 px-5 font-medium text-left">المحصّل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => navigate(`/projects/${p.id}`)}
                        className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] block text-right"
                      >
                        {p.name}
                      </button>
                      <span className="text-[11px] text-[#86868B]">{p.city} · {p.district}</span>
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs font-medium">
                      {p.soldUnits} / {p.totalUnits}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs text-[#16A34A] dark:text-[#30D158]">
                      {p.availableUnits}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs">{p.completionRate}%</td>
                    <td className="py-3 px-5 text-left font-mono-num text-xs font-semibold">
                      {formatCompactCurrency(p.collectedRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-5"
          title={overdueInstallments.length > 0 ? 'أولوية التحصيل والمتأخرات' : 'أقساط مستحقة اليوم'}
          subtitle="مرتبة حسب أيام التأخير أو الاستحقاق الفوري"
          noPadding
          action={
            <button
              type="button"
              onClick={() => navigate('/collection/overdue')}
              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              عرض الكل
            </button>
          }
        >
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {(overdueInstallments.length > 0 ? overdueInstallments : dueTodayInstallments.slice(0, 5)).map((ins) => (
              <div key={ins.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/customers/${ins.customerId}`)}
                    className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] truncate block"
                  >
                    {ins.customerName}
                  </button>
                  <div className="text-[11px] text-[#86868B] truncate">
                    {ins.label} · استحقاق <span className="font-mono-num">{ins.dueDate}</span>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="font-mono-num text-xs font-semibold text-[#DC2626] dark:text-[#FF453A]">
                    {formatCurrency(ins.amount - ins.paidAmount)}
                  </div>
                  <StatusText
                    label={ins.daysOverdue > 0 ? `متأخر ${ins.daysOverdue} يوم` : 'مستحق اليوم'}
                    tone={ins.daysOverdue > 0 ? 'danger' : 'warning'}
                  />
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    </div>
  );
}
