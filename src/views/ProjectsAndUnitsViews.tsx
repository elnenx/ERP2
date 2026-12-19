import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Ban, Building2, CheckCircle2, FilePlus2, KeyRound, MapPin } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  computeMaintenanceDeposit,
  computeUnitProfitability,
  formatCompactCurrency,
  formatCurrency,
  getDashboardPermissions,
  hasPermission,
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
import { Unit, UnitStatus } from '../types/erp';

const UNIT_STATUS_META: Record<UnitStatus, { label: string; tone: 'positive' | 'warning' | 'accent' | 'neutral' }> = {
  available: { label: 'متاحة', tone: 'positive' },
  reserved: { label: 'محجوزة', tone: 'warning' },
  sold: { label: 'مباعة', tone: 'accent' },
  blocked: { label: 'موقوفة', tone: 'neutral' },
};

export function ProjectsListView() {
  const { projects, businessSettings, navigate } = useErp();

  return (
    <div className="space-y-6">
      <PageHeader
        title="المشروعات العقارية"
        subtitle={`محفظة التطوير العقاري لشركة ${businessSettings.companyTradeName} — الإنجاز والمبيعات والإيرادات`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {projects.map((p) => {
          const soldPct = p.totalUnits > 0 ? Math.round((p.soldUnits / p.totalUnits) * 100) : 0;
          return (
            <div
              key={p.id}
              className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="p-5 border-b border-black/[0.05] dark:border-white/[0.07]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono-num text-[#86868B]">{p.id} · {p.type}</div>
                    <h2 className="mt-1 text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{p.name}</h2>
                    <div className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{p.city} — {p.district}</span>
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <div className="font-mono-num text-sm font-semibold text-[#0071E3] dark:text-[#0A84FF]">
                      {p.completionRate}%
                    </div>
                    <div className="text-[11px] text-[#86868B]">إنجاز</div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#98989D]">
                    <span>نسبة المبيعات ({p.soldUnits}/{p.totalUnits})</span>
                    <span className="font-mono-num font-medium">{soldPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7]" style={{ width: `${soldPct}%` }} />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#FBFBFD] dark:bg-[#141416] flex items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-[#86868B] block">الإيراد المتوقع</span>
                  <span className="font-mono-num font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {formatCompactCurrency(p.projectedRevenue)}
                  </span>
                </div>
                <SecondaryButton onClick={() => navigate(`/projects/${p.id}`)}>تفاصيل المشروع</SecondaryButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProjectDetailView({ projectId }: { projectId: string }) {
  const { projects, buildings, units, navigate } = useErp();
  const project = projects.find((p) => p.id === projectId) || projects[0];
  const prjBuildings = buildings.filter((b) => b.projectId === project.id);
  const prjUnits = units.filter((u) => u.projectId === project.id);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/projects')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
      >
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>العودة إلى المشروعات</span>
      </button>

      <PageHeader
        title={project.name}
        subtitle={`${project.id} · ${project.city} — ${project.district} · ${project.type} · التسليم ${project.deliveryQuarter}`}
        actions={<PrimaryButton onClick={() => navigate('/unit-map')}>فتح مخطط الوحدات</PrimaryButton>}
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'الميزانية المعتمدة', value: formatCompactCurrency(project.totalBudget), sublabel: `المنصرف: ${formatCompactCurrency(project.spentCost)}` },
          { label: 'الإيراد المستهدف', value: formatCompactCurrency(project.projectedRevenue), tone: 'accent' },
          { label: 'المحصّل الفعلي', value: formatCompactCurrency(project.collectedRevenue), tone: 'positive' },
          { label: 'نسبة الإنجاز الهندسي', value: `${project.completionRate}%`, sublabel: `${project.availableUnits} وحدة متاحة` },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AppleSection className="lg:col-span-5" title="العقارات والمباني" noPadding>
          {prjBuildings.length === 0 ? (
            <EmptyState title="مبنى موحد" description="جميع وحدات المشروع تدار ضمن نطاق مبنى واحد." />
          ) : (
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
              {prjBuildings.map((b) => (
                <div key={b.id} className="px-5 py-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold">{b.name}</div>
                    <div className="text-xs text-[#6E6E73]">{b.floors} طوابق · {b.soldCount}/{b.unitsCount} مباعة</div>
                  </div>
                  <StatusText label={b.status} tone="accent" />
                </div>
              ))}
            </div>
          )}
        </AppleSection>

        <AppleSection className="lg:col-span-7" title={`الوحدات المسجلة (${prjUnits.length})`} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {prjUnits.map((u) => (
              <div key={u.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/units/${u.id}`)}
                    className="text-sm font-semibold hover:text-[#0071E3] font-mono-num"
                  >
                    {u.code} ({u.id})
                  </button>
                  <div className="text-xs text-[#6E6E73]">{u.type} · {u.areaSqm} م² · الطابق {u.floor}</div>
                </div>
                <div className="text-left">
                  <div className="font-mono-num text-sm font-semibold">{formatCurrency(u.price)}</div>
                  <StatusText label={UNIT_STATUS_META[u.status].label} tone={UNIT_STATUS_META[u.status].tone} />
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    </div>
  );
}

export function BuildingsView() {
  const { buildings, navigate } = useErp();
  return (
    <div className="space-y-6">
      <PageHeader title="العقارات والمباني" subtitle="الأبراج والكتل السكنية ضمن كافة المشروعات" />
      <AppleSection title={`إجمالي العقارات (${buildings.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">العقار</th>
                <th className="py-3 px-4 font-medium">المشروع</th>
                <th className="py-3 px-4 font-medium">الطوابق</th>
                <th className="py-3 px-4 font-medium">الوحدات المباعة</th>
                <th className="py-3 px-5 font-medium">الحالة الإنشائية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {buildings.map((b) => (
                <tr key={b.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5 font-semibold flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#86868B]" aria-hidden="true" />
                    <span>{b.name}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${b.projectId}`)}
                      className="text-xs text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                    >
                      {b.projectName}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-xs">{b.floors}</td>
                  <td className="py-3.5 px-4 font-mono-num text-xs">{b.soldCount} / {b.unitsCount}</td>
                  <td className="py-3.5 px-5">
                    <StatusText label={b.status} tone={b.status === 'جاهز للتسليم' ? 'positive' : 'accent'} />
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

export function UnitsListView() {
  const { units, searchParams, navigate, role, openModalWithContext, toggleBlockUnit } = useErp();
  const perms = getDashboardPermissions(role);
  const canEditUnits = hasPermission(role, 'units', 'edit');
  const queryStatus = searchParams.get('status') as 'all' | UnitStatus | null;

  const [statusFilter, setStatusFilter] = useState<'all' | UnitStatus>(
    queryStatus && ['available', 'reserved', 'sold', 'blocked'].includes(queryStatus) ? queryStatus : 'all'
  );
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (queryStatus && ['available', 'reserved', 'sold', 'blocked'].includes(queryStatus)) {
      setStatusFilter(queryStatus);
    }
  }, [queryStatus]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return `${u.id} ${u.code} ${u.projectName} ${u.type} ${u.view}`.toLowerCase().includes(q);
    });
  }, [search, statusFilter, units]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="الوحدات العقارية"
        subtitle="دليل المخزون التفصيلي حسب المشروع والمساحة والسعر وحالة البيع (متاحة · محجوزة · مباعة · موقوفة)"
        actions={<SecondaryButton onClick={() => navigate('/unit-map')}>عرض مخطط الوحدات</SecondaryButton>}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchField value={search} onChange={setSearch} placeholder="بحث برقم الوحدة (unt-I-303)، المشروع، أو النوع…" />
        <SegmentedControl
          ariaLabel="تصفية حالة الوحدات"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'الكل', count: units.length },
            { value: 'available', label: 'متاحة', count: units.filter((u) => u.status === 'available').length },
            { value: 'reserved', label: 'محجوزة', count: units.filter((u) => u.status === 'reserved').length },
            { value: 'sold', label: 'مباعة', count: units.filter((u) => u.status === 'sold').length },
            { value: 'blocked', label: 'موقوفة', count: units.filter((u) => u.status === 'blocked').length },
          ]}
        />
      </div>

      <AppleSection title={`الوحدات (${filtered.length})`} noPadding>
        {filtered.length === 0 ? (
          <EmptyState title="لا توجد وحدات مطابقة" description="عدّل الفلتر أو البحث لعرض المزيد من الوحدات." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">الوحدة</th>
                  <th className="py-3 px-4 font-medium">المشروع</th>
                  <th className="py-3 px-4 font-medium">النوع / الإطلالة</th>
                  <th className="py-3 px-4 font-medium">المساحة</th>
                  <th className="py-3 px-4 font-medium text-left">السعر</th>
                  <th className="py-3 px-4 font-medium">الحالة</th>
                  <th className="py-3 px-5 font-medium text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filtered.map((u) => {
                  const st = UNIT_STATUS_META[u.status];
                  return (
                    <tr key={u.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() => navigate(`/units/${u.id}`)}
                          className="font-mono-num font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] block"
                        >
                          {u.code}
                        </button>
                        <span className="text-[11px] font-mono-num text-[#86868B]">{u.id} · الطابق {u.floor}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">{u.projectName}</td>
                      <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">{u.type} · {u.view}</td>
                      <td className="py-3.5 px-4 font-mono-num text-xs">{u.areaSqm} م²</td>
                      <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(u.price)}</td>
                      <td className="py-3.5 px-4"><StatusText label={st.label} tone={st.tone} /></td>
                      <td className="py-3.5 px-5 text-left whitespace-nowrap space-x-2 space-x-reverse">
                        {u.status === 'available' && perms.showAddReservation && (
                          <button
                            type="button"
                            onClick={() => openModalWithContext('add_reservation', { unitId: u.id })}
                            className="text-xs font-medium text-[#0071E3] hover:underline"
                          >
                            حجز
                          </button>
                        )}
                        {(u.status === 'available' || u.status === 'blocked') && canEditUnits && (
                          <button
                            type="button"
                            onClick={() => toggleBlockUnit(u.id)}
                            className="text-xs text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-white"
                          >
                            {u.status === 'blocked' ? 'إتاحة' : 'إيقاف'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/units/${u.id}`)}
                          className="text-xs text-[#6E6E73] hover:text-[#0071E3]"
                        >
                          عرض
                        </button>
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

export function UnitDetailView({ unitId }: { unitId: string }) {
  const {
    units,
    customers,
    contracts,
    reservations,
    businessSettings,
    navigate,
    role,
    openModalWithContext,
    toggleBlockUnit,
  } = useErp();

  const perms = getDashboardPermissions(role);
  const canEdit = hasPermission(role, 'units', 'edit');
  const canContract = hasPermission(role, 'contracts', 'create');

  const unit = units.find((u) => u.id === unitId) || units[0];
  const linkedCustomer = unit.customerId ? customers.find((c) => c.id === unit.customerId) : null;
  const linkedContract = contracts.find((c) => c.unitId === unit.id && c.status !== 'cancelled');
  const linkedReservation = reservations.find((r) => r.unitId === unit.id && r.status !== 'cancelled');
  const maintenanceDeposit = computeMaintenanceDeposit(unit.price, businessSettings.maintenanceDepositPct);
  const profitability = computeUnitProfitability(unit);
  const history = unit.statusHistory || [];

  const similarUnits = useMemo(
    () =>
      units
        .filter((u) => u.id !== unit.id && u.status === 'available' && (u.projectId === unit.projectId || u.type === unit.type))
        .slice(0, 3),
    [unit.id, unit.projectId, unit.type, units]
  );

  // Payment plan preview (20% down payment + 24 quarterly or 36 monthly)
  const down20 = Math.round(unit.price * 0.2);
  const quarterlyInstallment = Math.round((unit.price - down20) / 16);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/units')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
      >
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>العودة إلى قائمة الوحدات</span>
      </button>

      <PageHeader
        title={`وحدة ${unit.code} — ${unit.projectName}`}
        subtitle={`${unit.id} · ${unit.type} · الطابق ${unit.floor} · ${unit.view}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {unit.status === 'available' && perms.showAddReservation && (
              <PrimaryButton
                icon={<KeyRound className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_reservation', { unitId: unit.id })}
              >
                حجز الوحدة
              </PrimaryButton>
            )}
            {(unit.status === 'available' || unit.status === 'reserved') && canContract && (
              <SecondaryButton
                icon={<FilePlus2 className="w-4 h-4" aria-hidden="true" />}
                onClick={() => openModalWithContext('add_contract', { unitId: unit.id, customerId: unit.customerId })}
              >
                إنشاء عقد بيع
              </SecondaryButton>
            )}
            {(unit.status === 'available' || unit.status === 'blocked') && canEdit && (
              <SecondaryButton
                icon={unit.status === 'blocked' ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                onClick={() => toggleBlockUnit(unit.id)}
              >
                {unit.status === 'blocked' ? 'إعادة إتاحة الوحدة' : 'إيقاف / حجب الوحدة'}
              </SecondaryButton>
            )}
          </div>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'سعر القائمة المعتمد', value: formatCurrency(unit.price), sublabel: `${formatCurrency(unit.price / unit.areaSqm)} / م²`, tone: 'accent' },
          { label: `وديعة الصيانة (${businessSettings.maintenanceDepositPct}%)`, value: formatCurrency(maintenanceDeposit), sublabel: 'تُحصَّل عند الاستلام' },
          { label: 'الحالة الحالية', value: UNIT_STATUS_META[unit.status].label, sublabel: unit.blockReason || `${unit.areaSqm} م² · طابق ${unit.floor}`, tone: UNIT_STATUS_META[unit.status].tone },
          { label: 'صافي الربح المتوقع', value: `${profitability.netMarginPct}%`, sublabel: formatCurrency(profitability.netProfit), tone: 'positive' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AppleSection title="الارتباط التعاقدي والمواصفات">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">المبنى والطابق</span>
              <span className="font-mono-num font-medium">مبنى {unit.buildingCode} · الطابق {unit.floor}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">الإطلالة والمساحة</span>
              <span className="font-medium">{unit.view} · {unit.areaSqm} م²</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">العميل المرتبط</span>
              {linkedCustomer ? (
                <button type="button" onClick={() => navigate(`/customers/${linkedCustomer.id}`)} className="font-semibold text-[#0071E3] hover:underline">
                  {linkedCustomer.name}
                </button>
              ) : (
                <span className="text-[#86868B]">غير مرتبطة بعميل</span>
              )}
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6E6E73]">العقد / الحجز</span>
              {linkedContract ? (
                <span className="font-mono-num font-semibold text-[#16A34A]">{linkedContract.contractNumber}</span>
              ) : linkedReservation ? (
                <span className="font-mono-num text-[#D97706]">حجز {linkedReservation.id}</span>
              ) : (
                <span className="text-[#86868B]">—</span>
              )}
            </div>
          </div>
        </AppleSection>

        <AppleSection title="معاينة خطة السداد المقترحة">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">مقدم التعاقد (20%)</span>
              <span className="font-mono-num font-semibold">{formatCurrency(down20)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">المبلغ المقسّط (4 سنوات)</span>
              <span className="font-mono-num">{formatCurrency(unit.price - down20)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">القسط الربع سنوي (×16)</span>
              <span className="font-mono-num font-semibold text-[#0071E3]">{formatCurrency(quarterlyInstallment)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6E6E73]">ضريبة التصرفات (5% RETT)</span>
              <span className="font-mono-num">{formatCurrency(Math.round(unit.price * 0.05))}</span>
            </div>
          </div>
        </AppleSection>

        <AppleSection title="تفصيل ربحية الوحدة">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">سعر القائمة</span>
              <span className="font-mono-num font-semibold">{formatCurrency(profitability.listPrice)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">التكلفة الموزعة</span>
              <span className="font-mono-num text-[#6E6E73]">({formatCurrency(profitability.allocatedCost)})</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">عمولة وتسويق (2.7%)</span>
              <span className="font-mono-num text-[#6E6E73]">({formatCurrency(profitability.salesCommission + profitability.marketingShare)})</span>
            </div>
            <div className="flex justify-between py-2 font-semibold">
              <span>صافي الربح ({profitability.netMarginPct}%)</span>
              <span className="font-mono-num text-[#16A34A]">{formatCurrency(profitability.netProfit)}</span>
            </div>
          </div>
        </AppleSection>
      </div>

      {/* Similar available units */}
      {similarUnits.length > 0 && (
        <AppleSection title="وحدات مشابهة متاحة حالياً">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {similarUnits.map((su) => (
              <button
                key={su.id}
                type="button"
                onClick={() => navigate(`/units/${su.id}`)}
                className="text-right p-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3] transition-colors"
              >
                <div className="font-mono-num font-semibold text-sm">{su.code} — {su.type}</div>
                <div className="text-xs text-[#6E6E73] mt-0.5">{su.projectName} · {su.areaSqm} م²</div>
                <div className="font-mono-num font-semibold text-sm text-[#0071E3] mt-2">{formatCurrency(su.price)}</div>
              </button>
            ))}
          </div>
        </AppleSection>
      )}

      <AppleSection title={`سجل حالة الوحدة (${history.length})`} noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {history.map((ev, idx) => (
            <div key={`${ev.date}-${idx}`} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold">
                  {ev.fromStatus ? `${UNIT_STATUS_META[ev.fromStatus].label} ← ` : ''}
                  {UNIT_STATUS_META[ev.toStatus].label}
                </div>
                <div className="mt-0.5 text-[#6E6E73]">{ev.reason}</div>
              </div>
              <div className="text-left font-mono-num text-[#86868B]">{ev.date} {ev.ref ? `· ${ev.ref}` : ''}</div>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function UnitMapView() {
  const { units, role, openModalWithContext, navigate } = useErp();
  const perms = getDashboardPermissions(role);
  const buildingCodes = useMemo(() => Array.from(new Set(units.map((u) => u.buildingCode))), [units]);
  const [selectedBuilding, setSelectedBuilding] = useState(buildingCodes[0] || 'I');
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(
    units.find((u) => u.id === 'unt-I-303') || units[0] || null
  );

  const buildingUnits = useMemo(
    () => units.filter((u) => u.buildingCode === selectedBuilding),
    [selectedBuilding, units]
  );

  const floors = useMemo(
    () => Array.from(new Set(buildingUnits.map((u) => u.floor))).sort((a, b) => b - a),
    [buildingUnits]
  );

  const cellClasses = (status: UnitStatus, isSelected: boolean) => {
    const base =
      'p-3.5 rounded-xl border text-right transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]';
    const ring = isSelected ? 'ring-2 ring-[#0071E3] dark:ring-[#0A84FF] scale-[1.01]' : '';
    if (status === 'available') return `${base} ${ring} bg-[#16A34A]/[0.08] border-[#16A34A]/30 hover:bg-[#16A34A]/[0.14]`;
    if (status === 'reserved') return `${base} ${ring} bg-[#D97706]/[0.09] border-[#D97706]/30 hover:bg-[#D97706]/[0.15]`;
    if (status === 'blocked') return `${base} ${ring} bg-slate-200/50 dark:bg-white/[0.04] border-dashed border-slate-400/50 text-[#6E6E73]`;
    return `${base} ${ring} bg-[#0071E3]/[0.07] dark:bg-[#0A84FF]/[0.1] border-[#0071E3]/25 hover:bg-[#0071E3]/[0.12]`;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="مخطط الوحدات التفاعلي" subtitle="عرض بصري فوري للطوابق وحالة الإتاحة مع معاينة فورية وحجز مباشر" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="اختيار المبنى"
          value={selectedBuilding}
          onChange={(code) => {
            setSelectedBuilding(code);
            const first = units.find((u) => u.buildingCode === code);
            if (first) setSelectedUnit(first);
          }}
          options={buildingCodes.map((code) => ({
            value: code,
            label: `مبنى ${code}`,
            count: units.filter((u) => u.buildingCode === code).length,
          }))}
        />

        <div className="flex items-center gap-3 flex-wrap text-xs">
          <StatusText label="متاحة" tone="positive" />
          <StatusText label="محجوزة" tone="warning" />
          <StatusText label="مباعة" tone="accent" />
          <StatusText label="موقوفة" tone="neutral" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <AppleSection className="lg:col-span-8" title={`توزيع طوابق مبنى ${selectedBuilding}`} subtitle={buildingUnits[0]?.projectName}>
          <div className="space-y-5">
            {floors.map((floor) => {
              const rowUnits = buildingUnits.filter((u) => u.floor === floor);
              return (
                <div key={floor} className="space-y-2">
                  <div className="text-xs font-medium text-[#6E6E73]">الطابق {floor}</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {rowUnits.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUnit(u)}
                        className={cellClasses(u.status, selectedUnit?.id === u.id)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-sm font-semibold">{u.code}</span>
                          <StatusText label={UNIT_STATUS_META[u.status].label} tone={UNIT_STATUS_META[u.status].tone} />
                        </div>
                        <div className="mt-1.5 text-[11px] text-[#6E6E73] truncate">{u.type} · {u.areaSqm} م²</div>
                        <div className="mt-1 font-mono-num text-xs font-medium">{formatCompactCurrency(u.price)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>

        <AppleSection className="lg:col-span-4 lg:sticky lg:top-20" title={selectedUnit ? `معاينة الوحدة ${selectedUnit.code}` : 'اختر وحدة'}>
          {selectedUnit ? (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#6E6E73]">السعر</span>
                <span className="font-mono-num text-xl font-semibold">{formatCurrency(selectedUnit.price)}</span>
              </div>
              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-xs">
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6E6E73]">الحالة</span>
                  <StatusText label={UNIT_STATUS_META[selectedUnit.status].label} tone={UNIT_STATUS_META[selectedUnit.status].tone} />
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6E6E73]">المشروع</span>
                  <span className="font-medium">{selectedUnit.projectName}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6E6E73]">النوع والمساحة</span>
                  <span className="font-medium">{selectedUnit.type} · {selectedUnit.areaSqm} م²</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6E6E73]">الإطلالة</span>
                  <span className="font-medium">{selectedUnit.view}</span>
                </div>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                {selectedUnit.status === 'available' && perms.showAddReservation && (
                  <PrimaryButton icon={<KeyRound className="w-4 h-4" />} onClick={() => openModalWithContext('add_reservation', { unitId: selectedUnit.id })}>
                    حجز هذه الوحدة
                  </PrimaryButton>
                )}
                <SecondaryButton onClick={() => navigate(`/units/${selectedUnit.id}`)}>فتح الملف الكامل للوحدة</SecondaryButton>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#86868B]">انقر على أي وحدة من المخطط لاستعراض تفاصيلها.</p>
          )}
        </AppleSection>
      </div>
    </div>
  );
}
