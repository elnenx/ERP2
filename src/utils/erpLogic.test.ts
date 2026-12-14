import test from 'node:test';
import assert from 'node:assert/strict';
import { SITEMAP_ROUTES, ROLE_DEFINITIONS } from '../data/sitemap';
import {
  canRoleAccessPath,
  computeTrialBalanceTotals,
  generateCustomerId,
  generateReceiptIds,
  getDashboardPermissions,
  getMobileNavForRole,
  getRoutesForRole,
  matchUnitsForCustomer,
  resolveRouteFromLocation,
  shouldUseHashRouting,
  validateCustomerInput,
  validateReceiptInput,
} from './erpLogic';
import { AccountNode, Customer, RoleId, Unit } from '../types/erp';

test('sitemap contains exactly 59 unique routes', () => {
  const uniquePaths = new Set(SITEMAP_ROUTES.map((r) => r.path));
  assert.equal(SITEMAP_ROUTES.length, 59);
  assert.equal(uniquePaths.size, 59);
});

test('every role sees the exact sitemap route count specified in sitemap_609d25e3.md', () => {
  const expectedCounts: Record<RoleId, number> = {
    owner: 59,
    gm: 59,
    auditor: 58,
    accountant: 48,
    sales_manager: 29,
    collector: 24,
    sales_rep: 21,
  };

  (Object.keys(expectedCounts) as RoleId[]).forEach((role) => {
    const routes = getRoutesForRole(role);
    assert.equal(
      routes.length,
      expectedCounts[role],
      `Role ${role} expected ${expectedCounts[role]} routes, got ${routes.length}`
    );
    assert.equal(ROLE_DEFINITIONS[role].expectedRouteCount, expectedCounts[role]);
  });
});

test('auditor is missing only /banks/reconciliation from full 59 routes', () => {
  const auditorPaths = new Set(getRoutesForRole('auditor').map((r) => r.path));
  assert.equal(auditorPaths.has('/banks/reconciliation'), false);
  assert.equal(auditorPaths.has('/banks'), true);
  assert.equal(auditorPaths.has('/settings'), true);
});

test('mobile bottom bar hides الوحدات for accountant (4 items) and shows 5 for other roles', () => {
  const accountantNav = getMobileNavForRole('accountant');
  assert.equal(accountantNav.length, 4);
  assert.equal(accountantNav.some((i) => i.key === 'units'), false);

  const ownerNav = getMobileNavForRole('owner');
  assert.equal(ownerNav.length, 5);
  assert.equal(ownerNav.some((i) => i.key === 'units'), true);
});

test('dashboard role capability matrix matches sitemap specification', () => {
  assert.deepEqual(getDashboardPermissions('owner'), {
    showAddCustomer: true,
    showRecordCollection: true,
    showAddReservation: true,
    showFinancialPosition: true,
    isReadOnly: false,
  });
  assert.deepEqual(getDashboardPermissions('sales_manager'), {
    showAddCustomer: true,
    showRecordCollection: false,
    showAddReservation: true,
    showFinancialPosition: false,
    isReadOnly: false,
  });
  assert.deepEqual(getDashboardPermissions('collector'), {
    showAddCustomer: false,
    showRecordCollection: true,
    showAddReservation: false,
    showFinancialPosition: false,
    isReadOnly: false,
  });
  assert.deepEqual(getDashboardPermissions('accountant'), {
    showAddCustomer: false,
    showRecordCollection: true,
    showAddReservation: false,
    showFinancialPosition: true,
    isReadOnly: false,
  });
  assert.deepEqual(getDashboardPermissions('auditor'), {
    showAddCustomer: false,
    showRecordCollection: false,
    showAddReservation: false,
    showFinancialPosition: true,
    isReadOnly: true,
  });
});

test('settings path is reachable from bottom user card for all roles', () => {
  assert.equal(canRoleAccessPath('sales_rep', '/settings'), true);
  assert.equal(canRoleAccessPath('accountant', '/settings'), true);
  assert.equal(canRoleAccessPath('accountant', '/units/unt-I-303'), false);
  assert.equal(canRoleAccessPath('sales_rep', '/units/unt-I-303'), true);
});

test('ID generators follow standardized sitemap formats', () => {
  assert.equal(generateCustomerId(['cus-0225', 'cus-0210']), 'cus-0226');
  assert.deepEqual(generateReceiptIds(['pay-01598']), {
    id: 'pay-01599',
    receiptNumber: 'REC-2026-01599',
  });
});

test('unit matching ranks same-project & on-budget available units first', () => {
  const customer: Customer = {
    id: 'cus-0225',
    name: 'تركي العجلان',
    phone: '0551234567',
    email: 'turki@example.com',
    stage: 'qualified',
    source: 'إعلانات رقمية',
    assignedRep: 'أ. عمر الحربي',
    projectId: 'prj-06',
    budget: 1_500_000,
    city: 'الرياض',
    lastContact: '2026-12-13',
  };
  const units: Unit[] = [
    {
      id: 'unt-I-303',
      code: 'I-303',
      projectId: 'prj-06',
      projectName: 'ضفاف النخيل',
      buildingCode: 'I',
      floor: 3,
      type: 'شقة 3 غرف',
      areaSqm: 185,
      price: 1_480_000,
      cost: 1_050_000,
      status: 'available',
      view: 'إطلالة حديقة',
    },
    {
      id: 'unt-A-101',
      code: 'A-101',
      projectId: 'prj-01',
      projectName: 'أبراج الخليج',
      buildingCode: 'A',
      floor: 1,
      type: 'فيلا مستقلة',
      areaSqm: 340,
      price: 3_400_000,
      cost: 2_400_000,
      status: 'available',
      view: 'واجهة بحرية',
    },
    {
      id: 'unt-I-304',
      code: 'I-304',
      projectId: 'prj-06',
      projectName: 'ضفاف النخيل',
      buildingCode: 'I',
      floor: 3,
      type: 'شقة 3 غرف',
      areaSqm: 185,
      price: 1_500_000,
      cost: 1_050_000,
      status: 'sold',
      view: 'إطلالة حديقة',
    },
  ];
  const results = matchUnitsForCustomer(customer, units);
  assert.equal(results.length, 2);
  assert.equal(results[0].unit.id, 'unt-I-303');
  assert.equal(results[0].score, 100);
});

test('trial balance and form validators enforce business invariants', () => {
  const accounts: AccountNode[] = [
    { code: '1000', name: 'الأصول', category: 'الأصول', debit: 500, credit: 0, balance: 500 },
    { code: '1101', name: 'النقدية', category: 'الأصول', parentCode: '1000', debit: 500, credit: 0, balance: 500 },
    { code: '3101', name: 'رأس المال', category: 'حقوق الملكية', parentCode: '3000', debit: 0, credit: 500, balance: 500 },
  ];
  const tb = computeTrialBalanceTotals(accounts);
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.totalDebit, 500);

  assert.notEqual(validateCustomerInput({ name: 'أ', phone: '123', budget: 0 }), null);
  assert.equal(validateCustomerInput({ name: 'سلمان الفهد', phone: '0551234567', budget: 1200000 }), null);
  assert.notEqual(validateReceiptInput({ customerId: '', amount: -10, bankAccount: '' }), null);
  assert.equal(validateReceiptInput({ customerId: 'cus-0225', amount: 50000, bankAccount: 'مصرف الراجحي' }), null);
});

test('GitHub Pages subpath and hash routes resolve cleanly without blank screen', () => {
  assert.equal(shouldUseHashRouting('ahmed.github.io', 'https:', ''), true);
  assert.equal(shouldUseHashRouting('localhost', 'http:', ''), false);
  assert.equal(shouldUseHashRouting('localhost', 'http:', '#/units'), true);

  // Repo subpath on GitHub Pages without hash normalizes to root dashboard '/'
  assert.deepEqual(
    resolveRouteFromLocation({
      pathname: '/difaf-erp/',
      search: '',
      hash: '',
      hostname: 'ahmed.github.io',
      protocol: 'https:',
    }),
    { pathname: '/', search: '' }
  );

  // Even if repo name matches an app route (/projects/), without hash it resolves to '/'
  assert.deepEqual(
    resolveRouteFromLocation({
      pathname: '/projects/',
      search: '',
      hash: '',
      hostname: 'ahmed.github.io',
      protocol: 'https:',
    }),
    { pathname: '/', search: '' }
  );

  // Hash route with query params resolves cleanly
  assert.deepEqual(
    resolveRouteFromLocation({
      pathname: '/difaf-erp/',
      search: '',
      hash: '#/units?status=available',
      hostname: 'ahmed.github.io',
      protocol: 'https:',
    }),
    { pathname: '/units', search: '?status=available' }
  );

  // Standard localhost path routing remains unchanged
  assert.deepEqual(
    resolveRouteFromLocation({
      pathname: '/customers/cus-0225',
      search: '?tab=info',
      hash: '',
      hostname: 'localhost',
      protocol: 'http:',
    }),
    { pathname: '/customers/cus-0225', search: '?tab=info' }
  );
});
