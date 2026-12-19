import { SITEMAP_ROUTES, ROLE_DEFINITIONS, ROLE_ORDER } from '../data/sitemap';
import { PERMISSIONS_MATRIX } from '../data/permissionsMatrix';
import {
  AccountNode,
  Customer,
  Installment,
  NavRouteItem,
  PermissionAction,
  PermissionEntry,
  PermissionResourceId,
  RoleId,
  Unit,
} from '../types/erp';

export function getRoutesForRole(role: RoleId): NavRouteItem[] {
  return SITEMAP_ROUTES.filter((route) => route.roles.includes(role));
}

export function canRoleAccessPath(role: RoleId, rawPath: string): boolean {
  const path = rawPath.split('?')[0];
  if (path === '/settings') return true;
  if (path.startsWith('/customers/')) return canRoleAccessPath(role, '/customers');
  if (path.startsWith('/projects/')) return canRoleAccessPath(role, '/projects');
  if (path.startsWith('/units/')) return canRoleAccessPath(role, '/units');
  if (path.startsWith('/receipts/')) return canRoleAccessPath(role, '/receipts');
  return SITEMAP_ROUTES.some((r) => r.path === path && r.roles.includes(role));
}

export function isKnownAppRoute(rawPath: string): boolean {
  let path = (rawPath || '/').split('?')[0] || '/';
  if (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }
  if (path === '/' || path === '/settings') return true;
  if (
    path.startsWith('/customers/') ||
    path.startsWith('/projects/') ||
    path.startsWith('/units/') ||
    path.startsWith('/receipts/')
  ) {
    return true;
  }
  return SITEMAP_ROUTES.some((r) => r.path === path);
}

export function shouldUseHashRouting(
  hostname: string,
  protocol: string,
  hash: string,
  pathname = '/'
): boolean {
  const host = hostname.toLowerCase();
  if (host.endsWith('.github.io') || host === 'github.io') return true;
  if (protocol === 'file:') return true;
  if (hash.startsWith('#/')) return true;
  if (pathname && pathname !== '/' && !isKnownAppRoute(pathname)) return true;
  return false;
}

export function resolveRouteFromLocation(loc: {
  pathname: string;
  search: string;
  hash: string;
  hostname: string;
  protocol: string;
}): { pathname: string; search: string } {
  if (loc.hash && loc.hash.startsWith('#/')) {
    const hashContent = loc.hash.slice(1);
    const [rawPath, rawSearch] = hashContent.split('?');
    let cleanHashPath = rawPath && rawPath.startsWith('/') ? rawPath : '/';
    if (cleanHashPath.length > 1 && cleanHashPath.endsWith('/')) {
      cleanHashPath = cleanHashPath.slice(0, -1);
    }
    return {
      pathname: cleanHashPath,
      search: rawSearch ? `?${rawSearch}` : '',
    };
  }

  if (shouldUseHashRouting(loc.hostname, loc.protocol, loc.hash, loc.pathname)) {
    return { pathname: '/', search: loc.search || '' };
  }

  let cleanPath = loc.pathname || '/';
  if (cleanPath === '/index.html' || cleanPath.endsWith('/index.html')) {
    return { pathname: '/', search: loc.search || '' };
  }
  if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
    cleanPath = cleanPath.slice(0, -1);
  }

  return {
    pathname: cleanPath,
    search: loc.search || '',
  };
}

export interface MobileNavItem {
  path: string;
  label: string;
  key: 'home' | 'customers' | 'units' | 'collections' | 'contracts';
}

export function getMobileNavForRole(role: RoleId): MobileNavItem[] {
  const base: MobileNavItem[] = [
    { path: '/', label: 'الرئيسية', key: 'home' },
    { path: '/customers', label: 'العملاء', key: 'customers' },
    { path: '/units', label: 'الوحدات', key: 'units' },
    {
      path: role === 'sales_rep' ? '/installments' : '/collections',
      label: 'التحصيل',
      key: 'collections',
    },
    { path: '/contracts', label: 'العقود', key: 'contracts' },
  ];
  if (role === 'accountant') {
    return base.filter((item) => item.key !== 'units');
  }
  return base;
}

export function hasPermission(
  role: RoleId,
  resource: PermissionResourceId,
  action: PermissionAction
): boolean {
  const entry = PERMISSIONS_MATRIX.find((p) => p.resource === resource && p.action === action);
  return entry ? entry.roles.includes(role) : false;
}

export function getPermissionsForRole(role: RoleId): PermissionEntry[] {
  return PERMISSIONS_MATRIX.filter((p) => p.roles.includes(role));
}

export function getPermissionCountForRole(role: RoleId): number {
  return getPermissionsForRole(role).length;
}

export function getTotalEmployeeCount(): number {
  return ROLE_ORDER.reduce((sum, rId) => sum + ROLE_DEFINITIONS[rId].employeeCount, 0);
}

export function getDashboardPermissions(role: RoleId) {
  const def = ROLE_DEFINITIONS[role];
  return {
    showAddCustomer: hasPermission(role, 'customers', 'create'),
    showRecordCollection: hasPermission(role, 'collections', 'create'),
    showAddReservation: hasPermission(role, 'reservations', 'create'),
    showFinancialPosition: hasPermission(role, 'financial_reports', 'view'),
    isReadOnly: def.isReadOnly,
  };
}

export function formatCurrency(amount: number): string {
  const rounded = Math.round(amount);
  return `${new Intl.NumberFormat('en-US').format(rounded)} ر.س`;
}

export function formatCompactCurrency(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2)}M ر.س`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${(amount / 1_000).toFixed(0)}K ر.س`;
  }
  return `${Math.round(amount)} ر.س`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n);
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = Date.parse(`${fromIso.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${toIso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeInstallmentStatus(
  ins: Pick<Installment, 'amount' | 'paidAmount' | 'dueDate' | 'status'>,
  todayIso: string,
  graceDays = 0
): { status: Installment['status']; daysOverdue: number } {
  if (ins.status === 'cancelled') {
    return { status: 'cancelled', daysOverdue: 0 };
  }
  const remaining = Math.max(0, ins.amount - ins.paidAmount);
  if (remaining <= 0.01) {
    return { status: 'paid', daysOverdue: 0 };
  }
  const diffDays = daysBetweenIso(ins.dueDate, todayIso); // positive => past due
  if (ins.paidAmount > 0 && remaining > 0) {
    return {
      status: 'partial',
      daysOverdue: diffDays > graceDays ? diffDays : 0,
    };
  }
  if (diffDays === 0) {
    return { status: 'due_today', daysOverdue: 0 };
  }
  if (diffDays > graceDays) {
    return { status: 'overdue', daysOverdue: diffDays };
  }
  if (diffDays > 0) {
    // Within grace period
    return { status: 'due_today', daysOverdue: 0 };
  }
  return { status: 'upcoming', daysOverdue: 0 };
}

export function generateCustomerId(existingIds: string[]): string {
  let maxNum = 225;
  for (const id of existingIds) {
    const match = /^cus-(\d+)$/.exec(id);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `cus-${String(maxNum + 1).padStart(4, '0')}`;
}

export function generateReceiptIds(existingIds: string[], year = 2026): { id: string; receiptNumber: string } {
  let maxNum = 1598;
  for (const id of existingIds) {
    const match = /^pay-(\d+)$/.exec(id);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  const next = String(maxNum + 1).padStart(5, '0');
  return {
    id: `pay-${next}`,
    receiptNumber: `REC-${year}-${next}`,
  };
}

export function generateReservationId(existingIds: string[]): string {
  let maxNum = 410;
  for (const id of existingIds) {
    const match = /^res-(\d+)$/.exec(id);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `res-${String(maxNum + 1).padStart(4, '0')}`;
}

export function generateJournalId(existingIds: string[]): string {
  let maxNum = 820;
  for (const id of existingIds) {
    const match = /^je-(\d+)$/.exec(id);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `je-${String(maxNum + 1).padStart(4, '0')}`;
}

export interface UnitMatchResult {
  unit: Unit;
  score: number;
  strengthLabel: 'قوية' | 'جيدة' | 'مقبولة';
  reasons: string[];
}

export function matchUnitsForCustomer(customer: Customer, units: Unit[]): UnitMatchResult[] {
  const maxAllowedPrice = customer.budget > 0 ? customer.budget * 1.1 : Infinity;
  const available = units.filter((u) => u.status === 'available' && u.price <= maxAllowedPrice);
  const budgetMidpoint = customer.budget > 0 ? customer.budget * 0.92 : 0;

  return available
    .map((unit) => {
      let score = 40;
      const reasons: string[] = [];

      if (unit.projectId === customer.projectId) {
        score += 35;
        reasons.push('نفس المشروع المطلوب');
      }

      if (budgetMidpoint > 0) {
        const diffRatio = Math.abs(unit.price - budgetMidpoint) / budgetMidpoint;
        if (diffRatio <= 0.1) {
          score += 25;
          reasons.push('قريبة جداً من منتصف الميزانية');
        } else if (diffRatio <= 0.22) {
          score += 18;
          reasons.push('ضمن النطاق المثالي للميزانية');
        } else if (unit.price <= customer.budget) {
          score += 12;
          reasons.push('أقل من الحد الأقصى للميزانية');
        } else {
          score += 6;
          reasons.push('ضمن هامش +10% المسموح');
        }
      }

      const clamped = Math.max(15, Math.min(100, score));
      const strengthLabel: UnitMatchResult['strengthLabel'] =
        clamped >= 85 ? 'قوية' : clamped >= 65 ? 'جيدة' : 'مقبولة';

      return {
        unit,
        score: clamped,
        strengthLabel,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function computeMaintenanceDeposit(unitPrice: number, ratePct = 8): number {
  return Math.round((unitPrice * ratePct) / 100);
}

export function computeUnitProfitability(unit: Unit, commissionRatePct = 1.5, marketingSharePct = 1.2) {
  const grossProfit = unit.price - unit.cost;
  const salesCommission = Math.round((unit.price * commissionRatePct) / 100);
  const marketingShare = Math.round((unit.price * marketingSharePct) / 100);
  const netProfit = grossProfit - salesCommission - marketingShare;
  const netMarginPct = unit.price > 0 ? Number(((netProfit / unit.price) * 100).toFixed(1)) : 0;
  return {
    listPrice: unit.price,
    allocatedCost: unit.cost,
    grossProfit,
    salesCommission,
    marketingShare,
    netProfit,
    netMarginPct,
  };
}

export interface DebtAgingSummary {
  buckets: {
    key: '1_30' | '31_60' | '61_90' | 'over_90';
    label: string;
    count: number;
    amount: number;
  }[];
  totalOverdueAmount: number;
  totalReceivableAmount: number;
  collectionRatePct: number;
}

export function computeDebtAgingBuckets(installments: {
  amount: number;
  paidAmount: number;
  status: string;
  daysOverdue: number;
}[]): DebtAgingSummary {
  const b1 = { key: '1_30' as const, label: '1 – 30 يوماً', count: 0, amount: 0 };
  const b2 = { key: '31_60' as const, label: '31 – 60 يوماً', count: 0, amount: 0 };
  const b3 = { key: '61_90' as const, label: '61 – 90 يوماً', count: 0, amount: 0 };
  const b4 = { key: 'over_90' as const, label: '+90 يوماً', count: 0, amount: 0 };

  let totalOverdueAmount = 0;
  let totalReceivableAmount = 0;
  let dueSoFarAmount = 0;
  let collectedFromDueSoFar = 0;

  for (const ins of installments) {
    if (ins.status === 'cancelled') continue;
    const remaining = Math.max(0, ins.amount - ins.paidAmount);
    totalReceivableAmount += remaining;

    if (ins.status !== 'upcoming') {
      dueSoFarAmount += ins.amount;
      collectedFromDueSoFar += Math.min(ins.amount, ins.paidAmount);
    }

    if ((ins.status === 'overdue' || ins.status === 'partial') && ins.daysOverdue > 0 && remaining > 0) {
      totalOverdueAmount += remaining;
      if (ins.daysOverdue <= 30) {
        b1.count += 1;
        b1.amount += remaining;
      } else if (ins.daysOverdue <= 60) {
        b2.count += 1;
        b2.amount += remaining;
      } else if (ins.daysOverdue <= 90) {
        b3.count += 1;
        b3.amount += remaining;
      } else {
        b4.count += 1;
        b4.amount += remaining;
      }
    }
  }

  const collectionRatePct =
    dueSoFarAmount > 0 ? Math.round((collectedFromDueSoFar / dueSoFarAmount) * 100) : 100;

  return {
    buckets: [b1, b2, b3, b4],
    totalOverdueAmount,
    totalReceivableAmount,
    collectionRatePct,
  };
}

export function scoreBankReconciliationMatch(
  txn: { amount: number; date: string; reference: string },
  receipt: { amount: number; date: string; receiptNumber: string }
): { score: number; reason: string } {
  const diff = Math.abs(txn.amount - receipt.amount);
  const diffRatio = txn.amount > 0 ? diff / txn.amount : 1;
  const sameDay = txn.date === receipt.date;
  const dayGap = Math.abs(daysBetweenIso(txn.date, receipt.date));
  const refMatch =
    txn.reference.includes(receipt.receiptNumber) || receipt.receiptNumber.includes(txn.reference);

  if (diff === 0 && (sameDay || refMatch)) {
    return { score: 100, reason: 'تطابق كامل في المبلغ والتاريخ/المرجع' };
  }
  if (diff === 0 && dayGap <= 3) {
    return { score: 88, reason: 'تطابق المبلغ خلال 3 أيام' };
  }
  if (diff === 0) {
    return { score: 75, reason: 'تطابق تام في المبلغ' };
  }
  if (diffRatio <= 0.02) {
    return { score: 30, reason: 'فرق مبلغ أقل من 2%' };
  }
  return { score: 0, reason: '' };
}

export function canCloseAccountingPeriod(
  periods: { id: string; year: number; month: number; status: 'open' | 'closed' }[],
  targetId: string
): { allowed: boolean; reason?: string } {
  const sorted = [...periods].sort((a, b) => a.year - b.year || a.month - b.month);
  const idx = sorted.findIndex((p) => p.id === targetId);
  if (idx === -1) return { allowed: false, reason: 'الفترة غير موجودة' };
  if (sorted[idx].status === 'closed') return { allowed: false, reason: 'الفترة مقفلة بالفعل' };
  const earlierOpen = sorted.slice(0, idx).find((p) => p.status === 'open');
  if (earlierOpen) {
    return { allowed: false, reason: `لا يمكن إقفال هذه الفترة قبل إقفال الفترة السابقة (${earlierOpen.id})` };
  }
  return { allowed: true };
}

export function isDateInClosedPeriod(
  periods: { year: number; month: number; status: 'open' | 'closed' }[],
  isoDate: string
): boolean {
  const match = /^(\d{4})-(\d{2})/.exec(isoDate);
  if (!match) return false;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const found = periods.find((p) => p.year === year && p.month === month);
  return found ? found.status === 'closed' : false;
}

export function computeProjectCostInventory(
  project: { totalBudget: number; spentCost: number; totalUnits: number; soldUnits: number },
  units: Unit[],
  basis: 'area' | 'unit_type' | 'building' | 'value'
) {
  const prjUnits = units.filter((u) => u.status !== 'blocked');
  const soldUnitsList = prjUnits.filter((u) => u.status === 'sold');

  let soldShareRatio = project.totalUnits > 0 ? project.soldUnits / project.totalUnits : 0;
  if (prjUnits.length > 0 && soldUnitsList.length > 0) {
    if (basis === 'area') {
      const totalArea = prjUnits.reduce((s, u) => s + u.areaSqm, 0);
      const soldArea = soldUnitsList.reduce((s, u) => s + u.areaSqm, 0);
      if (totalArea > 0) soldShareRatio = soldArea / totalArea;
    } else if (basis === 'value') {
      const totalVal = prjUnits.reduce((s, u) => s + u.price, 0);
      const soldVal = soldUnitsList.reduce((s, u) => s + u.price, 0);
      if (totalVal > 0) soldShareRatio = soldVal / totalVal;
    } else if (basis === 'unit_type') {
      const weight = (t: Unit['type']) =>
        t === 'فيلا مستقلة' ? 1.4 : t === 'بنتهاوس' ? 1.3 : t === 'دوبلكس' ? 1.15 : 1;
      const totalW = prjUnits.reduce((s, u) => s + weight(u.type), 0);
      const soldW = soldUnitsList.reduce((s, u) => s + weight(u.type), 0);
      if (totalW > 0) soldShareRatio = soldW / totalW;
    } else {
      soldShareRatio = soldUnitsList.length / prjUnits.length;
    }
  }

  const cogsTotal = Math.round(project.totalBudget * soldShareRatio);
  const spentForSold = Math.round(project.spentCost * soldShareRatio);
  const completionProvision = Math.max(0, cogsTotal - spentForSold);
  const remainingInventoryWip = Math.max(0, project.spentCost - spentForSold);

  return {
    soldSharePct: Math.round(soldShareRatio * 100),
    spentCost: project.spentCost,
    cogsTotal,
    spentForSold,
    completionProvision,
    remainingInventoryWip,
  };
}

export function generateContractNumber(existingNumbers: string[], year = 2026): string {
  let maxNum = 118;
  for (const numStr of existingNumbers) {
    const match = /(\d+)$/.exec(numStr);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `DK-${year}-${String(maxNum + 1).padStart(4, '0')}`;
}

export function buildInstallmentSchedule(params: {
  contractNumber: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId: string;
  totalValue: number;
  downPayment: number;
  installmentsCount: number;
  startDate: string;
  frequency?: 'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي';
  deliveryPayment?: number;
}) {
  const deliveryPayment = Math.max(0, params.deliveryPayment || 0);
  const remaining = Math.max(0, params.totalValue - params.downPayment - deliveryPayment);
  const count = Math.max(1, params.installmentsCount);
  const perInstallment = Math.round(remaining / count);
  const monthStep =
    params.frequency === 'سنوي'
      ? 12
      : params.frequency === 'نصف سنوي'
      ? 6
      : params.frequency === 'ربع سنوي'
      ? 3
      : 1;
  const freqLabel =
    params.frequency === 'سنوي'
      ? 'السنوي'
      : params.frequency === 'نصف سنوي'
      ? 'نصف السنوي'
      : params.frequency === 'ربع سنوي'
      ? 'ربع السنوي'
      : 'الشهري';

  const baseDate = new Date(`${params.startDate.slice(0, 10)}T00:00:00Z`);
  const result: Installment[] = [];

  if (params.downPayment > 0) {
    result.push({
      id: `ins-${params.contractNumber}-0`,
      contractNumber: params.contractNumber,
      customerId: params.customerId,
      customerName: params.customerName,
      unitId: params.unitId,
      projectId: params.projectId,
      label: 'مقدم التعاقد (شامل عربون الحجز)',
      dueDate: params.startDate,
      amount: params.downPayment,
      paidAmount: params.downPayment,
      status: 'paid',
      daysOverdue: 0,
    });
  }

  for (let i = 1; i <= count; i++) {
    const d = new Date(baseDate);
    d.setUTCMonth(d.getUTCMonth() + i * monthStep);
    const amount = i === count ? Math.max(0, remaining - perInstallment * (count - 1)) : perInstallment;
    result.push({
      id: `ins-${params.contractNumber}-${i}`,
      contractNumber: params.contractNumber,
      customerId: params.customerId,
      customerName: params.customerName,
      unitId: params.unitId,
      projectId: params.projectId,
      label: `القسط ${freqLabel} #${i}`,
      dueDate: d.toISOString().slice(0, 10),
      amount,
      paidAmount: 0,
      status: 'upcoming',
      daysOverdue: 0,
    });
  }

  if (deliveryPayment > 0) {
    const d = new Date(baseDate);
    d.setUTCMonth(d.getUTCMonth() + (count + 1) * monthStep);
    result.push({
      id: `ins-${params.contractNumber}-del`,
      contractNumber: params.contractNumber,
      customerId: params.customerId,
      customerName: params.customerName,
      unitId: params.unitId,
      projectId: params.projectId,
      label: 'دفعة الاستلام والتسليم',
      dueDate: d.toISOString().slice(0, 10),
      amount: deliveryPayment,
      paidAmount: 0,
      status: 'upcoming',
      daysOverdue: 0,
    });
  }

  return result;
}

export function computeTrialBalanceTotals(accounts: AccountNode[]) {
  const leafAccounts = accounts.filter((a) => a.parentCode && a.isPostable !== false);
  const totalDebit = Math.round(leafAccounts.reduce((sum, a) => sum + a.debit, 0) * 100) / 100;
  const totalCredit = Math.round(leafAccounts.reduce((sum, a) => sum + a.credit, 0) * 100) / 100;
  const difference = Math.round((totalDebit - totalCredit) * 100) / 100;
  return {
    totalDebit,
    totalCredit,
    isBalanced: Math.abs(difference) < 0.01,
    difference,
  };
}

export function validateCustomerInput(input: {
  name: string;
  phone: string;
  budget: number;
}): string | null {
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (name.length < 2 || name.length > 120) {
    return 'يرجى إدخال اسم العميل (حرفان على الأقل).';
  }
  if (phone.length < 7 || phone.length > 32) {
    return 'يرجى إدخال رقم جوال صحيح (7 أرقام على الأقل).';
  }
  if (!Number.isFinite(input.budget) || input.budget < 0 || input.budget > 1_000_000_000) {
    return 'يرجى إدخال ميزانية صحيحة.';
  }
  return null;
}

export function validateReceiptInput(input: {
  customerId: string;
  amount: number;
  bankAccount: string;
}): string | null {
  if (!input.customerId.trim()) {
    return 'يرجى اختيار العميل.';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 1_000_000_000) {
    return 'يرجى إدخال مبلغ تحصيل أكبر من صفر.';
  }
  if (!input.bankAccount.trim()) {
    return 'يرجى اختيار الحساب البنكي.';
  }
  return null;
}

export function validateReservationInput(input: {
  customerId: string;
  unitId: string;
  depositAmount: number;
  unitStatus?: string;
}): string | null {
  if (!input.customerId.trim()) return 'يرجى اختيار العميل.';
  if (!input.unitId.trim()) return 'يرجى اختيار الوحدة العقارية.';
  if (input.unitStatus && input.unitStatus !== 'available') {
    return 'الوحدة المختارة غير متاحة للحجز حالياً.';
  }
  if (!Number.isFinite(input.depositAmount) || input.depositAmount <= 0) {
    return 'يرجى إدخال مبلغ عربون الحجز (أكبر من صفر).';
  }
  return null;
}

export function validateContractInput(input: {
  customerId: string;
  unitId: string;
  listPrice: number;
  discount: number;
  downPayment: number;
  installmentsCount: number;
}): string | null {
  if (!input.customerId.trim()) return 'يرجى اختيار العميل.';
  if (!input.unitId.trim()) return 'يرجى اختيار الوحدة.';
  if (!Number.isFinite(input.listPrice) || input.listPrice <= 0) return 'سعر القائمة يجب أن يكون أكبر من صفر.';
  if (!Number.isFinite(input.discount) || input.discount < 0 || input.discount >= input.listPrice) {
    return 'قيمة الخصم غير صالحة.';
  }
  const net = input.listPrice - input.discount;
  if (!Number.isFinite(input.downPayment) || input.downPayment < 0 || input.downPayment > net) {
    return 'مقدم التعاقد يجب أن يكون بين صفر وصافي قيمة العقد.';
  }
  if (!Number.isInteger(input.installmentsCount) || input.installmentsCount < 1 || input.installmentsCount > 120) {
    return 'عدد الأقساط يجب أن يكون بين 1 و 120 قسطاً.';
  }
  return null;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRowsToExcel(filename: string, sheetTitle: string, headers: string[], rows: (string | number)[][]) {
  const escXml = (v: string | number) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const headerXml = headers.map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`).join('');
  const bodyXml = rows
    .map(
      (r) =>
        `<Row>${r
          .map((c) => {
            const isNum = typeof c === 'number' && Number.isFinite(c);
            return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escXml(c)}</Data></Cell>`;
          })
          .join('')}</Row>`
    )
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="${escXml(sheetTitle.slice(0, 30))}">
    <Table>
      <Row>${headerXml}</Row>
      ${bodyXml}
    </Table>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatSar(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-US')} ر.س`;
}

export function formatCompactSar(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '−' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2)}M ر.س`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(1)}K ر.س`;
  }
  return `${sign}${Math.round(abs).toLocaleString('en-US')} ر.س`;
}
