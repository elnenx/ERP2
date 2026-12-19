import { NavGroupMeta, NavRouteItem, RoleDefinition, RoleId } from '../types/erp';

const ALL_ROLES: RoleId[] = [
  'owner',
  'gm',
  'sales_manager',
  'sales_rep',
  'collector',
  'accountant',
  'auditor',
];

const ALL_EXCEPT_ACCOUNTANT: RoleId[] = [
  'owner',
  'gm',
  'sales_manager',
  'sales_rep',
  'collector',
  'auditor',
];

const SALES_AND_AUDIT: RoleId[] = [
  'owner',
  'gm',
  'sales_manager',
  'sales_rep',
  'auditor',
];

const ACCOUNTING_ROLES: RoleId[] = ['owner', 'gm', 'accountant', 'auditor'];

const COSTING_ROLES: RoleId[] = ['owner', 'gm', 'sales_manager', 'accountant', 'auditor'];

const BANK_ROLES: RoleId[] = ['owner', 'gm', 'collector', 'accountant', 'auditor'];

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  owner: {
    id: 'owner',
    name: 'مالك الشركة',
    shortName: 'مالك',
    description: 'صلاحية كاملة على النظام بما في ذلك الإعدادات وإدارة المستخدمين',
    userName: 'الشيخ فيصل آل ثاني',
    userTitle: 'رئيس مجلس الإدارة والمالك',
    employeeCount: 1,
    expectedPermissionCount: 70,
    expectedRouteCount: 59,
    locked: true,
    canAddCustomer: true,
    canRecordCollection: true,
    canAddReservation: true,
    canSeeFinancialPosition: true,
    isReadOnly: false,
    canEditAccounting: true,
  },
  gm: {
    id: 'gm',
    name: 'المدير العام',
    shortName: 'عام',
    description: 'اطّلاع كامل وإدارة العمليات اليومية دون صلاحيات الحذف أو تعديل الإعدادات',
    userName: 'م. طارق المنصور',
    userTitle: 'المدير العام التنفيذي',
    employeeCount: 1,
    expectedPermissionCount: 64,
    expectedRouteCount: 59,
    locked: true,
    canAddCustomer: true,
    canRecordCollection: true,
    canAddReservation: true,
    canSeeFinancialPosition: true,
    isReadOnly: false,
    canEditAccounting: true,
  },
  auditor: {
    id: 'auditor',
    name: 'مراجع داخلي',
    shortName: 'مراجع',
    description: 'اطّلاع فقط على كل بيانات النظام لأغراض المراجعة الداخلية',
    userName: 'أ. عبدالإله السبيعي',
    userTitle: 'رئيس التدقيق الداخلي',
    employeeCount: 1,
    expectedPermissionCount: 21,
    expectedRouteCount: 58,
    locked: true,
    canAddCustomer: false,
    canRecordCollection: false,
    canAddReservation: false,
    canSeeFinancialPosition: true,
    isReadOnly: true,
    canEditAccounting: false,
  },
  accountant: {
    id: 'accountant',
    name: 'محاسب',
    shortName: 'محاسب',
    description: 'إدارة الحسابات البنكية والمطابقة واعتماد الدفعات وتصدير التقارير المالية',
    userName: 'أ. سارة العتيبي',
    userTitle: 'محاسب مالي أول',
    employeeCount: 3,
    expectedPermissionCount: 35,
    expectedRouteCount: 48,
    locked: true,
    canAddCustomer: false,
    canRecordCollection: true,
    canAddReservation: false,
    canSeeFinancialPosition: true,
    isReadOnly: false,
    canEditAccounting: true,
  },
  sales_manager: {
    id: 'sales_manager',
    name: 'مدير المبيعات',
    shortName: 'م.مبيعات',
    description: 'إدارة فريق المبيعات والعملاء والحجوزات والعقود واعتمادها',
    userName: 'أ. خالد الدوسري',
    userTitle: 'مدير قطاع المبيعات',
    employeeCount: 3,
    expectedPermissionCount: 24,
    expectedRouteCount: 29,
    locked: true,
    canAddCustomer: true,
    canRecordCollection: false,
    canAddReservation: true,
    canSeeFinancialPosition: false,
    isReadOnly: false,
    canEditAccounting: false,
  },
  collector: {
    id: 'collector',
    name: 'مسؤول تحصيل',
    shortName: 'تحصيل',
    description: 'متابعة الأقساط المستحقة وتسجيل التحصيلات وإصدار الإيصالات',
    userName: 'أ. نورة القحطاني',
    userTitle: 'أخصائية تحصيل ومتابعة',
    employeeCount: 4,
    expectedPermissionCount: 12,
    expectedRouteCount: 24,
    locked: true,
    canAddCustomer: false,
    canRecordCollection: true,
    canAddReservation: false,
    canSeeFinancialPosition: false,
    isReadOnly: false,
    canEditAccounting: false,
  },
  sales_rep: {
    id: 'sales_rep',
    name: 'مندوب مبيعات',
    shortName: 'مندوب',
    description: 'إدارة عملائه فقط، إنشاء الحجوزات، ومتابعة العقود دون صلاحيات مالية',
    userName: 'أ. عمر الحربي',
    userTitle: 'مستشار مبيعات عقارية',
    employeeCount: 10,
    expectedPermissionCount: 13,
    expectedRouteCount: 21,
    locked: true,
    canAddCustomer: true,
    canRecordCollection: false,
    canAddReservation: true,
    canSeeFinancialPosition: false,
    isReadOnly: false,
    canEditAccounting: false,
  },
};

export const ROLE_ORDER: RoleId[] = [
  'owner',
  'gm',
  'sales_manager',
  'sales_rep',
  'collector',
  'accountant',
  'auditor',
];

export const NAV_GROUPS: NavGroupMeta[] = [
  { id: 'main', label: 'الرئيسية' },
  { id: 'crm', label: 'العملاء · CRM' },
  { id: 'sales', label: 'المبيعات' },
  { id: 'projects', label: 'المشروعات والوحدات' },
  { id: 'collections', label: 'التحصيل' },
  { id: 'banks', label: 'الحسابات والبنوك' },
  { id: 'accounting', label: 'الحسابات والقيود' },
  { id: 'costing', label: 'التكاليف والربحية' },
  { id: 'operations', label: 'المشتريات والموارد' },
  { id: 'reports', label: 'التقارير' },
  { id: 'admin', label: 'المستخدمون والصلاحيات' },
];

export const SITEMAP_ROUTES: NavRouteItem[] = [
  // 1. الرئيسية (1)
  { path: '/', label: 'الرئيسية', group: 'main', roles: ALL_ROLES, keywords: ['لوحة التحكم', 'داشبورد', 'ملخص'] },

  // 2. العملاء · CRM (7)
  { path: '/customers', label: 'كل العملاء', group: 'crm', roles: ALL_ROLES, keywords: ['عميل', 'ملفات'] },
  { path: '/leads', label: 'العملاء المحتملون', group: 'crm', roles: SALES_AND_AUDIT, keywords: ['ليدز', 'استقطاب'] },
  { path: '/followups', label: 'المتابعات', group: 'crm', roles: ALL_ROLES, badgeKey: 'followups', keywords: ['مكالمات', 'تذكير'] },
  { path: '/interactions', label: 'المعاملات', group: 'crm', roles: ALL_ROLES, keywords: ['تواصل', 'سجل'] },
  { path: '/clients', label: 'العملاء المتعاقدون', group: 'crm', roles: ALL_ROLES, keywords: ['ملاك', 'عقود'] },
  { path: '/matching', label: 'مطابقة العملاء بالوحدات', group: 'crm', roles: ALL_EXCEPT_ACCOUNTANT, keywords: ['ترشيح', 'ذكي'] },
  { path: '/acquisition-cost', label: 'تكلفة اكتساب العميل', group: 'crm', roles: ALL_ROLES, keywords: ['CAC', 'تسويق'] },

  // 3. المبيعات (4)
  { path: '/opportunities', label: 'فرص البيع', group: 'sales', roles: SALES_AND_AUDIT, keywords: ['قمع', 'صفقات'] },
  { path: '/reservations', label: 'الحجوزات', group: 'sales', roles: SALES_AND_AUDIT, keywords: ['حجز', 'عربون'] },
  { path: '/contracts', label: 'العقود', group: 'sales', roles: ALL_ROLES, keywords: ['عقد بيع', 'توثيق'] },
  { path: '/sales', label: 'المبيعات', group: 'sales', roles: ALL_ROLES, keywords: ['سجل المبيعات', 'إيراد'] },

  // 4. المشروعات والوحدات (4)
  { path: '/projects', label: 'المشروعات', group: 'projects', roles: ALL_EXCEPT_ACCOUNTANT, keywords: ['مشاريع عقارية'] },
  { path: '/buildings', label: 'العقارات', group: 'projects', roles: ALL_EXCEPT_ACCOUNTANT, keywords: ['مباني', 'أبراج'] },
  { path: '/units', label: 'الوحدات', group: 'projects', roles: ALL_EXCEPT_ACCOUNTANT, keywords: ['شقق', 'فلل', 'مخزون'] },
  { path: '/unit-map', label: 'مخطط الوحدات', group: 'projects', roles: ALL_EXCEPT_ACCOUNTANT, keywords: ['خريطة', 'طوابق'] },

  // 5. التحصيل (5)
  { path: '/installments', label: 'الأقساط', group: 'collections', roles: ALL_ROLES, keywords: ['جدول السداد', 'دفعات'] },
  { path: '/collection/today', label: 'المستحق اليوم', group: 'collections', roles: ALL_ROLES, badgeKey: 'dueToday', keywords: ['استحقاق اليوم'] },
  { path: '/collection/overdue', label: 'المتأخرات', group: 'collections', roles: ALL_ROLES, badgeKey: 'overdue', keywords: ['متعثر', 'تأخير'] },
  { path: '/collections', label: 'التحصيلات', group: 'collections', roles: ALL_ROLES.filter((r) => r !== 'sales_rep'), keywords: ['سداد', 'مدفوعات'] },
  { path: '/receipts', label: 'إيصالات القبض', group: 'collections', roles: ALL_ROLES.filter((r) => r !== 'sales_rep'), keywords: ['سند قبض', 'REC'] },

  // 6. الحسابات والبنوك (5)
  { path: '/banks', label: 'الحسابات البنكية', group: 'banks', roles: BANK_ROLES, keywords: ['بنك', 'أرصدة'] },
  { path: '/banks/transactions', label: 'حركة الحسابات', group: 'banks', roles: BANK_ROLES, keywords: ['كشف حساب'] },
  { path: '/banks/deposits', label: 'الإيداعات', group: 'banks', roles: BANK_ROLES, keywords: ['إيداع'] },
  { path: '/banks/withdrawals', label: 'السحوبات', group: 'banks', roles: BANK_ROLES, keywords: ['سحب', 'صرف'] },
  { path: '/banks/reconciliation', label: 'المطابقة البنكية', group: 'banks', roles: ['owner', 'gm', 'accountant'], badgeKey: 'reconciliation', keywords: ['تسوية بنكية'] },

  // 7. الحسابات والقيود (16)
  { path: '/accounting', label: 'لوحة الحسابات', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['مالية'] },
  { path: '/accounting/chart', label: 'دليل الحسابات', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['شجرة الحسابات'] },
  { path: '/accounting/company', label: 'حسابات الشركة', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['حسابات عامة'] },
  { path: '/accounting/projects', label: 'حسابات المشروعات', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['مشاريع مالية'] },
  { path: '/accounting/monthly', label: 'الحسابات الشهرية', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['شهري'] },
  { path: '/accounting/journal', label: 'قيود اليومية', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['قيد محاسبي'] },
  { path: '/accounting/ledger', label: 'الأستاذ العام', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['حركة حساب'] },
  { path: '/accounting/trial-balance', label: 'ميزان المراجعة', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['توازن', 'مدين دائن'] },
  { path: '/accounting/income-statement', label: 'قائمة الدخل', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['الأرباح والخسائر'] },
  { path: '/accounting/balance-sheet', label: 'المركز المالي', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['الميزانية العمومية'] },
  { path: '/accounting/cash-flow', label: 'التدفقات النقدية', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['سيولة'] },
  { path: '/accounting/receivables', label: 'الذمم المدينة', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['مستحقات العملاء'] },
  { path: '/accounting/payables', label: 'الذمم الدائنة', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['مستحقات الموردين'] },
  { path: '/accounting/cost-centers', label: 'مراكز التكلفة', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['توزيع تكاليف'] },
  { path: '/accounting/periods', label: 'الفترات المحاسبية', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['إقفال سنوي'] },
  { path: '/accounting/budgets', label: 'الموازنات', group: 'accounting', roles: ACCOUNTING_ROLES, keywords: ['موازنة تقديرية'] },

  // 8. التكاليف والربحية (4)
  { path: '/costing/project-costs', label: 'تكاليف المشروعات', group: 'costing', roles: COSTING_ROLES, keywords: ['إنشاءات', 'مقاولات'] },
  { path: '/costing/profitability', label: 'ربحية المشروعات', group: 'costing', roles: COSTING_ROLES, keywords: ['هامش الربح'] },
  { path: '/costing/units', label: 'ربحية الوحدات', group: 'costing', roles: COSTING_ROLES, keywords: ['تحليل وحدة'] },
  { path: '/costing/inventory', label: 'المخزون العقاري', group: 'costing', roles: COSTING_ROLES, keywords: ['تقييم مخزون'] },

  // 9. المشتريات والموارد (8)
  { path: '/operations/vendors', label: 'الموردون والمقاولون', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['مقاولين'] },
  { path: '/operations/invoices', label: 'فواتير الموردين', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['مستخلصات'] },
  { path: '/operations/expenses', label: 'المصروفات', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['نفقات'] },
  { path: '/operations/payroll', label: 'الرواتب', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['مسير رواتب'] },
  { path: '/operations/advances', label: 'السلف والقروض', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['سلفة موظف'] },
  { path: '/operations/commissions', label: 'العمولات', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['عمولة بيع'] },
  { path: '/operations/assets', label: 'الأصول الثابتة', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['إهلاك'] },
  { path: '/operations/tax', label: 'الضرائب', group: 'operations', roles: ACCOUNTING_ROLES, keywords: ['القيمة المضافة', 'التصرفات العقارية'] },

  // 10. التقارير (1)
  { path: '/reports', label: 'التقارير', group: 'reports', roles: ALL_ROLES, keywords: ['تصدير', 'PDF', 'CSV'] },

  // 11. المستخدمون والصلاحيات (4)
  { path: '/employees', label: 'الموظفون', group: 'admin', roles: ['owner', 'gm', 'sales_manager', 'auditor'], keywords: ['فريق العمل'] },
  { path: '/roles', label: 'الأدوار والصلاحيات', group: 'admin', roles: ['owner', 'gm', 'sales_manager', 'auditor'], keywords: ['RBAC', 'خريطة'] },
  { path: '/activity', label: 'سجل العمليات', group: 'admin', roles: ALL_ROLES, keywords: ['تدقيق', 'حركات'] },
  { path: '/settings', label: 'الإعدادات', group: 'admin', roles: ['owner', 'gm', 'auditor'], keywords: ['إعدادات النظام', 'المظهر'] },
];
