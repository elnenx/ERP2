import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  Landmark,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useErp } from '../context/ErpContext';
import { formatArabicDate } from '../config/branding';
import {
  exportRowsToCsv,
  formatCompactSar,
  formatSar,
  hasPermission,
  scoreBankReconciliationMatch,
} from '../utils/erpLogic';
import { selectReceivablesTieOut } from '../utils/selectors';
import {
  AppleButton,
  AppleCard,
  AppleKpiCard,
  Badge,
  DataTable,
  EmptyState,
  PageHeader,
} from '../components/ui/ApplePrimitives';

const PAYMENT_METHOD_COLORS: Record<string, string> = {
  'تحويل بنكي': '#0071E3',
  'شيك': '#5856D6',
  'مدى': '#34C759',
  'نقدي': '#FF9500',
  'سداد': '#00C7BE',
};

const INSTALLMENT_STATUS_BADGE: Record<string, { label: string; tone: 'green' | 'red' | 'amber' | 'blue' | 'neutral' }> = {
  paid: { label: 'مسدد', tone: 'green' },
  overdue: { label: 'متأخر', tone: 'red' },
  due_today: { label: 'مستحق اليوم', tone: 'amber' },
  partial: { label: 'مسدد جزئياً', tone: 'blue' },
  upcoming: { label: 'قادم', tone: 'neutral' },
  cancelled: { label: 'ملغى', tone: 'neutral' },
};

const RECEIPT_STATUS_BADGE: Record<string, { label: string; tone: 'green' | 'amber' | 'red' | 'neutral' }> = {
  posted: { label: 'مرحل ومعتمد', tone: 'green' },
  pending: { label: 'بانتظار الاعتماد', tone: 'amber' },
  bounced: { label: 'شيك مرتد', tone: 'red' },
  reversed: { label: 'معكوس', tone: 'neutral' },
};

export function InstallmentsView({ filterMode }: { filterMode: 'all' | 'today' | 'overdue' }) {
  const {
    installments,
    accounts,
    todayIso,
    role,
    navigate,
    openModalWithContext,
  } = useErp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const canCollect = hasPermission(role, 'collections', 'create');
  const tieOut = useMemo(() => selectReceivablesTieOut(installments, accounts), [accounts, installments]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installments.filter((ins) => {
      if (ins.status === 'cancelled') return false;
      if (filterMode === 'today' && ins.status !== 'due_today') return false;
      if (
        filterMode === 'overdue' &&
        !((ins.status === 'overdue' || (ins.status === 'partial' && ins.daysOverdue > 0)) && ins.amount - ins.paidAmount > 0)
      ) {
        return false;
      }
      if (filterMode === 'all' && statusFilter !== 'all' && ins.status !== statusFilter) return false;
      if (!q) return true;
      return `${ins.customerName} ${ins.contractNumber} ${ins.id} ${ins.unitId} ${ins.label}`
        .toLowerCase()
        .includes(q);
    });
  }, [filterMode, installments, search, statusFilter]);

  const totalRemainingShown = useMemo(
    () => rows.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0),
    [rows]
  );

  const pageTitle =
    filterMode === 'today'
      ? 'تحصيل اليوم'
      : filterMode === 'overdue'
      ? 'الأقساط المتأخرة وأعمار الديون'
      : 'جدول الأقساط العقارية';

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        subtitle={`تاريخ اليوم التشغيلي: ${formatArabicDate(todayIso)} · إجمالي المتبقي المعروض ${formatSar(totalRemainingShown)}`}
        actions={
          <div className="flex items-center gap-2">
            <AppleButton
              variant="secondary"
              onClick={() =>
                exportRowsToCsv(
                  `installments-${filterMode}-${todayIso}.csv`,
                  ['رقم القسط', 'العقد', 'العميل', 'الوحدة', 'الاستحقاق', 'المبلغ', 'المسدد', 'المتبقي', 'الحالة', 'أيام التأخير'],
                  rows.map((i) => [
                    i.id,
                    i.contractNumber,
                    i.customerName,
                    i.unitId,
                    i.dueDate,
                    i.amount,
                    i.paidAmount,
                    Math.max(0, i.amount - i.paidAmount),
                    INSTALLMENT_STATUS_BADGE[i.status]?.label || i.status,
                    i.daysOverdue,
                  ])
                )
              }
            >
              تصدير CSV
            </AppleButton>
            {canCollect && (
              <AppleButton onClick={() => openModalWithContext('record_collection')}>
                <Wallet className="w-4 h-4" />
                تسجيل تحصيل جديد
              </AppleButton>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AppleKpiCard
          label="إجمالي الأقساط غير المسددة"
          value={formatCompactSar(tieOut.installmentsRemaining)}
          hint={tieOut.isTiedOut ? 'متطابق 100% مع ذمم العملاء 1102' : `فارق مطابقة ${formatSar(tieOut.difference)}`}
          tone={tieOut.isTiedOut ? 'green' : 'amber'}
        />
        <AppleKpiCard
          label="إجمالي المتأخرات"
          value={formatCompactSar(tieOut.overdueTotal)}
          hint={`${tieOut.aging.buckets.reduce((s, b) => s + b.count, 0)} قسط متأخر`}
          tone={tieOut.overdueTotal > 0 ? 'red' : 'green'}
        />
        <AppleKpiCard
          label="أقساط جارية (غير مستحقة)"
          value={formatCompactSar(tieOut.currentNotOverdue)}
          hint="ضمن الجدول التعاقدي"
          tone="blue"
        />
        <AppleKpiCard
          label="نسبة التحصيل الإجمالية"
          value={`${tieOut.aging.collectionRatePct}%`}
          hint="المحصل من إجمالي المستحق"
          tone="green"
        />
      </div>

      {/* Debt Aging Buckets Summary */}
      {filterMode !== 'today' && (
        <AppleCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              تحليل أعمار الديون المتأخرة (Debt Aging Buckets)
            </h3>
            <span className="text-xs text-[#6E6E73] dark:text-[#98989D] font-mono-num">
              الإجمالي المتأخر: {formatSar(tieOut.overdueTotal)}
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {tieOut.aging.buckets.map((b, idx) => (
              <div
                key={b.label}
                className="rounded-xl p-3.5 border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7]/70 dark:bg-white/[0.03]"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{b.label}</span>
                  <Badge tone={idx >= 2 ? 'red' : idx === 1 ? 'amber' : 'blue'}>{b.count} قسط</Badge>
                </div>
                <div className="text-base font-bold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {formatCompactSar(b.amount)}
                </div>
              </div>
            ))}
          </div>
        </AppleCard>
      )}

      <AppleCard className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم العميل، رقم العقد، أو رمز الوحدة…"
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none focus:ring-2 focus:ring-[#0071E3]/30"
            />
          </div>
          {filterMode === 'all' && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: 'الكل' },
                { key: 'overdue', label: 'متأخر' },
                { key: 'due_today', label: 'اليوم' },
                { key: 'partial', label: 'جزئي' },
                { key: 'upcoming', label: 'قادم' },
                { key: 'paid', label: 'مسدد' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    statusFilter === tab.key
                      ? 'bg-[#0071E3] text-white'
                      : 'bg-[#F5F5F7] dark:bg-white/[0.06] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </AppleCard>

      {rows.length === 0 ? (
        <AppleCard className="p-8">
          <EmptyState
            title="لا توجد أقساط مطابقة حالياً"
            description={
              filterMode === 'today'
                ? 'لا توجد أقساط مستحقة بتاريخ اليوم التشغيلي الحالي.'
                : 'جرّب تعديل معايير البحث أو الفلترة لعرض المزيد من الأقساط.'
            }
          />
        </AppleCard>
      ) : (
        <DataTable
          headers={['القسط والعقد', 'العميل', 'الوحدة', 'تاريخ الاستحقاق', 'المبلغ', 'المسدد', 'المتبقي', 'الحالة', 'إجراء']}
          rows={rows.slice(0, 100).map((ins) => {
            const rem = Math.max(0, ins.amount - ins.paidAmount);
            const st = INSTALLMENT_STATUS_BADGE[ins.status] || { label: ins.status, tone: 'neutral' as const };
            return [
              <div key={`${ins.id}-num`}>
                <div className="font-mono-num text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {ins.contractNumber}
                </div>
                <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  {ins.label}
                </div>
              </div>,
              <button
                key={`${ins.id}-cus`}
                type="button"
                onClick={() => navigate(`/customers/${ins.customerId}`)}
                className="text-sm font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline text-right"
              >
                {ins.customerName}
              </button>,
              <button
                key={`${ins.id}-unt`}
                type="button"
                onClick={() => navigate(`/units/${ins.unitId}`)}
                className="font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D] hover:text-[#0071E3]"
              >
                {ins.unitId}
              </button>,
              <div key={`${ins.id}-due`} className="font-mono-num text-xs">
                <div>{ins.dueDate}</div>
                {ins.daysOverdue > 0 && (
                  <div className="text-[11px] text-[#FF3B30] font-medium">متأخر {ins.daysOverdue} يوم</div>
                )}
              </div>,
              <span key={`${ins.id}-amt`} className="font-mono-num text-xs font-medium">
                {formatSar(ins.amount)}
              </span>,
              <span key={`${ins.id}-paid`} className="font-mono-num text-xs text-[#248A3D] dark:text-[#30D158]">
                {formatSar(ins.paidAmount)}
              </span>,
              <span key={`${ins.id}-rem`} className="font-mono-num text-xs font-semibold">
                {formatSar(rem)}
              </span>,
              <Badge key={`${ins.id}-st`} tone={st.tone}>
                {st.label}
              </Badge>,
              rem > 0 && canCollect ? (
                <AppleButton
                  key={`${ins.id}-act`}
                  size="sm"
                  onClick={() =>
                    openModalWithContext('record_collection', {
                      customerId: ins.customerId,
                      unitId: ins.unitId,
                    })
                  }
                >
                  تحصيل
                </AppleButton>
              ) : (
                <span key={`${ins.id}-done`} className="text-xs text-[#86868B]">
                  —
                </span>
              ),
            ];
          })}
        />
      )}
    </div>
  );
}

export function ReceiptsAndCollectionsView({ mode }: { mode: 'collections' | 'receipts' }) {
  const {
    receipts,
    role,
    todayIso,
    navigate,
    openModalWithContext,
    approveReceipt,
    bounceOrCancelReceipt,
  } = useErp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const canCreate = hasPermission(role, 'collections', 'create');
  const canApprove = hasPermission(role, 'collections', 'approve');

  const posted = useMemo(() => receipts.filter((r) => r.status === 'posted'), [receipts]);
  const pending = useMemo(() => receipts.filter((r) => r.status === 'pending'), [receipts]);
  const bouncedOrRev = useMemo(
    () => receipts.filter((r) => r.status === 'bounced' || r.status === 'reversed'),
    [receipts]
  );

  const methodBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of posted) {
      map.set(r.method, (map.get(r.method) || 0) + r.amount);
    }
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value),
      color: PAYMENT_METHOD_COLORS[name] || '#0071E3',
    }));
  }, [posted]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receipts.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return `${r.receiptNumber} ${r.customerName} ${r.bankAccount} ${r.method} ${r.id}`
        .toLowerCase()
        .includes(q);
    });
  }, [receipts, search, statusFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'collections' ? 'سجل التحصيلات وتحليل وسائل الدفع' : 'إيصالات القبض والاعتماد المالي'}
        subtitle={
          mode === 'collections'
            ? 'تحليل التدفقات الواردة من العملاء حسب وسيلة الدفع والبنك المستقبل'
            : 'إدارة سندات القبض، اعتماد الإيصالات المعلقة، ومعالجة الشيكات المرتدة والقيود العكسية'
        }
        actions={
          <div className="flex items-center gap-2">
            <AppleButton
              variant="secondary"
              onClick={() =>
                exportRowsToCsv(
                  `${mode}-${todayIso}.csv`,
                  ['رقم الإيصال', 'التاريخ', 'العميل', 'الوحدة', 'الوسيلة', 'البنك', 'المبلغ', 'الحالة'],
                  filtered.map((r) => [
                    r.receiptNumber,
                    r.date,
                    r.customerName,
                    r.unitId,
                    r.method,
                    r.bankAccount,
                    r.amount,
                    RECEIPT_STATUS_BADGE[r.status]?.label || r.status,
                  ])
                )
              }
            >
              تصدير CSV
            </AppleButton>
            {canCreate && (
              <AppleButton onClick={() => openModalWithContext('record_collection')}>
                <Wallet className="w-4 h-4" />
                تحصيل جديد
              </AppleButton>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AppleKpiCard
          label="إجمالي التحصيلات المعتمدة"
          value={formatCompactSar(posted.reduce((s, r) => s + r.amount, 0))}
          hint={`${posted.length} إيصال مرحل`}
          tone="green"
        />
        <AppleKpiCard
          label="إيصالات بانتظار الاعتماد"
          value={formatCompactSar(pending.reduce((s, r) => s + r.amount, 0))}
          hint={`${pending.length} إيصال معلق`}
          tone={pending.length > 0 ? 'amber' : 'neutral'}
        />
        <AppleKpiCard
          label="شيكات مرتدة ومعكوسة"
          value={formatCompactSar(bouncedOrRev.reduce((s, r) => s + r.amount, 0))}
          hint={`${bouncedOrRev.length} سند معكوس / مرتد`}
          tone={bouncedOrRev.length > 0 ? 'red' : 'neutral'}
        />
        <AppleKpiCard
          label="متوسط قيمة الإيصال"
          value={formatCompactSar(
            posted.length > 0 ? posted.reduce((s, r) => s + r.amount, 0) / posted.length : 0
          )}
          hint="للسندات المعتمدة"
          tone="blue"
        />
      </div>

      {mode === 'collections' && methodBreakdown.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AppleCard className="p-5 lg:col-span-1">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-3">
              توزيع التحصيلات حسب وسيلة الدفع
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={methodBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {methodBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </AppleCard>
          <AppleCard className="p-5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
              ملخص قنوات التحصيل الفعلية
            </h3>
            <div className="space-y-3">
              {methodBreakdown.map((item) => {
                const total = posted.reduce((s, r) => s + r.amount, 0) || 1;
                const pct = Math.round((item.value / total) * 100);
                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono-num font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {formatSar(item.value)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </AppleCard>
        </div>
      )}

      <AppleCard className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برقم الإيصال (REC-2026-...) أو اسم العميل أو البنك…"
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none focus:ring-2 focus:ring-[#0071E3]/30"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'all', label: 'الكل' },
              { key: 'posted', label: 'معتمد' },
              { key: 'pending', label: 'معلق' },
              { key: 'bounced', label: 'مرتد' },
              { key: 'reversed', label: 'معكوس' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === tab.key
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

      <DataTable
        headers={['رقم الإيصال', 'التاريخ', 'العميل', 'الوسيلة والبنك', 'المبلغ', 'الحالة', 'الإجراءات']}
        rows={filtered.slice(0, 80).map((r) => {
          const st = RECEIPT_STATUS_BADGE[r.status] || { label: r.status, tone: 'neutral' as const };
          return [
            <button
              key={`${r.id}-num`}
              type="button"
              onClick={() => navigate(`/receipts/${r.id}`)}
              className="font-mono-num text-xs font-semibold text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              {r.receiptNumber}
            </button>,
            <span key={`${r.id}-dt`} className="font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D]">
              {r.date}
            </span>,
            <button
              key={`${r.id}-cus`}
              type="button"
              onClick={() => navigate(`/customers/${r.customerId}`)}
              className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3]"
            >
              {r.customerName}
            </button>,
            <div key={`${r.id}-meth`} className="text-xs">
              <div className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{r.method}</div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">{r.bankAccount}</div>
            </div>,
            <span key={`${r.id}-amt`} className="font-mono-num text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {formatSar(r.amount)}
            </span>,
            <Badge key={`${r.id}-st`} tone={st.tone}>
              {st.label}
            </Badge>,
            <div key={`${r.id}-act`} className="flex flex-wrap items-center gap-1.5">
              <AppleButton size="sm" variant="ghost" onClick={() => navigate(`/receipts/${r.id}`)}>
                عرض
              </AppleButton>
              {canApprove && r.status === 'pending' && (
                <AppleButton size="sm" onClick={() => approveReceipt(r.id)}>
                  اعتماد
                </AppleButton>
              )}
              {canApprove && r.status === 'posted' && r.method === 'شيك' && (
                <AppleButton
                  size="sm"
                  variant="secondary"
                  onClick={() => bounceOrCancelReceipt(r.id, 'bounced', 'ارتداد شيك من البنك')}
                >
                  ارتداد شيك
                </AppleButton>
              )}
              {canApprove && r.status === 'posted' && (
                <AppleButton
                  size="sm"
                  variant="ghost"
                  onClick={() => bounceOrCancelReceipt(r.id, 'reversed', 'قيد عكسي لسند قبض')}
                >
                  عكس
                </AppleButton>
              )}
            </div>,
          ];
        })}
      />
    </div>
  );
}

export function ReceiptDetailView({ receiptId }: { receiptId: string }) {
  const {
    receipts,
    journals,
    businessSettings,
    role,
    navigate,
    approveReceipt,
    bounceOrCancelReceipt,
  } = useErp();

  const receipt = receipts.find((r) => r.id === receiptId || r.receiptNumber === receiptId);
  const canApprove = hasPermission(role, 'collections', 'approve');

  if (!receipt) {
    return (
      <AppleCard className="p-8">
        <EmptyState
          title="الإيصال غير موجود"
          description={`لم يتم العثور على سند قبض بالمعرف ${receiptId}.`}
          actionLabel="العودة إلى الإيصالات"
          onAction={() => navigate('/receipts')}
        />
      </AppleCard>
    );
  }

  const linkedJournal = journals.find((j) => j.id === receipt.journalId || j.sourceId === receipt.id);
  const st = RECEIPT_STATUS_BADGE[receipt.status] || { label: receipt.status, tone: 'neutral' as const };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <PageHeader
        title={`سند قبض رقم ${receipt.receiptNumber}`}
        subtitle={`تاريخ الإصدار: ${receipt.date} · المعرف الداخلي ${receipt.id}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AppleButton variant="secondary" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              طباعة السند
            </AppleButton>
            {canApprove && receipt.status === 'pending' && (
              <AppleButton onClick={() => approveReceipt(receipt.id)}>
                <CheckCircle2 className="w-4 h-4" />
                اعتماد وترحيل
              </AppleButton>
            )}
            {canApprove && receipt.status === 'posted' && (
              <>
                {receipt.method === 'شيك' && (
                  <AppleButton
                    variant="secondary"
                    onClick={() => bounceOrCancelReceipt(receipt.id, 'bounced', 'ارتداد شيك')}
                  >
                    <XCircle className="w-4 h-4 text-[#FF3B30]" />
                    تسجيل ارتداد شيك
                  </AppleButton>
                )}
                <AppleButton
                  variant="ghost"
                  onClick={() => bounceOrCancelReceipt(receipt.id, 'reversed', 'عكس سند قبض')}
                >
                  <RotateCcw className="w-4 h-4" />
                  عكس الإيصال
                </AppleButton>
              </>
            )}
          </div>
        }
      />

      <AppleCard className="p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {businessSettings.companyTradeName}
            </div>
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              {businessSettings.companyLegalName}
            </div>
            <div className="text-[11px] text-[#86868B] font-mono-num mt-1">
              س.ت: {businessSettings.commercialRegister} · الرقم الضريبي: {businessSettings.taxCard}
            </div>
          </div>
          <div className="text-left">
            <Badge tone={st.tone}>{st.label}</Badge>
            <div className="font-mono-num text-xl font-bold text-[#0071E3] dark:text-[#0A84FF] mt-2">
              {formatSar(receipt.amount)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">استلمنا من العميل</div>
            <button
              type="button"
              onClick={() => navigate(`/customers/${receipt.customerId}`)}
              className="font-semibold text-[#0071E3] dark:text-[#0A84FF] hover:underline mt-1"
            >
              {receipt.customerName}
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">الوحدة العقارية</div>
            <button
              type="button"
              onClick={() => navigate(`/units/${receipt.unitId}`)}
              className="font-semibold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] mt-1"
            >
              {receipt.unitId}
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">وسيلة الدفع والحساب البنكي</div>
            <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              {receipt.method} — {receipt.bankAccount}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">المحصّل والمرجع المحاسبي</div>
            <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
              {receipt.collector}
              {linkedJournal && (
                <span className="font-mono-num text-xs text-[#0071E3] mr-2">({linkedJournal.reference})</span>
              )}
            </div>
          </div>
        </div>

        {receipt.notes && (
          <div className="p-3.5 rounded-xl border border-black/[0.06] dark:border-white/[0.08] text-xs text-[#6E6E73] dark:text-[#98989D]">
            <strong className="text-[#1D1D1F] dark:text-[#F5F5F7] ml-1">ملاحظات:</strong>
            {receipt.notes}
          </div>
        )}
      </AppleCard>
    </div>
  );
}

export function BanksView({
  mode,
}: {
  mode: 'accounts' | 'transactions' | 'deposits' | 'withdrawals' | 'reconciliation';
}) {
  const {
    banks,
    bankTransactions,
    receipts,
    role,
    todayIso,
    navigate,
    openModalWithContext,
    reconcileBankTransaction,
    routeBankTxnToSuspense,
  } = useErp();

  const [selectedBankId, setSelectedBankId] = useState<string>('all');
  const [search, setSearch] = useState('');

  const canApproveBank = hasPermission(role, 'bank_accounts', 'approve');
  const canCreateBank = hasPermission(role, 'bank_accounts', 'create') || canApproveBank;

  const totalCash = useMemo(() => banks.reduce((s, b) => s + b.balance, 0), [banks]);
  const totalUnmatched = useMemo(
    () => bankTransactions.filter((t) => !t.reconciled).length,
    [bankTransactions]
  );

  // Compute per-bank chronological running balances
  const txnsWithRunning = useMemo(() => {
    const openingByBank = new Map(banks.map((b) => [b.id, b.openingBalance]));
    const sortedAsc = [...bankTransactions].sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );
    const runningMap = new Map<string, number>();
    const withBalance = sortedAsc.map((t) => {
      const prev = runningMap.has(t.bankId) ? runningMap.get(t.bankId)! : openingByBank.get(t.bankId) || 0;
      const next = Math.round((prev + (t.type === 'deposit' ? t.amount : -t.amount)) * 100) / 100;
      runningMap.set(t.bankId, next);
      return { ...t, runningBalance: next };
    });
    return withBalance.reverse();
  }, [bankTransactions, banks]);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txnsWithRunning.filter((t) => {
      if (mode === 'deposits' && t.type !== 'deposit') return false;
      if (mode === 'withdrawals' && t.type !== 'withdrawal') return false;
      if (mode === 'reconciliation' && t.reconciled) return false;
      if (selectedBankId !== 'all' && t.bankId !== selectedBankId) return false;
      if (!q) return true;
      return `${t.bankName} ${t.description} ${t.reference} ${t.category || ''}`.toLowerCase().includes(q);
    });
  }, [mode, search, selectedBankId, txnsWithRunning]);

  const titles: Record<typeof mode, string> = {
    accounts: 'الحسابات البنكية والخزينة',
    transactions: 'كشف الحركات البنكية والرصيد التراكمي',
    deposits: 'الإيداعات البنكية الواردة',
    withdrawals: 'المسحوبات والمدفوعات البنكية',
    reconciliation: 'التسوية البنكية والمطابقة الذكية',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={titles[mode]}
        subtitle={`إجمالي السيولة المحسوبة من دفتر الأستاذ والحركات: ${formatSar(totalCash)} · ${totalUnmatched} حركة غير مطابقة`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canCreateBank && (
              <AppleButton onClick={() => openModalWithContext('bank_transfer')}>
                <ArrowLeftRight className="w-4 h-4" />
                تحويل داخلي بين الحسابات
              </AppleButton>
            )}
            {mode !== 'reconciliation' && canApproveBank && (
              <AppleButton variant="secondary" onClick={() => navigate('/banks/reconciliation')}>
                التسوية البنكية ({totalUnmatched})
              </AppleButton>
            )}
          </div>
        }
      />

      {mode === 'accounts' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AppleKpiCard
              label="إجمالي السيولة البنكية"
              value={formatCompactSar(totalCash)}
              hint={`${banks.length} حسابات نشطة`}
              tone="blue"
            />
            <AppleKpiCard
              label="إجمالي الحركات المسجلة"
              value={String(bankTransactions.length)}
              hint="محدثة تلقائياً من القيود"
              tone="neutral"
            />
            <AppleKpiCard
              label="حركات بانتظار التسوية"
              value={String(totalUnmatched)}
              hint="تحتاج مطابقة أو توجيه للوسيط 2190"
              tone={totalUnmatched > 0 ? 'amber' : 'green'}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banks.map((bank) => (
              <AppleCard key={bank.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {bank.bankName}
                      </div>
                      <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">{bank.accountName}</div>
                    </div>
                  </div>
                  <Badge tone="blue">{bank.glCode || '1102'}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
                  <div>
                    <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">الرصيد المحسوب الحالي</div>
                    <div className="text-lg font-bold font-mono-num text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
                      {formatSar(bank.balance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">الرصيد الافتتاحي</div>
                    <div className="text-sm font-semibold font-mono-num text-[#6E6E73] dark:text-[#98989D] mt-1">
                      {formatSar(bank.openingBalance)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num text-[#86868B]">{bank.iban}</span>
                  <div className="flex items-center gap-2">
                    {bank.pendingReconciliation > 0 ? (
                      <Badge tone="amber">{bank.pendingReconciliation} غير مطابقة</Badge>
                    ) : (
                      <Badge tone="green">مطابق بالكامل</Badge>
                    )}
                    <AppleButton size="sm" variant="ghost" onClick={() => navigate('/banks/transactions')}>
                      كشف الحساب
                    </AppleButton>
                  </div>
                </div>
              </AppleCard>
            ))}
          </div>
        </>
      )}

      {mode !== 'accounts' && (
        <>
          <AppleCard className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث بالمرجع، الوصف، التصنيف، أو اسم البنك…"
                  className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none focus:ring-2 focus:ring-[#0071E3]/30"
                />
              </div>
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                aria-label="تصفية حسب البنك"
                className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
              >
                <option value="all">جميع الحسابات البنكية</option>
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} — {b.accountName}
                  </option>
                ))}
              </select>
              <AppleButton
                variant="secondary"
                size="sm"
                onClick={() =>
                  exportRowsToCsv(
                    `bank-${mode}-${todayIso}.csv`,
                    ['التاريخ', 'البنك', 'النوع', 'التصنيف', 'الوصف', 'المرجع', 'المبلغ', 'الرصيد التراكمي', 'المطابقة'],
                    filteredTxns.map((t) => [
                      t.date,
                      t.bankName,
                      t.type === 'deposit' ? 'إيداع' : 'سحب',
                      t.category || 'عام',
                      t.description,
                      t.reference,
                      t.amount,
                      t.runningBalance,
                      t.reconciled ? 'مطابق' : 'معلق',
                    ])
                  )
                }
              >
                تصدير CSV
              </AppleButton>
            </div>
          </AppleCard>

          {mode === 'reconciliation' ? (
            filteredTxns.length === 0 ? (
              <AppleCard className="p-8">
                <EmptyState
                  title="جميع الحركات البنكية مطابقة"
                  description="لا توجد حركات بنكية معلقة حالياً؛ الحسابات متطابقة مع سندات القبض والدفتر العام."
                />
              </AppleCard>
            ) : (
              <div className="space-y-4">
                {filteredTxns.map((txn) => {
                  // Up to 3 scored receipt suggestions
                  const suggestions = receipts
                    .filter((r) => r.status === 'posted' || r.status === 'pending')
                    .map((r) => ({
                      receipt: r,
                      match: scoreBankReconciliationMatch(
                        { amount: txn.amount, date: txn.date, reference: txn.reference },
                        { amount: r.amount, date: r.date, receiptNumber: r.receiptNumber }
                      ),
                    }))
                    .filter((x) => x.match.score >= 30)
                    .sort((a, b) => b.match.score - a.match.score)
                    .slice(0, 3);

                  return (
                    <AppleCard key={txn.id} className="p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge tone={txn.type === 'deposit' ? 'green' : 'red'}>
                              {txn.type === 'deposit' ? 'إيداع غير مطابق' : 'سحب غير مطابق'}
                            </Badge>
                            <span className="font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D]">
                              {txn.date} · {txn.reference}
                            </span>
                            {txn.category && <Badge tone="neutral">{txn.category}</Badge>}
                          </div>
                          <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {txn.description}
                          </div>
                          <div className="text-xs text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5" />
                            {txn.bankName}
                          </div>
                        </div>

                        <div className="text-left">
                          <div className="font-mono-num text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {formatSar(txn.amount)}
                          </div>
                          {canApproveBank && (
                            <div className="flex flex-wrap items-center justify-end gap-2 mt-2">
                              <AppleButton
                                size="sm"
                                variant="secondary"
                                onClick={() => routeBankTxnToSuspense(txn.id)}
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                                توجيه للوسيط 2190
                              </AppleButton>
                              <AppleButton
                                size="sm"
                                variant="ghost"
                                onClick={() => reconcileBankTransaction(txn.id, txn.reference)}
                              >
                                مطابقة يدوية
                              </AppleButton>
                            </div>
                          )}
                        </div>
                      </div>

                      {suggestions.length > 0 ? (
                        <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#98989D] mb-2">
                            أفضل الإيصالات المقترحة للمطابقة التلقائية (حسب المبلغ والتاريخ والمرجع):
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {suggestions.map(({ receipt, match }) => (
                              <div
                                key={receipt.id}
                                className="p-3 rounded-xl border border-black/[0.07] dark:border-white/[0.1] bg-[#F5F5F7]/70 dark:bg-white/[0.03] flex flex-col justify-between gap-2"
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono-num text-xs font-semibold text-[#0071E3] dark:text-[#0A84FF]">
                                      {receipt.receiptNumber}
                                    </span>
                                    <Badge tone={match.score >= 80 ? 'green' : match.score >= 60 ? 'blue' : 'amber'}>
                                      تطابق {match.score}%
                                    </Badge>
                                  </div>
                                  <div className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                                    {receipt.customerName}
                                  </div>
                                  <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] font-mono-num">
                                    {formatSar(receipt.amount)} · {receipt.date}
                                  </div>
                                </div>
                                {canApproveBank && (
                                  <AppleButton
                                    size="sm"
                                    onClick={() => reconcileBankTransaction(txn.id, receipt.receiptNumber)}
                                  >
                                    مطابقة مع الإيصال
                                  </AppleButton>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#FF9500]" />
                          لا توجد إيصالات مطابقة مقترحة؛ يمكنك توجيه الحركة لحساب الوسيط المعلق (2190) لحين التوثيق.
                        </div>
                      )}
                    </AppleCard>
                  );
                })}
              </div>
            )
          ) : (
            <DataTable
              headers={['التاريخ', 'البنك', 'التصنيف', 'الوصف والمرجع', 'إيداع / سحب', 'الرصيد التراكمي', 'المطابقة']}
              rows={filteredTxns.slice(0, 100).map((t) => [
                <span key={`${t.id}-d`} className="font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D]">
                  {t.date}
                </span>,
                <span key={`${t.id}-b`} className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {t.bankName}
                </span>,
                <Badge key={`${t.id}-cat`} tone="neutral">
                  {t.category || (t.type === 'deposit' ? 'تحصيل' : 'مدفوعات')}
                </Badge>,
                <div key={`${t.id}-desc`}>
                  <div className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{t.description}</div>
                  <div className="font-mono-num text-[11px] text-[#86868B]">{t.reference}</div>
                </div>,
                <span
                  key={`${t.id}-amt`}
                  className={`font-mono-num text-xs font-bold ${
                    t.type === 'deposit' ? 'text-[#248A3D] dark:text-[#30D158]' : 'text-[#FF3B30]'
                  }`}
                >
                  {t.type === 'deposit' ? '+' : '−'}
                  {formatSar(t.amount)}
                </span>,
                <span key={`${t.id}-bal`} className="font-mono-num text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {formatSar(t.runningBalance)}
                </span>,
                <Badge key={`${t.id}-rec`} tone={t.reconciled ? 'green' : 'amber'}>
                  {t.reconciled ? (t.matchedReceipt ? `مطابق (${t.matchedReceipt})` : 'مطابق') : 'غير مطابق'}
                </Badge>,
              ])}
            />
          )}
        </>
      )}
    </div>
  );
}
