import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Cloud,
  Download,
  FileSpreadsheet,
  Lock,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Shield,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useErp } from '../context/ErpContext';
import { formatArabicDate } from '../config/branding';
import { PERMISSIONS_MATRIX, PERMISSION_RESOURCES } from '../data/permissionsMatrix';
import { ROLE_DEFINITIONS, ROLE_ORDER } from '../data/sitemap';
import { CostAllocationBasis, RoleId } from '../types/erp';
import {
  computeBalanceSheet,
  computeIncomeStatement,
  computePostableTrialBalance,
} from '../utils/accountingEngine';
import {
  computeProjectCostInventory,
  computeUnitProfitability,
  exportRowsToCsv,
  exportRowsToExcel,
  formatCompactSar,
  formatSar,
  getPermissionCountForRole,
  getRoutesForRole,
  hasPermission,
} from '../utils/erpLogic';
import {
  selectProjectAccountingSummary,
  selectVatReturnSummary,
} from '../utils/selectors';
import {
  AppleButton,
  AppleCard,
  AppleKpiCard,
  Badge,
  DataTable,
  EmptyState,
  PageHeader,
} from '../components/ui/ApplePrimitives';

const CHART_PALETTE = ['#0071E3', '#34C759', '#5856D6', '#FF9500', '#AF52DE', '#00C7BE', '#FF3B30'];

// ==========================================
// 1. COSTING VIEWS (4 COMPLETELY DISTINCT ROUTES)
// ==========================================
export function CostingViews({ subpath }: { subpath: string }) {
  const {
    projects,
    units,
    contracts,
    installments,
    journals,
    vendorInvoices,
    projectCosts,
    projectAllocationBasis,
    setProjectAllocationBasis,
    todayIso,
    navigate,
    openModalWithContext,
  } = useErp();

  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [soldOnly, setSoldOnly] = useState<boolean>(false);
  const [search, setSearch] = useState('');

  // 1a. /costing/project-costs — Capitalized PC- transactions & category donut
  if (subpath === '/costing/project-costs') {
    const filteredCosts = projectCosts.filter((pc) => {
      if (projectFilter !== 'all' && pc.projectId !== projectFilter) return false;
      if (categoryFilter !== 'all' && pc.category !== categoryFilter) return false;
      return true;
    });

    const totalCapitalized = filteredCosts.reduce((s, c) => s + c.amount, 0);
    const byCategory = useMemo(() => {
      const map = new Map<string, number>();
      for (const c of filteredCosts) {
        map.set(c.category, (map.get(c.category) || 0) + c.amount);
      }
      return Array.from(map.entries()).map(([name, value], i) => ({
        name,
        value,
        color: CHART_PALETTE[i % CHART_PALETTE.length],
      }));
    }, [filteredCosts]);

    const categories = ['أراضي وتصاريح', 'أعمال إنشائية', 'تشطيبات', 'استشارات هندسية', 'بنية تحتية'];

    return (
      <div className="space-y-6">
        <PageHeader
          title="تكاليف المشاريع الرأسمالية (WIP — 1201)"
          subtitle="سجل جميع حركات التكاليف الرأسمالية المرتبطة بمستخلصات المقاولين والإنشاءات"
          actions={
            <AppleButton onClick={() => openModalWithContext('add_vendor_invoice')}>
              <Plus className="w-4 h-4" />
              إضافة مستخلص تكلفة
            </AppleButton>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AppleCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
              توزيع التكاليف حسب البند
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                    {byCategory.map((e) => (
                      <Cell key={e.name} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </AppleCard>

          <AppleCard className="p-5 lg:col-span-2 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AppleKpiCard label="إجمالي التكاليف المفلترة" value={formatCompactSar(totalCapitalized)} tone="blue" />
              <AppleKpiCard label="عدد حركات التكلفة" value={String(filteredCosts.length)} tone="neutral" />
              <AppleKpiCard label="المشاريع المشمولة" value={String(new Set(filteredCosts.map((c) => c.projectId)).size)} tone="green" />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label="تصفية المشروع"
                className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
              >
                <option value="all">جميع المشاريع</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="تصفية بند التكلفة"
                className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
              >
                <option value="all">جميع البنود</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <AppleButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  exportRowsToCsv(
                    `project-costs-${todayIso}.csv`,
                    ['الكود', 'التاريخ', 'المشروع', 'البند', 'المورد', 'المرجع', 'المبلغ'],
                    filteredCosts.map((c) => [c.id, c.date, c.projectName, c.category, c.vendorName, c.reference, c.amount])
                  )
                }
              >
                تصدير CSV
              </AppleButton>
            </div>
          </AppleCard>
        </div>

        <DataTable
          headers={['رقم الحركة', 'التاريخ', 'المشروع', 'البند', 'المقاول / المورد', 'المرجع', 'القيمة المرسملة']}
          rows={filteredCosts.map((c) => [
            <span key={`${c.id}-id`} className="font-mono-num text-xs font-semibold text-[#0071E3]">
              {c.id}
            </span>,
            <span key={`${c.id}-d`} className="font-mono-num text-xs text-[#6E6E73]">
              {c.date}
            </span>,
            <span key={`${c.id}-p`} className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {c.projectName}
            </span>,
            <Badge key={`${c.id}-cat`} tone="blue">
              {c.category}
            </Badge>,
            <span key={`${c.id}-v`} className="text-xs text-[#6E6E73]">
              {c.vendorName}
            </span>,
            <span key={`${c.id}-desc`} className="font-mono-num text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
              {c.reference}
            </span>,
            <span key={`${c.id}-amt`} className="font-mono-num text-xs font-bold">
              {formatSar(c.amount)}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 1b. /costing/profitability — Project Profitability Comparison
  if (subpath === '/costing/profitability') {
    const summary = selectProjectAccountingSummary(projects, contracts, installments, journals, vendorInvoices, units);
    const totalRev = summary.reduce((s, r) => s + r.revenue, 0);
    const totalCogs = summary.reduce((s, r) => s + r.cogs, 0);
    const totalGross = totalRev - totalCogs;
    const avgMargin = totalRev > 0 ? ((totalGross / totalRev) * 100).toFixed(1) : '0.0';

    return (
      <div className="space-y-6">
        <PageHeader
          title="ربحية المشاريع العقارية"
          subtitle="مقارنة الإيرادات التعاقدية مقابل تكلفة الوحدات المباعة (COGS) وهامش الربح الإجمالي لكل مشروع"
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <AppleKpiCard label="إجمالي إيرادات المشاريع" value={formatCompactSar(totalRev)} tone="blue" />
          <AppleKpiCard label="تكلفة المبيعات (COGS)" value={formatCompactSar(totalCogs)} tone="neutral" />
          <AppleKpiCard label="إجمالي مجمل الربح" value={formatCompactSar(totalGross)} tone="green" />
          <AppleKpiCard label="متوسط هامش الربح" value={`${avgMargin}%`} tone="green" />
        </div>

        <AppleCard className="p-5">
          <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-4">
            مقارنة الإيرادات والتكلفة ومجمل الربح بين المشاريع
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.map((s) => ({
                  name: s.project.name,
                  الإيرادات: s.revenue,
                  التكلفة: s.cogs,
                  مجمل_الربح: s.grossProfit,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}M`} />
                <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                <Legend />
                <Bar dataKey="الإيرادات" fill="#0071E3" radius={[6, 6, 0, 0]} />
                <Bar dataKey="التكلفة" fill="#FF9500" radius={[6, 6, 0, 0]} />
                <Bar dataKey="مجمل_الربح" name="مجمل الربح" fill="#34C759" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppleCard>

        <DataTable
          headers={['المشروع', 'الوحدات المباعة', 'إيرادات العقود', 'تكلفة المباع', 'مجمل الربح', 'هامش الربح %', 'المتحصل الفعلي']}
          rows={summary.map((row) => [
            <button
              key={`${row.project.id}-n`}
              type="button"
              onClick={() => navigate(`/projects/${row.project.id}`)}
              className="text-sm font-semibold text-[#0071E3] hover:underline"
            >
              {row.project.name}
            </button>,
            <span key={`${row.project.id}-u`} className="font-mono-num text-xs">
              {row.soldUnitsCount} / {row.totalUnitsCount}
            </span>,
            <span key={`${row.project.id}-rev`} className="font-mono-num text-xs font-semibold">
              {formatSar(row.revenue)}
            </span>,
            <span key={`${row.project.id}-cogs`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatSar(row.cogs)}
            </span>,
            <span key={`${row.project.id}-gp`} className="font-mono-num text-xs font-bold text-[#248A3D] dark:text-[#30D158]">
              {formatSar(row.grossProfit)}
            </span>,
            <Badge key={`${row.project.id}-m`} tone={row.grossMarginPct >= 25 ? 'green' : 'amber'}>
              {row.grossMarginPct}%
            </Badge>,
            <span key={`${row.project.id}-col`} className="font-mono-num text-xs">
              {formatSar(row.collected)}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 1c. /costing/units — ALL Units (never sliced to 14!) + Sold Only toggle
  if (subpath === '/costing/units') {
    const q = search.trim().toLowerCase();
    const filteredUnits = units.filter((u) => {
      if (soldOnly && u.status !== 'sold') return false;
      if (projectFilter !== 'all' && u.projectId !== projectFilter) return false;
      if (!q) return true;
      return `${u.code} ${u.projectName} ${u.type} ${u.id}`.toLowerCase().includes(q);
    });

    const profList = filteredUnits.map((u) => ({ unit: u, prof: computeUnitProfitability(u) }));
    const sumNet = profList.reduce((s, x) => s + x.prof.netProfit, 0);

    return (
      <div className="space-y-6">
        <PageHeader
          title="تكاليف وربحية الوحدات العقارية"
          subtitle={`عرض جميع الوحدات (${filteredUnits.length} من أصل ${units.length} وحدة) مع احتساب التكلفة الموزعة وعمولة البيع (1.5%) ونصيب التسويق (1.2%)`}
          actions={
            <AppleButton
              variant="secondary"
              onClick={() =>
                exportRowsToCsv(
                  `unit-profitability-${todayIso}.csv`,
                  ['الوحدة', 'المشروع', 'الحالة', 'السعر', 'التكلفة الموزعة', 'العمولة', 'التسويق', 'صافي الربح', 'الهامش %'],
                  profList.map(({ unit, prof }) => [
                    unit.code,
                    unit.projectName,
                    unit.status,
                    unit.price,
                    unit.cost,
                    prof.salesCommission,
                    prof.marketingShare,
                    prof.netProfit,
                    prof.netMarginPct,
                  ])
                )
              }
            >
              تصدير CSV
            </AppleButton>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <AppleKpiCard label="عدد الوحدات المعروضة" value={String(filteredUnits.length)} hint={`من إجمالي ${units.length} وحدة`} tone="blue" />
          <AppleKpiCard
            label="إجمالي القيمة البيعية"
            value={formatCompactSar(filteredUnits.reduce((s, u) => s + u.price, 0))}
            tone="neutral"
          />
          <AppleKpiCard label="إجمالي صافي الربح التقديري" value={formatCompactSar(sumNet)} tone="green" />
        </div>

        <AppleCard className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برمز الوحدة أو المشروع…"
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
            />
          </div>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="المشروع"
            className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
          >
            <option value="all">جميع المشاريع</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] cursor-pointer">
            <input
              type="checkbox"
              checked={soldOnly}
              onChange={(e) => setSoldOnly(e.target.checked)}
              className="accent-[#0071E3]"
            />
            المباعة فقط
          </label>
        </AppleCard>

        <DataTable
          headers={['الوحدة', 'المشروع', 'الحالة', 'سعر البيع', 'التكلفة الموزعة', 'عمولة 1.5%', 'تسويق 1.2%', 'صافي الربح', 'الهامش %']}
          rows={profList.map(({ unit, prof }) => [
            <button
              key={`${unit.id}-c`}
              type="button"
              onClick={() => navigate(`/units/${unit.id}`)}
              className="font-mono-num text-xs font-semibold text-[#0071E3] hover:underline"
            >
              {unit.code}
            </button>,
            <span key={`${unit.id}-p`} className="text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
              {unit.projectName}
            </span>,
            <Badge
              key={`${unit.id}-st`}
              tone={unit.status === 'sold' ? 'blue' : unit.status === 'reserved' ? 'amber' : unit.status === 'available' ? 'green' : 'neutral'}
            >
              {unit.status === 'sold' ? 'مباعة' : unit.status === 'reserved' ? 'محجوزة' : unit.status === 'available' ? 'متاحة' : 'موقوفة'}
            </Badge>,
            <span key={`${unit.id}-pr`} className="font-mono-num text-xs font-semibold">
              {formatSar(unit.price)}
            </span>,
            <span key={`${unit.id}-co`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatSar(unit.cost)}
            </span>,
            <span key={`${unit.id}-cm`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatSar(prof.salesCommission)}
            </span>,
            <span key={`${unit.id}-mk`} className="font-mono-num text-xs text-[#6E6E73]">
              {formatSar(prof.marketingShare)}
            </span>,
            <span key={`${unit.id}-np`} className="font-mono-num text-xs font-bold text-[#248A3D] dark:text-[#30D158]">
              {formatSar(prof.netProfit)}
            </span>,
            <Badge key={`${unit.id}-mg`} tone={prof.netMarginPct >= 20 ? 'green' : 'amber'}>
              {prof.netMarginPct}%
            </Badge>,
          ])}
        />
      </div>
    );
  }

  // 1d. /costing/inventory — WIP, Inventory, COGS, Completion Provision & Allocation Basis
  const basisOptions: { value: CostAllocationBasis; label: string }[] = [
    { value: 'area', label: 'حسب المساحة (م²)' },
    { value: 'value', label: 'حسب القيمة البيعية' },
    { value: 'unit_type', label: 'حسب نوع الوحدة' },
    { value: 'building', label: 'حسب المبنى' },
  ];

  const invRows = projects.map((p) => {
    const basis = projectAllocationBasis[p.id] || 'area';
    const pUnits = units.filter((u) => u.projectId === p.id);
    const inv = computeProjectCostInventory(p, pUnits, basis);
    return { project: p, basis, inv };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="مخزون الوحدات وتوزيع التكاليف ومخصص الاستكمال"
        subtitle="فصل المنصرف الفعلي بين تكلفة الوحدات المباعة (5101) والمخزون المتبقي (1201) ومخصص استكمال المشاريع (2111)"
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <AppleKpiCard
          label="إجمالي تكلفة المباع (COGS)"
          value={formatCompactSar(invRows.reduce((s, r) => s + r.inv.cogsTotal, 0))}
          tone="blue"
        />
        <AppleKpiCard
          label="المخزون العقاري المتبقي (WIP)"
          value={formatCompactSar(invRows.reduce((s, r) => s + r.inv.remainingInventoryWip, 0))}
          tone="green"
        />
        <AppleKpiCard
          label="مخصص الاستكمال (2111)"
          value={formatCompactSar(invRows.reduce((s, r) => s + r.inv.completionProvision, 0))}
          hint="التزام استكمال الوحدات المباعة"
          tone="amber"
        />
        <AppleKpiCard
          label="إجمالي الميزانيات التقديرية"
          value={formatCompactSar(projects.reduce((s, p) => s + p.totalBudget, 0))}
          tone="neutral"
        />
      </div>

      <DataTable
        headers={['المشروع', 'أساس التوزيع', 'المنصرف الفعلي', 'نسبة المباع', 'تكلفة المباع (COGS)', 'المخزون المتبقي (WIP)', 'مخصص الاستكمال (2111)']}
        rows={invRows.map(({ project, basis, inv }) => [
          <span key={`${project.id}-n`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
            {project.name}
          </span>,
          <select
            key={`${project.id}-b`}
            value={basis}
            onChange={(e) => setProjectAllocationBasis(project.id, e.target.value as CostAllocationBasis)}
            aria-label={`أساس توزيع التكلفة لمشروع ${project.name}`}
            className="h-8 px-2 rounded-lg bg-[#F5F5F7] dark:bg-white/[0.08] text-xs font-medium outline-none"
          >
            {basisOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>,
          <span key={`${project.id}-sp`} className="font-mono-num text-xs">
            {formatCompactSar(project.spentCost)}
          </span>,
          <Badge key={`${project.id}-sr`} tone="blue">
            {inv.soldSharePct}%
          </Badge>,
          <span key={`${project.id}-cg`} className="font-mono-num text-xs font-semibold">
            {formatCompactSar(inv.cogsTotal)}
          </span>,
          <span key={`${project.id}-wip`} className="font-mono-num text-xs font-semibold text-[#248A3D] dark:text-[#30D158]">
            {formatCompactSar(inv.remainingInventoryWip)}
          </span>,
          <span key={`${project.id}-prov`} className="font-mono-num text-xs font-bold text-[#FF9500]">
            {formatCompactSar(inv.completionProvision)}
          </span>,
        ])}
      />
    </div>
  );
}

// ==========================================
// 2. OPERATIONS VIEWS (ALL 8 ROUTES LIVE & INTERACTIVE)
// ==========================================
export function OperationsViews({ subpath }: { subpath: string }) {
  const {
    vendors,
    vendorInvoices,
    expenses,
    payrollRuns,
    advances,
    commissions,
    fixedAssets,
    taxCodes,
    accounts,
    todayIso,
    role,
    openModalWithContext,
    payVendorInvoice,
    createPayrollRun,
    advancePayrollRun,
    approveCommission,
    payCommission,
    runMonthlyDepreciation,
    updateTaxCode,
  } = useErp();

  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const canManageOps = hasPermission(role, 'vendors_invoices', 'create') || hasPermission(role, 'journal_entries', 'create');
  const canApproveOps = hasPermission(role, 'vendors_invoices', 'approve') || hasPermission(role, 'journal_entries', 'approve');

  // 2a. /operations/vendors
  if (subpath === '/operations/vendors') {
    const selectedVendor = vendors.find((v) => v.id === selectedVendorId) || null;
    const vendorInvs = selectedVendor
      ? vendorInvoices.filter((inv) => inv.vendorId === selectedVendor.id || inv.vendorName === selectedVendor.name)
      : [];

    return (
      <div className="space-y-6">
        <PageHeader
          title="سجل الموردين والمقاولين"
          subtitle={`${vendors.length} مقاول ومورد معتمد مع متابعة أرصدة المستخلصات`}
          actions={
            canManageOps ? (
              <AppleButton onClick={() => openModalWithContext('add_vendor')}>
                <Plus className="w-4 h-4" />
                مورد / مقاول جديد
              </AppleButton>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={selectedVendor ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <DataTable
              headers={['المورد / المقاول', 'التخصص', 'السجل التجاري', 'الرصيد المستحق', 'إجمالي الفواتير', 'تفاصيل']}
              rows={vendors.map((v) => [
                <span key={`${v.id}-n`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {v.name}
                </span>,
                <Badge key={`${v.id}-sp`} tone="neutral">
                  {v.specialty}
                </Badge>,
                <span key={`${v.id}-cr`} className="font-mono-num text-xs text-[#6E6E73]">
                  {v.crNumber}
                </span>,
                <span key={`${v.id}-bal`} className="font-mono-num text-xs font-bold text-[#FF9500]">
                  {formatSar(v.balanceDue)}
                </span>,
                <span key={`${v.id}-tot`} className="font-mono-num text-xs">
                  {formatCompactSar(v.totalBilled)}
                </span>,
                <AppleButton key={`${v.id}-btn`} size="sm" variant="ghost" onClick={() => setSelectedVendorId(v.id)}>
                  عرض المستخلصات
                </AppleButton>,
              ])}
            />
          </div>

          {selectedVendor && (
            <AppleCard className="p-5 space-y-4 h-fit">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div>
                  <div className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">{selectedVendor.name}</div>
                  <div className="text-xs text-[#6E6E73]">{selectedVendor.specialty}</div>
                </div>
                <AppleButton size="sm" variant="ghost" onClick={() => setSelectedVendorId(null)}>
                  إغلاق
                </AppleButton>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
                  <div className="text-[#6E6E73]">الرصيد المستحق</div>
                  <div className="font-mono-num font-bold text-sm mt-0.5">{formatSar(selectedVendor.balanceDue)}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.04]">
                  <div className="text-[#6E6E73]">عدد الفواتير</div>
                  <div className="font-mono-num font-bold text-sm mt-0.5">{vendorInvs.length}</div>
                </div>
              </div>
              <div className="space-y-2">
                {vendorInvs.length === 0 ? (
                  <div className="text-xs text-[#86868B]">لا توجد مستخلصات مسجلة لهذا المورد بعد.</div>
                ) : (
                  vendorInvs.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-mono-num font-semibold">{inv.invoiceNo || inv.id}</div>
                        <div className="text-[#6E6E73]">{inv.projectName} · {inv.dueDate}</div>
                      </div>
                      <div className="text-left">
                        <div className="font-mono-num font-bold">{formatSar(inv.amount)}</div>
                        <Badge tone={inv.status === 'مسددة' ? 'green' : 'amber'}>{inv.status}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </AppleCard>
          )}
        </div>
      </div>
    );
  }

  // 2b. /operations/invoices
  if (subpath === '/operations/invoices') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="مستخلصات وفواتير الموردين"
          subtitle="تسجيل مستخلصات المقاولين مع احتساب محجوز الضمان (2104) وترحيل القيد آلياً على المشروع"
          actions={
            canManageOps ? (
              <AppleButton onClick={() => openModalWithContext('add_vendor_invoice')}>
                <Plus className="w-4 h-4" />
                مستخلص / فاتورة جديدة
              </AppleButton>
            ) : undefined
          }
        />

        <DataTable
          headers={['رقم المستخلص', 'المورد', 'المشروع', 'تاريخ الاستحقاق', 'القيمة', 'محجوز الضمان', 'الحالة', 'سداد']}
          rows={vendorInvoices.map((inv) => [
            <span key={`${inv.id}-i`} className="font-mono-num text-xs font-semibold">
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
            <Badge key={`${inv.id}-s`} tone={inv.status === 'مسددة' ? 'green' : 'amber'}>
              {inv.status}
            </Badge>,
            inv.status !== 'مسددة' && canManageOps ? (
              <AppleButton key={`${inv.id}-pay`} size="sm" onClick={() => payVendorInvoice(inv.id)}>
                سداد بنكي
              </AppleButton>
            ) : (
              <span key={`${inv.id}-ok`} className="text-xs text-[#248A3D]">
                مسدد
              </span>
            ),
          ])}
        />
      </div>
    );
  }

  // 2c. /operations/expenses
  if (subpath === '/operations/expenses') {
    const byCat = useMemo(() => {
      const map = new Map<string, number>();
      for (const e of expenses) {
        map.set(e.category, (map.get(e.category) || 0) + e.amount);
      }
      return Array.from(map.entries()).map(([name, value], i) => ({
        name,
        value,
        color: CHART_PALETTE[i % CHART_PALETTE.length],
      }));
    }, [expenses]);

    return (
      <div className="space-y-6">
        <PageHeader
          title="المصروفات التشغيلية والتسويقية"
          subtitle="تسجيل المصروفات وترحيلها مباشرة على الحساب المحاسبي المختار والبنك مع تحديث فوري لتكلفة الاستحواذ (CAC)"
          actions={
            canManageOps ? (
              <AppleButton onClick={() => openModalWithContext('add_expense')}>
                <Plus className="w-4 h-4" />
                مصروف جديد
              </AppleButton>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AppleCard className="p-5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">توزيع المصروفات حسب الفئة</h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCat} dataKey="value" nameKey="name" innerRadius={46} outerRadius={74} paddingAngle={3}>
                    {byCat.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatSar(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </AppleCard>

          <AppleCard className="p-5 lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <AppleKpiCard
              label="إجمالي المصروفات المسجلة"
              value={formatCompactSar(expenses.reduce((s, e) => s + e.amount, 0))}
              hint={`${expenses.length} سند صرف`}
              tone="blue"
            />
            <AppleKpiCard
              label="مصروفات التسويق (5201)"
              value={formatCompactSar(
                expenses.filter((e) => e.accountCode === '5201' || e.category.includes('تسويق')).reduce((s, e) => s + e.amount, 0)
              )}
              hint="مرتبطة تلقائياً بتقرير CAC"
              tone="amber"
            />
          </AppleCard>
        </div>

        <DataTable
          headers={['التاريخ', 'الفئة', 'الحساب', 'مركز التكلفة', 'البيان', 'المبلغ', 'الحالة']}
          rows={expenses.map((e) => [
            <span key={`${e.id}-d`} className="font-mono-num text-xs text-[#6E6E73]">
              {e.date}
            </span>,
            <Badge key={`${e.id}-c`} tone="blue">
              {e.category}
            </Badge>,
            <span key={`${e.id}-ac`} className="font-mono-num text-xs text-[#6E6E73]">
              {e.accountCode || '5304'}
            </span>,
            <span key={`${e.id}-cc`} className="text-xs text-[#6E6E73]">
              {e.costCenter || e.projectName}
            </span>,
            <span key={`${e.id}-ds`} className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {e.description}
            </span>,
            <span key={`${e.id}-a`} className="font-mono-num text-xs font-bold">
              {formatSar(e.amount)}
            </span>,
            <Badge key={`${e.id}-st`} tone={e.status === 'معتمد' ? 'green' : 'amber'}>
              {e.status}
            </Badge>,
          ])}
        />
      </div>
    );
  }

  // 2d. /operations/payroll
  if (subpath === '/operations/payroll') {
    const currentMonthId = todayIso.slice(0, 7);
    const hasCurrentRun = payrollRuns.some((r) => r.month === currentMonthId);

    return (
      <div className="space-y-6">
        <PageHeader
          title="مسيرات الرواتب الشهرية"
          subtitle="احتساب الرواتب والخصم التلقائي لأقساط السلف النشطة (1103) مع دورة اعتماد: مسودة ← استحقاق ← صرف بنكي"
          actions={
            canManageOps ? (
              <AppleButton
                onClick={() => createPayrollRun(currentMonthId, `مسير رواتب ${currentMonthId}`)}
                disabled={hasCurrentRun}
              >
                <Plus className="w-4 h-4" />
                {hasCurrentRun ? 'تم إنشاء مسير الشهر الحالي' : `إنشاء مسير ${currentMonthId}`}
              </AppleButton>
            ) : undefined
          }
        />

        <DataTable
          headers={['المسير', 'الشهر', 'عدد الموظفين', 'إجمالي الرواتب', 'استقطاع السلف', 'الصافي للصرف', 'الحالة', 'الإجراء']}
          rows={payrollRuns.map((run) => [
            <span key={`${run.id}-l`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {run.label}
            </span>,
            <span key={`${run.id}-m`} className="font-mono-num text-xs text-[#6E6E73]">
              {run.month}
            </span>,
            <span key={`${run.id}-e`} className="font-mono-num text-xs">
              {run.employeesCount}
            </span>,
            <span key={`${run.id}-g`} className="font-mono-num text-xs font-semibold">
              {formatSar(run.grossTotal)}
            </span>,
            <span key={`${run.id}-d`} className="font-mono-num text-xs text-[#FF9500]">
              −{formatSar(run.advanceDeductions)}
            </span>,
            <span key={`${run.id}-n`} className="font-mono-num text-xs font-bold text-[#248A3D]">
              {formatSar(run.netTotal)}
            </span>,
            <Badge
              key={`${run.id}-s`}
              tone={run.status === 'مصروف' ? 'green' : run.status === 'معتمد' ? 'blue' : 'amber'}
            >
              {run.status === 'مصروف' ? 'تم الصرف البنكي' : run.status === 'معتمد' ? 'استحقاق معتمد' : 'مسودة'}
            </Badge>,
            run.status !== 'مصروف' && canManageOps ? (
              <AppleButton key={`${run.id}-act`} size="sm" onClick={() => advancePayrollRun(run.id)}>
                {run.status === 'مسودة' ? 'اعتماد استحقاق' : 'صرف بنكي'}
              </AppleButton>
            ) : (
              <span key={`${run.id}-done`} className="text-xs text-[#248A3D]">
                مكتمل
              </span>
            ),
          ])}
        />
      </div>
    );
  }

  // 2e. /operations/advances
  if (subpath === '/operations/advances') {
    const activeTotal = advances.filter((a) => a.status === 'نشط').reduce((s, a) => s + a.remainingAmount, 0);
    return (
      <div className="space-y-6">
        <PageHeader
          title="سلف وعهد الموظفين (1103)"
          subtitle={`إجمالي رصيد السلف القائمة: ${formatSar(activeTotal)} — تُستقطع الأقساط الشهرية تلقائياً عند صرف مسير الرواتب`}
          actions={
            canManageOps ? (
              <AppleButton onClick={() => openModalWithContext('add_advance')}>
                <Plus className="w-4 h-4" />
                سلفة جديدة
              </AppleButton>
            ) : undefined
          }
        />

        <DataTable
          headers={['المعرف', 'الموظف', 'تاريخ الصرف', 'مبلغ السلفة', 'القسط الشهري', 'المتبقي', 'السبب', 'الحالة']}
          rows={advances.map((a) => [
            <span key={`${a.id}-i`} className="font-mono-num text-xs text-[#6E6E73]">
              {a.id}
            </span>,
            <span key={`${a.id}-n`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {a.employeeName}
            </span>,
            <span key={`${a.id}-d`} className="font-mono-num text-xs">
              {a.date}
            </span>,
            <span key={`${a.id}-t`} className="font-mono-num text-xs font-semibold">
              {formatSar(a.totalAmount)}
            </span>,
            <span key={`${a.id}-m`} className="font-mono-num text-xs">
              {formatSar(a.monthlyDeduction)}
            </span>,
            <span key={`${a.id}-r`} className="font-mono-num text-xs font-bold text-[#0071E3]">
              {formatSar(a.remainingAmount)}
            </span>,
            <span key={`${a.id}-rs`} className="text-xs text-[#6E6E73]">
              {a.reason}
            </span>,
            <Badge key={`${a.id}-st`} tone={a.status === 'مسدد' ? 'green' : 'amber'}>
              {a.status}
            </Badge>,
          ])}
        />
      </div>
    );
  }

  // 2f. /operations/commissions
  if (subpath === '/operations/commissions') {
    const statusLabel: Record<string, string> = { due: 'مستحقة', approved: 'معتمدة', paid: 'مصروفة' };
    return (
      <div className="space-y-6">
        <PageHeader
          title="عمولات المبيعات والوسطاء (5202 & 2108)"
          subtitle="احتساب العمولات تلقائياً عند توقيع العقود مع مسار الاعتماد والصرف البنكي"
        />

        <DataTable
          headers={['المستفيد', 'رقم العقد', 'الوحدة', 'قيمة العقد', 'النسبة', 'مبلغ العمولة', 'الحالة', 'إجراء']}
          rows={commissions.map((c) => [
            <div key={`${c.id}-e`}>
              <div className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">{c.beneficiary}</div>
              <div className="text-[11px] text-[#6E6E73]">{c.roleLabel}</div>
            </div>,
            <span key={`${c.id}-ct`} className="font-mono-num text-xs text-[#0071E3]">
              {c.contractNumber}
            </span>,
            <span key={`${c.id}-p`} className="font-mono-num text-xs text-[#6E6E73]">
              {c.unitId}
            </span>,
            <span key={`${c.id}-sv`} className="font-mono-num text-xs">
              {formatSar(c.contractValue)}
            </span>,
            <span key={`${c.id}-rt`} className="font-mono-num text-xs">
              {c.rate}%
            </span>,
            <span key={`${c.id}-am`} className="font-mono-num text-xs font-bold">
              {formatSar(c.amount)}
            </span>,
            <Badge key={`${c.id}-st`} tone={c.status === 'paid' ? 'green' : c.status === 'approved' ? 'blue' : 'amber'}>
              {statusLabel[c.status] || c.status}
            </Badge>,
            <div key={`${c.id}-act`} className="flex items-center gap-1.5">
              {canApproveOps && c.status === 'due' && (
                <AppleButton size="sm" variant="secondary" onClick={() => approveCommission(c.id)}>
                  اعتماد
                </AppleButton>
              )}
              {canManageOps && c.status === 'approved' && (
                <AppleButton size="sm" onClick={() => payCommission(c.id)}>
                  صرف بنكي
                </AppleButton>
              )}
              {c.status === 'paid' && <span className="text-xs text-[#248A3D]">مصروفة</span>}
            </div>,
          ])}
        />
      </div>
    );
  }

  // 2g. /operations/assets
  if (subpath === '/operations/assets') {
    const totalCost = fixedAssets.reduce((s, a) => s + a.cost, 0);
    const totalDep = fixedAssets.reduce((s, a) => s + a.accumulatedDepreciation, 0);
    const totalNbv = totalCost - totalDep;

    return (
      <div className="space-y-6">
        <PageHeader
          title="سجل الأصول الثابتة والإهلاك (1301 & 1390)"
          subtitle="إدارة الممتلكات والمعدات وتشغيل قيد الإهلاك الشهري (من حـ/ 5307 إلى حـ/ 1390)"
          actions={
            canManageOps ? (
              <AppleButton onClick={() => runMonthlyDepreciation()}>
                <Play className="w-4 h-4" />
                تشغيل إهلاك الشهر
              </AppleButton>
            ) : undefined
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <AppleKpiCard label="التكلفة التاريخية للأصول" value={formatCompactSar(totalCost)} tone="blue" />
          <AppleKpiCard label="مجمع الإهلاك (1390)" value={formatCompactSar(totalDep)} tone="amber" />
          <AppleKpiCard label="صافي القيمة الدفترية" value={formatCompactSar(totalNbv)} tone="green" />
        </div>

        <DataTable
          headers={['الأصل', 'التصنيف', 'تاريخ الشراء', 'العمر (أشهر)', 'التكلفة', 'مجمع الإهلاك', 'القيمة الدفترية', 'آخر إهلاك']}
          rows={fixedAssets.map((a) => [
            <span key={`${a.id}-n`} className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              {a.name}
            </span>,
            <Badge key={`${a.id}-c`} tone="neutral">
              {a.category}
            </Badge>,
            <span key={`${a.id}-p`} className="font-mono-num text-xs">
              {a.purchaseDate}
            </span>,
            <span key={`${a.id}-u`} className="font-mono-num text-xs">
              {a.usefulLifeMonths} شهر
            </span>,
            <span key={`${a.id}-co`} className="font-mono-num text-xs font-semibold">
              {formatSar(a.cost)}
            </span>,
            <span key={`${a.id}-ad`} className="font-mono-num text-xs text-[#FF9500]">
              {formatSar(a.accumulatedDepreciation)}
            </span>,
            <span key={`${a.id}-nb`} className="font-mono-num text-xs font-bold text-[#248A3D]">
              {formatSar(Math.max(0, a.cost - a.accumulatedDepreciation))}
            </span>,
            <span key={`${a.id}-ld`} className="font-mono-num text-xs text-[#6E6E73]">
              {a.lastDepreciationMonth || '—'}
            </span>,
          ])}
        />
      </div>
    );
  }

  // 2h. /operations/tax — Editable Saudi Tax Codes + Live VAT Return Summary
  const vatSummary = selectVatReturnSummary(accounts);
  return (
    <div className="space-y-6">
      <PageHeader
        title="إعدادات الضرائب والإقرار الضريبي (ZATCA)"
        subtitle="إدارة أكواد ضريبة القيمة المضافة (VAT) وضريبة التصرفات العقارية (RETT) وملخص الإقرار الضريبي المباشر من الأستاذ العام"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AppleKpiCard label="ضريبة المخرجات (2109)" value={formatCompactSar(vatSummary.vatOutput)} tone="amber" />
        <AppleKpiCard label="ضريبة المدخلات (1105)" value={formatCompactSar(vatSummary.vatInput)} tone="blue" />
        <AppleKpiCard
          label="صافي ضريبة القيمة المضافة المستحقة"
          value={formatCompactSar(vatSummary.netVatPayable)}
          hint="المخرجات − المدخلات"
          tone={vatSummary.netVatPayable > 0 ? 'red' : 'green'}
        />
        <AppleKpiCard label="ضريبة التصرفات العقارية (2110)" value={formatCompactSar(vatSummary.rettPayable)} hint="RETT 5%" tone="neutral" />
      </div>

      <DataTable
        headers={['الرمز الضريبي', 'الاسم', 'النطاق', 'الحساب المرتبط', 'النسبة %', 'الحالة', 'تفعيل / تعطيل']}
        rows={taxCodes.map((tc) => (
          [
            <span key={`${tc.id}-c`} className="font-mono-num text-xs font-bold text-[#0071E3]">
              {tc.code}
            </span>,
            <span key={`${tc.id}-n`} className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {tc.name}
            </span>,
            <span key={`${tc.id}-ap`} className="text-xs text-[#6E6E73]">
              {tc.appliesTo}
            </span>,
            <span key={`${tc.id}-gl`} className="font-mono-num text-xs">
              {tc.glAccountCode}
            </span>,
            <span key={`${tc.id}-rt`} className="font-mono-num text-xs font-semibold">
              {tc.ratePct}%
            </span>,
            <Badge key={`${tc.id}-st`} tone={tc.active ? 'green' : 'neutral'}>
              {tc.active ? 'نشط' : 'موقوف'}
            </Badge>,
            canManageOps ? (
              <AppleButton
                key={`${tc.id}-tog`}
                size="sm"
                variant="secondary"
                onClick={() => updateTaxCode(tc.id, { active: !tc.active })}
              >
                {tc.active ? 'إيقاف' : 'تفعيل'}
              </AppleButton>
            ) : (
              <span key={`${tc.id}-ro`} className="text-xs text-[#86868B]">
                —
              </span>
            ),
          ]
        ))}
      />
    </div>
  );
}

// ==========================================
// 3. EMPLOYEES VIEW (/employees)
// ==========================================
export function EmployeesView() {
  const { employees, role, openModalWithContext } = useErp();
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const canCreate = hasPermission(role, 'employees', 'create');

  const branches = useMemo(() => Array.from(new Set(employees.map((e) => e.branch || 'المركز الرئيسي'))), [employees]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      const empBranch = e.branch || 'المركز الرئيسي';
      if (branchFilter !== 'all' && empBranch !== branchFilter) return false;
      if (!q) return true;
      const roleName = ROLE_DEFINITIONS[e.roleId]?.name || e.roleId;
      return `${e.name} ${roleName} ${e.department} ${empBranch} ${e.email}`.toLowerCase().includes(q);
    });
  }, [branchFilter, employees, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="فريق العمل والموظفين"
        subtitle={`${employees.length} موظفاً موزعين على ${branches.length} فروع مع متابعة تحقيق مستهدفات المبيعات`}
        actions={
          canCreate ? (
            <AppleButton onClick={() => openModalWithContext('add_employee')}>
              <Plus className="w-4 h-4" />
              موظف جديد
            </AppleButton>
          ) : undefined
        }
      />

      <AppleCard className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم، الدور الوظيفي، القسم، أو البريد…"
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          aria-label="تصفية الفرع"
          className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
        >
          <option value="all">جميع الفروع ({branches.length})</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </AppleCard>

      <DataTable
        headers={['الموظف', 'الدور الوظيفي', 'القسم والفرع', 'الراتب الشهري', 'نسبة العمولة', 'تحقيق المستهدف', 'الحالة']}
        rows={filtered.map((emp) => {
          const pct =
            emp.targetSales && emp.targetSales > 0
              ? Math.min(100, Math.round(((emp.salesAchieved || 0) / emp.targetSales) * 100))
              : null;
          const roleName = ROLE_DEFINITIONS[emp.roleId]?.name || emp.roleId;
          return [
            <div key={`${emp.id}-n`}>
              <div className="font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">{emp.name}</div>
              <div className="text-[11px] text-[#6E6E73] font-mono-num">{emp.email}</div>
            </div>,
            <Badge key={`${emp.id}-r`} tone="blue">
              {roleName}
            </Badge>,
            <div key={`${emp.id}-d`} className="text-xs">
              <div className="text-[#1D1D1F] dark:text-[#F5F5F7]">{emp.department}</div>
              <div className="text-[#6E6E73]">{emp.branch || 'المركز الرئيسي'}</div>
            </div>,
            <span key={`${emp.id}-s`} className="font-mono-num text-xs font-semibold">
              {formatSar(emp.salary)}
            </span>,
            <span key={`${emp.id}-c`} className="font-mono-num text-xs">
              {emp.commissionRate}%
            </span>,
            pct !== null ? (
              <div key={`${emp.id}-t`} className="min-w-[120px] space-y-1">
                <div className="flex justify-between text-[11px] font-mono-num">
                  <span>{pct}%</span>
                  <span className="text-[#6E6E73]">{formatCompactSar(emp.salesAchieved || 0)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                  <div className="h-full rounded-full bg-[#34C759]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            ) : (
              <span key={`${emp.id}-na`} className="text-xs text-[#86868B]">
                إداري
              </span>
            ),
            <Badge key={`${emp.id}-st`} tone={emp.status === 'نشط' ? 'green' : 'amber'}>
              {emp.status}
            </Badge>,
          ];
        })}
      />
    </div>
  );
}

// ==========================================
// 4. ROLES & PERMISSIONS MATRIX (/roles)
// ==========================================
export function RolesMatrixView() {
  const [resourceFilter, setResourceFilter] = useState<string>('all');

  const filteredPerms = useMemo(() => {
    if (resourceFilter === 'all') return PERMISSIONS_MATRIX;
    return PERMISSIONS_MATRIX.filter((p) => p.resource === resourceFilter);
  }, [resourceFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="مصفوفة الأدوار والصلاحيات (RBAC)"
        subtitle="7 أدوار وظيفية مقفلة و 70 صلاحية عبر 19 مورداً مع فصل المهام المالي والرقابي"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {ROLE_ORDER.map((rId) => {
          const def = ROLE_DEFINITIONS[rId];
          return (
            <AppleCard key={rId} className="p-3.5 text-center space-y-1">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                <Lock className="w-3 h-3 text-[#0071E3]" />
                {def.shortName}
              </div>
              <div className="font-mono-num text-lg font-bold text-[#0071E3] dark:text-[#0A84FF]">
                {getPermissionCountForRole(rId)}
              </div>
              <div className="text-[10px] text-[#6E6E73] dark:text-[#98989D]">
                صلاحية · {getRoutesForRole(rId).length} صفحة
              </div>
            </AppleCard>
          );
        })}
      </div>

      <AppleCard className="p-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#6E6E73] ml-2">تصفية المورد:</span>
        <select
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          aria-label="تصفية المورد"
          className="h-9 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
        >
          <option value="all">جميع الموارد ({PERMISSION_RESOURCES.length})</option>
          {PERMISSION_RESOURCES.map((res) => (
            <option key={res.id} value={res.id}>
              {res.label}
            </option>
          ))}
        </select>
      </AppleCard>

      <DataTable
        headers={['الصلاحية', 'المورد', ...ROLE_ORDER.map((r) => ROLE_DEFINITIONS[r].shortName)]}
        rows={filteredPerms.map((perm) => [
          <div key={`${perm.id}-l`}>
            <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {perm.actionLabel} — {perm.resourceLabel}
            </div>
            <div className="font-mono-num text-[10px] text-[#86868B]">{perm.id}</div>
          </div>,
          <Badge key={`${perm.id}-res`} tone="neutral">
            {PERMISSION_RESOURCES.find((r) => r.id === perm.resource)?.label || perm.resourceLabel}
          </Badge>,
          ...ROLE_ORDER.map((rId) => (
            <span key={`${perm.id}-${rId}`} className="inline-flex justify-center w-full">
              {hasPermission(rId, perm.resource, perm.action) ? (
                <CheckCircle2 className="w-4 h-4 text-[#34C759]" />
              ) : (
                <span className="text-[#86868B]">—</span>
              )}
            </span>
          )),
        ])}
      />
    </div>
  );
}

// ==========================================
// 5. ACTIVITY LOG (/activity)
// ==========================================
export function ActivityLogView() {
  const { activities } = useErp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(() => Array.from(new Set(activities.map((a) => a.category))), [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return `${a.actor} ${a.action} ${a.entityRef} ${a.ipAddress || ''}`.toLowerCase().includes(q);
    });
  }, [activities, categoryFilter, search]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const day = /^\d{4}-\d{2}-\d{2}/.test(item.timestamp) ? item.timestamp.slice(0, 10) : 'اليوم';
      const arr = map.get(day) || [];
      arr.push(item);
      map.set(day, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="سجل النشاط والمراجعة (Audit Trail)"
        subtitle="توثيق فوري لجميع العمليات المالية والإدارية مجمّعاً حسب اليوم وعنوان الشبكة"
      />

      <AppleCard className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#86868B] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المستخدم، العملية، أو عنوان IP…"
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="تصفية القسم"
          className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium outline-none"
        >
          <option value="all">جميع الأقسام</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </AppleCard>

      {groupedByDate.length === 0 ? (
        <AppleCard className="p-8">
          <EmptyState title="لا توجد سجلات مطابقة" description="جرّب تغيير كلمات البحث أو التصنيف." />
        </AppleCard>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map(([day, items]) => (
            <div key={day} className="space-y-2">
              <div className="text-xs font-semibold text-[#6E6E73] dark:text-[#98989D] px-1">
                {/^\d{4}-\d{2}-\d{2}$/.test(day) ? formatArabicDate(day) : day} ({items.length} حركة)
              </div>
              <AppleCard className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {items.map((a) => (
                  <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{a.actor}</span>
                        <Badge tone="blue">{a.category}</Badge>
                        {a.operationType && <Badge tone="neutral">{a.operationType}</Badge>}
                      </div>
                      <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {a.action} — <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{a.entityRef}</span>
                      </div>
                    </div>
                    <div className="text-left font-mono-num text-[11px] text-[#86868B]">
                      <div>{a.timestamp}</div>
                      {a.ipAddress && <div>IP: {a.ipAddress}</div>}
                    </div>
                  </div>
                ))}
              </AppleCard>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 6. REPORTS CENTER (/reports — 16 REPORTS WITH CSV + EXCEL + PRINT)
// ==========================================
export function ReportsView() {
  const {
    customers,
    contracts,
    units,
    projects,
    installments,
    receipts,
    banks,
    accounts,
    journals,
    vendorInvoices,
    expenses,
    commissions,
    employees,
    todayIso,
    role,
  } = useErp();

  const canExport = hasPermission(role, 'reports', 'export') || hasPermission(role, 'financial_reports', 'export');
  const tb = useMemo(() => computePostableTrialBalance(accounts), [accounts]);
  const income = useMemo(() => computeIncomeStatement(accounts), [accounts]);
  const bs = useMemo(() => computeBalanceSheet(accounts), [accounts]);
  const projSummary = useMemo(
    () => selectProjectAccountingSummary(projects, contracts, installments, journals, vendorInvoices, units),
    [contracts, installments, journals, projects, units, vendorInvoices]
  );

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);

  const reportGroups: {
    group: string;
    reports: {
      id: string;
      title: string;
      desc: string;
      headers: string[];
      getRows: () => (string | number)[][];
    }[];
  }[] = [
    {
      group: 'تقارير المبيعات والعملاء',
      reports: [
        {
          id: 'rep-sales',
          title: 'تقرير عقود المبيعات',
          desc: `${contracts.length} عقد بيع موثق`,
          headers: ['رقم العقد', 'العميل', 'المشروع', 'الوحدة', 'القيمة', 'المسدد', 'الحالة'],
          getRows: () => contracts.map((c) => [c.contractNumber, c.customerName, projectById.get(c.projectId) || c.projectId, c.unitId, c.totalValue, c.paidAmount, c.status]),
        },
        {
          id: 'rep-crm',
          title: 'تقرير قاعدة العملاء والمراحل',
          desc: `${customers.length} عميل ومحتمل`,
          headers: ['المعرف', 'الاسم', 'الجوال', 'المرحلة', 'المصدر', 'المندوب', 'الميزانية'],
          getRows: () => customers.map((c) => [c.id, c.name, c.phone, c.stage, c.source, c.assignedRep, c.budget]),
        },
        {
          id: 'rep-units',
          title: 'تقرير مخزون الوحدات والأسعار',
          desc: `${units.length} وحدة عقارية`,
          headers: ['الوحدة', 'المشروع', 'النوع', 'المساحة', 'السعر', 'التكلفة', 'الحالة'],
          getRows: () => units.map((u) => [u.code, u.projectName, u.type, u.areaSqm, u.price, u.cost, u.status]),
        },
      ],
    },
    {
      group: 'تقارير التحصيل والبنوك',
      reports: [
        {
          id: 'rep-ins',
          title: 'تقرير الأقساط وأعمار الديون',
          desc: `${installments.length} قسط مجدول`,
          headers: ['العقد', 'العميل', 'الاستحقاق', 'المبلغ', 'المسدد', 'الحالة', 'أيام التأخير'],
          getRows: () => installments.map((i) => [i.contractNumber, i.customerName, i.dueDate, i.amount, i.paidAmount, i.status, i.daysOverdue]),
        },
        {
          id: 'rep-rec',
          title: 'تقرير سندات القبض والتحصيل',
          desc: `${receipts.length} إيصال قبض`,
          headers: ['رقم الإيصال', 'التاريخ', 'العميل', 'الوسيلة', 'البنك', 'المبلغ', 'الحالة'],
          getRows: () => receipts.map((r) => [r.receiptNumber, r.date, r.customerName, r.method, r.bankAccount, r.amount, r.status]),
        },
        {
          id: 'rep-banks',
          title: 'تقرير أرصدة الحسابات البنكية',
          desc: `${banks.length} حسابات بنكية`,
          headers: ['البنك', 'الحساب', 'IBAN', 'الرصيد الافتتاحي', 'الرصيد الحالي'],
          getRows: () => banks.map((b) => [b.bankName, b.accountName, b.iban, b.openingBalance, b.balance]),
        },
      ],
    },
    {
      group: 'القوائم المالية والمحاسبة',
      reports: [
        {
          id: 'rep-tb',
          title: 'ميزان المراجعة',
          desc: tb.isBalanced ? 'متزن 100%' : 'يحتاج مراجعة',
          headers: ['الكود', 'الحساب', 'التصنيف', 'مدين', 'دائن', 'الرصيد'],
          getRows: () => tb.rows.map((a) => [a.code, a.name, a.category, a.debit, a.credit, a.balance]),
        },
        {
          id: 'rep-is',
          title: 'قائمة الدخل',
          desc: `صافي الربح: ${formatCompactSar(income.netIncome)}`,
          headers: ['البند', 'المبلغ'],
          getRows: () => [
            ['إجمالي الإيرادات', income.totalRevenue],
            ['تكلفة الوحدات المباعة', income.cogs],
            ['مجمل الربح', income.grossProfit],
            ['المصروفات التشغيلية', income.operatingExpenses],
            ['صافي الربح', income.netIncome],
          ],
        },
        {
          id: 'rep-bs',
          title: 'الميزانية العمومية',
          desc: `إجمالي الأصول: ${formatCompactSar(bs.totalAssets)}`,
          headers: ['القسم', 'المبلغ'],
          getRows: () => [
            ['إجمالي الأصول', bs.totalAssets],
            ['إجمالي الالتزامات', bs.totalLiabilities],
            ['حقوق الملكية', bs.baseEquity],
            ['صافي ربح الفترة', bs.netIncome],
            ['إجمالي الالتزامات وحقوق الملكية', bs.liabilitiesAndEquity],
          ],
        },
        {
          id: 'rep-je',
          title: 'سجل قيود اليومية العامة',
          desc: `${journals.length} قيد محاسبي`,
          headers: ['المرجع', 'التاريخ', 'البيان', 'المصدر', 'المبلغ', 'الحالة'],
          getRows: () => journals.map((j) => [j.reference, j.date, j.description, j.sourceType, j.amount, j.status]),
        },
      ],
    },
    {
      group: 'تقارير التكاليف والمشاريع',
      reports: [
        {
          id: 'rep-proj-prof',
          title: 'تقرير ربحية المشاريع',
          desc: `${projects.length} مشاريع عقارية`,
          headers: ['المشروع', 'الإيرادات', 'COGS', 'مجمل الربح', 'الهامش %', 'المحصل', 'الذمم'],
          getRows: () => projSummary.map((p) => [p.project.name, p.revenue, p.cogs, p.grossProfit, p.grossMarginPct, p.collected, p.ar]),
        },
        {
          id: 'rep-unit-prof',
          title: 'تقرير ربحية الوحدات',
          desc: `${units.length} وحدة بتحليل التكلفة`,
          headers: ['الوحدة', 'المشروع', 'السعر', 'التكلفة', 'صافي الربح', 'الهامش %'],
          getRows: () =>
            units.map((u) => {
              const p = computeUnitProfitability(u);
              return [u.code, u.projectName, u.price, u.cost, p.netProfit, p.netMarginPct];
            }),
        },
        {
          id: 'rep-ap',
          title: 'تقرير مستخلصات المقاولين والذمم الدائنة',
          desc: `${vendorInvoices.length} مستخلص وفاتورة`,
          headers: ['الرقم', 'المورد', 'المشروع', 'الاستحقاق', 'المبلغ', 'الحالة'],
          getRows: () => vendorInvoices.map((v) => [v.invoiceNo || v.id, v.vendorName, v.projectName, v.dueDate, v.amount, v.status]),
        },
      ],
    },
    {
      group: 'تقارير التشغيل والموارد البشرية',
      reports: [
        {
          id: 'rep-exp',
          title: 'تقرير المصروفات العمومية والتسويقية',
          desc: `${expenses.length} سند مصروف`,
          headers: ['التاريخ', 'الفئة', 'الحساب', 'مركز التكلفة', 'البيان', 'المبلغ'],
          getRows: () => expenses.map((e) => [e.date, e.category, e.accountCode || '', e.costCenter || e.projectName, e.description, e.amount]),
        },
        {
          id: 'rep-comm',
          title: 'تقرير عمولات فريق المبيعات',
          desc: `${commissions.length} عمولة مسجلة`,
          headers: ['المستفيد', 'العقد', 'الوحدة', 'القيمة', 'النسبة %', 'العمولة', 'الحالة'],
          getRows: () => commissions.map((c) => [c.beneficiary, c.contractNumber, c.unitId, c.contractValue, c.rate, c.amount, c.status]),
        },
        {
          id: 'rep-hr',
          title: 'تقرير بيانات الموظفين والمستهدفات',
          desc: `${employees.length} موظف`,
          headers: ['الاسم', 'الدور', 'القسم', 'الفرع', 'الراتب', 'المستهدف', 'المحقق'],
          getRows: () => employees.map((e) => [e.name, ROLE_DEFINITIONS[e.roleId]?.name || e.roleId, e.department, e.branch || '', e.salary, e.targetSales || 0, e.salesAchieved || 0]),
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="مركز التقارير والتصدير (16 تقريراً)"
        subtitle={`تصدير فوري بصيغ CSV و Excel (.xls) والطباعة المباشرة بتاريخ ${formatArabicDate(todayIso)}`}
      />

      <div className="space-y-6">
        {reportGroups.map((grp) => (
          <div key={grp.group} className="space-y-3">
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] px-1">{grp.group}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {grp.reports.map((rep) => (
                <AppleCard key={rep.id} className="p-4 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{rep.title}</div>
                    <div className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-1">{rep.desc}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
                    {canExport ? (
                      <>
                        <AppleButton
                          size="sm"
                          variant="secondary"
                          onClick={() => exportRowsToCsv(`${rep.id}-${todayIso}.csv`, rep.headers, rep.getRows())}
                        >
                          <Download className="w-3.5 h-3.5" />
                          CSV
                        </AppleButton>
                        <AppleButton
                          size="sm"
                          variant="secondary"
                          onClick={() => exportRowsToExcel(`${rep.id}-${todayIso}.xls`, rep.title, rep.headers, rep.getRows())}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          Excel
                        </AppleButton>
                      </>
                    ) : (
                      <Badge tone="neutral">التصدير محجوب لدورك</Badge>
                    )}
                    <AppleButton size="sm" variant="ghost" onClick={() => window.print()}>
                      <Printer className="w-3.5 h-3.5" />
                      طباعة
                    </AppleButton>
                  </div>
                </AppleCard>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 7. SETTINGS VIEW (/settings — 6 TABS, NO ZIP BUTTON)
// ==========================================
export function SettingsView() {
  const {
    businessSettings,
    updateBusinessSettings,
    theme,
    toggleTheme,
    user,
    cloudSynced,
    loginWithGoogle,
    logout,
    exportJsonBackup,
    importJsonBackup,
    resetDemoData,
    todayIso,
    role,
  } = useErp();

  const [tab, setTab] = useState<'company' | 'brand' | 'rules' | 'notifications' | 'lists' | 'system'>('company');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canEditSettings = hasPermission(role, 'settings', 'edit');

  const [newListValue, setNewListValue] = useState('');
  const [activeListKey, setActiveListKey] = useState<'leadSources' | 'expenseCategories' | 'unitTypes' | 'branches'>('leadSources');

  const accents = [
    { hex: '#0071E3', label: 'أزرق VORTX' },
    { hex: '#10B981', label: 'زمردي' },
    { hex: '#6366F1', label: 'نيلي' },
    { hex: '#D97706', label: 'كهرماني' },
    { hex: '#E11D48', label: 'ياقوتي' },
  ];

  const tabs: { key: typeof tab; label: string }[] = [
    { key: 'company', label: 'بيانات الشركة' },
    { key: 'brand', label: 'الهوية والمظهر' },
    { key: 'rules', label: 'قواعد العمل والتاريخ' },
    { key: 'notifications', label: 'الإشعارات' },
    { key: 'lists', label: 'القوائم القابلة للتعديل' },
    { key: 'system', label: 'النظام والنسخ الاحتياطي' },
  ];

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importJsonBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const currentEditableLists = businessSettings.editableLists || {
    leadSources: ['إعلانات رقمية', 'معرض عقاري', 'توصية عميل', 'اتصال مباشر', 'الموقع الإلكتروني'],
    expenseCategories: ['تسويق وإعلانات', 'رواتب وأجور', 'إيجارات ومكاتب', 'صيانة وتشغيل', 'استشارات مهنية'],
    unitTypes: ['شقة 3 غرف', 'دوبلكس', 'بنتهاوس', 'فيلا مستقلة', 'مكتب تنفيذي'],
    branches: ['الرياض — الرئيسي', 'جدة — الواجهة', 'الخبر — الشرقية', 'الدرعية — المبيعات'],
  };

  const addListItem = () => {
    const v = newListValue.trim();
    if (!v || !canEditSettings) return;
    const cur = currentEditableLists[activeListKey];
    if (cur.includes(v)) return;
    updateBusinessSettings({
      editableLists: {
        ...currentEditableLists,
        [activeListKey]: [...cur, v],
      },
    });
    setNewListValue('');
  };

  const removeListItem = (item: string) => {
    if (!canEditSettings) return;
    updateBusinessSettings({
      editableLists: {
        ...currentEditableLists,
        [activeListKey]: currentEditableLists[activeListKey].filter((x) => x !== item),
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="إعدادات النظام والهوية"
        subtitle={canEditSettings ? 'تحكم كامل بإعدادات المؤسسة والقواعد المحاسبية والنسخ الاحتياطي' : 'وضع العرض فقط — تعديل الإعدادات متاح للمالك فقط'}
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === t.key
                ? 'bg-[#0071E3] text-white'
                : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] text-[#6E6E73] dark:text-[#98989D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'company' && (
        <AppleCard className="p-6 space-y-4 max-w-3xl">
          <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#0071E3]" />
            الهوية القانونية والتجارية
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">الاسم التجاري</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.companyTradeName}
                onChange={(e) => updateBusinessSettings({ companyTradeName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">الاسم القانوني الكامل</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.companyLegalName}
                onChange={(e) => updateBusinessSettings({ companyLegalName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">رقم السجل التجاري</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.commercialRegister}
                onChange={(e) => updateBusinessSettings({ commercialRegister: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">البطاقة الضريبية (VAT)</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.taxCard}
                onChange={(e) => updateBusinessSettings({ taxCard: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">البريد الرسمي</span>
              <input
                type="email"
                disabled={!canEditSettings}
                value={businessSettings.email}
                onChange={(e) => updateBusinessSettings({ email: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">الرقم الموحد</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.hotline}
                onChange={(e) => updateBusinessSettings({ hotline: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="text-[#6E6E73]">العنوان والمقر الرئيسي</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.address}
                onChange={(e) => updateBusinessSettings({ address: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              />
            </label>
          </div>
        </AppleCard>
      )}

      {tab === 'brand' && (
        <AppleCard className="p-6 space-y-5 max-w-3xl">
          <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">اللون الرئيسي والمظهر</h3>
          <div className="flex flex-wrap gap-3">
            {accents.map((a) => (
              <button
                key={a.hex}
                type="button"
                disabled={!canEditSettings}
                onClick={() => updateBusinessSettings({ brandAccent: a.hex })}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                  (businessSettings.brandAccent || '#0071E3') === a.hex
                    ? 'border-[#0071E3] bg-[#0071E3]/10'
                    : 'border-black/[0.08] dark:border-white/[0.1]'
                }`}
              >
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: a.hex }} />
                {a.label}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">المظهر الحالي</div>
              <div className="text-xs text-[#6E6E73]">{theme === 'dark' ? 'الوضع الداكن (Dark Mode)' : 'الوضع الفاتح (Light Mode)'}</div>
            </div>
            <AppleButton variant="secondary" onClick={toggleTheme}>
              تبديل المظهر
            </AppleButton>
          </div>
        </AppleCard>
      )}

      {tab === 'rules' && (
        <AppleCard className="p-6 space-y-5 max-w-3xl">
          <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">قواعد العمل وتاريخ اليوم التشغيلي</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">فترة سماح الأقساط (أيام)</span>
              <input
                type="number"
                min={0}
                max={30}
                disabled={!canEditSettings}
                value={businessSettings.graceDays}
                onChange={(e) => updateBusinessSettings({ graceDays: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">مدة صلاحية الحجز (أيام)</span>
              <input
                type="number"
                min={1}
                max={30}
                disabled={!canEditSettings}
                value={businessSettings.reservationDays}
                onChange={(e) => updateBusinessSettings({ reservationDays: Number(e.target.value) || 7 })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">وديعة الصيانة (%)</span>
              <input
                type="number"
                min={0}
                max={20}
                disabled={!canEditSettings}
                value={businessSettings.maintenanceDepositPct}
                onChange={(e) => updateBusinessSettings({ maintenanceDepositPct: Number(e.target.value) || 0 })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">بداية السنة المالية</span>
              <input
                type="text"
                disabled={!canEditSettings}
                value={businessSettings.fiscalYearStart}
                onChange={(e) => updateBusinessSettings({ fiscalYearStart: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#6E6E73]">دورية الأقساط الافتراضية</span>
              <select
                disabled={!canEditSettings}
                value={businessSettings.paymentFrequency}
                onChange={(e) => updateBusinessSettings({ paymentFrequency: e.target.value as 'شهري' | 'ربع سنوي' })}
                className="w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              >
                <option value="شهري">شهري</option>
                <option value="ربع سنوي">ربع سنوي</option>
              </select>
            </label>
          </div>

          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
            <div className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              التاريخ التشغيلي للنظام (اليوم الحالي: {formatArabicDate(todayIso)})
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="date"
                disabled={!canEditSettings}
                value={businessSettings.demoDate || ''}
                onChange={(e) => updateBusinessSettings({ demoDate: e.target.value || undefined })}
                className="h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm font-mono-num outline-none"
              />
              {businessSettings.demoDate && canEditSettings && (
                <AppleButton
                  size="sm"
                  variant="secondary"
                  onClick={() => updateBusinessSettings({ demoDate: undefined })}
                >
                  استخدام تاريخ الجهاز الحقيقي
                </AppleButton>
              )}
            </div>
          </div>
        </AppleCard>
      )}

      {tab === 'notifications' && (
        <AppleCard className="p-6 space-y-4 max-w-3xl">
          <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">تنبيهات التشغيل والتحصيل</h3>
          {(
            [
              { key: 'dueToday', label: 'تنبيهات الأقساط المستحقة اليوم' },
              { key: 'overdue', label: 'تنبيهات الأقساط المتأخرة فور تجاوز فترة السماح' },
              { key: 'expiringReservations', label: 'تنبيهات الحجوزات القريبة من الانتهاء (قبل 72 ساعة)' },
              { key: 'newCollections', label: 'إشعارات التحصيلات وسندات القبض الجديدة' },
              { key: 'dailyEmailSummary', label: 'ملخص بريد إلكتروني يومي للإدارة العليا' },
              { key: 'customerSms', label: 'تذكير العملاء عبر الرسائل النصية قبل موعد القسط' },
            ] as const
          ).map((item) => {
            const notif = businessSettings.notifications;
            const checked = Boolean(notif[item.key]);
            return (
              <label key={item.key} className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                <span className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">{item.label}</span>
                <input
                  type="checkbox"
                  disabled={!canEditSettings}
                  checked={checked}
                  onChange={(e) =>
                    updateBusinessSettings({
                      notifications: { ...notif, [item.key]: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-[#0071E3]"
                />
              </label>
            );
          })}
        </AppleCard>
      )}

      {tab === 'lists' && (
        <AppleCard className="p-6 space-y-4 max-w-3xl">
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'leadSources' as const, label: 'مصادر العملاء' },
              { key: 'expenseCategories' as const, label: 'فئات المصروفات' },
              { key: 'unitTypes' as const, label: 'أنواع الوحدات' },
              { key: 'branches' as const, label: 'الفروع' },
            ].map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => setActiveListKey(k.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  activeListKey === k.key ? 'bg-[#0071E3] text-white' : 'bg-[#F5F5F7] dark:bg-white/[0.06] text-[#6E6E73]'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          {canEditSettings && (
            <div className="flex gap-2">
              <input
                type="text"
                value={newListValue}
                onChange={(e) => setNewListValue(e.target.value)}
                placeholder="أضف عنصراً جديداً للقائمة…"
                className="flex-1 h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-sm outline-none"
              />
              <AppleButton onClick={addListItem}>إضافة</AppleButton>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            {currentEditableLists[activeListKey].map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] text-xs font-medium"
              >
                {item}
                {canEditSettings && (
                  <button
                    type="button"
                    onClick={() => removeListItem(item)}
                    className="text-[#86868B] hover:text-[#FF3B30]"
                    aria-label={`حذف ${item}`}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        </AppleCard>
      )}

      {tab === 'system' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
          <AppleCard className="p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#0071E3]" />
              النسخ الاحتياطي والاستعادة (JSON)
            </h3>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              يمكنك حفظ نسخة احتياطية كاملة من جميع السجلات والقيود المحاسبية بصيغة JSON أو استعادتها في أي وقت.
            </p>
            <div className="flex flex-wrap gap-2">
              <AppleButton variant="secondary" onClick={exportJsonBackup}>
                <Download className="w-4 h-4" />
                تصدير نسخة JSON
              </AppleButton>
              {canEditSettings && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <AppleButton variant="secondary" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-4 h-4" />
                    استيراد نسخة JSON
                  </AppleButton>
                  <AppleButton variant="ghost" onClick={resetDemoData}>
                    <RefreshCw className="w-4 h-4" />
                    إعادة ضبط البيانات التجريبية
                  </AppleButton>
                </>
              )}
            </div>
          </AppleCard>

          <AppleCard className="p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#0071E3]" />
              المزامنة السحابية (Firebase)
            </h3>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {user
                ? `متصل بحساب ${user.email || user.displayName} — حالة المزامنة: ${cloudSynced ? 'متزامن' : 'محلي'}`
                : 'البيانات محفوظة محلياً حالياً. يمكنك تسجيل الدخول بحساب Google لتفعيل المزامنة السحابية الآمنة.'}
            </p>
            <div>
              {user ? (
                <AppleButton variant="secondary" onClick={() => logout()}>
                  تسجيل الخروج من الحساب السحابي
                </AppleButton>
              ) : (
                <AppleButton onClick={() => loginWithGoogle()}>
                  تسجيل الدخول عبر Google للمزامنة
                </AppleButton>
              )}
            </div>
          </AppleCard>
        </div>
      )}
    </div>
  );
}
