import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ROLE_DEFINITIONS } from '../data/sitemap';
import { computeTrialBalanceTotals, formatCompactCurrency, formatCurrency } from '../utils/erpLogic';
import {
  AppleSection,
  MetricStrip,
  PageHeader,
  PrimaryButton,
  SegmentedControl,
  StatusText,
} from '../components/ui/ApplePrimitives';

export function AccountingRouterView({ subpath }: { subpath: string }) {
  const { accounts, journals, projects, vendors, customers, role, setActiveModal } = useErp();
  const canEdit = ROLE_DEFINITIONS[role].canEditAccounting;
  const tb = useMemo(() => computeTrialBalanceTotals(accounts), [accounts]);
  const [selectedLedgerCode, setSelectedLedgerCode] = useState('1101');
  const [periodTab, setPeriodTab] = useState<'2026' | '2025'>('2026');

  const leafAccounts = useMemo(() => accounts.filter((a) => a.parentCode), [accounts]);
  const revenues = accounts.filter((a) => a.category === 'الإيرادات' && a.parentCode);
  const expenses = accounts.filter((a) => a.category === 'المصروفات' && a.parentCode);
  const assets = accounts.filter((a) => a.category === 'الأصول' && a.parentCode);
  const liabilities = accounts.filter((a) => a.category === 'الالتزامات' && a.parentCode);
  const equity = accounts.filter((a) => a.category === 'حقوق الملكية' && a.parentCode);

  const totalRev = revenues.reduce((s, a) => s + a.balance, 0);
  const totalExp = expenses.reduce((s, a) => s + a.balance, 0);
  const netIncome = totalRev - totalExp;

  // 1. /accounting — لوحة الحسابات
  if (subpath === '/accounting') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="لوحة الحسابات والقيود"
          subtitle="نظرة مالية موحدة على المركز المالي، ميزان المراجعة، وأحدث قيود اليومية"
          actions={
            canEdit ? (
              <PrimaryButton icon={<Plus className="w-4 h-4" aria-hidden="true" />} onClick={() => setActiveModal('add_journal')}>
                قيد يومية جديد
              </PrimaryButton>
            ) : null
          }
        />
        <MetricStrip
          columns={4}
          items={[
            { label: 'إجمالي الأصول', value: formatCompactCurrency(assets.reduce((s, a) => s + a.balance, 0)), tone: 'accent' },
            { label: 'إجمالي الالتزامات', value: formatCompactCurrency(liabilities.reduce((s, a) => s + a.balance, 0)) },
            { label: 'صافي الدخل (YTD)', value: formatCompactCurrency(netIncome), tone: 'positive' },
            { label: 'حالة ميزان المراجعة', value: tb.isBalanced ? 'متوازن' : 'غير متوازن', sublabel: formatCompactCurrency(tb.totalDebit), tone: tb.isBalanced ? 'positive' : 'danger' },
          ]}
        />
        <AppleSection title={`أحدث قيود اليومية (${journals.length})`} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {journals.map((j) => (
              <div key={j.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{j.description}</div>
                  <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                    <span className="font-mono-num">{j.reference}</span> · مدين: {j.debitAccount} · دائن: {j.creditAccount}
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="font-mono-num text-sm font-semibold">{formatCurrency(j.amount)}</div>
                  <StatusText label={j.status === 'posted' ? 'مرحّل' : 'مسودة'} tone={j.status === 'posted' ? 'positive' : 'warning'} />
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    );
  }

  // 2. /accounting/chart — دليل الحسابات
  if (subpath === '/accounting/chart') {
    const parents = accounts.filter((a) => !a.parentCode);
    return (
      <div className="space-y-6">
        <PageHeader title="دليل الحسابات" subtitle="الشجرة المحاسبية المعيارية (الأصول، الالتزامات، حقوق الملكية، الإيرادات، المصروفات)" />
        <AppleSection title="شجرة الحسابات المعتمدة" noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {parents.map((p) => {
              const children = accounts.filter((c) => c.parentCode === p.code);
              return (
                <div key={p.code} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm flex items-center gap-2">
                      <span className="font-mono-num text-[#0071E3] dark:text-[#0A84FF]">{p.code}</span>
                      <span>{p.name}</span>
                    </div>
                    <span className="font-mono-num text-sm font-semibold">{formatCurrency(p.balance)}</span>
                  </div>
                  <div className="pr-5 space-y-2 border-r border-black/[0.08] dark:border-white/[0.1]">
                    {children.map((ch) => (
                      <div key={ch.code} className="flex items-center justify-between text-xs py-1">
                        <div className="flex items-center gap-2 text-[#6E6E73] dark:text-[#98989D]">
                          <span className="font-mono-num">{ch.code}</span>
                          <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">{ch.name}</span>
                        </div>
                        <span className="font-mono-num font-medium">{formatCurrency(ch.balance)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>
      </div>
    );
  }

  // 3. /accounting/journal — قيود اليومية
  if (subpath === '/accounting/journal') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="قيود اليومية"
          subtitle="تسجيل ومراجعة القيود المحاسبية المزدوجة والترحيل إلى الأستاذ العام"
          actions={
            canEdit ? (
              <PrimaryButton icon={<Plus className="w-4 h-4" aria-hidden="true" />} onClick={() => setActiveModal('add_journal')}>
                قيد يومية جديد
              </PrimaryButton>
            ) : null
          }
        />
        <AppleSection title={`القيود المسجلة (${journals.length})`} noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">المرجع / التاريخ</th>
                  <th className="py-3 px-4 font-medium">البيان</th>
                  <th className="py-3 px-4 font-medium">من حـ/ (مدين)</th>
                  <th className="py-3 px-4 font-medium">إلى حـ/ (دائن)</th>
                  <th className="py-3 px-4 font-medium text-left">المبلغ</th>
                  <th className="py-3 px-5 font-medium">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {journals.map((j) => (
                  <tr key={j.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5">
                      <div className="font-mono-num text-xs font-semibold">{j.reference}</div>
                      <div className="font-mono-num text-[11px] text-[#86868B]">{j.date}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs max-w-xs">{j.description}</td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">{j.debitAccount}</td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">{j.creditAccount}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(j.amount)}</td>
                    <td className="py-3.5 px-5">
                      <StatusText label={j.status === 'posted' ? 'مرحّل' : 'مسودة'} tone={j.status === 'posted' ? 'positive' : 'warning'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppleSection>
      </div>
    );
  }

  // 4. /accounting/ledger — الأستاذ العام
  if (subpath === '/accounting/ledger') {
    const selectedAcc = leafAccounts.find((a) => a.code === selectedLedgerCode) || leafAccounts[0];
    const matchingJournals = journals.filter(
      (j) => j.debitAccount.startsWith(selectedAcc.code) || j.creditAccount.startsWith(selectedAcc.code)
    );
    return (
      <div className="space-y-6">
        <PageHeader title="الأستاذ العام" subtitle="كشف الحركات التفصيلية والرصيد التراكمي لكل حساب" />
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor="ledger-acc" className="text-xs font-medium text-[#6E6E73]">اختر الحساب:</label>
          <select
            id="ledger-acc"
            value={selectedLedgerCode}
            onChange={(e) => setSelectedLedgerCode(e.target.value)}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] text-xs font-medium"
          >
            {leafAccounts.map((a) => (
              <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
            ))}
          </select>
        </div>
        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي المدين', value: formatCurrency(selectedAcc.debit) },
            { label: 'إجمالي الدائن', value: formatCurrency(selectedAcc.credit) },
            { label: 'الرصيد الحالي', value: formatCurrency(selectedAcc.balance), tone: 'accent' },
          ]}
        />
        <AppleSection title={`حركات الحساب: ${selectedAcc.code} ${selectedAcc.name}`} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {matchingJournals.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#86868B]">رصيد افتتاحي فقط دون حركات يومية إضافية في هذه الفترة.</div>
            ) : (
              matchingJournals.map((j) => {
                const isDebit = j.debitAccount.startsWith(selectedAcc.code);
                return (
                  <div key={j.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{j.description}</div>
                      <div className="font-mono-num text-[#86868B] mt-0.5">{j.reference} · {j.date}</div>
                    </div>
                    <div className="font-mono-num font-semibold">
                      {isDebit ? 'مدين ' : 'دائن '}{formatCurrency(j.amount)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </AppleSection>
      </div>
    );
  }

  // 5. /accounting/trial-balance — ميزان المراجعة
  if (subpath === '/accounting/trial-balance') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ميزان المراجعة"
          subtitle="الأرصدة المدينة والدائنة لجميع الحسابات الفرعية حتى 14 ديسمبر 2026"
        />
        <MetricStrip
          columns={3}
          items={[
            { label: 'مجموع الأرصدة المدينة', value: formatCurrency(tb.totalDebit) },
            { label: 'مجموع الأرصدة الدائنة', value: formatCurrency(tb.totalCredit) },
            { label: 'التوازن المحاسبي', value: tb.isBalanced ? 'متوازن 100%' : 'يوجد فرق', tone: tb.isBalanced ? 'positive' : 'danger' },
          ]}
        />
        <AppleSection title="تفصيل ميزان المراجعة" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">الرمز</th>
                  <th className="py-3 px-4 font-medium">اسم الحساب</th>
                  <th className="py-3 px-4 font-medium">التصنيف</th>
                  <th className="py-3 px-4 font-medium text-left">مدين</th>
                  <th className="py-3 px-5 font-medium text-left">دائن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {leafAccounts.map((a) => (
                  <tr key={a.code} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-5 font-mono-num text-xs text-[#86868B]">{a.code}</td>
                    <td className="py-3 px-4 font-medium text-xs">{a.name}</td>
                    <td className="py-3 px-4 text-xs text-[#6E6E73]">{a.category}</td>
                    <td className="py-3 px-4 text-left font-mono-num text-xs">{a.debit > 0 ? formatCurrency(a.debit) : '—'}</td>
                    <td className="py-3 px-5 text-left font-mono-num text-xs">{a.credit > 0 ? formatCurrency(a.credit) : '—'}</td>
                  </tr>
                ))}
                <tr className="bg-[#FBFBFD] dark:bg-[#141416] font-semibold">
                  <td colSpan={3} className="py-3.5 px-5 text-xs">الإجمالي الكلي</td>
                  <td className="py-3.5 px-4 text-left font-mono-num text-xs">{formatCurrency(tb.totalDebit)}</td>
                  <td className="py-3.5 px-5 text-left font-mono-num text-xs">{formatCurrency(tb.totalCredit)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </AppleSection>
      </div>
    );
  }

  // 6. /accounting/income-statement — قائمة الدخل
  if (subpath === '/accounting/income-statement') {
    const margin = ((netIncome / totalRev) * 100).toFixed(1);
    return (
      <div className="space-y-6">
        <PageHeader title="قائمة الدخل (الأرباح والخسائر)" subtitle="السنة المالية 2026 — شركة ضفاف الخليج للتطوير العقاري" />
        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي الإيرادات', value: formatCurrency(totalRev), tone: 'accent' },
            { label: 'إجمالي التكاليف والمصروفات', value: formatCurrency(totalExp) },
            { label: 'صافي الربح', value: formatCurrency(netIncome), sublabel: `هامش الربح الصافي ${margin}%`, tone: 'positive' },
          ]}
        />
        <AppleSection title="بنود قائمة الدخل" noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-sm">
            {revenues.map((r) => (
              <div key={r.code} className="px-5 py-3.5 flex justify-between">
                <span>{r.name}</span>
                <span className="font-mono-num font-semibold text-[#16A34A] dark:text-[#30D158]">{formatCurrency(r.balance)}</span>
              </div>
            ))}
            {expenses.map((e) => (
              <div key={e.code} className="px-5 py-3.5 flex justify-between">
                <span>{e.name}</span>
                <span className="font-mono-num text-[#DC2626] dark:text-[#FF453A]">({formatCurrency(e.balance)})</span>
              </div>
            ))}
            <div className="px-5 py-4 bg-[#FBFBFD] dark:bg-[#141416] flex justify-between font-semibold">
              <span>صافي الربح التشغيلي للفترة</span>
              <span className="font-mono-num text-[#16A34A] dark:text-[#30D158]">{formatCurrency(netIncome)}</span>
            </div>
          </div>
        </AppleSection>
      </div>
    );
  }

  // 7. /accounting/balance-sheet — المركز المالي
  if (subpath === '/accounting/balance-sheet') {
    const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
    const totalLiab = liabilities.reduce((s, a) => s + a.balance, 0);
    const totalEq = equity.reduce((s, a) => s + a.balance, 0) + netIncome;
    return (
      <div className="space-y-6">
        <PageHeader title="قائمة المركز المالي" subtitle="الميزانية العمومية الموحدة بتاريخ 14 ديسمبر 2026" />
        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي الأصول', value: formatCurrency(totalAssets), tone: 'accent' },
            { label: 'إجمالي الالتزامات', value: formatCurrency(totalLiab) },
            { label: 'إجمالي حقوق الملكية + أرباح العام', value: formatCurrency(totalEq), tone: 'positive' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AppleSection title="الأصول" noPadding>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-sm">
              {assets.map((a) => (
                <div key={a.code} className="px-5 py-3.5 flex justify-between">
                  <span>{a.name}</span>
                  <span className="font-mono-num font-semibold">{formatCurrency(a.balance)}</span>
                </div>
              ))}
            </div>
          </AppleSection>
          <AppleSection title="الالتزامات وحقوق الملكية" noPadding>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-sm">
              {liabilities.map((l) => (
                <div key={l.code} className="px-5 py-3.5 flex justify-between">
                  <span>{l.name}</span>
                  <span className="font-mono-num">{formatCurrency(l.balance)}</span>
                </div>
              ))}
              {equity.map((eq) => (
                <div key={eq.code} className="px-5 py-3.5 flex justify-between">
                  <span>{eq.name}</span>
                  <span className="font-mono-num font-semibold">{formatCurrency(eq.balance)}</span>
                </div>
              ))}
              <div className="px-5 py-3.5 flex justify-between font-semibold text-[#16A34A] dark:text-[#30D158]">
                <span>أرباح الفترة الجارية (2026)</span>
                <span className="font-mono-num">{formatCurrency(netIncome)}</span>
              </div>
            </div>
          </AppleSection>
        </div>
      </div>
    );
  }

  // 8–16: All remaining /accounting/* routes with clean structured real financial views
  const routeTitleMap: Record<string, { title: string; subtitle: string }> = {
    '/accounting/company': { title: 'حسابات الشركة', subtitle: 'الملخص المالي الموحد للكيان الرئيسي ومقارنة الأداء السنوي' },
    '/accounting/projects': { title: 'حسابات المشروعات', subtitle: 'الإيرادات المحصلة مقابل التكاليف المنصرفة لكل مشروع عقاري' },
    '/accounting/monthly': { title: 'الحسابات الشهرية', subtitle: 'مقارنة التدفقات والإيرادات والمصروفات على مدار 12 شهراً' },
    '/accounting/cash-flow': { title: 'قائمة التدفقات النقدية', subtitle: 'التدفقات النقدية التشغيلية والاستثمارية والتمويلية' },
    '/accounting/receivables': { title: 'الذمم المدينة (أعمار الديون)', subtitle: 'مستحقات العملاء المصنفة حسب فترة الاستحقاق' },
    '/accounting/payables': { title: 'الذمم الدائنة', subtitle: 'مستحقات المقاولين والموردين وتواريخ السداد' },
    '/accounting/cost-centers': { title: 'مراكز التكلفة', subtitle: 'توزيع المصروفات والإيرادات على المشاريع والقطاعات الإدارية' },
    '/accounting/periods': { title: 'الفترات المحاسبية', subtitle: 'إدارة إقفال الشهور والسنوات المالية وصلاحيات الترحيل' },
    '/accounting/budgets': { title: 'الموازنات التقديرية', subtitle: 'مقارنة الفعلي بالمخطط عبر كافة المشروعات والإدارات' },
  };

  const meta = routeTitleMap[subpath] || { title: 'الحسابات', subtitle: 'البيانات المالية' };

  if (subpath === '/accounting/projects' || subpath === '/accounting/cost-centers' || subpath === '/accounting/budgets') {
    return (
      <div className="space-y-6">
        <PageHeader title={meta.title} subtitle={meta.subtitle} />
        <AppleSection title="توزيع المشروعات ومراكز التكلفة" noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">المشروع / مركز التكلفة</th>
                  <th className="py-3 px-4 font-medium text-left">الموازنة المعتمدة</th>
                  <th className="py-3 px-4 font-medium text-left">المنصرف الفعلي</th>
                  <th className="py-3 px-4 font-medium text-left">الإيراد المحصّل</th>
                  <th className="py-3 px-5 font-medium text-left">نسبة الاستهلاك</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {projects.map((p) => {
                  const pct = Math.round((p.spentCost / p.totalBudget) * 100);
                  return (
                    <tr key={p.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <td className="py-3.5 px-5 font-semibold">{p.name}</td>
                      <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(p.totalBudget)}</td>
                      <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(p.spentCost)}</td>
                      <td className="py-3.5 px-4 text-left font-mono-num text-[#16A34A] dark:text-[#30D158]">{formatCurrency(p.collectedRevenue)}</td>
                      <td className="py-3.5 px-5 text-left font-mono-num">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AppleSection>
      </div>
    );
  }

  if (subpath === '/accounting/receivables') {
    return (
      <div className="space-y-6">
        <PageHeader title={meta.title} subtitle={meta.subtitle} />
        <MetricStrip
          columns={4}
          items={[
            { label: '0 - 30 يوماً', value: formatCompactCurrency(28_400_000), tone: 'positive' },
            { label: '31 - 60 يوماً', value: formatCompactCurrency(11_200_000), tone: 'warning' },
            { label: '61 - 90 يوماً', value: formatCompactCurrency(5_800_000), tone: 'warning' },
            { label: 'أكثر من 90 يوماً', value: formatCompactCurrency(3_200_000), tone: 'danger' },
          ]}
        />
        <AppleSection title="أكبر أرصدة الذمم المدينة" noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {customers.filter((c) => c.stage === 'contracted').map((c) => (
              <div key={c.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs font-mono-num text-[#86868B]">{c.id} · {c.phone}</div>
                </div>
                <div className="font-mono-num font-semibold">{formatCurrency(Math.round(c.budget * 0.42))}</div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    );
  }

  if (subpath === '/accounting/payables') {
    return (
      <div className="space-y-6">
        <PageHeader title={meta.title} subtitle={meta.subtitle} />
        <AppleSection title="أرصدة الموردين والمقاولين المستحقة" noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {vendors.map((v) => (
              <div key={v.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold">{v.name}</div>
                  <div className="text-xs text-[#6E6E73]">{v.specialty} · سجل تجاري {v.crNumber}</div>
                </div>
                <div className="font-mono-num font-semibold text-[#DC2626] dark:text-[#FF453A]">
                  {formatCurrency(v.balanceDue)}
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    );
  }

  if (subpath === '/accounting/periods') {
    const periods = [
      { name: 'الربع الأول 2026 (يناير – مارس)', status: 'مغلق', closedDate: '2026-04-05' },
      { name: 'الربع الثاني 2026 (أبريل – يونيو)', status: 'مغلق', closedDate: '2026-07-04' },
      { name: 'الربع الثالث 2026 (يوليو – سبتمبر)', status: 'مغلق', closedDate: '2026-10-06' },
      { name: 'الربع الرابع 2026 (أكتوبر – ديسمبر)', status: 'مفتوح للترحيل', closedDate: '—' },
    ];
    return (
      <div className="space-y-6">
        <PageHeader title={meta.title} subtitle={meta.subtitle} />
        <SegmentedControl
          ariaLabel="السنة المالية"
          value={periodTab}
          onChange={setPeriodTab}
          options={[
            { value: '2026', label: 'السنة المالية 2026' },
            { value: '2025', label: 'السنة المالية 2025 (مقفلة)' },
          ]}
        />
        <AppleSection title={`فترات ${periodTab}`} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {periods.map((p) => (
              <div key={p.name} className="px-5 py-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium">{p.name.replace('2026', periodTab)}</div>
                  <div className="text-xs font-mono-num text-[#86868B]">تاريخ الإقفال: {periodTab === '2025' ? '2026-01-15' : p.closedDate}</div>
                </div>
                <StatusText
                  label={periodTab === '2025' ? 'مغلق' : p.status}
                  tone={periodTab === '2025' || p.status === 'مغلق' ? 'neutral' : 'positive'}
                />
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    );
  }

  // /accounting/company, /accounting/monthly, /accounting/cash-flow
  const cashFlowRows = [
    { label: 'التدفقات النقدية من الأنشطة التشغيلية (تحصيلات العملاء - المقاولين)', amount: 52_400_000 },
    { label: 'التدفقات النقدية من الأنشطة الاستثمارية (شراء أراضي وأصول ثابتة)', amount: -18_900_000 },
    { label: 'التدفقات النقدية من الأنشطة التمويلية (توزيعات أرباح وسداد تسهيلات)', amount: -7_500_000 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={meta.title} subtitle={meta.subtitle} />
      <MetricStrip
        columns={3}
        items={[
          { label: 'صافي التدفق النقدي التشغيلي', value: formatCurrency(52_400_000), tone: 'positive' },
          { label: 'صافي التغير في النقدية (2026)', value: formatCurrency(26_000_000), tone: 'accent' },
          { label: 'الرصيد النقدي الختامي', value: formatCurrency(67_140_700) },
        ]}
      />
      <AppleSection title="تفصيل البنود المالية" noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-sm">
          {cashFlowRows.map((row) => (
            <div key={row.label} className="px-5 py-4 flex items-center justify-between gap-4">
              <span>{row.label}</span>
              <span className={`font-mono-num font-semibold ${row.amount >= 0 ? 'text-[#16A34A] dark:text-[#30D158]' : 'text-[#DC2626] dark:text-[#FF453A]'}`}>
                {row.amount >= 0 ? '+' : ''}{formatCurrency(row.amount)}
              </span>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}
