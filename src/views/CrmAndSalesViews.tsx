import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FilePlus2,
  KeyRound,
  MessageSquare,
  Phone,
  Plus,
  Sparkles,
  Star,
  UserPlus,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { CustomerStage, OpportunityStage } from '../types/erp';
import {
  daysBetweenIso,
  formatCompactCurrency,
  formatCurrency,
  hasPermission,
  matchUnitsForCustomer,
} from '../utils/erpLogic';
import { selectCacMetrics } from '../utils/selectors';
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

const STAGE_META: Record<CustomerStage, { label: string; tone: 'neutral' | 'accent' | 'warning' | 'positive' }> = {
  lead: { label: 'محتمل', tone: 'neutral' },
  qualified: { label: 'مؤهل', tone: 'accent' },
  reserved: { label: 'محجوز', tone: 'warning' },
  contracted: { label: 'متعاقد', tone: 'positive' },
};

const STAGE_ORDER: CustomerStage[] = ['lead', 'qualified', 'reserved', 'contracted'];

function InterestStars({ rating = 3 }: { rating?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-[#D97706]" aria-label={`تقييم الاهتمام ${rating} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`w-3 h-3 ${n <= rating ? 'fill-current' : 'opacity-25'}`} />
      ))}
    </span>
  );
}

/**
 * Distinct views for:
 * - mode="leads"   -> Interactive Kanban Pipeline Board (/leads)
 * - mode="clients" -> Contracted Clients Ledger with remaining balances (/clients)
 * - mode="all"     -> Multi-filtered Paginated Customers Directory (/customers)
 */
export function CustomersListView({ mode }: { mode: 'all' | 'leads' | 'clients' }) {
  const {
    customers,
    projects,
    contracts,
    installments,
    navigate,
    role,
    openModalWithContext,
    updateCustomerStage,
    deleteCustomer,
  } = useErp();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | CustomerStage>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [repFilter, setRepFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [draggedCustomerId, setDraggedCustomerId] = useState<string | null>(null);

  const canCreate = hasPermission(role, 'customers', 'create');
  const canEdit = hasPermission(role, 'customers', 'edit');
  const canDelete = hasPermission(role, 'customers', 'delete');

  const uniqueSources = useMemo(() => Array.from(new Set(customers.map((c) => c.source))), [customers]);
  const uniqueReps = useMemo(() => Array.from(new Set(customers.map((c) => c.assignedRep))), [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (mode === 'clients' && c.stage !== 'contracted') return false;
      if (mode === 'all' && stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (projectFilter !== 'all' && c.projectId !== projectFilter) return false;
      if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
      if (repFilter !== 'all' && c.assignedRep !== repFilter) return false;
      if (!q) return true;
      return `${c.id} ${c.name} ${c.phone} ${c.email} ${c.assignedRep} ${c.city}`.toLowerCase().includes(q);
    });
  }, [customers, mode, projectFilter, repFilter, search, sourceFilter, stageFilter]);

  // 1) /leads -> Interactive Kanban Board!
  if (mode === 'leads') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="لوحة العملاء المحتملين (Kanban)"
          subtitle="اسحب بطاقة العميل بين المراحل أو حدّث المرحلة مباشرة — يُسجّل تفاعل تلقائي ونشاط عند كل انتقال"
          actions={
            canCreate ? (
              <PrimaryButton
                icon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_customer')}
              >
                عميل جديد
              </PrimaryButton>
            ) : null
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          <SearchField value={search} onChange={setSearch} placeholder="بحث بالاسم أو الجوال أو المندوب…" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="تصفية حسب المشروع"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المشروعات</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="تصفية حسب المصدر"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المصادر</option>
            {uniqueSources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={repFilter}
            onChange={(e) => setRepFilter(e.target.value)}
            aria-label="تصفية حسب المندوب"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المندوبين</option>
            {uniqueReps.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {STAGE_ORDER.map((stageKey) => {
            const colItems = filtered.filter((c) => c.stage === stageKey);
            const totalBudget = colItems.reduce((s, c) => s + c.budget, 0);
            const meta = STAGE_META[stageKey];

            return (
              <div
                key={stageKey}
                onDragOver={(e) => { if (canEdit) e.preventDefault(); }}
                onDrop={() => {
                  if (canEdit && draggedCustomerId) {
                    updateCustomerStage(draggedCustomerId, stageKey);
                    setDraggedCustomerId(null);
                  }
                }}
                className="rounded-2xl bg-[#FBFBFD] dark:bg-[#141416] border border-black/[0.06] dark:border-white/[0.08] p-3 min-h-[420px] flex flex-col gap-3"
              >
                <div className="px-1 flex items-center justify-between border-b border-black/[0.05] dark:border-white/[0.07] pb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusText label={meta.label} tone={meta.tone} />
                      <span className="font-mono-num text-xs font-semibold text-[#6E6E73]">({colItems.length})</span>
                    </div>
                    <div className="text-[11px] font-mono-num text-[#86868B] mt-0.5">
                      ميزانية: {formatCompactCurrency(totalBudget)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colItems.slice(0, 14).map((c) => {
                    const prj = projects.find((p) => p.id === c.projectId);
                    return (
                      <div
                        key={c.id}
                        draggable={canEdit}
                        onDragStart={() => setDraggedCustomerId(c.id)}
                        className="p-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/40 transition-colors cursor-grab active:cursor-grabbing space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/customers/${c.id}`)}
                            className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] text-right"
                          >
                            {c.name}
                          </button>
                          <InterestStars rating={c.interestRating} />
                        </div>
                        <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                          {prj?.name || c.projectId} · {c.source}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono-num font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {formatCompactCurrency(c.budget)}
                          </span>
                          <span className="text-[#86868B] truncate max-w-[100px]">{c.assignedRep}</span>
                        </div>
                        {canEdit && (
                          <div className="pt-1.5 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between gap-2">
                            <select
                              aria-label={`تغيير مرحلة ${c.name}`}
                              value={c.stage}
                              onChange={(e) => updateCustomerStage(c.id, e.target.value as CustomerStage)}
                              className="text-[11px] bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-lg px-2 py-1 text-[#1D1D1F] dark:text-[#F5F5F7]"
                            >
                              <option value="lead">محتمل</option>
                              <option value="qualified">مؤهل</option>
                              <option value="reserved">محجوز</option>
                              <option value="contracted">متعاقد</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => navigate(`/customers/${c.id}`)}
                              className="text-[11px] font-medium text-[#0071E3] hover:underline"
                            >
                              الملف
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {colItems.length === 0 && (
                    <div className="py-10 text-center text-xs text-[#86868B]">لا يوجد عملاء في هذه المرحلة</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2) /clients -> Distinct Contracted Clients View with Remaining Balance & 3 KPIs
  if (mode === 'clients') {
    const clientRows = filtered.map((c) => {
      const cContracts = contracts.filter((ct) => ct.customerId === c.id && ct.status !== 'cancelled');
      const totalContractValue = cContracts.reduce((s, ct) => s + ct.totalValue, 0);
      const cIns = installments.filter((i) => i.customerId === c.id && i.status !== 'cancelled');
      const remainingBalance = cIns.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
      const overdueCount = cIns.filter((i) => i.status === 'overdue' || (i.status === 'partial' && i.daysOverdue > 0)).length;
      return { customer: c, contractsCount: cContracts.length, totalContractValue, remainingBalance, overdueCount };
    });

    const totalPortfolioValue = clientRows.reduce((s, r) => s + r.totalContractValue, 0);
    const clientsWithOverdue = clientRows.filter((r) => r.overdueCount > 0).length;

    return (
      <div className="space-y-6">
        <PageHeader
          title="العملاء المتعاقدون (الملاك)"
          subtitle="سجل العملاء المرتبطين بعقود بيع سارية مع متابعة إجمالي التعاقد والرصيد المتبقي والأقساط المتأخرة"
        />

        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي العملاء المتعاقدين', value: String(clientRows.length), tone: 'accent' },
            { label: 'إجمالي قيمة العقود', value: formatCompactCurrency(totalPortfolioValue), tone: 'positive' },
            {
              label: 'عملاء لديهم أقساط متأخرة',
              value: String(clientsWithOverdue),
              tone: clientsWithOverdue > 0 ? 'danger' : 'positive',
            },
          ]}
        />

        <SearchField value={search} onChange={setSearch} placeholder="بحث في العملاء المتعاقدين بالاسم أو الجوال…" />

        <AppleSection title={`سجل الملاك المتعاقدين (${clientRows.length})`} noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">العميل</th>
                  <th className="py-3 px-4 font-medium">الجوال</th>
                  <th className="py-3 px-4 font-medium">عدد العقود</th>
                  <th className="py-3 px-4 font-medium text-left">إجمالي العقود</th>
                  <th className="py-3 px-4 font-medium text-left">الرصيد المتبقي</th>
                  <th className="py-3 px-4 font-medium">الالتزام</th>
                  <th className="py-3 px-5 font-medium text-left">ملف 360°</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {clientRows.map(({ customer, contractsCount, totalContractValue, remainingBalance, overdueCount }) => (
                  <tr key={customer.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${customer.id}`)}
                        className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] block"
                      >
                        {customer.name}
                      </button>
                      <span className="text-[11px] font-mono-num text-[#86868B]">{customer.id} · {customer.assignedRep}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs">{customer.phone}</td>
                    <td className="py-3.5 px-4 font-mono-num text-xs">{contractsCount}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-medium">{formatCurrency(totalContractValue)}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-semibold text-[#D97706] dark:text-[#FF9F0A]">
                      {formatCurrency(remainingBalance)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText
                        label={overdueCount > 0 ? `${overdueCount} قسط متأخر` : 'منتظم بالسداد'}
                        tone={overdueCount > 0 ? 'danger' : 'positive'}
                      />
                    </td>
                    <td className="py-3.5 px-5 text-left">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${customer.id}`)}
                        className="text-xs font-medium text-[#0071E3] hover:underline"
                      >
                        فتح الملف
                      </button>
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

  // 3) /customers -> Paginated Multi-filter Directory + 4 KPIs
  const PAGE_SIZE = 25;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="كل العملاء"
        subtitle="قاعدة بيانات العملاء الموحدة مع تصفية متقدمة حسب المرحلة والمصدر والمشروع والمندوب"
        actions={
          canCreate ? (
            <PrimaryButton
              icon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
              onClick={() => openModalWithContext('add_customer')}
            >
              عميل جديد
            </PrimaryButton>
          ) : null
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'إجمالي العملاء', value: String(customers.length), tone: 'accent' },
          { label: 'محتملون ومؤهلون', value: String(customers.filter((c) => c.stage === 'lead' || c.stage === 'qualified').length) },
          { label: 'حاجزون نشطون', value: String(customers.filter((c) => c.stage === 'reserved').length), tone: 'warning' },
          { label: 'عملاء متعاقدون', value: String(customers.filter((c) => c.stage === 'contracted').length), tone: 'positive' },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchField value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="بحث بالاسم، الجوال، أو cus-XXXX…" />
          <select
            value={projectFilter}
            onChange={(e) => { setProjectFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المشروعات</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المصادر</option>
            {uniqueSources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={repFilter}
            onChange={(e) => { setRepFilter(e.target.value); setPage(1); }}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] text-xs"
          >
            <option value="all">كل المندوبين</option>
            {uniqueReps.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <SegmentedControl
          ariaLabel="تصفية مرحلة العميل"
          value={stageFilter}
          onChange={(v) => { setStageFilter(v); setPage(1); }}
          options={[
            { value: 'all', label: 'الكل', count: customers.length },
            { value: 'lead', label: 'محتمل', count: customers.filter((c) => c.stage === 'lead').length },
            { value: 'qualified', label: 'مؤهل', count: customers.filter((c) => c.stage === 'qualified').length },
            { value: 'reserved', label: 'محجوز', count: customers.filter((c) => c.stage === 'reserved').length },
            { value: 'contracted', label: 'متعاقد', count: customers.filter((c) => c.stage === 'contracted').length },
          ]}
        />
      </div>

      <AppleSection
        title={`سجل العملاء (${filtered.length})`}
        subtitle={`صفحة ${safePage} من ${totalPages}`}
        noPadding
      >
        {pageItems.length === 0 ? (
          <EmptyState title="لا توجد نتائج مطابقة" description="عدّل معايير البحث أو الفلتر لعرض العملاء." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">العميل</th>
                  <th className="py-3 px-4 font-medium">الجوال</th>
                  <th className="py-3 px-4 font-medium">المرحلة</th>
                  <th className="py-3 px-4 font-medium">الاهتمام</th>
                  <th className="py-3 px-4 font-medium">المشروع</th>
                  <th className="py-3 px-4 font-medium">المصدر</th>
                  <th className="py-3 px-4 font-medium">المندوب</th>
                  <th className="py-3 px-4 font-medium text-left">الميزانية</th>
                  <th className="py-3 px-5 font-medium text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {pageItems.map((c) => {
                  const st = STAGE_META[c.stage];
                  const prj = projects.find((p) => p.id === c.projectId);
                  return (
                    <tr key={c.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <td className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${c.id}`)}
                          className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] block text-right"
                        >
                          {c.name}
                        </button>
                        <span className="text-[11px] font-mono-num text-[#86868B]">{c.id}</span>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-xs">{c.phone}</td>
                      <td className="py-3 px-4"><StatusText label={st.label} tone={st.tone} /></td>
                      <td className="py-3 px-4"><InterestStars rating={c.interestRating} /></td>
                      <td className="py-3 px-4 text-xs">{prj?.name || c.projectId}</td>
                      <td className="py-3 px-4 text-xs text-[#6E6E73]">{c.source}</td>
                      <td className="py-3 px-4 text-xs">{c.assignedRep}</td>
                      <td className="py-3 px-4 text-left font-mono-num text-xs font-semibold">
                        {formatCompactCurrency(c.budget)}
                      </td>
                      <td className="py-3 px-5 text-left space-x-2 space-x-reverse whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${c.id}`)}
                          className="text-xs font-medium text-[#0071E3] hover:underline"
                        >
                          ملف 360°
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteCustomer(c.id)}
                            className="text-xs text-[#DC2626] hover:underline"
                          >
                            حذف
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between text-xs">
            <span className="text-[#6E6E73]">
              عرض {(safePage - 1) * PAGE_SIZE + 1} – {Math.min(safePage * PAGE_SIZE, filtered.length)} من {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <SecondaryButton onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>
                السابق
              </SecondaryButton>
              <SecondaryButton onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>
                التالي
              </SecondaryButton>
            </div>
          </div>
        )}
      </AppleSection>
    </div>
  );
}

/**
 * Tabbed 360° Customer Profile (/customers/:id)
 */
export function CustomerDetailView({ customerId }: { customerId: string }) {
  const {
    customers,
    projects,
    units,
    followups,
    interactions,
    reservations,
    contracts,
    installments,
    receipts,
    activities,
    role,
    navigate,
    openModalWithContext,
    updateCustomerStage,
  } = useErp();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'followups' | 'interactions' | 'reservations' | 'contracts' | 'installments' | 'receipts' | 'activity'
  >('overview');

  const customer = customers.find((c) => c.id === customerId) || customers[0];
  const project = projects.find((p) => p.id === customer.projectId);
  const custFollowups = followups.filter((f) => f.customerId === customer.id);
  const custInteractions = interactions.filter((i) => i.customerId === customer.id);
  const custReservations = reservations.filter((r) => r.customerId === customer.id);
  const custContracts = contracts.filter((c) => c.customerId === customer.id);
  const custInstallments = installments.filter((i) => i.customerId === customer.id && i.status !== 'cancelled');
  const custReceipts = receipts.filter((r) => r.customerId === customer.id);
  const custUnits = units.filter((u) => u.customerId === customer.id);
  const custActivities = activities.filter((a) => a.entityRef === customer.id || a.action.includes(customer.name));

  const overdueList = custInstallments.filter((i) => i.status === 'overdue' || (i.status === 'partial' && i.daysOverdue > 0));
  const overdueAmount = overdueList.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
  const nextInstallment = custInstallments
    .filter((i) => i.status !== 'paid')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const totalContracted = custContracts.filter((c) => c.status !== 'cancelled').reduce((s, c) => s + c.totalValue, 0);
  const totalPaid = custReceipts.filter((r) => r.status === 'posted').reduce((s, r) => s + r.amount, 0);
  const remaining = custInstallments.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);

  const waPhone = customer.phone.replace(/^0/, '966').replace(/\D/g, '');
  const canEdit = hasPermission(role, 'customers', 'edit');
  const canCollect = hasPermission(role, 'collections', 'create');
  const canContract = hasPermission(role, 'contracts', 'create');

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/customers')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
      >
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>العودة إلى سجل العملاء</span>
      </button>

      {/* Overdue alert banner */}
      {overdueList.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#DC2626] dark:text-[#FF453A] font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              يوجد على هذا العميل {overdueList.length} أقساط متأخرة بإجمالي {formatCurrency(overdueAmount)}
            </span>
          </div>
          {canCollect && (
            <PrimaryButton onClick={() => openModalWithContext('record_collection', { customerId: customer.id })}>
              تسجيل تحصيل فوري
            </PrimaryButton>
          )}
        </div>
      )}

      <PageHeader
        title={customer.name}
        subtitle={`${customer.id} · ${customer.phone} · ${project?.name || customer.projectId} · المندوب: ${customer.assignedRep}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`tel:${customer.phone}`}
              className="h-9 px-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] text-xs font-medium flex items-center gap-1.5 hover:border-[#0071E3]"
            >
              <Phone className="w-3.5 h-3.5" /> اتصال
            </a>
            <a
              href={`https://wa.me/${waPhone}`}
              target="_blank"
              rel="noreferrer"
              className="h-9 px-3 rounded-xl bg-[#16A34A]/10 text-[#16A34A] dark:text-[#30D158] text-xs font-medium flex items-center gap-1.5 hover:bg-[#16A34A]/20"
            >
              <MessageSquare className="w-3.5 h-3.5" /> واتساب
            </a>
            {canEdit && (
              <>
                <SecondaryButton onClick={() => openModalWithContext('add_interaction', { customerId: customer.id })}>
                  تسجيل تفاعل
                </SecondaryButton>
                <SecondaryButton onClick={() => openModalWithContext('add_followup', { customerId: customer.id })}>
                  جدولة متابعة
                </SecondaryButton>
              </>
            )}
            {canContract && (
              <PrimaryButton onClick={() => openModalWithContext('add_contract', { customerId: customer.id })}>
                إنشاء عقد
              </PrimaryButton>
            )}
          </div>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'المرحلة الحالية', value: STAGE_META[customer.stage].label, sublabel: `المصدر: ${customer.source}`, tone: STAGE_META[customer.stage].tone },
          { label: 'الميزانية / التعاقد', value: formatCompactCurrency(totalContracted || customer.budget), sublabel: `${custContracts.length} عقد · ${custUnits.length} وحدة`, tone: 'accent' },
          { label: 'إجمالي المدفوع', value: formatCompactCurrency(totalPaid), sublabel: `${custReceipts.length} إيصال قبض`, tone: 'positive' },
          { label: 'الرصيد المتبقي', value: formatCompactCurrency(remaining), sublabel: nextInstallment ? `القسط القادم: ${nextInstallment.dueDate}` : 'لا توجد أقساط قائمة', tone: remaining > 0 ? 'warning' : 'neutral' },
        ]}
      />

      {/* 360° Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
        {(
          [
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'followups', label: `المتابعات (${custFollowups.length})` },
            { id: 'interactions', label: `المعاملات (${custInteractions.length})` },
            { id: 'reservations', label: `الحجوزات (${custReservations.length})` },
            { id: 'contracts', label: `العقود والوحدات (${custContracts.length})` },
            { id: 'installments', label: `الأقساط (${custInstallments.length})` },
            { id: 'receipts', label: `المدفوعات (${custReceipts.length})` },
            { id: 'activity', label: `النشاط (${custActivities.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[#0071E3] text-white'
                : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white border border-black/[0.06] dark:border-white/[0.08]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <AppleSection className="lg:col-span-7" title="البيانات الأساسية والتحكم بالمرحلة">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
                <span className="text-[#6E6E73]">البريد الإلكتروني</span>
                <span className="font-mono-num">{customer.email || '—'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
                <span className="text-[#6E6E73]">المدينة والمشروع</span>
                <span>{customer.city} — {project?.name || customer.projectId}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
                <span className="text-[#6E6E73]">درجة الاهتمام</span>
                <InterestStars rating={customer.interestRating} />
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-[#6E6E73]">تحديث المرحلة</span>
                {canEdit ? (
                  <select
                    value={customer.stage}
                    onChange={(e) => updateCustomerStage(customer.id, e.target.value as CustomerStage)}
                    className="h-9 px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-xs font-medium"
                  >
                    <option value="lead">محتمل</option>
                    <option value="qualified">مؤهل</option>
                    <option value="reserved">محجوز</option>
                    <option value="contracted">متعاقد</option>
                  </select>
                ) : (
                  <StatusText label={STAGE_META[customer.stage].label} tone={STAGE_META[customer.stage].tone} />
                )}
              </div>
              {customer.notes && (
                <div className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {customer.notes}
                </div>
              )}
            </div>
          </AppleSection>

          <AppleSection className="lg:col-span-5" title="بطاقة القسط القادم">
            {nextInstallment ? (
              <div className="space-y-3">
                <div className="text-xs text-[#6E6E73]">{nextInstallment.label} ({nextInstallment.contractNumber})</div>
                <div className="text-2xl font-semibold font-mono-num text-[#0071E3] dark:text-[#0A84FF]">
                  {formatCurrency(nextInstallment.amount - nextInstallment.paidAmount)}
                </div>
                <div className="text-xs text-[#6E6E73]">
                  تاريخ الاستحقاق: <span className="font-mono-num font-semibold">{nextInstallment.dueDate}</span>
                </div>
                {canCollect && (
                  <PrimaryButton
                    onClick={() => openModalWithContext('record_collection', { customerId: customer.id, unitId: nextInstallment.unitId })}
                  >
                    تحصيل هذا القسط
                  </PrimaryButton>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#86868B]">لا توجد أقساط مستحقة حالياً على هذا العميل.</p>
            )}
          </AppleSection>
        </div>
      )}

      {activeTab === 'followups' && (
        <AppleSection title="سجل المتابعات" noPadding>
          {custFollowups.length === 0 ? (
            <EmptyState title="لا توجد متابعات مسجلة" description="يمكنك جدولة متابعة جديدة من الأزرار العلوية." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custFollowups.map((f) => (
                <div key={f.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold">{f.type} · {f.dueDate}</div>
                    <div className="text-[#6E6E73] mt-0.5">{f.note}</div>
                  </div>
                  <StatusText label={f.status} tone={f.status === 'مكتمل' ? 'positive' : f.status === 'متأخر' ? 'danger' : 'accent'} />
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'interactions' && (
        <AppleSection title="سجل التفاعلات والمعاملات" noPadding>
          {custInteractions.length === 0 ? (
            <EmptyState title="لا توجد تفاعلات مسجلة" description="سجّل أول مكالمة أو معاينة ميدانية مع العميل." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custInteractions.map((it) => (
                <div key={it.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold flex items-center gap-2">
                      <span>{it.channel}</span>
                      {it.isAuto && <span className="text-[10px] text-[#0071E3] font-medium">· تلقائي</span>}
                    </div>
                    <div className="text-[#6E6E73] mt-0.5">{it.summary}</div>
                  </div>
                  <div className="text-left font-mono-num text-[#86868B]">{it.date}</div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'reservations' && (
        <AppleSection title="الحجوزات" noPadding>
          {custReservations.length === 0 ? (
            <EmptyState title="لا توجد حجوزات" description="لم يُسجَّل حجز لهذا العميل بعد." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custReservations.map((r) => (
                <div key={r.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono-num font-semibold">{r.id} · وحدة {r.unitId}</div>
                    <div className="text-[#6E6E73]">التاريخ: {r.date} · ينتهي: {r.expiryDate}</div>
                  </div>
                  <div className="font-mono-num font-semibold">{formatCurrency(r.depositAmount)}</div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'contracts' && (
        <AppleSection title="العقود والوحدات المرتبطة" noPadding>
          {custContracts.length === 0 ? (
            <EmptyState title="لا توجد عقود بعد" description="يمكنك إنشاء عقد مباشر من زر «إنشاء عقد»." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custContracts.map((ct) => (
                <div key={ct.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono-num font-semibold">{ct.contractNumber} · وحدة {ct.unitId}</div>
                    <div className="text-[#6E6E73]">توقيع {ct.signedDate} · {ct.rep}</div>
                  </div>
                  <div className="text-left font-mono-num">
                    <div className="font-semibold">{formatCurrency(ct.totalValue)}</div>
                    <div className="text-[#16A34A]">مدفوع: {formatCurrency(ct.paidAmount)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'installments' && (
        <AppleSection title="جدول الأقساط" noPadding>
          {custInstallments.length === 0 ? (
            <EmptyState title="لا توجد أقساط" description="يتم توليد جدول الأقساط تلقائياً عند إصدار العقد." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-black/[0.05] text-[#86868B]">
                    <th className="py-2.5 px-5">القسط</th>
                    <th className="py-2.5 px-4">الاستحقاق</th>
                    <th className="py-2.5 px-4 text-left">القيمة</th>
                    <th className="py-2.5 px-4 text-left">المدفوع</th>
                    <th className="py-2.5 px-5">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {custInstallments.map((ins) => (
                    <tr key={ins.id}>
                      <td className="py-3 px-5 font-medium">{ins.label}</td>
                      <td className="py-3 px-4 font-mono-num">{ins.dueDate}</td>
                      <td className="py-3 px-4 text-left font-mono-num">{formatCurrency(ins.amount)}</td>
                      <td className="py-3 px-4 text-left font-mono-num text-[#16A34A]">{formatCurrency(ins.paidAmount)}</td>
                      <td className="py-3 px-5">
                        <StatusText
                          label={ins.status === 'paid' ? 'مسدد' : ins.status === 'overdue' ? `متأخر ${ins.daysOverdue} يوم` : ins.status === 'partial' ? 'جزئي' : ins.status === 'due_today' ? 'اليوم' : 'قادم'}
                          tone={ins.status === 'paid' ? 'positive' : ins.status === 'overdue' ? 'danger' : ins.status === 'partial' || ins.status === 'due_today' ? 'warning' : 'neutral'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'receipts' && (
        <AppleSection title="إيصالات القبض والمدفوعات" noPadding>
          {custReceipts.length === 0 ? (
            <EmptyState title="لا توجد مدفوعات مسجلة" description="ستظهر كافة سندات القبض المرتبطة بالعميل هنا." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custReceipts.map((r) => (
                <div key={r.id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div>
                    <button
                      type="button"
                      onClick={() => navigate(`/receipts/${r.id}`)}
                      className="font-mono-num font-semibold text-[#0071E3] hover:underline"
                    >
                      {r.receiptNumber}
                    </button>
                    <div className="text-[#6E6E73]">{r.date} · {r.method} · {r.bankAccount}</div>
                  </div>
                  <div className="font-mono-num font-semibold text-[#16A34A]">{formatCurrency(r.amount)}</div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}

      {activeTab === 'activity' && (
        <AppleSection title="سجل نشاط العميل" noPadding>
          {custActivities.length === 0 ? (
            <EmptyState title="لا توجد حركات مسجلة بعد" description="تُوثّق جميع التغييرات والدفعات هنا تلقائياً." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custActivities.map((a) => (
                <div key={a.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium">{a.action}</div>
                    <div className="text-[#86868B]">{a.actor} · {a.role}</div>
                  </div>
                  <div className="font-mono-num text-[#86868B]">{a.timestamp}</div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}
    </div>
  );
}

export function FollowupsView() {
  const { followups, customers, todayIso, role, completeFollowup, navigate, openModalWithContext } = useErp();
  const [tab, setTab] = useState<'today' | 'overdue' | 'week' | 'all'>('all');
  const canCreate = !role || role !== 'auditor';

  const filtered = useMemo(() => {
    return followups.filter((f) => {
      if (tab === 'today') return f.dueDate === todayIso && f.status !== 'مكتمل';
      if (tab === 'overdue') return (f.dueDate < todayIso || f.status === 'متأخر') && f.status !== 'مكتمل';
      if (tab === 'week') {
        const diff = daysBetweenIso(todayIso, f.dueDate);
        return diff >= 0 && diff <= 7 && f.status !== 'مكتمل';
      }
      return true;
    });
  }, [followups, tab, todayIso]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="المتابعات والمهام البيعية"
        subtitle="إدارة المكالمات والمعاينات الميدانية المستحقة اليوم والمتأخرة مع اختصارات الاتصال والواتساب"
        actions={
          canCreate ? (
            <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => openModalWithContext('add_followup')}>
              متابعة جديدة
            </PrimaryButton>
          ) : null
        }
      />

      <SegmentedControl
        ariaLabel="تصفية المتابعات"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'all', label: 'الكل', count: followups.length },
          { value: 'today', label: 'اليوم', count: followups.filter((f) => f.dueDate === todayIso && f.status !== 'مكتمل').length },
          { value: 'overdue', label: 'متأخرة', count: followups.filter((f) => (f.dueDate < todayIso || f.status === 'متأخر') && f.status !== 'مكتمل').length },
          { value: 'week', label: 'هذا الأسبوع', count: followups.filter((f) => { const d = daysBetweenIso(todayIso, f.dueDate); return d >= 0 && d <= 7 && f.status !== 'مكتمل'; }).length },
        ]}
      />

      <AppleSection title={`جدول المتابعات (${filtered.length})`} noPadding>
        {filtered.length === 0 ? (
          <EmptyState title="لا توجد متابعات في هذا التبويب" description="جميع المهام في هذا النطاق مكتملة أو مجدولة لمواعيد أخرى." />
        ) : (
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {filtered.map((f) => {
              const cust = customers.find((c) => c.id === f.customerId);
              const waPhone = cust?.phone ? cust.phone.replace(/^0/, '966').replace(/\D/g, '') : '';
              return (
                <div key={f.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${f.customerId}`)}
                        className="text-sm font-semibold hover:text-[#0071E3]"
                      >
                        {f.customerName}
                      </button>
                      <span className="text-xs text-[#6E6E73]">· {f.type}</span>
                      {f.priority && (
                        <StatusText
                          label={f.priority}
                          tone={f.priority === 'عاجل' ? 'danger' : f.priority === 'مرتفع' ? 'warning' : 'neutral'}
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">{f.note}</p>
                    <div className="text-[11px] font-mono-num text-[#86868B]">
                      الاستحقاق: {f.dueDate} · المندوب: {f.rep}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {cust?.phone && (
                      <>
                        <a href={`tel:${cust.phone}`} className="p-2 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]" aria-label="اتصال">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-[#16A34A]/10 text-[#16A34A]" aria-label="واتساب">
                          <MessageSquare className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}
                    {f.status !== 'مكتمل' && canCreate ? (
                      <SecondaryButton onClick={() => completeFollowup(f.id)}>
                        <CheckCircle2 className="w-3.5 h-3.5 inline ml-1" /> إغلاق
                      </SecondaryButton>
                    ) : (
                      <StatusText label={f.status} tone="positive" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AppleSection>
    </div>
  );
}

export function InteractionsView() {
  const { interactions, role, navigate, openModalWithContext } = useErp();
  const [channelFilter, setChannelFilter] = useState('all');
  const filtered = channelFilter === 'all' ? interactions : interactions.filter((i) => i.channel === channelFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="سجل المعاملات والتفاعلات"
        subtitle="توثيق جميع المكالمات والمعاينات الميدانية والتحديثات التلقائية من النظام"
        actions={
          role !== 'auditor' ? (
            <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => openModalWithContext('add_interaction')}>
              تسجيل تفاعل
            </PrimaryButton>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        {['all', 'مكالمة', 'معاينة ميدانية', 'واتساب', 'لقاء مباشر', 'النظام'].map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChannelFilter(ch)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium ${
              channelFilter === ch
                ? 'bg-[#0071E3] text-white'
                : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.1] text-[#6E6E73]'
            }`}
          >
            {ch === 'all' ? 'الكل' : ch}
          </button>
        ))}
      </div>

      <AppleSection title={`التفاعلات (${filtered.length})`} noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {filtered.map((it) => (
            <div key={it.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/customers/${it.customerId}`)}
                    className="font-semibold text-sm hover:text-[#0071E3]"
                  >
                    {it.customerName}
                  </button>
                  <span className="text-[#6E6E73]">· {it.channel}</span>
                  {it.isAuto && <span className="text-[11px] font-medium text-[#0071E3]">· تلقائي</span>}
                </div>
                <p className="text-[#6E6E73] dark:text-[#98989D] mt-0.5">{it.summary}</p>
              </div>
              <div className="text-left shrink-0">
                <StatusText
                  label={it.outcome}
                  tone={it.outcome === 'إيجابي' ? 'positive' : it.outcome === 'قيد المتابعة' ? 'warning' : 'neutral'}
                />
                <div className="font-mono-num text-[11px] text-[#86868B] mt-0.5">{it.date} · {it.rep}</div>
              </div>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function MatchingView() {
  const { customers, units, projects, role, navigate, openModalWithContext } = useErp();
  const pipelineCustomers = useMemo(() => customers.filter((c) => c.stage !== 'contracted'), [customers]);
  const [selectedCustomerId, setSelectedCustomerId] = useState(pipelineCustomers[0]?.id || customers[0]?.id || 'cus-0225');
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0];

  const overviewRows = useMemo(
    () =>
      pipelineCustomers.map((c) => {
        const matches = matchUnitsForCustomer(c, units);
        return { customer: c, best: matches[0], count: matches.length };
      }),
    [pipelineCustomers, units]
  );

  const selectedMatches = useMemo(
    () => (selectedCustomer ? matchUnitsForCustomer(selectedCustomer, units) : []),
    [selectedCustomer, units]
  );

  const canReserve = hasPermission(role, 'reservations', 'create');

  return (
    <div className="space-y-6">
      <PageHeader
        title="مطابقة العملاء بالوحدات المتاحة"
        subtitle="خوارزمية ترشيح ذكية تقارن الميزانية (+10% سقف أعلى) والمشروع المطلوب لجميع عملاء القمع البيعي"
      />

      {/* Pipeline Overview Table */}
      <AppleSection title={`نظرة عامة على مطابقات القمع البيعي (${overviewRows.length} عميل)`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[#86868B]">
                <th className="py-2.5 px-5">العميل</th>
                <th className="py-2.5 px-4">المرحلة</th>
                <th className="py-2.5 px-4 text-left">الميزانية</th>
                <th className="py-2.5 px-4">أفضل وحدة مرشحة</th>
                <th className="py-2.5 px-4">عدد المطابقات</th>
                <th className="py-2.5 px-5">قوة التطابق</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {overviewRows.slice(0, 12).map(({ customer, best, count }) => (
                <tr
                  key={customer.id}
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className={`cursor-pointer transition-colors ${
                    selectedCustomer?.id === customer.id
                      ? 'bg-[#0071E3]/[0.06]'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="py-3 px-5 font-semibold">{customer.name}</td>
                  <td className="py-3 px-4"><StatusText label={STAGE_META[customer.stage].label} tone={STAGE_META[customer.stage].tone} /></td>
                  <td className="py-3 px-4 text-left font-mono-num">{formatCompactCurrency(customer.budget)}</td>
                  <td className="py-3 px-4 font-mono-num">{best ? `${best.unit.code} (${formatCompactCurrency(best.unit.price)})` : 'لا يوجد تطابق'}</td>
                  <td className="py-3 px-4 font-mono-num">{count}</td>
                  <td className="py-3 px-5">
                    {best ? (
                      <StatusText label={`${best.strengthLabel} (${best.score}%)`} tone={best.score >= 85 ? 'positive' : 'accent'} />
                    ) : (
                      <span className="text-[#86868B]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppleSection>

      {/* Drill-down for selected customer */}
      {selectedCustomer && (
        <AppleSection
          title={`الترشيحات التفصيلية للعميل: ${selectedCustomer.name}`}
          subtitle={`الميزانية: ${formatCurrency(selectedCustomer.budget)} · المشروع المفضل: ${projects.find((p) => p.id === selectedCustomer.projectId)?.name || selectedCustomer.projectId}`}
        >
          {selectedMatches.length === 0 ? (
            <EmptyState title="لا توجد وحدات متاحة ضمن الميزانية" description="كل الوحدات المتاحة تتجاوز سقف ميزانية العميل (+10%)." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedMatches.slice(0, 6).map((m) => (
                <div
                  key={m.unit.id}
                  className="p-4 rounded-2xl border border-black/[0.07] dark:border-white/[0.1] bg-[#FBFBFD] dark:bg-[#141416] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => navigate(`/units/${m.unit.id}`)}
                        className="font-mono-num font-semibold text-sm hover:text-[#0071E3]"
                      >
                        {m.unit.code} — {m.unit.type}
                      </button>
                      <span className="inline-flex items-center gap-1 text-xs font-mono-num font-semibold text-[#16A34A]">
                        <Sparkles className="w-3.5 h-3.5" /> {m.score}%
                      </span>
                    </div>
                    <div className="text-xs text-[#6E6E73] mt-1">{m.unit.projectName} · {m.unit.areaSqm} م²</div>
                    <div className="font-mono-num font-semibold text-base mt-2">{formatCurrency(m.unit.price)}</div>
                    <div className="mt-2 text-[11px] text-[#6E6E73]">{m.reasons.join(' · ')}</div>
                  </div>
                  {canReserve && (
                    <PrimaryButton
                      onClick={() => openModalWithContext('add_reservation', { customerId: selectedCustomer.id, unitId: m.unit.id })}
                    >
                      حجز هذه الوحدة للعميل
                    </PrimaryButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      )}
    </div>
  );
}

/**
 * 100% Live CAC derived from GL Account 5201 (Marketing Spend) + actual customers & contracts
 */
export function AcquisitionCostView() {
  const { journals, customers, contracts } = useErp();
  const cacData = useMemo(() => selectCacMetrics(journals, customers, contracts), [contracts, customers, journals]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="تكلفة اكتساب العميل (CAC)"
        subtitle="محسوبة لحظياً من مصروفات التسويق المرحّلة في حساب 5201 مقسومة على العملاء والعقود الفعلية"
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'إجمالي إنفاق التسويق (5201)', value: formatCurrency(cacData.marketingSpend), tone: 'accent' },
          { label: 'تكلفة العميل المحتمل (CPL)', value: formatCurrency(cacData.cpl), sublabel: `من ${cacData.totalLeads} عميل مسجل` },
          { label: 'تكلفة اكتساب المتعاقد (CAC)', value: formatCurrency(cacData.cac), sublabel: `${cacData.totalContracted} عميل متعاقد`, tone: 'warning' },
          { label: 'عائد القيمة إلى التكلفة (LTV:CAC)', value: `${cacData.ltvToCac}x`, sublabel: `متوسط العقد ${formatCompactCurrency(cacData.avgContractValue)}`, tone: 'positive' },
        ]}
      />

      <AppleSection title="تفصيل قنوات الاستقطاب من البيانات الفعلية" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">قناة الاستقطاب</th>
                <th className="py-3 px-4 font-medium">العملاء</th>
                <th className="py-3 px-4 font-medium">العقود المغلقة</th>
                <th className="py-3 px-4 font-medium">نسبة التحويل</th>
                <th className="py-3 px-4 font-medium text-left">نصيب الإنفاق</th>
                <th className="py-3 px-4 font-medium text-left">CAC للقناة</th>
                <th className="py-3 px-5 font-medium text-left">إيراد القناة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {cacData.channels.map((ch) => (
                <tr key={ch.channel} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5 font-semibold">{ch.channel}</td>
                  <td className="py-3.5 px-4 font-mono-num">{ch.leads}</td>
                  <td className="py-3.5 px-4 font-mono-num">{ch.deals}</td>
                  <td className="py-3.5 px-4 font-mono-num text-[#0071E3]">{ch.conversionPct}%</td>
                  <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(ch.spend)}</td>
                  <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{ch.cac > 0 ? formatCurrency(ch.cac) : '—'}</td>
                  <td className="py-3.5 px-5 text-left font-mono-num font-semibold text-[#16A34A]">{formatCompactCurrency(ch.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppleSection>
    </div>
  );
}

export function OpportunitiesView() {
  const { opportunities, projects, todayIso, role, advanceOpportunityStage, navigate } = useErp();
  const canEdit = hasPermission(role, 'leads', 'edit');
  const stages: OpportunityStage[] = ['جديد', 'تأهيل', 'معاينة', 'عرض سعر', 'تفاوض', 'مغلق - ربح'];

  const weightedTotal = opportunities.reduce((s, o) => s + (o.value * o.probability) / 100, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="فرص البيع والقمع التوقعي"
        subtitle="تتبع الصفقات الجارية مع عمر الفرصة بالأيام واحتمالية الإغلاق والقيمة المرجّحة"
      />

      <MetricStrip
        columns={3}
        items={[
          { label: 'عدد الفرص المفتوحة', value: String(opportunities.length), tone: 'accent' },
          { label: 'إجمالي قيمة الفرص', value: formatCompactCurrency(opportunities.reduce((s, o) => s + o.value, 0)) },
          { label: 'القيمة المرجّحة (Weighted)', value: formatCompactCurrency(weightedTotal), tone: 'positive' },
        ]}
      />

      <AppleSection title="جدول الفرص البيعية" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">الفرصة / العميل</th>
                <th className="py-3 px-3 font-medium">المشروع والمصدر</th>
                <th className="py-3 px-3 font-medium">الاهتمام</th>
                <th className="py-3 px-3 font-medium">العمر</th>
                <th className="py-3 px-3 font-medium text-left">القيمة</th>
                <th className="py-3 px-3 font-medium">الاحتمال</th>
                <th className="py-3 px-5 font-medium">المرحلة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {opportunities.map((opp) => {
                const prj = projects.find((p) => p.id === opp.projectId);
                const ageDays = Math.max(1, daysBetweenIso(opp.createdAt || todayIso, todayIso));
                return (
                  <tr key={opp.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-5">
                      <div className="font-semibold text-xs">{opp.title}</div>
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${opp.customerId}`)}
                        className="text-[11px] text-[#0071E3] hover:underline"
                      >
                        {opp.customerName} · {opp.rep}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6E6E73]">
                      <div>{prj?.name || '—'}</div>
                      <div className="text-[11px] text-[#86868B]">{opp.source || 'مباشر'}</div>
                    </td>
                    <td className="py-3 px-3"><InterestStars rating={opp.interestRating} /></td>
                    <td className="py-3 px-3 font-mono-num text-xs">{ageDays} يوم</td>
                    <td className="py-3 px-3 text-left font-mono-num text-xs font-semibold">{formatCurrency(opp.value)}</td>
                    <td className="py-3 px-3 font-mono-num text-xs">{opp.probability}%</td>
                    <td className="py-3 px-5">
                      {canEdit ? (
                        <select
                          value={opp.stage}
                          onChange={(e) => advanceOpportunityStage(opp.id, e.target.value as OpportunityStage)}
                          className="h-8 px-2 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] text-xs"
                        >
                          {stages.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      ) : (
                        <StatusText label={opp.stage} tone="accent" />
                      )}
                    </td>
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

export function ReservationsView() {
  const {
    reservations,
    todayIso,
    role,
    openModalWithContext,
    extendReservation,
    cancelReservation,
    convertReservationToContract,
    navigate,
  } = useErp();

  const canCreate = hasPermission(role, 'reservations', 'create');
  const canEdit = hasPermission(role, 'reservations', 'edit');
  const canContract = hasPermission(role, 'contracts', 'create');

  const activeList = reservations.filter((r) => r.status === 'active' || r.status === 'confirmed' || r.status === 'pending');
  const convertedList = reservations.filter((r) => r.status === 'converted');
  const expiredOrCancelled = reservations.filter((r) => r.status === 'expired' || r.status === 'cancelled');
  const totalDeposits = activeList.reduce((s, r) => s + r.depositAmount, 0);

  const statusMeta = (status: string) => {
    if (status === 'active' || status === 'confirmed' || status === 'pending') return { label: 'نشط', tone: 'warning' as const };
    if (status === 'converted') return { label: 'محوّل لعقد', tone: 'positive' as const };
    if (status === 'expired') return { label: 'منتهي', tone: 'danger' as const };
    return { label: 'ملغي', tone: 'neutral' as const };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="إدارة الحجوزات والعرابين"
        subtitle="ينتهي الحجز تلقائياً عند تجاوز تاريخ الصلاحية وتُعاد الوحدة للمخزون المتاح"
        actions={
          canCreate ? (
            <PrimaryButton icon={<KeyRound className="w-4 h-4" />} onClick={() => openModalWithContext('add_reservation')}>
              حجز وحدة جديد
            </PrimaryButton>
          ) : null
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'حجوزات نشطة', value: String(activeList.length), tone: 'warning' },
          { label: 'إجمالي عرابين نشطة (2112)', value: formatCurrency(totalDeposits), tone: 'accent' },
          { label: 'محوّلة إلى عقود', value: String(convertedList.length), tone: 'positive' },
          { label: 'منتهية / ملغاة', value: String(expiredOrCancelled.length), tone: 'neutral' },
        ]}
      />

      <AppleSection title={`سجل الحجوزات (${reservations.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">الحجز / العميل</th>
                <th className="py-3 px-4 font-medium">الوحدة</th>
                <th className="py-3 px-4 text-left font-medium">العربون</th>
                <th className="py-3 px-4 font-medium">الصلاحية</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-5 text-left font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {reservations.map((r) => {
                const st = statusMeta(r.status);
                const isActive = r.status === 'active' || r.status === 'confirmed' || r.status === 'pending';
                const remDays = daysBetweenIso(todayIso, r.expiryDate);
                return (
                  <tr key={r.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${r.customerId}`)}
                        className="font-semibold text-xs hover:text-[#0071E3] block"
                      >
                        {r.customerName}
                      </button>
                      <span className="font-mono-num text-[11px] text-[#86868B]">{r.id} · {r.paymentMethod || 'تحويل بنكي'}</span>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs">
                      <button type="button" onClick={() => navigate(`/units/${r.unitId}`)} className="text-[#0071E3] hover:underline">
                        {r.unitId}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-left font-mono-num text-xs font-semibold">{formatCurrency(r.depositAmount)}</td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-mono-num">{r.expiryDate}</div>
                      {isActive && (
                        <div className={`text-[11px] ${remDays <= 2 ? 'text-[#DC2626]' : 'text-[#86868B]'}`}>
                          {remDays >= 0 ? `ينتهي بعد ${remDays} يوم` : 'منتهي'}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4"><StatusText label={st.label} tone={st.tone} /></td>
                    <td className="py-3 px-5 text-left whitespace-nowrap space-x-2 space-x-reverse">
                      {isActive && canContract && (
                        <button
                          type="button"
                          onClick={() => convertReservationToContract(r.id)}
                          className="text-xs font-medium text-[#16A34A] hover:underline"
                        >
                          تحويل لعقد
                        </button>
                      )}
                      {isActive && canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => extendReservation(r.id, 5)}
                            className="text-xs text-[#0071E3] hover:underline"
                          >
                            تمديد
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelReservation(r.id)}
                            className="text-xs text-[#DC2626] hover:underline"
                          >
                            إلغاء
                          </button>
                        </>
                      )}
                    </td>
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

export function ContractsAndSalesView({ mode }: { mode: 'contracts' | 'sales' }) {
  const { contracts, projects, role, openModalWithContext, cancelContract, navigate } = useErp();
  const canCreate = hasPermission(role, 'contracts', 'create');
  const canEdit = hasPermission(role, 'contracts', 'edit');

  const activeContracts = contracts.filter((c) => c.status !== 'cancelled');
  const totalSales = activeContracts.reduce((s, c) => s + c.totalValue, 0);
  const totalPaid = activeContracts.reduce((s, c) => s + c.paidAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'contracts' ? 'العقود العقارية' : 'سجل المبيعات المعتمد'}
        subtitle="إصدار عقود البيع وتوليد جداول الأقساط وترحيل قيود الإيراد والتكلفة آلياً"
        actions={
          canCreate ? (
            <PrimaryButton icon={<FilePlus2 className="w-4 h-4" />} onClick={() => openModalWithContext('add_contract')}>
              إنشاء عقد جديد
            </PrimaryButton>
          ) : null
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'إجمالي العقود السارية', value: String(activeContracts.length), tone: 'accent' },
          { label: 'إجمالي قيمة المبيعات', value: formatCompactCurrency(totalSales), tone: 'positive' },
          { label: 'إجمالي المحصّل من العقود', value: formatCompactCurrency(totalPaid) },
          { label: 'المتبقي للتحصيل', value: formatCompactCurrency(Math.max(0, totalSales - totalPaid)), tone: 'warning' },
        ]}
      />

      <AppleSection title={`جدول العقود (${contracts.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">رقم العقد</th>
                <th className="py-3 px-4 font-medium">العميل</th>
                <th className="py-3 px-4 font-medium">الوحدة / المشروع</th>
                <th className="py-3 px-4 font-medium text-left">قيمة العقد</th>
                <th className="py-3 px-4 font-medium text-left">المحصّل</th>
                <th className="py-3 px-4 font-medium">الحالة</th>
                <th className="py-3 px-5 font-medium text-left">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {contracts.map((c) => {
                const prj = projects.find((p) => p.id === c.projectId);
                return (
                  <tr key={c.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-5">
                      <div className="font-mono-num font-semibold text-xs">{c.contractNumber}</div>
                      <div className="font-mono-num text-[11px] text-[#86868B]">{c.signedDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${c.customerId}`)}
                        className="text-xs font-semibold hover:text-[#0071E3] block"
                      >
                        {c.customerName}
                      </button>
                      <span className="text-[11px] text-[#86868B]">{c.rep}</span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <button type="button" onClick={() => navigate(`/units/${c.unitId}`)} className="font-mono-num text-[#0071E3] hover:underline">
                        {c.unitId}
                      </button>
                      <div className="text-[11px] text-[#86868B]">{prj?.name || c.projectId}</div>
                    </td>
                    <td className="py-3 px-4 text-left font-mono-num text-xs font-semibold">{formatCurrency(c.totalValue)}</td>
                    <td className="py-3 px-4 text-left font-mono-num text-xs text-[#16A34A]">{formatCurrency(c.paidAmount)}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={c.status === 'completed' ? 'مكتمل السداد' : c.status === 'cancelled' ? 'ملغي' : 'ساري'}
                        tone={c.status === 'completed' ? 'positive' : c.status === 'cancelled' ? 'danger' : 'accent'}
                      />
                    </td>
                    <td className="py-3 px-5 text-left">
                      {c.status === 'active' && canEdit ? (
                        <button
                          type="button"
                          onClick={() => cancelContract(c.id)}
                          className="text-xs text-[#DC2626] hover:underline"
                        >
                          إلغاء العقد
                        </button>
                      ) : (
                        <span className="text-xs text-[#86868B]">—</span>
                      )}
                    </td>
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
