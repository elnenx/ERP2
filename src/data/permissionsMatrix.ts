import { PermissionAction, PermissionEntry, PermissionResourceId, RoleId } from '../types/erp';

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'عرض',
  create: 'إضافة',
  edit: 'تعديل',
  delete: 'حذف',
  approve: 'اعتماد',
  export: 'تصدير',
};

export const PERMISSION_ACTION_ORDER: PermissionAction[] = [
  'view',
  'create',
  'edit',
  'delete',
  'approve',
  'export',
];

export const PERMISSION_RESOURCES: { id: PermissionResourceId; label: string }[] = [
  { id: 'customers', label: 'العملاء' },
  { id: 'leads', label: 'العملاء المحتملون' },
  { id: 'units', label: 'الوحدات' },
  { id: 'projects', label: 'المشروعات' },
  { id: 'reservations', label: 'الحجوزات' },
  { id: 'contracts', label: 'العقود' },
  { id: 'installments', label: 'الأقساط' },
  { id: 'collections', label: 'التحصيلات' },
  { id: 'bank_accounts', label: 'الحسابات البنكية' },
  { id: 'financial_reports', label: 'الحسابات والتقارير المالية' },
  { id: 'journal_entries', label: 'قيود اليومية' },
  { id: 'project_costs', label: 'تكاليف المشروعات' },
  { id: 'vendors_invoices', label: 'الموردون والفواتير' },
  { id: 'payroll_commissions', label: 'الرواتب والعمولات' },
  { id: 'fixed_assets', label: 'الأصول الثابتة' },
  { id: 'budgets', label: 'الموازنات' },
  { id: 'reports', label: 'التقارير' },
  { id: 'employees', label: 'الموظفون' },
  { id: 'settings', label: 'الإعدادات' },
];

const RESOURCE_LABEL_MAP: Record<PermissionResourceId, string> = Object.fromEntries(
  PERMISSION_RESOURCES.map((r) => [r.id, r.label])
) as Record<PermissionResourceId, string>;

function perm(
  resource: PermissionResourceId,
  action: PermissionAction,
  roles: RoleId[]
): PermissionEntry {
  return {
    id: `${resource}:${action}`,
    resource,
    resourceLabel: RESOURCE_LABEL_MAP[resource],
    action,
    actionLabel: PERMISSION_ACTION_LABELS[action],
    roles,
  };
}

/**
 * Exact 70-permission RBAC matrix (19 resources × applicable actions)
 * matching /public/assets/aistudio/permissions-matrix_4a701651.md:
 * Role totals: owner=70, gm=64, sales_manager=24, sales_rep=13, collector=12, accountant=35, auditor=21
 */
export const PERMISSIONS_MATRIX: PermissionEntry[] = [
  // 1. العملاء (5)
  perm('customers', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'accountant', 'auditor']),
  perm('customers', 'create', ['owner', 'gm', 'sales_manager', 'sales_rep']),
  perm('customers', 'edit', ['owner', 'gm', 'sales_manager', 'sales_rep']),
  perm('customers', 'delete', ['owner']),
  perm('customers', 'export', ['owner', 'gm', 'sales_manager']),

  // 2. العملاء المحتملون (4)
  perm('leads', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'auditor']),
  perm('leads', 'create', ['owner', 'gm', 'sales_manager', 'sales_rep']),
  perm('leads', 'edit', ['owner', 'gm', 'sales_manager', 'sales_rep']),
  perm('leads', 'delete', ['owner']),

  // 3. الوحدات (4)
  perm('units', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'auditor']),
  perm('units', 'create', ['owner', 'gm']),
  perm('units', 'edit', ['owner', 'gm', 'sales_manager']),
  perm('units', 'delete', ['owner']),

  // 4. المشروعات (4)
  perm('projects', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'auditor']),
  perm('projects', 'create', ['owner', 'gm']),
  perm('projects', 'edit', ['owner', 'gm']),
  perm('projects', 'delete', ['owner']),

  // 5. الحجوزات (4)
  perm('reservations', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'auditor']),
  perm('reservations', 'create', ['owner', 'gm', 'sales_manager', 'sales_rep']),
  perm('reservations', 'edit', ['owner', 'gm', 'sales_manager']),
  perm('reservations', 'approve', ['owner', 'gm', 'sales_manager']),

  // 6. العقود (5)
  perm('contracts', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'accountant', 'auditor']),
  perm('contracts', 'create', ['owner', 'gm', 'sales_manager']),
  perm('contracts', 'edit', ['owner', 'gm', 'sales_manager']),
  perm('contracts', 'approve', ['owner', 'gm']),
  perm('contracts', 'export', ['owner', 'gm', 'sales_manager', 'accountant']),

  // 7. الأقساط (3)
  perm('installments', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'accountant', 'auditor']),
  perm('installments', 'edit', ['owner', 'gm', 'collector', 'accountant']),
  perm('installments', 'approve', ['owner', 'gm', 'accountant']),

  // 8. التحصيلات (5)
  perm('collections', 'view', ['owner', 'gm', 'sales_manager', 'collector', 'accountant', 'auditor']),
  perm('collections', 'create', ['owner', 'gm', 'collector', 'accountant']),
  perm('collections', 'edit', ['owner', 'gm', 'accountant']),
  perm('collections', 'approve', ['owner', 'gm', 'accountant']),
  perm('collections', 'export', ['owner', 'gm', 'collector', 'accountant']),

  // 9. الحسابات البنكية (4)
  perm('bank_accounts', 'view', ['owner', 'gm', 'collector', 'accountant', 'auditor']),
  perm('bank_accounts', 'create', ['owner', 'gm', 'accountant']),
  perm('bank_accounts', 'edit', ['owner', 'gm', 'accountant']),
  perm('bank_accounts', 'approve', ['owner', 'gm', 'accountant']),

  // 10. الحسابات والتقارير المالية (2)
  perm('financial_reports', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('financial_reports', 'export', ['owner', 'gm', 'accountant', 'auditor']),

  // 11. قيود اليومية (4)
  perm('journal_entries', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('journal_entries', 'create', ['owner', 'gm', 'accountant']),
  perm('journal_entries', 'edit', ['owner', 'gm', 'accountant']),
  perm('journal_entries', 'approve', ['owner', 'gm']),

  // 12. تكاليف المشروعات (4)
  perm('project_costs', 'view', ['owner', 'gm', 'sales_manager', 'accountant', 'auditor']),
  perm('project_costs', 'create', ['owner', 'gm', 'accountant']),
  perm('project_costs', 'edit', ['owner', 'gm', 'accountant']),
  perm('project_costs', 'approve', ['owner', 'gm']),

  // 13. الموردون والفواتير (4)
  perm('vendors_invoices', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('vendors_invoices', 'create', ['owner', 'gm', 'accountant']),
  perm('vendors_invoices', 'edit', ['owner', 'gm', 'accountant']),
  perm('vendors_invoices', 'approve', ['owner', 'gm', 'accountant']),

  // 14. الرواتب والعمولات (3)
  perm('payroll_commissions', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('payroll_commissions', 'create', ['owner', 'gm', 'accountant']),
  perm('payroll_commissions', 'approve', ['owner', 'gm']),

  // 15. الأصول الثابتة (3)
  perm('fixed_assets', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('fixed_assets', 'create', ['owner', 'gm', 'accountant']),
  perm('fixed_assets', 'edit', ['owner', 'gm', 'accountant']),

  // 16. الموازنات (4)
  perm('budgets', 'view', ['owner', 'gm', 'accountant', 'auditor']),
  perm('budgets', 'create', ['owner', 'gm']),
  perm('budgets', 'edit', ['owner', 'gm']),
  perm('budgets', 'approve', ['owner', 'gm']),

  // 17. التقارير (2)
  perm('reports', 'view', ['owner', 'gm', 'sales_manager', 'sales_rep', 'collector', 'accountant', 'auditor']),
  perm('reports', 'export', ['owner', 'gm', 'sales_manager', 'collector', 'accountant', 'auditor']),

  // 18. الموظفون (4)
  perm('employees', 'view', ['owner', 'gm', 'sales_manager', 'auditor']),
  perm('employees', 'create', ['owner', 'gm']),
  perm('employees', 'edit', ['owner', 'gm']),
  perm('employees', 'delete', ['owner']),

  // 19. الإعدادات (2)
  perm('settings', 'view', ['owner', 'gm', 'auditor']),
  perm('settings', 'edit', ['owner']),
];

export const SEPARATION_OF_DUTIES_HIGHLIGHTS = [
  {
    title: 'اعتماد قيود اليومية والموازنات والرواتب',
    detail: 'المحاسب يضيف ويعدّل القيود كمسودة، بينما الاعتماد والترحيل النهائي محصور بالمالك والمدير العام فقط.',
  },
  {
    title: 'فصل التحصيل عن الاعتماد والمطابقة',
    detail: 'مسؤول التحصيل يسجّل التحصيل ويصدر الإيصالات بانتظار الاعتماد، بينما المحاسب والإدارة العليا يعتمدون الدفعات ويطابقون البنوك.',
  },
  {
    title: 'اعتماد الحجوزات مقابل العقود',
    detail: 'مدير المبيعات يعتمد الحجوزات المنشأة من مندوبي المبيعات، أما اعتماد العقود النهائية فمحصور بالمالك والمدير العام فقط.',
  },
  {
    title: 'صلاحيات الحذف وتعديل الإعدادات',
    detail: 'جميع صلاحيات الحذف الـ 5 وتعديل إعدادات النظام محصورة بمالك الشركة فقط (المدير العام = 64 صلاحية بدون حذف أو تعديل إعدادات).',
  },
];
