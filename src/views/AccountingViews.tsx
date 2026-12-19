import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Lock,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Unlock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useErp } from '../context/ErpContext';
import { formatArabicDate } from '../config/branding';
import {
  computeBalanceSheet,
  computeCashFlowDirect,
  computeGeneralLedgerWithRunningBalance,
  computeIncomeStatement,
  computePostableTrialBalance,
} from '../utils/accountingEngine';
import {
  exportRowsToCsv,
  formatCompactSar,
  formatSar,
  hasPermission,
} from '../utils/erpLogic';
import {
  selectBudgetVsActual,
  selectCompanyExpenses,
  selectCostCentersSummary,
  selectMonthlyAccountingTable,
  selectProjectAccountingSummary,
  selectReceivablesTieOut,
} from '../utils/selectors';
import {
  AppleButton,
  AppleCard,
  AppleKpiCard,
  Badge,
  DataTable,
  PageHeader,
} from '../components/ui/ApplePrimitives';

const SOURCE_TYPE_LABELS: Record<string, string> = {
  opening: 'افتتاحي',
  manual: 'قيد يدوي',
  collection: 'تحصيل',
  reservation: 'حجز',
  contract: 'عقد بيع',
  vendor_invoice: 'مستخلص مورد',
  vendor_payment: 'سداد مورد',
  expense: 'مصروف',
  payroll: 'رواتب',
  commission: 'عمولات',
  advance: 'سلف',
  depreciation: 'إهلاك',
  transfer: 'تحويل بنكي',
  reversal: 'قيد عكسي',
  suspense: 'وسيط 2190',
};

export function AccountingRouterView({ subpath }: { subpath: string }) {
  const {
    accounts,
    journals,
    accountingPeriods,
    installments,
    projects,
    contracts,
    units,
    vendorInvoices,
    bankTransactions,
    budgets,
    todayIso,
    role,
    navigate,
    openModalWithContext,
    approveJournalEntry,
    reverseJournalEntry,
    closeAccountingPeriod,
    reopenAccountingPeriod,
    payVendorInvoice,
  } = useErp();

  const [search, setSearch] = useState('');
  const [expandedRoots, setExpandedRoots] = useState<Record<string, boolean>>({
    '1000': true,
    '2000': true,
    '3000': true,
    '4000': true,
    '5000': true,
  });
  const [expandedJournalId, setExpandedJournalId] = useState<string | null>(null);
  const [selectedLedgerCode, setSelectedLedgerCode] = useState<string>('1102');
  const [journalFilter, setJournalFilter] = useState<string>('all');

  const tb = useMemo(() => computePostableTrialBalance(accounts), [accounts]);
  const income = useMemo(() => computeIncomeStatement(accounts), [accounts]);
  const bs = useMemo(() => computeBalanceSheet(accounts), [accounts]);
  const cashFlow = useMemo(() => computeCashFlowDirect(journals), [journals]);
  const tieOut = useMemo(() => selectReceivablesTieOut(installments, accounts), [accounts, installments]);

  const canCreateJournal = hasPermission(role, 'journal_entries', 'create');
  const canApproveJournal = hasPermission(role, 'journal_entries', 'approve');
  const canEditChart = hasPermission(role, 'journal_entries', 'create') || hasPermission(role, 'journal_entries', 'approve');
  const canClosePeriod = hasPermission(role, 'journal_entries', 'approve');

  const draftJournals = useMemo(() => journals.filter((j) => j.status === 'draft'), [journals]);
  const unmatchedBanks = useMemo(() => bankTransactions.filter((t) => !t.reconciled), [bankTransactions]);
  const openOlderPeriods = useMemo(
    () => accountingPeriods.filter((p) => p.status === 'open' && p.id < todayIso.slice(0, 7)),
    [accountingPeriods, todayIso]
  );

  // 1. /accounting — Accounting Overview
  if (subpath === '/accounting') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="المركز المحاسبي الشامل"
          subtitle={`البيانات محسوبة لحظياً من ${journals.filter((j) => j.status === 'posted').length} قيد مرحل حتى ${formatArabicDate(todayIso)}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canCreateJournal && (
                <AppleButton onClick={() => openModalWithContext('add_journal')}>
                  <Plus className="w-4 h-4" />
                  قيد يومية جديد
                </AppleButton>
              )}
              <AppleButton variant="secondary" onClick={() => navigate('/accounting/trial-balance')}>
                ميزان المراجعة
              </AppleButton>
            </div>
          }
        />

        {/* Live Accounting Equation Banner */}
        <AppleCard className="p-5 border-r-4 border-r-[#0071E3]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0071E3]/10 text-[#0071E3] flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  المعادلة المحاسبية الأساسية (الأصول = الالتزامات + حقوق الملكية + صافي الربح)
                </div>
                <div className="text-xs text-[#6E6E73] dark:text-[#98989D] font-mono-num mt-0.5">
                  {formatSar(bs.totalAssets)} = {formatSar(bs.totalLiabilities)} + {formatSar(bs.baseEquity)} + {formatSar(bs.netIncome)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={bs.isEquationBalanced ? 'green' : 'red'}>
                {bs.isEquationBalanced ? 'المعادلة متوازنة 100%' : `فارق ${formatSar(bs.difference)}`}
              </Badge>
              <Badge tone={tb.isBalanced ? 'green' : 'red'}>
                {tb.isBalanced ? 'ميزان المراجعة متزن' : 'ميزان غير متزن'}
              </Badge>
            </div>
          </div>
        </AppleCard>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <AppleKpiCard label="إجمالي الأصول" value={formatCompactSar(bs.totalAssets)} hint={`منها نقدية ${formatCompactSar(bs.cashAndBanks)}`} tone="blue" />
          <AppleKpiCard label="إجمالي الإيرادات" value={formatCompactSar(income.totalRevenue)} hint={`هامش إجمالي ${income.grossMarginPct}%`} tone="green" />
          <AppleKpiCard label="صافي الربح" value={formatCompactSar(income.netIncome)} hint={`صافي هامش ${income.netMarginPct}%`} tone={income.netIncome >= 0 ? 'green' : 'red'} />
          <AppleKpiCard
            label="ذمم العملاء (1102)"
            value={formatCompactSar(tieOut.glReceivables)}
            hint={tieOut.isTiedOut ? 'مطابقة تامة مع جدول الأقساط' : `فارق ${formatSar(tieOut.difference)}`}
            tone={tieOut.isTiedOut ? 'green' : 'amber'}
          />
        </div>

        {/* Needs Attention Panel */}
        <AppleCard className="p-5">
          <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#FF9500]" />
            عناصر محاسبية تحتاج انتباه ومراجعة
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => navigate('/accounting/journal')}
              className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-[#0071E3]/10 text-right transition-colors"
            >
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">قيود مسودة بانتظار الاعتماد</div>
              <div className="text-xl font-bold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                {draftJournals.length}
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/banks/reconciliation')}
              className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-[#0071E3]/10 text-right transition-colors"
            >
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">حركات بنكية غير مطابقة</div>
              <div className="text-xl font-bold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                {unmatchedBanks.length}
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/accounting/periods')}
              className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-[#0071E3]/10 text-right transition-colors"
            >
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">فترات سابقة لم تُغلق بعد</div>
              <div className="text-xl font-bold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                {openOlderPeriods.length}
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/accounting/receivables')}
              className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04] hover:bg-[#0071E3]/10 text-right transition-colors"
            >
              <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">ذمم عملاء متأخرة</div>
              <div className="text-xl font-bold font-mono-num text-[#FF3B30] mt-1">
                {formatCompactSar(tieOut.overdueTotal)}
              </div>
            </button>
          </div>
        </AppleCard>

        {/* Quick Links to Financial Statements */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { path: '/accounting/chart', label: 'دليل الحسابات' },
            { path: '/accounting/income-statement', label: 'قائمة الدخل' },
            { path: '/accounting/balance-sheet', label: 'الميزانية العمومية' },
            { path: '/accounting/cash-flow', label: 'التدفقات النقدية' },
            { path: '/accounting/budgets', label: 'الموازنات التقديرية' },
          ].map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className="p-3.5 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/40 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] text-center transition-all"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 2. /accounting/chart — Collapsible Chart of Accounts Tree
  if (subpath === '/accounting/chart') {
    const roots = accounts.filter((a) => !a.parentCode);
    const q = search.trim().toLowerCase();

    return (
      <div className="space-y-6">
        <PageHeader
          title="دليل الحسابات الشجري"
          subtitle={`${accounts.length} حساباً محاسبياً (تُحسب أرصدتها آلياً من القيود المرحلة)`}
          actions={
            canEditChart ? (
              <AppleButton onClick={() => openModalWithContext('add_account')}>
                <Plus className="w-4 h-4" />
                حساب جديد
              </AppleButton>
            ) : undefined
          }
        />

        <AppleCard className="p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برقم الحساب (مثل 1102) أو اسمه…"
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
            />
          </div>
        </AppleCard>

        <div className="space-y-3">
          {roots.map((root) => {
            const children = accounts.filter((a) => {
              if (a.code === root.code) return false;
              const isUnder = a.category === root.category;
              if (!isUnder) return false;
              if (!q) return true;
              return `${a.code} ${a.name}`.toLowerCase().includes(q);
            });
            const isOpen = q ? true : expandedRoots[root.code] ?? true;

            return (
              <AppleCard key={root.code} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedRoots((prev) => ({ ...prev, [root.code]: !isOpen }))
                  }
                  className="w-full px-5 py-4 flex items-center justify-between bg-[#F5F5F7]/70 dark:bg-white/[0.04] hover:bg-[#F5F5F7] dark:hover:bg-white/[0.06] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#6E6E73]" />
                    ) : (
                      <ChevronLeft className="w-4 h-4 text-[#6E6E73]" />
                    )}
                    <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#0071E3]/10 text-[#0071E3]">
                      {root.code}
                    </span>
                    <span className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {root.name}
                    </span>
                    <Badge tone="neutral">{children.length} حساب</Badge>
                  </div>
                  <div className="font-mono-num text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {formatSar(root.balance)}
                  </div>
                </button>

                {isOpen && (
                  <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                    {children.map((acc) => {
                      const isGroup = acc.isPostable === false;
                      return (
                        <div
                          key={acc.code}
                          className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 ${
                            isGroup ? 'bg-black/[0.015] dark:bg-white/[0.02] font-semibold' : ''
                          }`}
                        >
                          <div className={`flex items-center gap-2.5 ${isGroup ? 'pr-4' : 'pr-9'}`}>
                            <span className="font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D] w-14">
                              {acc.code}
                            </span>
                            <span className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">{acc.name}</span>
                            {isGroup ? (
                              <Badge tone="neutral">تجميعي</Badge>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLedgerCode(acc.code);
                                  navigate('/accounting/ledger');
                                }}
                                className="text-[11px] text-[#0071E3] hover:underline"
                              >
                                دفتر الأستاذ
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-6 font-mono-num text-xs">
                            <span className="text-[#6E6E73] dark:text-[#98989D] hidden sm:inline">
                              مدين: {formatSar(acc.debit)}
                            </span>
                            <span className="text-[#6E6E73] dark:text-[#98989D] hidden sm:inline">
                              دائن: {formatSar(acc.credit)}
                            </span>
                            <span className="font-bold text-[#1D1D1F] dark:text-[#F5F5F7] min-w-[110px] text-left">
                              {formatSar(acc.balance)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </AppleCard>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. /accounting/company — Distinct Company Overhead Expenses
  if (subpath === '/accounting/company') {
    const companyExpenses = selectCompanyExpenses(journals, accounts);
    const totalOverhead = companyExpenses.reduce((s, r) => s + r.amount, 0);

    return (
      <div className="space-y-6">
        <PageHeader
          title="حسابات الشركة والمصروفات العمومية والتسويقية"
          subtitle="المصروفات التشغيلية للشركة (52xx و 53xx) باستثناء تكاليف الإنشاء الرأسمالية للمشاريع (1201)"
          actions={
            <AppleButton onClick={() => openModalWithContext('add_expense')}>
              <Plus className="w-4 h-4" />
              تسجيل مصروف شركة
            </AppleButton>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <AppleKpiCard label="إجمالي مصروفات الشركة" value={formatCompactSar(totalOverhead)} hint="من دفتر الأستاذ العام" tone="blue" />
          <AppleKpiCard
            label="مصروف التسويق (5201)"
            value={formatCompactSar(companyExpenses.find((c) => c.code === '5201')?.amount || 0)}
            hint="أساس حساب CAC"
            tone="amber"
          />
          <AppleKpiCard
            label="الرواتب والأجور (5301)"
            value={formatCompactSar(companyExpenses.find((c) => c.code === '5301')?.amount || 0)}
            hint="مسيرات الرواتب المرحلة"
            tone="neutral"
          />
        </div>

        <AppleCard className="p-5">
          <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
            توزيع المصروفات العمومية والإدارية حسب الحساب
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyExpenses.slice(0, 8)} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" width={170} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                <Bar dataKey="amount" name="المبلغ" fill="#0071E3" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppleCard>

        <DataTable
          headers={['رقم الحساب', 'اسم المصروف', 'عدد القيود', 'الإجمالي المرحل', 'نسبة من العمومي', 'الأستاذ']}
          rows={companyExpenses.map((row) => [
            <span key={`${row.code}-c`} className="font-mono-num text-xs font-semibold">
              {row.code}
            </span>,
            <span key={`${row.code}-n`} className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {row.name}
            </span>,
            <span key={`${row.code}-cnt`} className="font-mono-num text-xs">
              {row.entriesCount}
            </span>,
            <span key={`${row.code}-amt`} className="font-mono-num text-xs font-bold">
              {formatSar(row.amount)}
            </span>,
            <span key={`${row.code}-pct`} className="font-mono-num text-xs text-[#6E6E73]">
              {totalOverhead > 0 ? `${((row.amount / totalOverhead) * 100).toFixed(1)}%` : '0%'}
            </span>,
            <AppleButton
              key={`${row.code}-gl`}
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelectedLedgerCode(row.code);
                navigate('/accounting/ledger');
              }}
            >
              كشف الحساب
            </AppleButton>,
          ])}
        />
      </div>
    );
  }

  // 4. /accounting/projects — Distinct Per-Project Full Accounting Ledger
  if (subpath === '/accounting/projects') {
    const projectRows = selectProjectAccountingSummary(
      projects,
      contracts,
      installments,
      journals,
      vendorInvoices,
      units
    );

    return (
      <div className="space-y-6">
        <PageHeader
          title="محاسبة المشاريع العقارية"
          subtitle="ربط الإيرادات وتكلفة المباع (COGS) والذمم المدينة والدائنة وأعمال تحت التنفيذ (WIP) ومخصص الاستكمال لكل مشروع"
        />

        <DataTable
          headers={[
            'المشروع',
            'إيرادات العقود',
            'تكلفة المباع (5101)',
            'مجمل الربح',
            'المحصل',
            'ذمم العملاء',
            'ذمم المقاولين',
            'أعمال تحت التنفيذ (1201)',
            'مخصص استكمال (2111)',
          ]}
          rows={projectRows.map((row) => [
            <button
              key={`${row.project.id}-p`}
              type="button"
              onClick={() => navigate(`/projects/${row.project.id}`)}
              className="text-right hover:text-[#0071E3]"
            >
              <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{row.project.name}</div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                {row.soldUnitsCount}/{row.totalUnitsCount} وحدة مباعة · استهلاك ميزانية {row.budgetUtilizationPct}%
              </div>
            </button>,
            <span key={`${row.project.id}-rev`} className="font-mono-num text-xs font-semibold">
              {formatCompactSar(row.revenue)}
            </span>,
            <span key={`${row.project.id}-cogs`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatCompactSar(row.cogs)}
            </span>,
            <div key={`${row.project.id}-gp`}>
              <div className="font-mono-num text-xs font-bold text-[#248A3D] dark:text-[#30D158]">
                {formatCompactSar(row.grossProfit)}
              </div>
              <div className="font-mono-num text-[11px] text-[#6E6E73]">{row.grossMarginPct}%</div>
            </div>,
            <span key={`${row.project.id}-col`} className="font-mono-num text-xs">
              {formatCompactSar(row.collected)}
            </span>,
            <span key={`${row.project.id}-ar`} className="font-mono-num text-xs text-[#0071E3]">
              {formatCompactSar(row.ar)}
            </span>,
            <span key={`${row.project.id}-ap`} className="font-mono-num text-xs text-[#FF9500]">
              {formatCompactSar(row.ap)}
            </span>,
            <span key={`${row.project.id}-wip`} className="font-mono-num text-xs">
              {formatCompactSar(row.wip)}
            </span>,
            <span key={`${row.project.id}-prov`} className="font-mono-num text-xs">
              {formatCompactSar(row.provision)}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 5. /accounting/monthly — Distinct 12-Month Accounting Summary Table
  if (subpath === '/accounting/monthly') {
    const monthly = selectMonthlyAccountingTable(journals, accountingPeriods);
    return (
      <div className="space-y-6">
        <PageHeader
          title="ملخص الحسابات الشهري (12 فترة)"
          subtitle="مقارنة الإيرادات والتكاليف وصافي الربح وصافي الحركة النقدية عبر جميع أشهر السنة المالية"
          actions={
            <AppleButton
              variant="secondary"
              onClick={() =>
                exportRowsToCsv(
                  `monthly-accounting-${todayIso}.csv`,
                  ['الفترة', 'الإيرادات', 'تكلفة المباع', 'المصروفات العمومية', 'صافي الربح', 'صافي النقدية', 'عدد القيود', 'الحالة'],
                  monthly.map((m) => [
                    m.period.label,
                    m.revenue,
                    m.cogs,
                    m.overhead,
                    m.netProfit,
                    m.netCash,
                    m.entriesCount,
                    m.period.status === 'closed' ? 'مقفلة' : 'مفتوحة',
                  ])
                )
              }
            >
              تصدير CSV
            </AppleButton>
          }
        />

        <AppleCard className="p-5">
          <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
            الأداء المالي الشهري (الإيرادات مقابل المصروفات وصافي الربح)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly.map((m) => ({ name: m.period.id.slice(5), الإيرادات: m.revenue, صافي_الربح: m.netProfit }))}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`} />
                <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                <Legend />
                <Bar dataKey="الإيرادات" fill="#0071E3" radius={[6, 6, 0, 0]} />
                <Bar dataKey="صافي_الربح" name="صافي الربح" fill="#34C759" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppleCard>

        <DataTable
          headers={['الشهر', 'الإيرادات', 'تكلفة المباع', 'عمومي وتسويق', 'صافي الربح', 'صافي النقدية', 'القيود', 'الفترة']}
          rows={monthly.map((m) => [
            <span key={`${m.period.id}-l`} className="font-medium text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {m.period.label}
            </span>,
            <span key={`${m.period.id}-r`} className="font-mono-num text-xs font-semibold">
              {formatCompactSar(m.revenue)}
            </span>,
            <span key={`${m.period.id}-c`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatCompactSar(m.cogs)}
            </span>,
            <span key={`${m.period.id}-o`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatCompactSar(m.overhead)}
            </span>,
            <span
              key={`${m.period.id}-np`}
              className={`font-mono-num text-xs font-bold ${
                m.netProfit >= 0 ? 'text-[#248A3D] dark:text-[#30D158]' : 'text-[#FF3B30]'
              }`}
            >
              {formatCompactSar(m.netProfit)}
            </span>,
            <span key={`${m.period.id}-nc`} className="font-mono-num text-xs">
              {formatCompactSar(m.netCash)}
            </span>,
            <span key={`${m.period.id}-cnt`} className="font-mono-num text-xs">
              {m.entriesCount}
            </span>,
            <Badge key={`${m.period.id}-st`} tone={m.period.status === 'closed' ? 'neutral' : 'green'}>
              {m.period.status === 'closed' ? 'مقفلة' : 'مفتوحة'}
            </Badge>,
          ])}
        />
      </div>
    );
  }

  // 6. /accounting/journal — Multi-line Journal Entries
  if (subpath === '/accounting/journal') {
    const q = search.trim().toLowerCase();
    const filteredJournals = journals.filter((j) => {
      if (journalFilter !== 'all' && j.status !== journalFilter) return false;
      if (!q) return true;
      return `${j.reference} ${j.description} ${j.debitAccount} ${j.creditAccount} ${j.costCenter}`
        .toLowerCase()
        .includes(q);
    });

    return (
      <div className="space-y-6">
        <PageHeader
          title="دفتر اليومية العامة (القيود المحاسبية)"
          subtitle="جميع القيود المركبة ومتعددة السطور — لا يتم تعديل أو حذف القيد المرحل وإنما يُعكس بقيد عكسي نظامي"
          actions={
            canCreateJournal ? (
              <AppleButton onClick={() => openModalWithContext('add_journal')}>
                <Plus className="w-4 h-4" />
                قيد يومية جديد
              </AppleButton>
            ) : undefined
          }
        />

        <AppleCard className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث برقم القيد (JE-2026-...) أو البيان أو مركز التكلفة…"
                className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              />
            </div>
            <div className="flex gap-1.5">
              {[
                { key: 'all', label: `الكل (${journals.length})` },
                { key: 'posted', label: 'مرحل' },
                { key: 'draft', label: `مسودة (${draftJournals.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setJournalFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    journalFilter === tab.key
                      ? 'bg-[#0071E3] text-white'
                      : 'bg-[#F5F5F7] dark:bg-white/[0.06] text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </AppleCard>

        <div className="space-y-3">
          {filteredJournals.slice(0, 60).map((je) => {
            const isExpanded = expandedJournalId === je.id;
            return (
              <AppleCard key={je.id} className="overflow-hidden">
                <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedJournalId(isExpanded ? null : je.id)}
                    className="flex items-start gap-3 text-right flex-1 min-w-[260px]"
                  >
                    <div className="mt-0.5 text-[#6E6E73]">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-xs font-bold text-[#0071E3] dark:text-[#0A84FF]">
                          {je.reference}
                        </span>
                        <span className="font-mono-num text-xs text-[#6E6E73]">{je.date}</span>
                        <Badge tone="neutral">{SOURCE_TYPE_LABELS[je.sourceType] || je.sourceType}</Badge>
                        <Badge tone={je.status === 'posted' ? 'green' : 'amber'}>
                          {je.status === 'posted' ? 'مرحل' : 'مسودة'}
                        </Badge>
                        {je.reversedBy && <Badge tone="red">معكوس ({je.reversedBy})</Badge>}
                      </div>
                      <div className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                        {je.description}
                      </div>
                      <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                        {je.lines.length} سطور · مركز التكلفة: {je.costCenter} · {je.createdBy}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-3">
                    <div className="font-mono-num text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {formatSar(je.amount)}
                    </div>
                    {canApproveJournal && je.status === 'draft' && (
                      <AppleButton size="sm" onClick={() => approveJournalEntry(je.id)}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        اعتماد القيد
                      </AppleButton>
                    )}
                    {canApproveJournal &&
                      je.status === 'posted' &&
                      je.sourceType !== 'opening' &&
                      !je.reversedBy && (
                        <AppleButton
                          size="sm"
                          variant="ghost"
                          onClick={() => reverseJournalEntry(je.id)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          عكس القيد
                        </AppleButton>
                      )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-4 pt-2 border-t border-black/[0.05] dark:border-white/[0.06] bg-[#F5F5F7]/60 dark:bg-white/[0.02]">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-[#6E6E73] dark:text-[#98989D] border-b border-black/[0.06] dark:border-white/[0.08]">
                          <th className="py-2 text-right font-medium">الحساب</th>
                          <th className="py-2 text-right font-medium">البيان / المشروع</th>
                          <th className="py-2 text-left font-medium">مدين</th>
                          <th className="py-2 text-left font-medium">دائن</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                        {je.lines.map((line, idx) => {
                          const acc = accounts.find((a) => a.code === line.accountCode);
                          return (
                            <tr key={`${je.id}-line-${idx}`}>
                              <td className="py-2 font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                                <span className="font-mono-num text-[#0071E3] ml-1.5">{line.accountCode}</span>
                                {acc?.name || ''}
                              </td>
                              <td className="py-2 text-[#6E6E73] dark:text-[#98989D]">
                                {line.memo || line.costCenter || '—'}
                              </td>
                              <td className="py-2 text-left font-mono-num font-semibold">
                                {line.debit > 0 ? formatSar(line.debit) : '—'}
                              </td>
                              <td className="py-2 text-left font-mono-num font-semibold">
                                {line.credit > 0 ? formatSar(line.credit) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </AppleCard>
            );
          })}
        </div>
      </div>
    );
  }

  // 7. /accounting/ledger — General Ledger with Running Balance
  if (subpath === '/accounting/ledger') {
    const postableAccounts = accounts.filter((a) => a.isPostable !== false && Boolean(a.parentCode));
    const currentAcc = postableAccounts.find((a) => a.code === selectedLedgerCode) || postableAccounts[0];
    const ledgerRows = currentAcc
      ? computeGeneralLedgerWithRunningBalance(currentAcc.code, accounts, journals)
      : [];

    return (
      <div className="space-y-6">
        <PageHeader
          title="دفتر الأستاذ العام (الرصيد التراكمي)"
          subtitle="كشف حركات تفصيلي لكل حساب قابل للترحيل مع الرصيد المتراكم بعد كل حركة"
          actions={
            currentAcc ? (
              <AppleButton
                variant="secondary"
                onClick={() =>
                  exportRowsToCsv(
                    `ledger-${currentAcc.code}-${todayIso}.csv`,
                    ['التاريخ', 'المرجع', 'المصدر', 'البيان', 'مركز التكلفة', 'مدين', 'دائن', 'الرصيد التراكمي'],
                    ledgerRows.map((r) => [
                      r.date,
                      r.reference,
                      SOURCE_TYPE_LABELS[r.sourceType] || r.sourceType,
                      r.description,
                      r.costCenter,
                      r.debit,
                      r.credit,
                      r.runningBalance,
                    ])
                  )
                }
              >
                تصدير كشف الحساب CSV
              </AppleButton>
            ) : undefined
          }
        />

        <AppleCard className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[260px]">
            <BookOpen className="w-4 h-4 text-[#0071E3] shrink-0" />
            <select
              value={currentAcc?.code || ''}
              onChange={(e) => setSelectedLedgerCode(e.target.value)}
              aria-label="اختيار الحساب المحاسبي"
              className="flex-1 max-w-lg h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-medium outline-none"
            >
              {postableAccounts.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} — {a.name} ({a.category})
                </option>
              ))}
            </select>
          </div>
          {currentAcc && (
            <div className="flex items-center gap-5 font-mono-num text-xs">
              <span>إجمالي مدين: {formatSar(currentAcc.debit)}</span>
              <span>إجمالي دائن: {formatSar(currentAcc.credit)}</span>
              <Badge tone="blue">الرصيد: {formatSar(currentAcc.balance)}</Badge>
            </div>
          )}
        </AppleCard>

        <DataTable
          headers={['التاريخ', 'المرجع', 'المصدر', 'البيان', 'مدين', 'دائن', 'الرصيد التراكمي']}
          rows={ledgerRows.map((row, idx) => [
            <span key={`${row.journalId}-${idx}-d`} className="font-mono-num text-xs text-[#6E6E73]">
              {row.date}
            </span>,
            <span key={`${row.journalId}-${idx}-r`} className="font-mono-num text-xs font-semibold text-[#0071E3]">
              {row.reference}
            </span>,
            <Badge key={`${row.journalId}-${idx}-s`} tone="neutral">
              {SOURCE_TYPE_LABELS[row.sourceType] || row.sourceType}
            </Badge>,
            <span key={`${row.journalId}-${idx}-desc`} className="text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
              {row.description}
            </span>,
            <span key={`${row.journalId}-${idx}-db`} className="font-mono-num text-xs">
              {row.debit > 0 ? formatSar(row.debit) : '—'}
            </span>,
            <span key={`${row.journalId}-${idx}-cr`} className="font-mono-num text-xs">
              {row.credit > 0 ? formatSar(row.credit) : '—'}
            </span>,
            <span key={`${row.journalId}-${idx}-rb`} className="font-mono-num text-xs font-bold">
              {formatSar(row.runningBalance)}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 8. /accounting/trial-balance
  if (subpath === '/accounting/trial-balance') {
    const activeRows = tb.rows.filter((r) => r.debit > 0 || r.credit > 0);
    return (
      <div className="space-y-6">
        <PageHeader
          title="ميزان المراجعة بالأرصدة والمجاميع"
          subtitle={`كما في ${formatArabicDate(todayIso)} · يشمل جميع الحسابات القابلة للترحيل`}
          actions={
            <AppleButton
              variant="secondary"
              onClick={() =>
                exportRowsToCsv(
                  `trial-balance-${todayIso}.csv`,
                  ['الكود', 'الحساب', 'التصنيف', 'إجمالي مدين', 'إجمالي دائن', 'الرصيد'],
                  activeRows.map((r) => [r.code, r.name, r.category, r.debit, r.credit, r.balance])
                )
              }
            >
              تصدير CSV
            </AppleButton>
          }
        />

        <AppleCard className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Badge tone={tb.isBalanced ? 'green' : 'red'}>
              {tb.isBalanced ? 'ميزان المراجعة متوازن بدقة 0.00 ر.س' : `فارق ${formatSar(tb.difference)}`}
            </Badge>
            <span className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              عدد الحسابات النشطة: {activeRows.length}
            </span>
          </div>
          <div className="flex items-center gap-5 font-mono-num text-xs font-bold">
            <span>مجموع المدين: {formatSar(tb.totalDebit)}</span>
            <span>مجموع الدائن: {formatSar(tb.totalCredit)}</span>
          </div>
        </AppleCard>

        <DataTable
          headers={['رقم الحساب', 'اسم الحساب', 'التصنيف', 'مجموع مدين', 'مجموع دائن', 'الرصيد الصافي']}
          rows={[
            ...activeRows.map((a) => [
              <span key={`${a.code}-c`} className="font-mono-num text-xs font-semibold text-[#0071E3]">
                {a.code}
              </span>,
              <span key={`${a.code}-n`} className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                {a.name}
              </span>,
              <Badge key={`${a.code}-cat`} tone="neutral">
                {a.category}
              </Badge>,
              <span key={`${a.code}-db`} className="font-mono-num text-xs">
                {formatSar(a.debit)}
              </span>,
              <span key={`${a.code}-cr`} className="font-mono-num text-xs">
                {formatSar(a.credit)}
              </span>,
              <span key={`${a.code}-bal`} className="font-mono-num text-xs font-bold">
                {formatSar(a.balance)}
              </span>,
            ]),
            [
              <strong key="tot-c">الإجمالي</strong>,
              <strong key="tot-n">مجموع ميزان المراجعة</strong>,
              <Badge key="tot-b" tone={tb.isBalanced ? 'green' : 'red'}>
                {tb.isBalanced ? 'متزن' : 'غير متزن'}
              </Badge>,
              <strong key="tot-db" className="font-mono-num text-xs">
                {formatSar(tb.totalDebit)}
              </strong>,
              <strong key="tot-cr" className="font-mono-num text-xs">
                {formatSar(tb.totalCredit)}
              </strong>,
              <strong key="tot-diff" className="font-mono-num text-xs">
                {formatSar(tb.difference)}
              </strong>,
            ],
          ]}
        />
      </div>
    );
  }

  // 9. /accounting/income-statement
  if (subpath === '/accounting/income-statement') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="قائمة الدخل (الأرباح والخسائر)"
          subtitle={`للسنة المالية المنتهية في ${formatArabicDate(todayIso)} — محسوبة مباشرة من أرصدة دفتر الأستاذ`}
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <AppleKpiCard label="إجمالي الإيرادات" value={formatCompactSar(income.totalRevenue)} tone="green" />
          <AppleKpiCard label="تكلفة الوحدات المباعة" value={formatCompactSar(income.cogs)} tone="neutral" />
          <AppleKpiCard label="مجمل الربح" value={formatCompactSar(income.grossProfit)} hint={`هامش ${income.grossMarginPct}%`} tone="blue" />
          <AppleKpiCard label="صافي الربح" value={formatCompactSar(income.netIncome)} hint={`صافي هامش ${income.netMarginPct}%`} tone={income.netIncome >= 0 ? 'green' : 'red'} />
        </div>

        <AppleCard className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">1. الإيرادات</h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {income.revenueAccounts.filter((a) => a.balance !== 0).map((a) => (
                <div key={a.code} className="py-2.5 flex justify-between text-sm">
                  <span>
                    <span className="font-mono-num text-xs text-[#86868B] ml-2">{a.code}</span>
                    {a.name}
                  </span>
                  <span className="font-mono-num font-semibold">{formatSar(a.balance)}</span>
                </div>
              ))}
              <div className="py-3 flex justify-between text-sm font-bold text-[#248A3D] dark:text-[#30D158]">
                <span>إجمالي الإيرادات</span>
                <span className="font-mono-num">{formatSar(income.totalRevenue)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">2. تكلفة المبيعات ومجمل الربح</h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              <div className="py-2.5 flex justify-between text-sm">
                <span>5101 — تكلفة الوحدات المباعة (COGS)</span>
                <span className="font-mono-num text-[#FF3B30]">({formatSar(income.cogs)})</span>
              </div>
              <div className="py-3 flex justify-between text-sm font-bold text-[#0071E3] dark:text-[#0A84FF]">
                <span>مجمل الربح ({income.grossMarginPct}%)</span>
                <span className="font-mono-num">{formatSar(income.grossProfit)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">3. المصروفات التشغيلية والتسويقية والإدارية</h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {income.operatingExpensesList.filter((a) => a.balance !== 0).map((a) => (
                <div key={a.code} className="py-2.5 flex justify-between text-sm">
                  <span>
                    <span className="font-mono-num text-xs text-[#86868B] ml-2">{a.code}</span>
                    {a.name}
                  </span>
                  <span className="font-mono-num">{formatSar(a.balance)}</span>
                </div>
              ))}
              <div className="py-3 flex justify-between text-sm font-semibold">
                <span>إجمالي المصروفات التشغيلية</span>
                <span className="font-mono-num text-[#FF3B30]">({formatSar(income.operatingExpenses)})</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#0071E3]/10 flex items-center justify-between">
            <span className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              صافي الربح للفترة ({income.netMarginPct}%)
            </span>
            <span className="text-lg font-bold font-mono-num text-[#0071E3] dark:text-[#0A84FF]">
              {formatSar(income.netIncome)}
            </span>
          </div>
        </AppleCard>
      </div>
    );
  }

  // 10. /accounting/balance-sheet
  if (subpath === '/accounting/balance-sheet') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="قائمة المركز المالي (الميزانية العمومية)"
          subtitle={`كما في ${formatArabicDate(todayIso)} — مطابقة لحظية مع قائمة الدخل وميزان المراجعة`}
        />

        <AppleCard className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            إجمالي الأصول = {formatSar(bs.totalAssets)} | إجمالي الالتزامات وحقوق الملكية = {formatSar(bs.liabilitiesAndEquity)}
          </div>
          <Badge tone={bs.isEquationBalanced ? 'green' : 'red'}>
            {bs.isEquationBalanced ? 'الميزانية متزنة 100%' : `فارق ${formatSar(bs.difference)}`}
          </Badge>
        </AppleCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AppleCard className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
              الأصول (Assets)
            </h3>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {bs.assetAccounts.filter((a) => Math.abs(a.debit - a.credit) > 0.01).map((a) => {
                const net = a.debit - a.credit;
                return (
                  <div key={a.code} className="py-2.5 flex justify-between text-sm">
                    <span>
                      <span className="font-mono-num text-xs text-[#86868B] ml-2">{a.code}</span>
                      {a.name}
                    </span>
                    <span className={`font-mono-num font-semibold ${net < 0 ? 'text-[#FF3B30]' : ''}`}>
                      {formatSar(net)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="p-3.5 rounded-xl bg-[#0071E3]/10 flex justify-between font-bold text-sm">
              <span>إجمالي الأصول</span>
              <span className="font-mono-num">{formatSar(bs.totalAssets)}</span>
            </div>
          </AppleCard>

          <AppleCard className="p-6 space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                الالتزامات (Liabilities)
              </h3>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {bs.liabilityAccounts.filter((a) => Math.abs(a.credit - a.debit) > 0.01).map((a) => (
                  <div key={a.code} className="py-2.5 flex justify-between text-sm">
                    <span>
                      <span className="font-mono-num text-xs text-[#86868B] ml-2">{a.code}</span>
                      {a.name}
                    </span>
                    <span className="font-mono-num font-semibold">{formatSar(a.credit - a.debit)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold text-sm pt-2">
                <span>إجمالي الالتزامات</span>
                <span className="font-mono-num">{formatSar(bs.totalLiabilities)}</span>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                حقوق الملكية (Equity)
              </h3>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {bs.equityAccounts.filter((a) => Math.abs(a.credit - a.debit) > 0.01).map((a) => (
                  <div key={a.code} className="py-2.5 flex justify-between text-sm">
                    <span>
                      <span className="font-mono-num text-xs text-[#86868B] ml-2">{a.code}</span>
                      {a.name}
                    </span>
                    <span className="font-mono-num font-semibold">{formatSar(a.credit - a.debit)}</span>
                  </div>
                ))}
                <div className="py-2.5 flex justify-between text-sm text-[#248A3D] dark:text-[#30D158] font-semibold">
                  <span>صافي ربح الفترة الجارية</span>
                  <span className="font-mono-num">{formatSar(bs.netIncome)}</span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#34C759]/10 flex justify-between font-bold text-sm">
                <span>إجمالي الالتزامات وحقوق الملكية</span>
                <span className="font-mono-num">{formatSar(bs.liabilitiesAndEquity)}</span>
              </div>
            </div>
          </AppleCard>
        </div>
      </div>
    );
  }

  // 11. /accounting/cash-flow — Distinct Direct-Method Cash Flow Statement
  if (subpath === '/accounting/cash-flow') {
    const groups: ('تشغيلية' | 'استثمارية' | 'تمويلية')[] = ['تشغيلية', 'استثمارية', 'تمويلية'];
    return (
      <div className="space-y-6">
        <PageHeader
          title="قائمة التدفقات النقدية (الطريقة المباشرة)"
          subtitle={`تصنيف الحركات النقدية الفعلية باستثناء التحويلات الداخلية بين الحسابات حتى ${formatArabicDate(todayIso)}`}
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <AppleKpiCard label="الرصيد الافتتاحي للنقدية" value={formatCompactSar(cashFlow.openingCash)} tone="neutral" />
          <AppleKpiCard label="صافي التدفق التشغيلي" value={formatCompactSar(cashFlow.netOperating)} tone={cashFlow.netOperating >= 0 ? 'green' : 'red'} />
          <AppleKpiCard label="صافي التغير في النقدية" value={formatCompactSar(cashFlow.netChange)} tone="blue" />
          <AppleKpiCard
            label="رصيد النقدية الختامي"
            value={formatCompactSar(cashFlow.closingCash)}
            hint={`مطابق لدفتر الأستاذ (${formatCompactSar(bs.cashAndBanks)})`}
            tone="green"
          />
        </div>

        <AppleCard className="p-6 space-y-6">
          {groups.map((grp) => {
            const grpItems = cashFlow.items.filter((i) => i.group === grp);
            const grpNet =
              grp === 'تشغيلية'
                ? cashFlow.netOperating
                : grp === 'استثمارية'
                ? cashFlow.netInvesting
                : cashFlow.netFinancing;
            return (
              <div key={grp} className="space-y-2">
                <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  التدفقات النقدية من الأنشطة ال{grp}
                </h3>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {grpItems.map((it) => (
                    <div key={it.label} className="py-2.5 flex justify-between text-sm">
                      <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">{it.label}</span>
                      <span
                        className={`font-mono-num font-semibold ${
                          it.amount > 0 ? 'text-[#248A3D] dark:text-[#30D158]' : it.amount < 0 ? 'text-[#FF3B30]' : 'text-[#86868B]'
                        }`}
                      >
                        {it.amount > 0 ? '+' : ''}
                        {formatSar(it.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="py-3 flex justify-between text-sm font-bold">
                    <span>صافي التدفق من الأنشطة ال{grp}</span>
                    <span className="font-mono-num">{formatSar(grpNet)}</span>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="p-4 rounded-2xl bg-[#0071E3]/10 flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span>الرصيد النقدي الختامي (افتتاحي + صافي التغير)</span>
            <span className="font-mono-num text-base text-[#0071E3] dark:text-[#0A84FF]">
              {formatSar(cashFlow.closingCash)}
            </span>
          </div>
        </AppleCard>
      </div>
    );
  }

  // 12. /accounting/receivables — AR with Live Tie-Out Proof Banner
  if (subpath === '/accounting/receivables') {
    const customerBalances = new Map<string, { id: string; name: string; total: number; overdue: number; count: number }>();
    for (const ins of installments) {
      if (ins.status === 'cancelled') continue;
      const rem = Math.max(0, ins.amount - ins.paidAmount);
      if (rem <= 0) continue;
      const cur = customerBalances.get(ins.customerId) || {
        id: ins.customerId,
        name: ins.customerName,
        total: 0,
        overdue: 0,
        count: 0,
      };
      cur.total += rem;
      cur.count += 1;
      if (ins.status === 'overdue' || (ins.status === 'partial' && ins.daysOverdue > 0)) {
        cur.overdue += rem;
      }
      customerBalances.set(ins.customerId, cur);
    }
    const arList = Array.from(customerBalances.values()).sort((a, b) => b.overdue - a.overdue || b.total - a.total);

    return (
      <div className="space-y-6">
        <PageHeader
          title="ذمم العملاء (الحسابات المدينة — 1102)"
          subtitle="مطابقة آلية بين جدول الأقساط التفصيلي ورصيد حساب ذمم العملاء في الأستاذ العام"
        />

        <AppleCard className="p-4 flex flex-wrap items-center justify-between gap-3 border-r-4 border-r-[#34C759]">
          <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            إجمالي الأقساط غير المسددة ({formatSar(tieOut.installmentsRemaining)}) === رصيد حـ/ 1102 ({formatSar(tieOut.glReceivables)})
          </div>
          <Badge tone={tieOut.isTiedOut ? 'green' : 'amber'}>
            {tieOut.isTiedOut ? 'مطابقة محاسبية 100%' : `فارق ${formatSar(tieOut.difference)}`}
          </Badge>
        </AppleCard>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {tieOut.aging.buckets.map((b, i) => (
            <AppleKpiCard
              key={b.label}
              label={`أعمار الديون (${b.label})`}
              value={formatCompactSar(b.amount)}
              hint={`${b.count} قسط متأخر`}
              tone={i >= 2 ? 'red' : i === 1 ? 'amber' : 'blue'}
            />
          ))}
        </div>

        <DataTable
          headers={['العميل', 'عدد الأقساط المتبقية', 'إجمالي الذمة', 'المتأخر منها', 'ملف العميل']}
          rows={arList.map((c) => [
            <span key={`${c.id}-n`} className="font-medium text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {c.name}
            </span>,
            <span key={`${c.id}-cnt`} className="font-mono-num text-xs">
              {c.count}
            </span>,
            <span key={`${c.id}-tot`} className="font-mono-num text-xs font-bold">
              {formatSar(c.total)}
            </span>,
            <span key={`${c.id}-ov`} className={`font-mono-num text-xs font-semibold ${c.overdue > 0 ? 'text-[#FF3B30]' : 'text-[#248A3D]'}`}>
              {formatSar(c.overdue)}
            </span>,
            <AppleButton key={`${c.id}-go`} size="sm" variant="ghost" onClick={() => navigate(`/customers/${c.id}`)}>
              ملف 360°
            </AppleButton>,
          ])}
        />
      </div>
    );
  }

  // 13. /accounting/payables — Vendor AP (2101 + 2104)
  if (subpath === '/accounting/payables') {
    const canPay = hasPermission(role, 'vendors_invoices', 'approve') || hasPermission(role, 'journal_entries', 'create');
    const ap2101 = accounts.find((a) => a.code === '2101')?.balance || 0;
    const ret2104 = accounts.find((a) => a.code === '2104')?.balance || 0;
    const openInvoices = vendorInvoices.filter((v) => v.status !== 'مسددة');

    return (
      <div className="space-y-6">
        <PageHeader
          title="ذمم الموردين والمقاولين (2101 & 2104)"
          subtitle="مستخلصات المقاولين المستحقة ومحجوزات ضمان حسن التنفيذ"
          actions={
            <AppleButton onClick={() => openModalWithContext('add_vendor_invoice')}>
              <Plus className="w-4 h-4" />
              مستخلص / فاتورة جديدة
            </AppleButton>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <AppleKpiCard label="رصيد ذمم الموردين (2101)" value={formatCompactSar(ap2101)} tone="amber" />
          <AppleKpiCard label="محجوزات ضمان الأعمال (2104)" value={formatCompactSar(ret2104)} tone="blue" />
          <AppleKpiCard label="فواتير غير مسددة" value={String(openInvoices.length)} hint={`من إجمالي ${vendorInvoices.length}`} tone="neutral" />
        </div>

        <DataTable
          headers={['رقم المستخلص', 'المورد / المقاول', 'المشروع', 'تاريخ الاستحقاق', 'الإجمالي', 'محجوز الضمان', 'الحالة', 'إجراء']}
          rows={vendorInvoices.map((inv) => [
            <span key={`${inv.id}-id`} className="font-mono-num text-xs font-semibold">
              {inv.invoiceNo || inv.id}
            </span>,
            <span key={`${inv.id}-v`} className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {inv.vendorName}
            </span>,
            <span key={`${inv.id}-p`} className="text-xs text-[#6E6E73]">
              {inv.projectName}
            </span>,
            <span key={`${inv.id}-d`} className="font-mono-num text-xs">
              {inv.dueDate}
            </span>,
            <span key={`${inv.id}-a`} className="font-mono-num text-xs font-bold">
              {formatSar(inv.amount)}
            </span>,
            <span key={`${inv.id}-r`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatSar(inv.retention || 0)}
            </span>,
            <Badge
              key={`${inv.id}-s`}
              tone={inv.status === 'مسددة' ? 'green' : inv.status === 'مستحقة' ? 'blue' : 'amber'}
            >
              {inv.status}
            </Badge>,
            inv.status !== 'مسددة' && canPay ? (
              <AppleButton key={`${inv.id}-pay`} size="sm" onClick={() => payVendorInvoice(inv.id)}>
                سداد
              </AppleButton>
            ) : (
              <span key={`${inv.id}-done`} className="text-xs text-[#86868B]">
                —
              </span>
            ),
          ])}
        />
      </div>
    );
  }

  // 14. /accounting/cost-centers — Distinct Cost Centers View
  if (subpath === '/accounting/cost-centers') {
    const centers = selectCostCentersSummary(journals);
    return (
      <div className="space-y-6">
        <PageHeader
          title="مراكز التكلفة"
          subtitle="تتبع الإنفاق التشغيلي والرأسمالي على مستوى الإدارات والمشاريع من واقع القيود المرحلة"
        />

        <AppleCard className="p-5">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={centers.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="costCenter" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`} />
                <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                <Bar dataKey="expenseTotal" name="إجمالي المصروفات والتكاليف" fill="#5856D6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppleCard>

        <DataTable
          headers={['مركز التكلفة', 'عدد السطور المرحلة', 'إجمالي الحركات المدينة', 'إجمالي التكاليف والمصروفات']}
          rows={centers.map((c) => [
            <span key={`${c.costCenter}-n`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {c.costCenter}
            </span>,
            <span key={`${c.costCenter}-cnt`} className="font-mono-num text-xs">
              {c.entriesCount}
            </span>,
            <span key={`${c.costCenter}-db`} className="font-mono-num text-xs">
              {formatSar(c.debitTotal)}
            </span>,
            <span key={`${c.costCenter}-exp`} className="font-mono-num text-xs font-bold text-[#0071E3]">
              {formatSar(c.expenseTotal)}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 15. /accounting/periods — Sequential Period Lock/Unlock
  if (subpath === '/accounting/periods') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="الفترات المحاسبية والإقفال المتسلسل"
          subtitle="لا يُسمح بإقفال فترة قبل إقفال الشهر السابق لها، ويمنع الترحيل في أي فترة مقفلة"
        />

        <DataTable
          headers={['الفترة', 'المعرف', 'عدد القيود المرحلة', 'الحالة', 'تاريخ الإقفال', 'إجراء']}
          rows={accountingPeriods.map((p) => {
            const count = journals.filter((j) => j.status === 'posted' && j.date.startsWith(p.id)).length;
            return [
              <span key={`${p.id}-l`} className="font-medium text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
                {p.label}
              </span>,
              <span key={`${p.id}-id`} className="font-mono-num text-xs text-[#6E6E73]">
                {p.id}
              </span>,
              <span key={`${p.id}-cnt`} className="font-mono-num text-xs font-semibold">
                {count}
              </span>,
              <Badge key={`${p.id}-st`} tone={p.status === 'closed' ? 'neutral' : 'green'}>
                {p.status === 'closed' ? 'مقفلة' : 'مفتوحة'}
              </Badge>,
              <span key={`${p.id}-cl`} className="font-mono-num text-xs text-[#6E6E73]">
                {p.closedDate || '—'}
              </span>,
              canClosePeriod ? (
                p.status === 'open' ? (
                  <AppleButton key={`${p.id}-act`} size="sm" variant="secondary" onClick={() => closeAccountingPeriod(p.id)}>
                    <Lock className="w-3.5 h-3.5" />
                    إقفال الفترة
                  </AppleButton>
                ) : (
                  <AppleButton key={`${p.id}-act`} size="sm" variant="ghost" onClick={() => reopenAccountingPeriod(p.id)}>
                    <Unlock className="w-3.5 h-3.5" />
                    إعادة فتح
                  </AppleButton>
                )
              ) : (
                <span key={`${p.id}-ro`} className="text-xs text-[#86868B]">
                  عرض فقط
                </span>
              ),
            ];
          })}
        />
      </div>
    );
  }

  // 16. /accounting/budgets — Distinct Budget vs Actual Utilization
  const budgetRows = selectBudgetVsActual(budgets, journals);
  const totalBudget = budgetRows.reduce((s, b) => s + b.approvedAnnual, 0);
  const totalActual = budgetRows.reduce((s, b) => s + b.actual, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الموازنات التقديرية ومقارنة الفعلي"
        subtitle="مقارنة المعتمد السنوي بالمصروف الفعلي المرحل في دفتر الأستاذ لكل مشروع وإدارة"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AppleKpiCard label="إجمالي الموازنات المعتمدة" value={formatCompactSar(totalBudget)} tone="blue" />
        <AppleKpiCard label="المنصرف الفعلي المرحل" value={formatCompactSar(totalActual)} tone="neutral" />
        <AppleKpiCard
          label="نسبة الاستهلاك الإجمالية"
          value={`${totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0}%`}
          hint={totalBudget - totalActual >= 0 ? `وفر ${formatCompactSar(totalBudget - totalActual)}` : 'تجاوز موازنة'}
          tone={totalActual > totalBudget ? 'red' : 'green'}
        />
      </div>

      <DataTable
        headers={['بند الموازنة', 'مركز التكلفة', 'المعتمد السنوي', 'الفعلي المرحل', 'الانحراف (وفر/تجاوز)', 'نسبة الاستهلاك']}
        rows={budgetRows.map((b) => [
          <span key={`${b.id}-n`} className="font-medium text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
            {b.department}
          </span>,
          <span key={`${b.id}-cc`} className="text-xs text-[#6E6E73]">
            {b.costCenter}
          </span>,
          <span key={`${b.id}-app`} className="font-mono-num text-xs font-semibold">
            {formatSar(b.approvedAnnual)}
          </span>,
          <span key={`${b.id}-act`} className="font-mono-num text-xs font-bold">
            {formatSar(b.actual)}
          </span>,
          <span
            key={`${b.id}-var`}
            className={`font-mono-num text-xs font-semibold ${b.isOverBudget ? 'text-[#FF3B30]' : 'text-[#248A3D]'}`}
          >
            {b.variance >= 0 ? `+${formatSar(b.variance)}` : formatSar(b.variance)}
          </span>,
          <div key={`${b.id}-bar`} className="min-w-[130px] space-y-1">
            <div className="flex justify-between text-[11px] font-mono-num">
              <span>{b.consumedPct}%</span>
              {b.isOverBudget && <span className="text-[#FF3B30] font-semibold">تجاوز</span>}
            </div>
            <div className="h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  b.isOverBudget ? 'bg-[#FF3B30]' : b.consumedPct >= 80 ? 'bg-[#FF9500]' : 'bg-[#0071E3]'
                }`}
                style={{ width: `${Math.min(100, b.consumedPct)}%` }}
              />
            </div>
          </div>,
        ])}
      />
    </div>
  );
}
