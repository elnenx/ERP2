import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, KeyRound, MapPin } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  formatCompactCurrency,
  formatCurrency,
  getDashboardPermissions,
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

const UNIT_STATUS_META: Record<UnitStatus, { label: string; tone: 'positive' | 'warning' | 'accent' }> = {
  available: { label: 'متاحة', tone: 'positive' },
  reserved: { label: 'محجوزة', tone: 'warning' },
  sold: { label: 'مباعة', tone: 'accent' },
};

export function ProjectsListView() {
  const { projects, navigate } = useErp();

  return (
    <div className="space-y-6">
      <PageHeader
        title="المشروعات العقارية"
        subtitle="محفظة التطوير العقاري لشركة ضفاف الخليج — الإنجاز والمبيعات والإيرادات"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {projects.map((p) => {
          const soldPct = Math.round((p.soldUnits / p.totalUnits) * 100);
          return (
            <div
              key={p.id}
              className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
            >
              {/* Clean architectural header graphic (SVG) */}
              <div className="p-5 border-b border-black/[0.05] dark:border-white/[0.07]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono-num text-[#86868B]">{p.id} · {p.type}</div>
                    <h2 className="mt-1 text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {p.name}
                    </h2>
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
                <SecondaryButton onClick={() => navigate(`/projects/${p.id}`)}>
                  تفاصيل المشروع
                </SecondaryButton>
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
        actions={
          <PrimaryButton onClick={() => navigate('/unit-map')}>
            فتح مخطط الوحدات
          </PrimaryButton>
        }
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
                    <div className="text-xs text-[#6E6E73]">{b.floors} طوابق · {b.unitsCount} وحدة</div>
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
  const { units, searchParams, navigate, role, openModalWithContext } = useErp();
  const perms = getDashboardPermissions(role);
  const queryStatus = searchParams.get('status') as 'all' | UnitStatus | null;

  const [statusFilter, setStatusFilter] = useState<'all' | UnitStatus>(
    queryStatus && ['available', 'reserved', 'sold'].includes(queryStatus) ? queryStatus : 'all'
  );
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (queryStatus && ['available', 'reserved', 'sold'].includes(queryStatus)) {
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
        subtitle="دليل المخزون التفصيلي حسب المشروع والمساحة والسعر وحالة البيع"
        actions={
          <SecondaryButton onClick={() => navigate('/unit-map')}>
            عرض مخطط الوحدات
          </SecondaryButton>
        }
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
                      <td className="py-3.5 px-4 text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {u.type} · {u.view}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs">{u.areaSqm} م²</td>
                      <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(u.price)}</td>
                      <td className="py-3.5 px-4">
                        <StatusText label={st.label} tone={st.tone} />
                      </td>
                      <td className="py-3.5 px-5 text-left">
                        {u.status === 'available' && perms.showAddReservation ? (
                          <button
                            type="button"
                            onClick={() => openModalWithContext('add_reservation', { unitId: u.id })}
                            className="text-xs font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                          >
                            حجز
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(`/units/${u.id}`)}
                            className="text-xs text-[#6E6E73] hover:text-[#1D1D1F] dark:hover:text-white"
                          >
                            عرض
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
      </AppleSection>
    </div>
  );
}

export function UnitDetailView({ unitId }: { unitId: string }) {
  const { units, customers, navigate, role, openModalWithContext } = useErp();
  const perms = getDashboardPermissions(role);
  const unit = units.find((u) => u.id === unitId) || units[0];
  const linkedCustomer = unit.customerId ? customers.find((c) => c.id === unit.customerId) : null;
  const margin = unit.price - unit.cost;
  const marginPct = ((margin / unit.price) * 100).toFixed(1);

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
          unit.status === 'available' && perms.showAddReservation ? (
            <PrimaryButton
              icon={<KeyRound className="w-4 h-4" aria-hidden="true" />}
              onClick={() => openModalWithContext('add_reservation', { unitId: unit.id })}
            >
              حجز الوحدة الآن
            </PrimaryButton>
          ) : null
        }
      />

      <MetricStrip
        columns={4}
        items={[
          { label: 'سعر البيع المعتمد', value: formatCurrency(unit.price), tone: 'accent' },
          { label: 'المساحة الإجمالية', value: `${unit.areaSqm} م²`, sublabel: `${formatCurrency(unit.price / unit.areaSqm)} / م²` },
          { label: 'الحالة الحالية', value: UNIT_STATUS_META[unit.status].label, tone: UNIT_STATUS_META[unit.status].tone },
          { label: 'هامش الربح المتوقع', value: `${marginPct}%`, sublabel: formatCurrency(margin), tone: 'positive' },
        ]}
      />

      <AppleSection title="الارتباط التعاقدي والمواصفات">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2.5">
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">المبنى</span>
              <span className="font-mono-num font-medium">مبنى {unit.buildingCode}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">الطابق</span>
              <span className="font-mono-num font-medium">{unit.floor}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6E6E73]">الإطلالة</span>
              <span className="font-medium">{unit.view}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">العميل المرتبط</span>
              {linkedCustomer ? (
                <button
                  type="button"
                  onClick={() => navigate(`/customers/${linkedCustomer.id}`)}
                  className="font-semibold text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                >
                  {linkedCustomer.name}
                </button>
              ) : (
                <span className="text-[#86868B]">غير مرتبطة بعميل بعد</span>
              )}
            </div>
            <div className="flex justify-between py-2 border-b border-black/[0.05] dark:border-white/[0.07]">
              <span className="text-[#6E6E73]">تكلفة الإنشاء التقديرية</span>
              <span className="font-mono-num font-medium">{formatCurrency(unit.cost)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6E6E73]">معرّف المشروع</span>
              <button
                type="button"
                onClick={() => navigate(`/projects/${unit.projectId}`)}
                className="font-mono-num text-[#0071E3] hover:underline"
              >
                {unit.projectId}
              </button>
            </div>
          </div>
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
    if (status === 'available') {
      return `${base} ${ring} bg-[#16A34A]/[0.08] border-[#16A34A]/30 hover:bg-[#16A34A]/[0.14] text-[#1D1D1F] dark:text-[#F5F5F7]`;
    }
    if (status === 'reserved') {
      return `${base} ${ring} bg-[#D97706]/[0.09] border-[#D97706]/30 hover:bg-[#D97706]/[0.15] text-[#1D1D1F] dark:text-[#F5F5F7]`;
    }
    return `${base} ${ring} bg-black/[0.04] dark:bg-white/[0.06] border-black/[0.08] dark:border-white/[0.1] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D]`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="مخطط الوحدات التفاعلي"
        subtitle="عرض بصري فوري للطوابق وحالة الإتاحة مع معاينة فورية وحجز مباشر"
      />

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

        <div className="flex items-center gap-4 text-xs">
          <StatusText label="متاحة للبيع" tone="positive" />
          <span className="text-[#86868B]" aria-hidden="true">·</span>
          <StatusText label="محجوزة" tone="warning" />
          <span className="text-[#86868B]" aria-hidden="true">·</span>
          <StatusText label="مباعة" tone="neutral" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <AppleSection
          className="lg:col-span-8"
          title={`توزيع طوابق مبنى ${selectedBuilding}`}
          subtitle={buildingUnits[0]?.projectName}
        >
          <div className="space-y-5">
            {floors.map((floor) => {
              const rowUnits = buildingUnits.filter((u) => u.floor === floor);
              return (
                <div key={floor} className="space-y-2">
                  <div className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
                    الطابق {floor}
                  </div>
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
                        <div className="mt-1.5 text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                          {u.type} · {u.areaSqm} م²
                        </div>
                        <div className="mt-1 font-mono-num text-xs font-medium">
                          {formatCompactCurrency(u.price)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>

        {/* Inspector Panel */}
        <AppleSection
          className="lg:col-span-4 lg:sticky lg:top-20"
          title={selectedUnit ? `معاينة الوحدة ${selectedUnit.code}` : 'اختر وحدة للمعاينة'}
          subtitle={selectedUnit?.id}
        >
          {selectedUnit ? (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#6E6E73]">السعر</span>
                <span className="font-mono-num text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {formatCurrency(selectedUnit.price)}
                </span>
              </div>

              <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-xs">
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6E6E73]">الحالة</span>
                  <StatusText
                    label={UNIT_STATUS_META[selectedUnit.status].label}
                    tone={UNIT_STATUS_META[selectedUnit.status].tone}
                  />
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
                  <PrimaryButton
                    icon={<KeyRound className="w-4 h-4" aria-hidden="true" />}
                    onClick={() => openModalWithContext('add_reservation', { unitId: selectedUnit.id })}
                  >
                    حجز هذه الوحدة
                  </PrimaryButton>
                )}
                <SecondaryButton onClick={() => navigate(`/units/${selectedUnit.id}`)}>
                  فتح الملف الكامل للوحدة
                </SecondaryButton>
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
