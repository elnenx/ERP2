import React, { useState } from 'react';
import { Cloud, Download, LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { NAV_GROUPS, ROLE_DEFINITIONS, ROLE_ORDER, SITEMAP_ROUTES } from '../data/sitemap';
import { formatCompactCurrency, formatCurrency, getRoutesForRole } from '../utils/erpLogic';
import {
  AppleSection,
  MetricStrip,
  PageHeader,
  PrimaryButton,
  SearchField,
  SecondaryButton,
  SegmentedControl,
  StatusText,
} from '../components/ui/ApplePrimitives';
import { RoleId } from '../types/erp';

export function CostingViews({ subpath }: { subpath: string }) {
  const { projects, units } = useErp();

  if (subpath === '/costing/units') {
    return (
      <div className="space-y-6">
        <PageHeader title="ربحية الوحدات" subtitle="تحليل سعر البيع مقابل تكلفة الإنشاء وهامش الربح لكل وحدة" />
        <AppleSection title={`تحليل ربحية الوحدات (${units.length})`} noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">الوحدة / المشروع</th>
                  <th className="py-3 px-4 font-medium text-left">سعر البيع</th>
                  <th className="py-3 px-4 font-medium text-left">التكلفة التقديرية</th>
                  <th className="py-3 px-4 font-medium text-left">صافي الربح</th>
                  <th className="py-3 px-5 font-medium text-left">الهامش %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {units.slice(0, 14).map((u) => {
                  const profit = u.price - u.cost;
                  const pct = ((profit / u.price) * 100).toFixed(1);
                  return (
                    <tr key={u.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                      <td className="py-3 px-5">
                        <span className="font-mono-num font-semibold">{u.code}</span>
                        <span className="text-xs text-[#6E6E73] mr-2">{u.projectName}</span>
                      </td>
                      <td className="py-3 px-4 text-left font-mono-num">{formatCurrency(u.price)}</td>
                      <td className="py-3 px-4 text-left font-mono-num text-[#6E6E73]">{formatCurrency(u.cost)}</td>
                      <td className="py-3 px-4 text-left font-mono-num font-semibold text-[#16A34A] dark:text-[#30D158]">{formatCurrency(profit)}</td>
                      <td className="py-3 px-5 text-left font-mono-num">{pct}%</td>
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

  const totalBudget = projects.reduce((s, p) => s + p.totalBudget, 0);
  const totalSpent = projects.reduce((s, p) => s + p.spentCost, 0);
  const totalProjRev = projects.reduce((s, p) => s + p.projectedRevenue, 0);
  const availableInventoryValue = units.filter((u) => u.status === 'available').reduce((s, u) => s + u.price, 0);

  const titles: Record<string, { title: string; subtitle: string }> = {
    '/costing/project-costs': { title: 'تكاليف المشروعات', subtitle: 'تتبع ميزانيات التطوير والإنشاءات مقابل المنصرف الفعلي' },
    '/costing/profitability': { title: 'ربحية المشروعات', subtitle: 'مقارنة الإيراد المستهدف بالتكلفة الكلية ومعدل العائد على الاستثمار (ROI)' },
    '/costing/inventory': { title: 'المخزون العقاري', subtitle: 'تقييم القيمة السوقية والتكلفة الدفترية للوحدات المتاحة للبيع' },
  };
  const meta = titles[subpath] || titles['/costing/profitability'];

  return (
    <div className="space-y-6">
      <PageHeader title={meta.title} subtitle={meta.subtitle} />
      <MetricStrip
        columns={4}
        items={[
          { label: 'إجمالي ميزانيات المشاريع', value: formatCompactCurrency(totalBudget) },
          { label: 'المنصرف حتى تاريخه', value: formatCompactCurrency(totalSpent), tone: 'warning' },
          { label: 'الربح المتوقع للمحفظة', value: formatCompactCurrency(totalProjRev - totalBudget), tone: 'positive' },
          { label: 'قيمة المخزون المتاح', value: formatCompactCurrency(availableInventoryValue), tone: 'accent' },
        ]}
      />
      <AppleSection title="تحليل التكاليف والربحية حسب المشروع" noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">المشروع</th>
                <th className="py-3 px-4 font-medium text-left">التكلفة المقدّرة</th>
                <th className="py-3 px-4 font-medium text-left">المنصرف الفعلي</th>
                <th className="py-3 px-4 font-medium text-left">الإيراد المستهدف</th>
                <th className="py-3 px-5 font-medium text-left">هامش الربح</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {projects.map((p) => {
                const profit = p.projectedRevenue - p.totalBudget;
                const roi = ((profit / p.totalBudget) * 100).toFixed(1);
                return (
                  <tr key={p.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5 font-semibold">{p.name}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(p.totalBudget)}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num text-[#6E6E73]">{formatCurrency(p.spentCost)}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(p.projectedRevenue)}</td>
                    <td className="py-3.5 px-5 text-left font-mono-num font-semibold text-[#16A34A] dark:text-[#30D158]">
                      {roi}% ({formatCompactCurrency(profit)})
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

export function OperationsViews({ subpath }: { subpath: string }) {
  const { vendors, vendorInvoices, expenses, employees } = useErp();

  if (subpath === '/operations/vendors') {
    return (
      <div className="space-y-6">
        <PageHeader title="الموردون والمقاولون" subtitle="سجل شركات المقاولات والمكاتب الاستشارية ومستحقاتهم" />
        <AppleSection title={`الموردون المعتمدون (${vendors.length})`} noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">المورد / المقاول</th>
                  <th className="py-3 px-4 font-medium">التخصص</th>
                  <th className="py-3 px-4 font-medium text-left">إجمالي الفواتير</th>
                  <th className="py-3 px-4 font-medium text-left">الرصيد المستحق</th>
                  <th className="py-3 px-5 font-medium text-left">التقييم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold">{v.name}</div>
                      <div className="text-[11px] font-mono-num text-[#86868B]">س.ت {v.crNumber}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6E73]">{v.specialty}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num">{formatCurrency(v.totalBilled)}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-semibold text-[#DC2626] dark:text-[#FF453A]">{formatCurrency(v.balanceDue)}</td>
                    <td className="py-3.5 px-5 text-left font-mono-num font-semibold">{v.rating} / 5</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppleSection>
      </div>
    );
  }

  if (subpath === '/operations/invoices') {
    return (
      <div className="space-y-6">
        <PageHeader title="فواتير الموردين والمستخلصات" subtitle="متابعة مستخلصات المقاولين ومواعيد الاستحقاق" />
        <AppleSection title={`الفواتير (${vendorInvoices.length})`} noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                  <th className="py-3 px-5 font-medium">رقم الفاتورة</th>
                  <th className="py-3 px-4 font-medium">المورد</th>
                  <th className="py-3 px-4 font-medium">المشروع</th>
                  <th className="py-3 px-4 font-medium">الاستحقاق</th>
                  <th className="py-3 px-4 font-medium text-left">القيمة</th>
                  <th className="py-3 px-5 font-medium">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {vendorInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-3.5 px-5 font-mono-num text-xs font-semibold">{inv.invoiceNo}</td>
                    <td className="py-3.5 px-4 text-xs font-medium">{inv.vendorName}</td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6E73]">{inv.projectName}</td>
                    <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">{inv.dueDate}</td>
                    <td className="py-3.5 px-4 text-left font-mono-num font-semibold">{formatCurrency(inv.amount)}</td>
                    <td className="py-3.5 px-5">
                      <StatusText
                        label={inv.status}
                        tone={inv.status === 'مسددة' ? 'positive' : inv.status === 'مستحقة' ? 'warning' : 'accent'}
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

  if (subpath === '/operations/expenses') {
    return (
      <div className="space-y-6">
        <PageHeader title="المصروفات التشغيلية" subtitle="النفقات التسويقية والإدارية والتراخيص حسب المشروع" />
        <AppleSection title={`سجل المصروفات (${expenses.length})`} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {expenses.map((ex) => (
              <div key={ex.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{ex.description}</div>
                  <div className="text-xs text-[#6E6E73]">{ex.category} · {ex.projectName} · {ex.date}</div>
                </div>
                <div className="text-left">
                  <div className="font-mono-num text-sm font-semibold">{formatCurrency(ex.amount)}</div>
                  <StatusText label={ex.status} tone={ex.status === 'معتمد' ? 'positive' : 'warning'} />
                </div>
              </div>
            ))}
          </div>
        </AppleSection>
      </div>
    );
  }

  if (subpath === '/operations/payroll' || subpath === '/operations/commissions') {
    const isComm = subpath === '/operations/commissions';
    const list = isComm ? employees.filter((e) => e.commissionRate > 0) : employees;
    const totalPayroll = employees.reduce((s, e) => s + e.salary, 0);
    return (
      <div className="space-y-6">
        <PageHeader
          title={isComm ? 'العمولات البيعية والتحصيلية' : 'مسير الرواتب الشهرية'}
          subtitle={isComm ? 'حساب مستحقات عمولات المبيعات حسب الصفقات المغلقة' : 'مسير رواتب منسوبي ضفاف الخليج — ديسمبر 2026'}
        />
        <MetricStrip
          columns={3}
          items={[
            { label: 'إجمالي الرواتب الشهرية', value: formatCurrency(totalPayroll), tone: 'accent' },
            { label: 'عدد الموظفين النشطين', value: `${employees.length}` },
            { label: 'تاريخ الصرف المجدول', value: '2026-12-27' },
          ]}
        />
        <AppleSection title={isComm ? 'جدول العمولات المستحقة' : 'تفصيل المسير'} noPadding>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {list.map((emp) => {
              const commVal = Math.round((emp.salesAchieved * emp.commissionRate) / 100);
              return (
                <div key={emp.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-semibold">{emp.name}</div>
                    <div className="text-xs text-[#6E6E73]">{emp.department} · {ROLE_DEFINITIONS[emp.roleId].name}</div>
                  </div>
                  <div className="text-left font-mono-num">
                    <div className="font-semibold">{formatCurrency(isComm ? commVal : emp.salary)}</div>
                    {isComm && <div className="text-[11px] text-[#86868B]">نسبة {emp.commissionRate}%</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </AppleSection>
      </div>
    );
  }

  // /operations/advances, /operations/assets, /operations/tax
  const staticOps: Record<string, { title: string; subtitle: string; rows: { name: string; meta: string; value: number; status: string }[] }> = {
    '/operations/advances': {
      title: 'السلف والقروض',
      subtitle: 'سلف الموظفين وجدولة الاستقطاع الشهري من الرواتب',
      rows: [
        { name: 'سلفة سكن — أ. عمر الحربي', meta: 'استقطاع 2,500 ر.س / شهر · متبقي 6 أقساط', value: 15_000, status: 'ساري الاستقطاع' },
        { name: 'سلفة مركبة — أ. فيصل المطيري', meta: 'استقطاع 2,000 ر.س / شهر · متبقي 9 أقساط', value: 18_000, status: 'ساري الاستقطاع' },
      ],
    },
    '/operations/assets': {
      title: 'الأصول الثابتة والإهلاك',
      subtitle: 'سجل الأصول الثابتة للشركة وقيمتها الدفترية الصافية',
      rows: [
        { name: 'المقر الرئيسي ومركز المبيعات — الملقا', meta: 'معدل إهلاك سنوي 3% · تاريخ الشراء 2023', value: 14_200_000, status: 'نشط' },
        { name: 'أسطول مركبات المعاينة الميدانية (8 مركبات)', meta: 'معدل إهلاك 20% · صافي القيمة الدفترية', value: 1_450_000, status: 'نشط' },
        { name: 'تجهيزات تقنية وخوادم وأنظمة ذكية', meta: 'معدل إهلاك 25%', value: 850_000, status: 'نشط' },
      ],
    },
    '/operations/tax': {
      title: 'الضرائب (القيمة المضافة والتصرفات العقارية)',
      subtitle: 'إقرارات هيئة الزكاة والضريبة والجمارك (ZATCA) للربع الرابع 2026',
      rows: [
        { name: 'ضريبة التصرفات العقارية (RETT — 5%)', meta: 'مستحقة على عقود الربع الرابع الموثّقة', value: 5_420_000, status: 'جاهز للإقرار' },
        { name: 'ضريبة القيمة المضافة (VAT — 15%) — الوحدات التجارية', meta: 'صافي الضريبة بعد خصم المدخلات', value: 3_320_700, status: 'جاهز للإقرار' },
      ],
    },
  };

  const view = staticOps[subpath] || staticOps['/operations/tax'];

  return (
    <div className="space-y-6">
      <PageHeader title={view.title} subtitle={view.subtitle} />
      <AppleSection title="السجلات المعتمدة" noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {view.rows.map((r) => (
            <div key={r.name} className="px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">{r.name}</div>
                <div className="text-xs text-[#6E6E73] mt-0.5">{r.meta}</div>
              </div>
              <div className="text-left shrink-0">
                <div className="font-mono-num text-sm font-semibold">{formatCurrency(r.value)}</div>
                <StatusText label={r.status} tone="accent" />
              </div>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function ReportsView() {
  const { customers, receipts, units, showToast } = useErp();

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`تم تصدير التقرير: ${filename}`);
  };

  const reportCards = [
    {
      title: 'تقرير سجل العملاء الكامل',
      desc: `يشمل ${customers.length} عميلاً مع المراحل والميزانيات والمستشارين.`,
      onDownload: () =>
        downloadCsv(
          'difaf-customers.csv',
          ['المعرّف', 'الاسم', 'الجوال', 'المرحلة', 'الميزانية', 'المستشار'],
          customers.map((c) => [c.id, c.name, c.phone, c.stage, c.budget, c.assignedRep])
        ),
    },
    {
      title: 'تقرير التحصيلات وإيصالات القبض',
      desc: `يشمل ${receipts.length} إيصال قبض بإجمالي المبالغ والبنوك المودع بها.`,
      onDownload: () =>
        downloadCsv(
          'difaf-receipts.csv',
          ['رقم الإيصال', 'المعرّف', 'العميل', 'الوحدة', 'المبلغ', 'التاريخ', 'البنك'],
          receipts.map((r) => [r.receiptNumber, r.id, r.customerName, r.unitId, r.amount, r.date, r.bankAccount])
        ),
    },
    {
      title: 'تقرير المخزون العقاري والوحدات',
      desc: `يشمل ${units.length} وحدة مع المساحات والأسعار وحالة البيع.`,
      onDownload: () =>
        downloadCsv(
          'difaf-units.csv',
          ['المعرّف', 'الرمز', 'المشروع', 'النوع', 'المساحة', 'السعر', 'الحالة'],
          units.map((u) => [u.id, u.code, u.projectName, u.type, u.areaSqm, u.price, u.status])
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="مركز التقارير" subtitle="تصدير فوري للتقارير التنفيذية بصيغة CSV متوافقة مع Excel واللغة العربية" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {reportCards.map((card) => (
          <div
            key={card.title}
            className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <h2 className="text-sm font-semibold">{card.title}</h2>
              <p className="mt-1.5 text-xs text-[#6E6E73] dark:text-[#98989D] leading-relaxed">{card.desc}</p>
            </div>
            <SecondaryButton icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />} onClick={card.onDownload}>
              تحميل CSV
            </SecondaryButton>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmployeesView() {
  const { employees } = useErp();
  return (
    <div className="space-y-6">
      <PageHeader title="الموظفون" subtitle="دليل فريق العمل والأدوار الوظيفية والأقسام" />
      <AppleSection title={`إجمالي الموظفين (${employees.length})`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-5 font-medium">الاسم</th>
                <th className="py-3 px-4 font-medium">الدور الوظيفي</th>
                <th className="py-3 px-4 font-medium">القسم</th>
                <th className="py-3 px-4 font-medium">البريد الإلكتروني</th>
                <th className="py-3 px-5 font-medium">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {employees.map((e) => (
                <tr key={e.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-3.5 px-5 font-semibold">{e.name}</td>
                  <td className="py-3.5 px-4 text-xs text-[#0071E3] dark:text-[#0A84FF]">{ROLE_DEFINITIONS[e.roleId].name}</td>
                  <td className="py-3.5 px-4 text-xs text-[#6E6E73]">{e.department}</td>
                  <td className="py-3.5 px-4 font-mono-num text-xs text-[#6E6E73]">{e.email}</td>
                  <td className="py-3.5 px-5"><StatusText label={e.status} tone="positive" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppleSection>
    </div>
  );
}

export function RolesMatrixView() {
  const { role, setRole } = useErp();
  const [groupFilter, setGroupFilter] = useState<string>('all');

  const filteredRoutes = SITEMAP_ROUTES.filter((r) => (groupFilter === 'all' ? true : r.group === groupFilter));

  return (
    <div className="space-y-6">
      <PageHeader
        title="الأدوار والصلاحيات (مصفوفة الـ 59 صفحة)"
        subtitle="التحكم الدقيق بصلاحيات الأدوار السبعة في نظام ضفاف الخليج — انقر على أي دور لمعاينته فوراً"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        {ROLE_ORDER.map((rId: RoleId) => {
          const def = ROLE_DEFINITIONS[rId];
          const count = getRoutesForRole(rId).length;
          const active = rId === role;
          return (
            <button
              key={rId}
              type="button"
              onClick={() => setRole(rId)}
              className={`p-4 rounded-2xl border text-right transition-all duration-150 ${
                active
                  ? 'bg-[#0071E3] text-white border-transparent'
                  : 'bg-white dark:bg-[#1C1C1E] border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/50'
              }`}
            >
              <div className="text-xs font-semibold truncate">{def.name}</div>
              <div className={`mt-2 font-mono-num text-xl font-semibold ${active ? 'text-white' : 'text-[#1D1D1F] dark:text-[#F5F5F7]'}`}>
                {count}
              </div>
              <div className={`text-[11px] ${active ? 'text-white/80' : 'text-[#86868B]'}`}>صفحة ظاهرة</div>
            </button>
          );
        })}
      </div>

      <SegmentedControl
        ariaLabel="تصفية مجموعة الصلاحيات"
        value={groupFilter}
        onChange={setGroupFilter}
        options={[
          { value: 'all', label: 'كل المسارات', count: 59 },
          ...NAV_GROUPS.filter((g) => g.id !== 'main').map((g) => ({
            value: g.id,
            label: g.label,
            count: SITEMAP_ROUTES.filter((r) => r.group === g.id).length,
          })),
        ]}
      />

      <AppleSection title={`مصفوفة المسارات (${filteredRoutes.length} مسار)`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-black/[0.05] dark:border-white/[0.07] text-[11px] text-[#86868B]">
                <th className="py-3 px-4 font-medium">الصفحة / المسار</th>
                {ROLE_ORDER.map((rId) => (
                  <th key={rId} className="py-3 px-2.5 font-medium text-center whitespace-nowrap">
                    {ROLE_DEFINITIONS[rId].shortName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {filteredRoutes.map((route) => (
                <tr key={route.path} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{route.label}</div>
                    <div className="font-mono-num text-[10px] text-[#86868B]" dir="ltr">{route.path}</div>
                  </td>
                  {ROLE_ORDER.map((rId) => {
                    const allowed = route.roles.includes(rId);
                    return (
                      <td key={rId} className="py-2.5 px-2.5 text-center font-mono-num">
                        {allowed ? (
                          <span className="text-[#16A34A] dark:text-[#30D158] font-semibold" aria-label="مسموح">✓</span>
                        ) : (
                          <span className="text-[#86868B]/40" aria-label="غير مسموح">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppleSection>
    </div>
  );
}

export function ActivityLogView() {
  const { activities } = useErp();
  const [search, setSearch] = useState('');
  const filtered = activities.filter((a) =>
    !search.trim() ? true : `${a.action} ${a.actor} ${a.entityRef} ${a.role}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader title="سجل العمليات والتدقيق" subtitle="توثيق زمني كامل لجميع الإضافات والتحصيلات والقيود المحاسبية" />
      <SearchField value={search} onChange={setSearch} placeholder="بحث في سجل العمليات…" />
      <AppleSection title={`العمليات المسجلة (${filtered.length})`} noPadding>
        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
          {filtered.map((act) => (
            <div key={act.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">{act.action}</div>
                <div className="mt-1 text-xs text-[#6E6E73] dark:text-[#98989D]">
                  {act.actor} · {act.role} · <span className="font-mono-num">{act.entityRef}</span>
                </div>
              </div>
              <div className="font-mono-num text-xs text-[#86868B] shrink-0">{act.timestamp}</div>
            </div>
          ))}
        </div>
      </AppleSection>
    </div>
  );
}

export function SettingsView() {
  const { role, setRole, theme, toggleTheme, user, cloudSynced, loginWithGoogle, logout } = useErp();
  const roleDef = ROLE_DEFINITIONS[role];

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="الإعدادات والحساب"
        subtitle="تخصيص المظهر، تبديل الدور الوظيفي، وربط المزامنة السحابية عبر Firebase"
      />

      <AppleSection title="المزامنة السحابية وحساب Firebase">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold flex items-center gap-2">
              <Cloud className="w-4 h-4 text-[#0071E3]" aria-hidden="true" />
              <span>{user ? `متصل بحساب: ${user.email}` : 'العمل في الوضع السريع (تخزين محلي)'}</span>
            </div>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {user
                ? cloudSynced
                  ? 'جميع العملاء الجدد والحجوزات وإيصالات القبض والقيود تُحفظ مباشرة في قاعدة بيانات Firestore.'
                  : 'تم تسجيل الدخول وجارٍ تهيئة المزامنة.'
                : 'سجّل الدخول بحساب Google لمزامنة كافة سجلات العملاء والتحصيلات والقيود سحابياً عبر جميع أجهزتك.'}
            </p>
          </div>
          {user ? (
            <SecondaryButton icon={<LogOut className="w-4 h-4" aria-hidden="true" />} onClick={logout}>
              تسجيل الخروج
            </SecondaryButton>
          ) : (
            <PrimaryButton icon={<ShieldCheck className="w-4 h-4" aria-hidden="true" />} onClick={loginWithGoogle}>
              تسجيل الدخول عبر Google
            </PrimaryButton>
          )}
        </div>
      </AppleSection>

      <AppleSection title="المظهر وتجربة العرض">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">سمة الواجهة (Apple Appearance)</div>
            <div className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              الوضع الحالي: {theme === 'light' ? 'الوضع النهاري الفاتح' : 'الوضع الليلي الداكن'}
            </div>
          </div>
          <SecondaryButton
            icon={theme === 'light' ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
            onClick={toggleTheme}
          >
            {theme === 'light' ? 'تفعيل الوضع الداكن' : 'تفعيل الوضع الفاتح'}
          </SecondaryButton>
        </div>
      </AppleSection>

      <AppleSection title="الدور الوظيفي النشط">
        <div className="space-y-4">
          <div className="text-xs text-[#6E6E73] dark:text-[#98989D]">
            الدور الحالي: <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">{roleDef.name}</strong> — {roleDef.description}
          </div>
          <div className="flex flex-wrap gap-2">
            {ROLE_ORDER.map((rId) => (
              <button
                key={rId}
                type="button"
                onClick={() => setRole(rId)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                  rId === role
                    ? 'bg-[#0071E3] text-white'
                    : 'bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.12]'
                }`}
              >
                {ROLE_DEFINITIONS[rId].name} ({ROLE_DEFINITIONS[rId].expectedRouteCount})
              </button>
            ))}
          </div>
        </div>
      </AppleSection>
    </div>
  );
}
