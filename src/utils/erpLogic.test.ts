import test from 'node:test';
import assert from 'node:assert/strict';
import { SITEMAP_ROUTES, ROLE_DEFINITIONS, ROLE_ORDER } from '../data/sitemap';
import { PERMISSIONS_MATRIX, PERMISSION_RESOURCES } from '../data/permissionsMatrix';
import { SEED_ACCOUNTS } from '../data/seedData';
import {
  buildInstallmentSchedule,
  canCloseAccountingPeriod,
  canRoleAccessPath,
  computeDebtAgingBuckets,
  computeMaintenanceDeposit,
  computeProjectCostInventory,
  computeTrialBalanceTotals,
  computeUnitProfitability,
  generateContractNumber,
  generateCustomerId,
  generateReceiptIds,
  getDashboardPermissions,
  getMobileNavForRole,
  getPermissionCountForRole,
  getPermissionsForRole,
  getRoutesForRole,
  getTotalEmployeeCount,
  hasPermission,
  isDateInClosedPeriod,
  matchUnitsForCustomer,
  resolveRouteFromLocation,
  scoreBankReconciliationMatch,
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
  // 3.4M unit exceeds 1.5M budget by >10% hard cap so it must be excluded per pages-analysis.md
  assert.equal(results.length, 1);
  assert.equal(results[0].unit.id, 'unt-I-303');
  assert.equal(results[0].score, 100);
  assert.equal(results[0].strengthLabel, 'قوية');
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

  // Subpath deployment on any host (e.g. /difaf-erp/docs/) normalizes to '/' and uses hash routing
  assert.equal(shouldUseHashRouting('example.com', 'https:', '', '/difaf-erp/docs/'), true);
  assert.deepEqual(
    resolveRouteFromLocation({
      pathname: '/difaf-erp/docs/',
      search: '',
      hash: '',
      hostname: 'example.com',
      protocol: 'https:',
    }),
    { pathname: '/', search: '' }
  );
});

test('permissions matrix contains exactly 70 unique permissions across 19 resources and 23 total employees', () => {
  assert.equal(PERMISSION_RESOURCES.length, 19);
  assert.equal(PERMISSIONS_MATRIX.length, 70);
  const uniqueIds = new Set(PERMISSIONS_MATRIX.map((p) => p.id));
  assert.equal(uniqueIds.size, 70);
  const uniqueResources = new Set(PERMISSIONS_MATRIX.map((p) => p.resource));
  assert.equal(uniqueResources.size, 19);
  assert.equal(getTotalEmployeeCount(), 23);

  ROLE_ORDER.forEach((role) => {
    assert.equal(ROLE_DEFINITIONS[role].locked, true);
  });
});

test('every role permission count matches permissions-matrix_4a701651.md (70/64/24/13/12/35/21)', () => {
  const expected: Record<RoleId, number> = {
    owner: 70,
    gm: 64,
    sales_manager: 24,
    sales_rep: 13,
    collector: 12,
    accountant: 35,
    auditor: 21,
  };

  (Object.keys(expected) as RoleId[]).forEach((role) => {
    assert.equal(
      getPermissionCountForRole(role),
      expected[role],
      `Role ${role} expected ${expected[role]} permissions, got ${getPermissionCountForRole(role)}`
    );
    assert.equal(ROLE_DEFINITIONS[role].expectedPermissionCount, expected[role]);
  });

  // GM === Owner minus 5 delete permissions and 1 settings:edit permission
  const ownerPerms = new Set(getPermissionsForRole('owner').map((p) => p.id));
  const gmPerms = new Set(getPermissionsForRole('gm').map((p) => p.id));
  const missingForGm = Array.from(ownerPerms).filter((id) => !gmPerms.has(id)).sort();
  assert.deepEqual(missingForGm, [
    'customers:delete',
    'employees:delete',
    'leads:delete',
    'projects:delete',
    'settings:edit',
    'units:delete',
  ]);
});

test('separation of duties rules are enforced strictly across roles', () => {
  // Accountant can create/edit journal entries, but ONLY owner & gm can approve them
  assert.equal(hasPermission('accountant', 'journal_entries', 'create'), true);
  assert.equal(hasPermission('accountant', 'journal_entries', 'edit'), true);
  assert.equal(hasPermission('accountant', 'journal_entries', 'approve'), false);
  assert.equal(hasPermission('gm', 'journal_entries', 'approve'), true);
  assert.equal(hasPermission('owner', 'journal_entries', 'approve'), true);

  // Sales manager approves reservations, but ONLY owner & gm approve contracts
  assert.equal(hasPermission('sales_manager', 'reservations', 'approve'), true);
  assert.equal(hasPermission('sales_rep', 'reservations', 'approve'), false);
  assert.equal(hasPermission('sales_manager', 'contracts', 'approve'), false);
  assert.equal(hasPermission('gm', 'contracts', 'approve'), true);

  // Collector creates collections, accountant/gm/owner approve them
  assert.equal(hasPermission('collector', 'collections', 'create'), true);
  assert.equal(hasPermission('collector', 'collections', 'approve'), false);
  assert.equal(hasPermission('accountant', 'collections', 'approve'), true);

  // Bank approval matches /banks/reconciliation route visibility
  assert.equal(hasPermission('accountant', 'bank_accounts', 'approve'), true);
  assert.equal(hasPermission('collector', 'bank_accounts', 'approve'), false);
  assert.equal(hasPermission('auditor', 'bank_accounts', 'approve'), false);

  // Auditor is strictly view + export on financial_reports & reports (zero write/delete/approve)
  const auditorPerms = getPermissionsForRole('auditor');
  assert.equal(
    auditorPerms.every((p) => p.action === 'view' || p.action === 'export'),
    true
  );
  assert.equal(hasPermission('auditor', 'reports', 'export'), true);
  assert.equal(hasPermission('auditor', 'financial_reports', 'export'), true);
  assert.equal(hasPermission('sales_rep', 'reports', 'export'), false);
});

test('SEED_ACCOUNTS trial balance remains strictly balanced after adding completion provision & suspense accounts', () => {
  const tb = computeTrialBalanceTotals(SEED_ACCOUNTS);
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.difference, 0);
  assert.ok(SEED_ACCOUNTS.some((a) => a.code === '2111'));
  assert.ok(SEED_ACCOUNTS.some((a) => a.code === '2190'));
});

test('maintenance deposit (8%), unit profitability, and installment schedule sum exactly to contract value', () => {
  assert.equal(computeMaintenanceDeposit(1_540_000, 8), 123_200);
  const prof = computeUnitProfitability({
    id: 'u1',
    code: 'I-303',
    projectId: 'prj-06',
    projectName: 'ضفاف النخيل',
    buildingCode: 'I',
    floor: 3,
    type: 'شقة 3 غرف',
    areaSqm: 192,
    price: 1_000_000,
    cost: 700_000,
    status: 'sold',
    view: 'حديقة',
  });
  assert.equal(prof.grossProfit, 300_000);
  assert.equal(prof.salesCommission, 15_000);
  assert.equal(prof.marketingShare, 12_000);
  assert.equal(prof.netProfit, 273_000);

  const schedule = buildInstallmentSchedule({
    contractNumber: generateContractNumber(['DK-2026-0118']),
    customerId: 'cus-0224',
    customerName: 'سلمان',
    unitId: 'unt-I-103',
    projectId: 'prj-06',
    totalValue: 2_150_000,
    downPayment: 322_500,
    installmentsCount: 6,
    startDate: '2026-12-14',
  });
  assert.equal(schedule[0].contractNumber, 'DK-2026-0119');
  assert.equal(schedule.length, 7); // 1 down payment + 6 monthly
  const totalScheduled = schedule.reduce((s, i) => s + i.amount, 0);
  assert.equal(totalScheduled, 2_150_000);
});

test('debt aging buckets, bank reconciliation scoring, sequential period locking, and completion provision work accurately', () => {
  const aging = computeDebtAgingBuckets([
    { amount: 100_000, paidAmount: 0, status: 'overdue', daysOverdue: 15 },
    { amount: 200_000, paidAmount: 50_000, status: 'partial', daysOverdue: 45 },
    { amount: 80_000, paidAmount: 0, status: 'overdue', daysOverdue: 75 },
    { amount: 90_000, paidAmount: 0, status: 'overdue', daysOverdue: 110 },
    { amount: 300_000, paidAmount: 300_000, status: 'paid', daysOverdue: 0 },
  ]);
  assert.equal(aging.buckets[0].amount, 100_000);
  assert.equal(aging.buckets[1].amount, 150_000);
  assert.equal(aging.buckets[2].amount, 80_000);
  assert.equal(aging.buckets[3].amount, 90_000);
  assert.equal(aging.totalOverdueAmount, 420_000);

  assert.equal(
    scoreBankReconciliationMatch(
      { amount: 425_000, date: '2026-12-08', reference: 'SWIFT-31094' },
      { amount: 425_000, date: '2026-12-08', receiptNumber: 'REC-2026-01594' }
    ).score,
    100
  );
  assert.equal(
    scoreBankReconciliationMatch(
      { amount: 425_000, date: '2026-12-08', reference: 'X' },
      { amount: 420_000, date: '2026-12-01', receiptNumber: 'Y' }
    ).score,
    30
  );

  const periods = [
    { id: '2026-08', year: 2026, month: 8, status: 'closed' as const },
    { id: '2026-09', year: 2026, month: 9, status: 'open' as const },
    { id: '2026-10', year: 2026, month: 10, status: 'open' as const },
  ];
  assert.equal(canCloseAccountingPeriod(periods, '2026-10').allowed, false);
  assert.equal(canCloseAccountingPeriod(periods, '2026-09').allowed, true);
  assert.equal(isDateInClosedPeriod(periods, '2026-08-15'), true);
  assert.equal(isDateInClosedPeriod(periods, '2026-09-15'), false);

  const inv = computeProjectCostInventory(
    { totalBudget: 100_000_000, spentCost: 60_000_000, totalUnits: 100, soldUnits: 50 },
    [],
    'area'
  );
  assert.equal(inv.cogsTotal, 50_000_000);
  assert.equal(inv.spentForSold, 30_000_000);
  assert.equal(inv.completionProvision, 20_000_000);
  assert.equal(inv.remainingInventoryWip, 30_000_000);
});

test('GENERATED_SEED reconciles 100% across Trial Balance, Balance Sheet, and Receivables (1102 === Installments)', async () => {
  const { GENERATED_SEED } = await import('../data/seedData');
  const { computeBalanceSheet, computePostableTrialBalance } = await import('./accountingEngine');
  const { selectReceivablesTieOut } = await import('./selectors');

  const tb = computePostableTrialBalance(GENERATED_SEED.accounts);
  assert.equal(tb.isBalanced, true, `Seed Trial Balance diff: ${tb.difference}`);
  assert.equal(tb.difference, 0);

  const bs = computeBalanceSheet(GENERATED_SEED.accounts);
  assert.equal(bs.isEquationBalanced, true, `Seed Balance Sheet diff: ${bs.difference}`);
  assert.equal(bs.difference, 0);

  const tieOut = selectReceivablesTieOut(GENERATED_SEED.installments, GENERATED_SEED.accounts);
  assert.equal(tieOut.isTiedOut, true, `AR Tie-Out diff: ${tieOut.difference}`);
  assert.equal(Math.round(tieOut.difference), 0);
});

test('postJournal enforces balance, postable leaf accounts, closed periods, and clean reversals', async () => {
  const {
    CHART_OF_ACCOUNTS_TEMPLATE,
    buildReversalLines,
    computeAccountBalancesFromJournals,
    postJournal,
  } = await import('./accountingEngine');

  const periods = [
    { id: '2026-08', year: 2026, month: 8, status: 'closed' as const },
    { id: '2026-12', year: 2026, month: 12, status: 'open' as const },
  ];

  // Unbalanced entry rejected
  const unbalanced = postJournal(
    {
      id: 'je-t1',
      reference: 'JE-T1',
      date: '2026-12-10',
      description: 'قيد غير متوازن',
      lines: [
        { accountCode: '110201', debit: 1000, credit: 0 },
        { accountCode: '1102', debit: 0, credit: 900 },
      ],
      sourceType: 'manual',
      costCenter: 'الإدارة العامة',
      createdBy: 'اختبار',
    },
    CHART_OF_ACCOUNTS_TEMPLATE,
    periods
  );
  assert.equal(unbalanced.ok, false);

  // Non-postable parent account rejected
  const parentPost = postJournal(
    {
      id: 'je-t2',
      reference: 'JE-T2',
      date: '2026-12-10',
      description: 'ترحيل على حساب تجميعي',
      lines: [
        { accountCode: '1000', debit: 1000, credit: 0 },
        { accountCode: '3101', debit: 0, credit: 1000 },
      ],
      sourceType: 'manual',
      costCenter: 'الإدارة العامة',
      createdBy: 'اختبار',
    },
    CHART_OF_ACCOUNTS_TEMPLATE,
    periods
  );
  assert.equal(parentPost.ok, false);

  // Closed period posting rejected
  const closedPeriodPost = postJournal(
    {
      id: 'je-t3',
      reference: 'JE-T3',
      date: '2026-08-15',
      description: 'قيد في فترة مقفلة',
      lines: [
        { accountCode: '110201', debit: 1000, credit: 0 },
        { accountCode: '1102', debit: 0, credit: 1000 },
      ],
      sourceType: 'manual',
      costCenter: 'الإدارة العامة',
      createdBy: 'اختبار',
    },
    CHART_OF_ACCOUNTS_TEMPLATE,
    periods
  );
  assert.equal(closedPeriodPost.ok, false);

  // Valid posting + reversal leaves zero net impact on every account
  const valid = postJournal(
    {
      id: 'je-t4',
      reference: 'JE-T4',
      date: '2026-12-12',
      description: 'تحصيل اختبار',
      lines: [
        { accountCode: '110201', debit: 25000, credit: 0 },
        { accountCode: '1102', debit: 0, credit: 25000 },
      ],
      sourceType: 'collection',
      costCenter: 'المبيعات',
      createdBy: 'اختبار',
    },
    CHART_OF_ACCOUNTS_TEMPLATE,
    periods
  );
  assert.equal(valid.ok, true);
  if (!valid.ok) return;

  const rev = postJournal(
    {
      id: 'je-t4-rev',
      reference: 'JE-T4-REV',
      date: '2026-12-12',
      description: 'عكس تحصيل اختبار',
      lines: buildReversalLines(valid.entry),
      sourceType: 'reversal',
      costCenter: 'المبيعات',
      createdBy: 'اختبار',
    },
    CHART_OF_ACCOUNTS_TEMPLATE,
    periods
  );
  assert.equal(rev.ok, true);
  if (!rev.ok) return;

  const balances = computeAccountBalancesFromJournals(CHART_OF_ACCOUNTS_TEMPLATE, [valid.entry, rev.entry]);
  for (const acc of balances) {
    assert.equal(acc.balance, 0, `Expected 0 net balance on ${acc.code}, got ${acc.balance}`);
  }
});

test('100 randomized double-entry financial transactions preserve Trial Balance and Balance Sheet equation invariants', async () => {
  const {
    CHART_OF_ACCOUNTS_TEMPLATE,
    buildReversalLines,
    computeAccountBalancesFromJournals,
    computeBalanceSheet,
    computePostableTrialBalance,
    postJournal,
  } = await import('./accountingEngine');
  const { GENERATED_SEED } = await import('../data/seedData');

  const journals = [...GENERATED_SEED.journals];
  const periods = GENERATED_SEED.periods;

  // Deterministic PRNG for reproducible stress testing
  let seed = 424242;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < 100; i++) {
    const kind = i % 5;
    const amt = Math.round((1000 + rand() * 250_000) * 100) / 100;
    let lines;
    let sourceType: 'collection' | 'expense' | 'vendor_invoice' | 'transfer' | 'reversal' = 'collection';

    if (kind === 0) {
      // Customer collection
      sourceType = 'collection';
      lines = [
        { accountCode: '110201', debit: amt, credit: 0 },
        { accountCode: '1102', debit: 0, credit: amt },
      ];
    } else if (kind === 1) {
      // Marketing or admin expense
      sourceType = 'expense';
      lines = [
        { accountCode: i % 2 === 0 ? '5201' : '5304', debit: amt, credit: 0 },
        { accountCode: '110203', debit: 0, credit: amt },
      ];
    } else if (kind === 2) {
      // Multi-line vendor invoice with 10% retention
      sourceType = 'vendor_invoice';
      const ret = Math.round(amt * 0.1 * 100) / 100;
      const net = Math.round((amt - ret) * 100) / 100;
      lines = [
        { accountCode: '1201', debit: amt, credit: 0, projectId: 'prj-01' },
        { accountCode: '2101', debit: 0, credit: net },
        { accountCode: '2104', debit: 0, credit: ret },
      ];
    } else if (kind === 3) {
      // Internal bank transfer
      sourceType = 'transfer';
      lines = [
        { accountCode: '110202', debit: amt, credit: 0 },
        { accountCode: '110201', debit: 0, credit: amt },
      ];
    } else {
      // Reversal of the last posted non-opening journal
      sourceType = 'reversal';
      const last = journals[journals.length - 1];
      lines = buildReversalLines(last);
    }

    const res = postJournal(
      {
        id: `je-stress-${i}`,
        reference: `JE-STRESS-${i}`,
        date: '2026-12-14',
        description: `عملية عشوائية #${i}`,
        lines,
        sourceType,
        costCenter: 'الإدارة العامة',
        createdBy: 'اختبار الضغط',
      },
      CHART_OF_ACCOUNTS_TEMPLATE,
      periods
    );
    assert.equal(res.ok, true, `Stress transaction #${i} failed`);
    if (res.ok) journals.push(res.entry);
  }

  const finalAccounts = computeAccountBalancesFromJournals(CHART_OF_ACCOUNTS_TEMPLATE, journals);
  const tb = computePostableTrialBalance(finalAccounts);
  const bs = computeBalanceSheet(finalAccounts);

  assert.equal(tb.isBalanced, true, `Post-100-txns Trial Balance diff: ${tb.difference}`);
  assert.equal(tb.difference, 0);
  assert.equal(bs.isEquationBalanced, true, `Post-100-txns Balance Sheet diff: ${bs.difference}`);
  assert.equal(bs.difference, 0);
});

test('validateReservationInput rejects zero/negative deposits and unavailable units', async () => {
  const { validateReservationInput } = await import('./erpLogic');
  assert.notEqual(
    validateReservationInput({ customerId: 'cus-0225', unitId: 'unt-I-303', depositAmount: 0, unitStatus: 'available' }),
    null
  );
  assert.notEqual(
    validateReservationInput({ customerId: 'cus-0225', unitId: 'unt-I-303', depositAmount: 50_000, unitStatus: 'sold' }),
    null
  );
  assert.equal(
    validateReservationInput({ customerId: 'cus-0225', unitId: 'unt-I-303', depositAmount: 50_000, unitStatus: 'available' }),
    null
  );
});

