import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, Landmark, Printer } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { formatCompactCurrency, formatCurrency, getDashboardPermissions } from '../utils/erpLogic';
import {
  AppleSection,
  EmptyState,
  MetricStrip,
  PageHeader,
  PrimaryButton,
  SearchField,
  SecondaryButton,
  SegmentedControl,
  StatusText,
} from '../components/ui/ApplePrimitives';

export function InstallmentsView({ filterMode = 'all' }: { filterMode?: 'all' | 'today' | 'overdue' }) {
  const { installments, role, openModalWithContext, navigate, badges } = useErp();
  const perms = getDashboardPermissions(role);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'due_today' | 'overdue' | 'upcoming' | 'paid'>(
    filterMode === 'today' ? 'due_today' : filterMode === 'overdue' ? 'overdue' : 'all'
  );

  const activeFilter = filterMode === 'today' ? 'due_today' : filterMode === 'overdue' ? 'overdue' : tab;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installments.filter((ins) => {
      if (activeFilter !== 'all' && ins.status !== activeFilter) return false;
      if (!q) return true;
      return `${ins.customerName} ${ins.unitId} ${ins.contractNumber} ${ins.label}`.toLowerCase().includes(q);
    });
  }, [activeFilter, installments, search]);

  const title =
    filterMode === 'today'
      ? `المستحق اليوم (${badges.dueToday})`
      : filterMode === 'overdue'
      ? `المتأخرات (${badges.overdue})`
      : 'جدول الأقساط';

  const subtitle =
    filterMode === 'today'
      ? 'الأقساط المستحقة بتاريخ اليوم 14 ديسمبر 2026'
      : filterMode === 'overdue'
      ? 'الأقساط المتجاوزة تاريخ الاستحقاق مرتبة حسب مدة التأخير'
      : 'متابعة جداول السداد لجميع العقود السارية';

  const statusMeta = (status: string) => {
    if (status === 'paid') return { label: 'مسدد', tone: 'positive' as const };
    if (status === 'overdue') return { label: 'متأخر', tone: 'danger' as const };
    if (status === 'due_today') return { label: 'مستحق اليوم', tone: 'warning' as const };
    return { label: 'قادم', tone: 'neutral' as const };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          perms.showRecordCollection ? (
            <PrimaryButton
              icon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
              onClick={() => openModalWithContext('record_collection')}
            >
              تسجيل تحصيل
            </PrimaryButton>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="بحث بالعميل، رقم العقد، أو الوحدة…" />
        {filterMode === 'all' && (
          <SegmentedControl
            ariaLabel="تصفية حالة القسط"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'الكل', count: installments.length },
              { value: 'due_today', label: 'اليوم', count: installments.filter((i) => i.status === 'due_today').length },
              { value: 'overdue', label: 'متأخر', count: installments.filter((i) => i.status === 'overdue').length },
              { value: 'upcoming', label: 'قادم', count: installments.filter((i) => i.status === 'upcoming').length },
              { value: 'paid', label: 'مسدد', count: installments.filter((i) => i.status === 'paid').length },
            ]}
          />
        )}
      </div>

      <AppleSection title={`الأقساط (${filtered.length})`} noPadding>
        {filtered.length === 0 ? (
          <EmptyState title="لا توجد أقساط مطابقة" description="جميع الأقساط في هذا القسم مسددة أو لا تطابق البحث." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">العميل / العقد</th>
                  <th className="py-3 px-4 font-medium">القسط</th>
                  <th className="py-3 px-4 font-medium">الاستحقاق</th>
                  <th className="py-3 px-4 font-medium text-left">القيمة</th>
                  <th className="py-3 px-4 font-medium">الحالة</th>
                  {perms.showRecordCollection && <th className="py-3 px-5 font-medium text-left">إجراء</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filtered.map((ins) => {
                  const st = statusMeta(ins.status);
                  const remaining = ins.amount - ins.paidAmount;
                  return (
                    <tr key={ins.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${ins.customerId}`)}
                          className="font-semibold hover:text-[#0071E3] block text-right"
                        >
                          {ins.customerName}
                        </button>
                        <span className="text-[11px] font-mono-num text-[#86868B]">
                          {ins.contractNumber} · {ins.unitId}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">{ins.label}</td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">
                        {ins.dueDate}
                        {ins.daysOverdue > 0 && (
                          <span className="block text-[#DC2626] dark:text-[#FF453A]">تأخير {ins.daysOverdue} يوم</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-left font-mono-num font-semibold">
                        {formatCurrency(remaining > 0 ? remaining : ins.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText label={st.label} tone={st.tone} />
                      </td>
                      {perms.showRecordCollection && (
                        <td className="py-3.5 px-5 text-left">
                          {ins.status !== 'paid' ? (
                            <button
                              type="button"
                              onClick={() =>
                                openModalWithContext('record_collection', {
                                  customerId: ins.customerId,
                                  unitId: ins.unitId,
                                })
                              }
                              className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                            >
                              تحصيل
                            </button>
                          ) : (
                            <span className="text-xs text-[#86868B]">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AppleSection>
    </div>
  );
}

export function ReceiptsAndCollectionsView({ mode }: { mode: 'collections' | 'receipts' }) {
  const { receipts, role, setActiveModal, navigate } = useErp();
  const perms = getDashboardPermissions(role);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receipts.filter((r) =>
      !q
        ? true
        : `${r.receiptNumber} ${r.id} ${r.customerName} ${r.unitId} ${r.bankAccount}`.toLowerCase().includes(q)
    );
  }, [receipts, search]);

  const totalCollected = filtered.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'receipts' ? 'إيصالات القبض' : 'التحصيلات'}
        subtitle={
          mode === 'receipts'
            ? 'سندات القبض الرسمية المعتمدة بنمط REC-2026-XXXXX'
            : 'سجل التحصيلات المالية المرتبطة بالعقود والحسابات البنكية'
        }
        actions={
          perms.showRecordCollection ? (
            <PrimaryButton
              icon={<CreditCard className="w-4 h-4" aria-hidden="true" />}
              onClick={() => setActiveModal('record_collection')}
            >
              تسجيل تحصيل
            </PrimaryButton>
          ) : null
        }
      />

      <MetricStrip
        columns={3}
        items={[
          { label: 'إجمالي الإيصالات المعروضة', value: formatCurrency(totalCollected), tone: 'positive' },
          { label: 'عدد الإيصالات', value: `${filtered.length}` },
          {
            label: 'إيصالات مرحّلة',
            value: `${filtered.filter((r) => r.status === 'posted').length}`,
            tone: 'accent',
          },
        ]}
      />

      <SearchField value={search} onChange={setSearch} placeholder="بحث برقم الإيصال (REC-2026-01598)، العميل، أو البنك…" />

      <AppleSection title={`السجلات (${filtered.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">رقم الإيصال</th>
                <th className="py-3 px-4 font-medium">العميل</th>
                <th className="py-3 px-4 font-medium">طريقة الدفع / البنك</th>
                <th className="py-3 px-4 font-medium">التاريخ</th>
                <th className="py-3 px-4 font-medium text-left">المبلغ</th>
                <th className="py-3 px-5 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5">
                    <button
                      type="button"
                      onClick={() => navigate(`/receipts/${rec.id}`)}
                      className="font-mono-num font-semibold text-[#0071E3] dark:text-[#0A84FF] hover:underline block"
                    >
                      {rec.receiptNumber}
                    </button>
                    <span className="text-[11px] font-mono-num text-[#86868B]">{rec.id}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${rec.customerId}`)}
                      className="font-medium hover:text-[#0071E3] block text-right"
                    >
                      {rec.customerName}
                    </button>
                    <span className="text-[11px] font-mono-num text-[#86868B]">{rec.unitId}</span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">
                    {rec.method} · {rec.bankAccount}
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">{rec.date}</td>
                  <td className="py-3.5 px-4 text-left font-mono-num font-semibold text-[#16A34A] dark:text-[#30D158]">
                    {formatCurrency(rec.amount)}
                  </td>
                  <td className="py-3.5 px-5">
                    <StatusText
                      label={rec.status === 'posted' ? 'مرحّل' : rec.status === 'pending' ? 'معلّق' : 'معكوس'}
                      tone={rec.status === 'posted' ? 'positive' : rec.status === 'pending' ? 'warning' : 'danger'}
                    />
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

export function ReceiptDetailView({ receiptId }: { receiptId: string }) {
  const { receipts, navigate } = useErp();
  const receipt = receipts.find((r) => r.id === receiptId) || receipts[0];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/receipts')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
        >
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>العودة إلى إيصالات القبض</span>
        </button>
        <SecondaryButton
          icon={<Printer className="w-4 h-4" aria-hidden="true" />}
          onClick={() => window.print()}
        >
          طباعة السند
        </SecondaryButton>
      </div>

      {/* Crisp Apple-style Receipt Voucher */}
      <div className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">شركة ضفاف الخليج للتطوير العقاري</div>
            <h1 className="mt-1 text-2xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              سند قبض مالي
            </h1>
            <div className="mt-1 font-mono-num text-sm text-[#0071E3] dark:text-[#0A84FF] font-semibold">
              {receipt.receiptNumber}
            </div>
          </div>
          <div className="text-left">
            <div className="text-xs text-[#86868B]">المبلغ المستلم</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#16A34A] dark:text-[#30D158]">
              {formatCurrency(receipt.amount)}
            </div>
            <div className="mt-1 text-xs font-mono-num text-[#86868B]">{receipt.id} · {receipt.date}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">استلمنا من السيد / السادة</div>
            <div className="mt-1 font-semibold">{receipt.customerName}</div>
          </div>
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">رقم الوحدة العقارية</div>
            <div className="mt-1 font-mono-num font-semibold">{receipt.unitId}</div>
          </div>
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">طريقة الدفع</div>
            <div className="mt-1 font-medium">{receipt.method}</div>
          </div>
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">الحساب البنكي</div>
            <div className="mt-1 font-medium">{receipt.bankAccount}</div>
          </div>
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">مسؤول التحصيل</div>
            <div className="mt-1 font-medium">{receipt.collector}</div>
          </div>
          <div className="py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
            <div className="text-xs text-[#86868B]">حالة الترحيل</div>
            <div className="mt-1">
              <StatusText label={receipt.status === 'posted' ? 'مرحّل ومعتمد' : 'قيد المراجعة'} tone={receipt.status === 'posted' ? 'positive' : 'warning'} />
            </div>
          </div>
        </div>

        {receipt.notes && (
          <div className="p-4 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-xs text-[#6E6E73] dark:text-[#98989D]">
            <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">البيان: </span>
            {receipt.notes}
          </div>
        )}
      </div>
    </div>
  );
}

export function BanksView({
  mode,
}: {
  mode: 'accounts' | 'transactions' | 'deposits' | 'withdrawals' | 'reconciliation';
}) {
  const { banks, bankTransactions, reconcileBankTransaction, badges } = useErp();
  const totalBalance = banks.reduce((s, b) => s + b.balance, 0);

  if (mode === 'accounts') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="الحسابات البنكية"
          subtitle="الأرصدة المحدثة وحسابات الضمان والمبيعات والتشغيل"
        />
        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي السيولة بالبنوك', value: formatCurrency(totalBalance), tone: 'positive' },
            { label: 'عدد الحسابات النشطة', value: `${banks.length} حسابات` },
            { label: 'حركات بانتظار المطابقة', value: `${badges.reconciliation}`, tone: 'warning' },
          ]}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {banks.map((b) => (
            <div
              key={b.id}
              className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#86868B] flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{b.bankName}</span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold">{b.accountName}</h2>
                </div>
                <span className="font-mono-num text-xs text-[#86868B]">{b.currency}</span>
              </div>
              <div className="font-mono-num text-2xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {formatCurrency(b.balance)}
              </div>
              <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#98989D]">
                <span className="font-mono-num" dir="ltr">{b.iban}</span>
                <span>معلق: <strong className="font-mono-num">{b.pendingReconciliation}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const filtered = bankTransactions.filter((t) => {
    if (mode === 'deposits') return t.type === 'deposit';
    if (mode === 'withdrawals') return t.type === 'withdrawal';
    if (mode === 'reconciliation') return !t.reconciled;
    return true;
  });

  const titles = {
    transactions: 'حركة الحسابات البنكية',
    deposits: 'الإيداعات البنكية',
    withdrawals: 'السحوبات والمدفوعات',
    reconciliation: `المطابقة البنكية (${badges.reconciliation} حركة مفتوحة)`,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={titles[mode]}
        subtitle={
          mode === 'reconciliation'
            ? 'مطابقة كشوف الحسابات البنكية مع إيصالات القبض وسندات الصرف في الدفاتر'
            : 'تتبع دقيق للتدفقات البنكية الواردة والصادرة'
        }
      />

      <AppleSection title={`الحركات (${filtered.length})`} noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="جميع الحركات مطابقة بالكامل"
            description="لا توجد حركات بنكية غير مطابقة حالياً في هذا العرض."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">التاريخ / المرجع</th>
                  <th className="py-3 px-4 font-medium">البنك</th>
                  <th className="py-3 px-4 font-medium">البيان</th>
                  <th className="py-3 px-4 font-medium text-left">المبلغ</th>
                  <th className="py-3 px-5 font-medium text-left">المطابقة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5">
                      <div className="font-mono-num text-xs font-semibold">{txn.date}</div>
                      <div className="font-mono-num text-[11px] text-[#86868B]">{txn.reference}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{txn.bankName}</td>
                    <td className="py-3.5 px-4 text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">{txn.description}</td>
                    <td
                      className={`py-3.5 px-4 text-left font-mono-num font-semibold ${
                        txn.type === 'deposit'
                          ? 'text-[#16A34A] dark:text-[#30D158]'
                          : 'text-[#DC2626] dark:text-[#FF453A]'
                      }`}
                    >
                      {txn.type === 'deposit' ? '+' : '-'}{formatCurrency(txn.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-left">
                      {txn.reconciled ? (
                        <StatusText label={txn.matchedReceipt || 'مطابق'} tone="positive" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => reconcileBankTransaction(txn.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مطابقة الآن</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppleSection>
    </div>
  );
}
