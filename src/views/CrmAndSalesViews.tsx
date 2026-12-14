import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, KeyRound, Plus, Sparkles, UserPlus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  formatCompactCurrency,
  formatCurrency,
  getDashboardPermissions,
  matchUnitsForCustomer,
} from '../utils/erpLogic';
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
import { CustomerStage, OpportunityStage } from '../types/erp';

const STAGE_META: Record<CustomerStage, { label: string; tone: 'neutral' | 'accent' | 'warning' | 'positive' }> = {
  lead: { label: 'عميل محتمل', tone: 'neutral' },
  qualified: { label: 'مؤهل للشراء', tone: 'accent' },
  reserved: { label: 'حاجز وحدة', tone: 'warning' },
  contracted: { label: 'متعاقد', tone: 'positive' },
};

export function CustomersListView({ mode = 'all' }: { mode?: 'all' | 'leads' | 'clients' }) {
  const { customers, projects, navigate, role, setActiveModal } = useErp();
  const perms = getDashboardPermissions(role);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | CustomerStage>(
    mode === 'leads' ? 'lead' : mode === 'clients' ? 'contracted' : 'all'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (mode === 'leads' && c.stage !== 'lead' && c.stage !== 'qualified') return false;
      if (mode === 'clients' && c.stage !== 'contracted') return false;
      if (mode === 'all' && stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (!q) return true;
      return `${c.name} ${c.id} ${c.phone} ${c.assignedRep} ${c.source}`.toLowerCase().includes(q);
    });
  }, [customers, mode, search, stageFilter]);

  const title =
    mode === 'leads' ? 'العملاء المحتملون' : mode === 'clients' ? 'العملاء المتعاقدون' : 'كل العملاء';
  const subtitle =
    mode === 'leads'
      ? 'قائمة الاستقطاب والتأهيل الأولي قبل الحجز'
      : mode === 'clients'
      ? 'ملاك الوحدات المرتبطون بعقود بيع سارية'
      : 'سجل العملاء الموحد عبر كافة قنوات المبيعات · CRM';

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          perms.showAddCustomer ? (
            <PrimaryButton
              icon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
              onClick={() => setActiveModal('add_customer')}
            >
              إضافة عميل
            </PrimaryButton>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="بحث بالاسم، المعرّف (cus-0225)، أو الجوال…" />
        {mode === 'all' && (
          <SegmentedControl
            ariaLabel="تصفية مرحلة العميل"
            value={stageFilter}
            onChange={setStageFilter}
            options={[
              { value: 'all', label: 'الكل', count: customers.length },
              { value: 'lead', label: 'محتمل', count: customers.filter((c) => c.stage === 'lead').length },
              { value: 'qualified', label: 'مؤهل', count: customers.filter((c) => c.stage === 'qualified').length },
              { value: 'reserved', label: 'حاجز', count: customers.filter((c) => c.stage === 'reserved').length },
              { value: 'contracted', label: 'متعاقد', count: customers.filter((c) => c.stage === 'contracted').length },
            ]}
          />
        )}
      </div>

      <AppleSection title={`السجلات (${filtered.length})`} noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="لا توجد نتائج مطابقة"
            description="جرّب تغيير كلمات البحث أو إزالة الفلتر لعرض كافة العملاء."
            actionLabel="إعادة ضبط البحث"
            onAction={() => {
              setSearch('');
              setStageFilter('all');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">العميل</th>
                  <th className="py-3 px-4 font-medium">الجوال</th>
                  <th className="py-3 px-4 font-medium">المشروع المستهدف</th>
                  <th className="py-3 px-4 font-medium">المصدر</th>
                  <th className="py-3 px-4 font-medium">المرحلة</th>
                  <th className="py-3 px-4 font-medium text-left">الميزانية</th>
                  <th className="py-3 px-5 font-medium">المستشار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filtered.map((c) => {
                  const prj = projects.find((p) => p.id === c.projectId);
                  const meta = STAGE_META[c.stage];
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${c.id}`)}
                          className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] text-right block"
                        >
                          {c.name}
                        </button>
                        <span className="text-[11px] font-mono-num text-[#86868B]">{c.id} · {c.city}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {c.phone}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {prj?.name || c.projectId}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {c.source}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="py-3.5 px-4 text-left font-mono-num text-xs font-semibold">
                        {formatCurrency(c.budget)}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {c.assignedRep}
                      </td>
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

export function CustomerDetailView({ customerId }: { customerId: string }) {
  const {
    customers,
    contracts,
    installments,
    receipts,
    interactions,
    projects,
    navigate,
    role,
    openModalWithContext,
  } = useErp();

  const perms = getDashboardPermissions(role);
  const customer = customers.find((c) => c.id === customerId) || customers[0];
  const custContracts = contracts.filter((c) => c.customerId === customer.id);
  const custInstallments = installments.filter((i) => i.customerId === customer.id);
  const custReceipts = receipts.filter((r) => r.customerId === customer.id);
  const custInteractions = interactions.filter((i) => i.customerId === customer.id);
  const project = projects.find((p) => p.id === customer.projectId);

  const totalPaid = custReceipts.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
        >
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>العودة إلى كل العملاء</span>
        </button>
      </div>

      <PageHeader
        title={customer.name}
        subtitle={`${customer.id} · ${customer.phone} · ${customer.email || 'بدون بريد'} · ${STAGE_META[customer.stage].label}`}
        actions={
          <>
            {perms.showAddReservation && (
              <SecondaryButton
                icon={<KeyRound className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_reservation', { customerId: customer.id })}
              >
                حجز وحدة للعميل
              </SecondaryButton>
            )}
            {perms.showRecordCollection && (
              <PrimaryButton
                onClick={() => openModalWithContext('record_collection', { customerId: customer.id })}
              >
                تسجيل تحصيل
              </PrimaryButton>
            )}
          </>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'الميزانية التقديرية', value: formatCurrency(customer.budget) },
          { label: 'إجمالي المدفوعات', value: formatCurrency(totalPaid), tone: 'positive' },
          { label: 'العقود النشطة', value: `${custContracts.length}`, sublabel: project?.name },
          { label: 'الأقساط المسجلة', value: `${custInstallments.length}`, sublabel: `آخر تواصل: ${customer.lastContact}` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AppleSection title="إيصالات القبض المرتبطة" noPadding>
          {custReceipts.length === 0 ? (
            <EmptyState title="لا توجد إيصالات بعد" description="لم يتم تسجيل أي مدفوعات لهذا العميل حتى الآن." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custReceipts.map((rec) => (
                <div key={rec.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => navigate(`/receipts/${rec.id}`)}
                      className="font-mono-num text-sm font-semibold text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                    >
                      {rec.receiptNumber}
                    </button>
                    <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                      {rec.date} · {rec.method} · {rec.unitId}
                    </div>
                  </div>
                  <div className="font-mono-num text-sm font-semibold text-[#16A34A] dark:text-[#30D158]">
                    {formatCurrency(rec.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AppleSection>

        <AppleSection title="سجل المعاملات والتواصل" noPadding>
          {custInteractions.length === 0 ? (
            <EmptyState title="لا توجد معاملات مسجلة" description="ستظهر المكالمات والزيارات الميدانية هنا." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {custInteractions.map((i) => (
                <div key={i.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{i.channel}</span>
                    <span className="font-mono-num text-[#86868B]">{i.date}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D] leading-relaxed">{i.summary}</p>
                </div>
              ))}
            </div>
          )}
        </AppleSection>
      </div>
    </div>
  );
}

export function FollowupsView() {
  const { followups, completeFollowup, navigate, badges } = useErp();
  const [filter, setFilter] = useState<'all' | 'مجدول' | 'متأخر' | 'مكتمل'>('all');

  const filtered = followups.filter((f) => (filter === 'all' ? true : f.status === filter));

  return (
    <div className="space-y-6">
      <PageHeader
        title="المتابعات"
        subtitle={`إجمالي المهام المفتوحة في النظام: ${badges.followups} متابعة · الأولوية للمتابعات المتأخرة ومواعيد اليوم`}
      />

      <SegmentedControl
        ariaLabel="تصفية المتابعات"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'الكل', count: followups.length },
          { value: 'متأخر', label: 'متأخر', count: followups.filter((f) => f.status === 'متأخر').length },
          { value: 'مجدول', label: 'مجدول', count: followups.filter((f) => f.status === 'مجدول').length },
          { value: 'مكتمل', label: 'مكتمل', count: followups.filter((f) => f.status === 'مكتمل').length },
        ]}
      />

      <AppleSection title="جدول المتابعات النشطة" noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {filtered.map((f) => (
            <div key={f.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => navigate(`/customers/${f.customerId}`)}
                    className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3]"
                  >
                    {f.customerName}
                  </button>
                  <span className="text-xs text-[#6E6E73] dark:text-[#98989D]">· {f.type}</span>
                  <StatusText
                    label={f.status}
                    tone={f.status === 'مكتمل' ? 'positive' : f.status === 'متأخر' ? 'danger' : 'accent'}
                  />
                </div>
                <p className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D]">{f.note}</p>
                <div className="mt-1 text-[11px] text-[#86868B] font-mono-num">
                  الاستحقاق: {f.dueDate} · المستشار: {f.rep}
                </div>
              </div>
              {f.status !== 'مكتمل' && (
                <SecondaryButton
                  icon={<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  onClick={() => completeFollowup(f.id)}
                >
                  تحديد كمكتمل
                </SecondaryButton>
              )}
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function InteractionsView() {
  const { interactions, navigate } = useErp();
  return (
    <div className="space-y-6">
      <PageHeader title="المعاملات وسجل التواصل" subtitle="توثيق كافة المكالمات والمعاينات الميدانية مع العملاء" />
      <AppleSection title={`المعاملات المسجلة (${interactions.length})`} noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {interactions.map((item) => (
            <div key={item.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => navigate(`/customers/${item.customerId}`)}
                    className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3]"
                  >
                    {item.customerName}
                  </button>
                  <span className="text-xs text-[#6E6E73]">· {item.channel}</span>
                </div>
                <p className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D]">{item.summary}</p>
              </div>
              <div className="text-left shrink-0">
                <StatusText
                  label={item.outcome}
                  tone={item.outcome === 'إيجابي' ? 'positive' : 'warning'}
                />
                <div className="text-[11px] font-mono-num text-[#86868B] mt-0.5">{item.date}</div>
              </div>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function MatchingView() {
  const { customers, units, role, openModalWithContext, navigate } = useErp();
  const perms = getDashboardPermissions(role);
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customers.find((c) => c.stage === 'qualified' || c.stage === 'lead')?.id || customers[0]?.id
  );

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || customers[0];
  const matches = useMemo(
    () => (selectedCustomer ? matchUnitsForCustomer(selectedCustomer, units) : []),
    [selectedCustomer, units]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="مطابقة العملاء بالوحدات"
        subtitle="ترشيح تلقائي لأفضل الوحدات المتاحة بناءً على ميزانية العميل والمشروع المفضل"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection className="lg:col-span-4" title="اختر العميل" noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] max-h-[540px] overflow-y-auto">
            {customers.map((c) => {
              const active = c.id === selectedCustomer?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(c.id)}
                  className={`w-full px-5 py-3.5 text-right transition-colors ${
                    active
                      ? 'bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF]'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="text-sm font-semibold">{c.name}</div>
                  <div className="text-xs text-[#6E6E73] dark:text-[#98989D] font-mono-num mt-0.5">
                    الميزانية: {formatCurrency(c.budget)} · {c.id}
                  </div>
                </button>
              );
            })}
          </div>
        </AppleSection>

        <AppleSection
          className="lg:col-span-8"
          title={`أفضل الوحدات المطابقة لـ ${selectedCustomer?.name || ''}`}
          subtitle="مرتبة تنازلياً حسب درجة التوافق السعري والمكاني"
          noPadding
        >
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {matches.slice(0, 8).map(({ unit, score, reasons }) => (
              <div key={unit.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/units/${unit.id}`)}
                      className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3]"
                    >
                      وحدة {unit.code} — {unit.projectName}
                    </button>
                    <span className="font-mono-num text-xs font-semibold text-[#16A34A] dark:text-[#30D158] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {score}% توافق
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D]">
                    {unit.type} · {unit.areaSqm} م² · {unit.view}
                  </div>
                  <div className="mt-1 text-[11px] text-[#86868B]">{reasons.join(' · ')}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-left">
                    <div className="font-mono-num text-sm font-semibold">{formatCurrency(unit.price)}</div>
                    <div className="text-[11px] font-mono-num text-[#86868B]">{unit.id}</div>
                  </div>
                  {perms.showAddReservation && (
                    <PrimaryButton
                      onClick={() =>
                        openModalWithContext('add_reservation', {
                          customerId: selectedCustomer.id,
                          unitId: unit.id,
                        })
                      }
                    >
                      حجز
                    </PrimaryButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    </div>
  );
}

export function AcquisitionCostView() {
  const channelData = [
    { channel: 'إعلانات رقمية', spend: 420_000, leads: 185, deals: 19, cac: 22_105 },
    { channel: 'معرض ريستاتكس', spend: 310_000, leads: 92, deals: 14, cac: 22_143 },
    { channel: 'توصية عملاء', spend: 85_000, leads: 48, deals: 11, cac: 7_727 },
    { channel: 'الموقع الإلكتروني', spend: 140_000, leads: 76, deals: 8, cac: 17_500 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="تكلفة اكتساب العميل (CAC)"
        subtitle="تحليل كفاءة الإنفاق التسويقي ومردود كل قناة بيعية"
      />
      <MetricStrip
        columns={4}
        items={[
          { label: 'متوسط تكلفة الاكتساب', value: formatCurrency(18_365), tone: 'accent' },
          { label: 'إجمالي الإنفاق التسويقي (Q4)', value: formatCurrency(955_000) },
          { label: 'أفضل قناة كفاءةً', value: 'توصية عملاء', sublabel: '7,727 ر.س / صفقة', tone: 'positive' },
          { label: 'العائد على التسويق (ROAS)', value: '118x', sublabel: 'مبيعات محققة مقابل الإنفاق' },
        ]}
      />
      <AppleSection title="تكلفة الاكتساب حسب القناة (ر.س)">
        <div className="h-[260px]" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={channelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(142,142,147,0.18)" vertical={false} />
              <XAxis dataKey="channel" tick={{ fontSize: 12, fill: '#86868B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="cac" name="تكلفة الاكتساب (ر.س)" fill="#0071E3" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </AppleSection>
    </div>
  );
}

export function OpportunitiesView() {
  const { opportunities, advanceOpportunityStage, navigate } = useErp();
  const stages: OpportunityStage[] = ['جديد', 'تأهيل', 'معاينة', 'عرض سعر', 'تفاوض', 'مغلق - ربح'];

  const totalPipeline = opportunities.reduce((s, o) => s + o.value, 0);
  const weighted = opportunities.reduce((s, o) => s + (o.value * o.probability) / 100, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="فرص البيع" subtitle="إدارة خط الأنابيب البيعي وتتبع احتمالية إغلاق الصفقات" />
      <MetricStrip
        columns={3}
        items={[
          { label: 'إجمالي قيمة الفرص المفتوحة', value: formatCompactCurrency(totalPipeline), tone: 'accent' },
          { label: 'القيمة المرجّحة بالإغلاق', value: formatCompactCurrency(weighted), tone: 'positive' },
          { label: 'عدد الفرص النشطة', value: `${opportunities.length} فرص` },
        ]}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {stages.map((stage) => {
          const items = opportunities.filter((o) => o.stage === stage);
          return (
            <AppleSection
              key={stage}
              title={stage}
              subtitle={`${items.length} فرص · ${formatCompactCurrency(items.reduce((s, i) => s + i.value, 0))}`}
            >
              {items.length === 0 ? (
                <p className="text-xs text-[#86868B] py-4 text-center">لا توجد فرص في هذه المرحلة</p>
              ) : (
                <div className="space-y-3">
                  {items.map((opp) => {
                    const idx = stages.indexOf(opp.stage);
                    const nextStage = idx < stages.length - 1 ? stages[idx + 1] : null;
                    return (
                      <div
                        key={opp.id}
                        className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${opp.customerId}`)}
                          className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] text-right block"
                        >
                          {opp.title}
                        </button>
                        <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                          {opp.customerName} · {opp.rep}
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="font-mono-num text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {formatCurrency(opp.value)} ({opp.probability}%)
                          </span>
                          {nextStage && (
                            <button
                              type="button"
                              onClick={() => advanceOpportunityStage(opp.id, nextStage)}
                              className="text-[11px] font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                            >
                              نقل إلى {nextStage}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </AppleSection>
          );
        })}
      </div>
    </div>
  );
}

export function ReservationsView() {
  const { reservations, role, setActiveModal, navigate } = useErp();
  const perms = getDashboardPermissions(role);

  const statusLabel = (s: string) => {
    if (s === 'confirmed') return { label: 'مؤكد', tone: 'positive' as const };
    if (s === 'converted') return { label: 'تم التعاقد', tone: 'accent' as const };
    if (s === 'cancelled') return { label: 'ملغي', tone: 'danger' as const };
    return { label: 'قيد المراجعة', tone: 'warning' as const };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحجوزات"
        subtitle="إدارة حجوزات الوحدات ومبالغ العربون وتواريخ الانتهاء"
        actions={
          perms.showAddReservation ? (
            <PrimaryButton icon={<Plus className="w-4 h-4" aria-hidden="true" />} onClick={() => setActiveModal('add_reservation')}>
              إضافة حجز
            </PrimaryButton>
          ) : null
        }
      />

      <AppleSection title={`سجل الحجوزات (${reservations.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">رقم الحجز</th>
                <th className="py-3 px-4 font-medium">العميل</th>
                <th className="py-3 px-4 font-medium">الوحدة</th>
                <th className="py-3 px-4 font-medium text-left">العربون</th>
                <th className="py-3 px-4 font-medium">تاريخ الانتهاء</th>
                <th className="py-3 px-5 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {reservations.map((r) => {
                const st = statusLabel(r.status);
                return (
                  <tr key={r.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold">{r.id}</td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/customers/${r.customerId}`)}
                        className="font-medium hover:text-[#0071E3]"
                      >
                        {r.customerName}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-xs">
                      <button
                        type="button"
                        onClick={() => navigate(`/units/${r.unitId}`)}
                        className="text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                      >
                        {r.unitId}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(r.depositAmount)}</td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">{r.expiryDate}</td>
                    <td className="py-3.5 px-5">
                      <StatusText label={st.label} tone={st.tone} />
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
  const { contracts, searchParams, navigate } = useErp();
  const initialStatus = (searchParams.get('status') as 'all' | 'active' | 'completed') || 'all';
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>(
    initialStatus === 'active' || initialStatus === 'completed' ? initialStatus : 'all'
  );

  const filtered = contracts.filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter));
  const totalVal = filtered.reduce((s, c) => s + c.totalValue, 0);
  const totalPaid = filtered.reduce((s, c) => s + c.paidAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'contracts' ? 'العقود' : 'المبيعات'}
        subtitle={
          mode === 'contracts'
            ? 'سجل عقود البيع الموثّقة وحالة السداد لكل عقد'
            : 'ملخص صفقات البيع المعتمدة ونسب التحصيل لكل مشروع'
        }
      />

      <MetricStrip
        columns={3}
        items={[
          { label: 'إجمالي قيمة العقود', value: formatCurrency(totalVal), tone: 'accent' },
          { label: 'المحصّل من العقود', value: formatCurrency(totalPaid), tone: 'positive' },
          { label: 'المتبقي قيد التقسيط', value: formatCurrency(totalVal - totalPaid), tone: 'warning' },
        ]}
      />

      <SegmentedControl
        ariaLabel="تصفية حالة العقود"
        value={statusFilter}
        onChange={setStatusFilter}
        options={[
          { value: 'all', label: 'الكل', count: contracts.length },
          { value: 'active', label: 'ساري', count: contracts.filter((c) => c.status === 'active').length },
          { value: 'completed', label: 'مكتمل السداد', count: contracts.filter((c) => c.status === 'completed').length },
        ]}
      />

      <AppleSection title={`قائمة ${mode === 'contracts' ? 'العقود' : 'المبيعات'} (${filtered.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">رقم العقد</th>
                <th className="py-3 px-4 font-medium">العميل</th>
                <th className="py-3 px-4 font-medium">الوحدة</th>
                <th className="py-3 px-4 font-medium text-left">قيمة العقد</th>
                <th className="py-3 px-4 font-medium text-left">المدفوع</th>
                <th className="py-3 px-4 font-medium">تاريخ التوقيع</th>
                <th className="py-3 px-5 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5 font-mono-num text-xs font-semibold">{c.contractNumber}</td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${c.customerId}`)}
                      className="font-medium hover:text-[#0071E3]"
                    >
                      {c.customerName}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs">{c.unitId}</td>
                  <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(c.totalValue)}</td>
                  <td className="py-3.5 px-4 text-left font-mono-num text-[#16A34A] dark:text-[#30D158]">
                    {formatCurrency(c.paidAmount)}
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">{c.signedDate}</td>
                  <td className="py-3.5 px-5">
                    <StatusText
                      label={c.status === 'completed' ? 'مكتمل' : 'ساري'}
                      tone={c.status === 'completed' ? 'positive' : 'accent'}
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
