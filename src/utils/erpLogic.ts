import { SITEMAP_ROUTES, ROLE_DEFINITIONS } from '../data/sitemap';
import { AccountNode, Customer, NavRouteItem, RoleId, Unit } from '../types/erp';

export function getRoutesForRole(role: RoleId): NavRouteItem[] {
  return SITEMAP_ROUTES.filter((route) => route.roles.includes(role));
}

export function canRoleAccessPath(role: RoleId, rawPath: string): boolean {
  const path = rawPath.split('?')[0];
  // Settings is always reachable from the bottom user card per sitemap specification
  if (path === '/settings') return true;
  if (path.startsWith('/customers/')) return canRoleAccessPath(role, '/customers');
  if (path.startsWith('/projects/')) return canRoleAccessPath(role, '/projects');
  if (path.startsWith('/units/')) return canRoleAccessPath(role, '/units');
  if (path.startsWith('/receipts/')) return canRoleAccessPath(role, '/receipts');
  return SITEMAP_ROUTES.some((r) => r.path === path && r.roles.includes(role));
}

export function shouldUseHashRouting(hostname: string, protocol: string, hash: string): boolean {
  const host = hostname.toLowerCase();
  if (host.endsWith('.github.io') || host === 'github.io') return true;
  if (protocol === 'file:') return true;
  if (hash.startsWith('#/')) return true;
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

  if (shouldUseHashRouting(loc.hostname, loc.protocol, loc.hash)) {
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

export function getDashboardPermissions(role: RoleId) {
  const def = ROLE_DEFINITIONS[role];
  return {
    showAddCustomer: def.canAddCustomer,
    showRecordCollection: def.canRecordCollection,
    showAddReservation: def.canAddReservation,
    showFinancialPosition: def.canSeeFinancialPosition,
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

export function generateReceiptIds(existingIds: string[]): { id: string; receiptNumber: string } {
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
    receiptNumber: `REC-2026-${next}`,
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
  reasons: string[];
}

export function matchUnitsForCustomer(customer: Customer, units: Unit[]): UnitMatchResult[] {
  const available = units.filter((u) => u.status === 'available');
  return available
    .map((unit) => {
      let score = 45;
      const reasons: string[] = [];

      if (unit.projectId === customer.projectId) {
        score += 30;
        reasons.push('نفس المشروع المفضل');
      }

      const budgetRatio = customer.budget > 0 ? unit.price / customer.budget : 1;
      if (budgetRatio >= 0.85 && budgetRatio <= 1.05) {
        score += 25;
        reasons.push('مطابقة ممتازة للميزانية');
      } else if (budgetRatio >= 0.7 && budgetRatio <= 1.15) {
        score += 15;
        reasons.push('قريبة من الميزانية المستهدفة');
      } else if (budgetRatio < 0.7) {
        score += 8;
        reasons.push('أقل من الميزانية المرصودة');
      } else {
        score -= 10;
        reasons.push('أعلى من الميزانية بنسبة ملحوظة');
      }

      return {
        unit,
        score: Math.max(10, Math.min(100, score)),
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function computeTrialBalanceTotals(accounts: AccountNode[]) {
  const leafAccounts = accounts.filter((a) => a.parentCode);
  const totalDebit = leafAccounts.reduce((sum, a) => sum + a.debit, 0);
  const totalCredit = leafAccounts.reduce((sum, a) => sum + a.credit, 0);
  return {
    totalDebit,
    totalCredit,
    isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
    difference: totalDebit - totalCredit,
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
