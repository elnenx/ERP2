import {
  AccountNode,
  AccountingPeriod,
  BankAccount,
  BankTransaction,
  BudgetAllocation,
  Contract,
  Customer,
  Employee,
  Followup,
  Installment,
  JournalEntry,
  Project,
  Receipt,
  Reservation,
  Unit,
  Vendor,
  VendorInvoice,
} from '../types/erp';
import {
  computeBalanceSheet,
  computeIncomeStatement,
  computePostableTrialBalance,
  normalizeAccountCode,
} from './accountingEngine';
import { computeDebtAgingBuckets, computeInstallmentStatus, daysBetweenIso } from './erpLogic';

export interface ErpSelectorsInput {
  todayIso: string;
  graceDays: number;
  customers: Customer[];
  followups: Followup[];
  reservations: Reservation[];
  contracts: Contract[];
  projects: Project[];
  units: Unit[];
  installments: Installment[];
  receipts: Receipt[];
  banks: BankAccount[];
  bankTxns: BankTransaction[];
  accounts: AccountNode[];
  journals: JournalEntry[];
  periods: AccountingPeriod[];
  vendors: Vendor[];
  vendorInvoices: VendorInvoice[];
  employees: Employee[];
  budgets: BudgetAllocation[];
}

export function selectComputedInstallments(
  installments: Installment[],
  todayIso: string,
  graceDays = 0
): Installment[] {
  return installments.map((ins) => {
    const computed = computeInstallmentStatus(ins, todayIso, graceDays);
    return {
      ...ins,
      status: computed.status,
      daysOverdue: computed.daysOverdue,
    };
  });
}

export function selectDynamicBadges(
  followups: Followup[],
  computedInstallments: Installment[],
  bankTxns: BankTransaction[]
) {
  return {
    followups: followups.filter((f) => f.status !== 'مكتمل').length,
    dueToday: computedInstallments.filter((i) => i.status === 'due_today').length,
    overdue: computedInstallments.filter(
      (i) => (i.status === 'overdue' || (i.status === 'partial' && i.daysOverdue > 0)) && i.amount - i.paidAmount > 0
    ).length,
    reconciliation: bankTxns.filter((t) => !t.reconciled).length,
  };
}

export function selectReceivablesTieOut(
  computedInstallments: Installment[],
  accounts: AccountNode[]
) {
  const activeIns = computedInstallments.filter((i) => i.status !== 'cancelled');
  const installmentsRemaining = Math.round(
    activeIns.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0) * 100
  ) / 100;
  const gl1102 = accounts.find((a) => a.code === '1102');
  const glReceivables = gl1102 ? Math.round((gl1102.debit - gl1102.credit) * 100) / 100 : 0;
  const difference = Math.round((installmentsRemaining - glReceivables) * 100) / 100;
  const aging = computeDebtAgingBuckets(activeIns);
  const currentNotOverdue = Math.round((installmentsRemaining - aging.totalOverdueAmount) * 100) / 100;
  return {
    installmentsRemaining,
    glReceivables,
    difference,
    isTiedOut: Math.abs(difference) < 1,
    overdueTotal: aging.totalOverdueAmount,
    currentNotOverdue,
    aging,
  };
}

export function selectBankCalculatedBalances(
  banks: BankAccount[],
  bankTxns: BankTransaction[]
): BankAccount[] {
  return banks.map((b) => {
    const txns = bankTxns.filter((t) => t.bankId === b.id);
    const net = txns.reduce((s, t) => s + (t.type === 'deposit' ? t.amount : -t.amount), 0);
    const pending = txns.filter((t) => !t.reconciled).length;
    return {
      ...b,
      balance: Math.round((b.openingBalance + net) * 100) / 100,
      pendingReconciliation: pending,
    };
  });
}

const ARABIC_SHORT_MONTHS: Record<string, string> = {
  '01': 'يناير',
  '02': 'فبراير',
  '03': 'مارس',
  '04': 'أبريل',
  '05': 'مايو',
  '06': 'يونيو',
  '07': 'يوليو',
  '08': 'أغسطس',
  '09': 'سبتمبر',
  '10': 'أكتوبر',
  '11': 'نوفمبر',
  '12': 'ديسمبر',
};

export function selectMonthlySeries(contracts: Contract[], receipts: Receipt[], todayIso: string) {
  const refYear = parseInt(todayIso.slice(0, 4), 10) || 2026;
  const refMonth = parseInt(todayIso.slice(5, 7), 10) || 12;

  const months: { ym: string; month: string; sales: number; collections: number }[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(Date.UTC(refYear, refMonth - 1 - offset, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const ym = `${y}-${m}`;
    const sales = contracts
      .filter((c) => c.status !== 'cancelled' && c.signedDate.startsWith(ym))
      .reduce((s, c) => s + c.totalValue, 0);
    const collections = receipts
      .filter((r) => r.status === 'posted' && r.date.startsWith(ym))
      .reduce((s, r) => s + r.amount, 0);

    months.push({
      ym,
      month: ARABIC_SHORT_MONTHS[m] || m,
      sales: Number((sales / 1_000_000).toFixed(2)),
      collections: Number((collections / 1_000_000).toFixed(2)),
    });
  }
  return months;
}

export function selectSalesFunnel(customers: Customer[], reservations: Reservation[], contracts: Contract[]) {
  const totalCustomers = customers.length;
  const qualifiedOrHigher = customers.filter((c) => c.stage !== 'lead').length;
  const reservedOrHigher = Math.max(
    customers.filter((c) => c.stage === 'reserved' || c.stage === 'contracted').length,
    reservations.filter((r) => r.status !== 'cancelled').length
  );
  const contracted = contracts.filter((c) => c.status !== 'cancelled').length;

  return [
    { stage: 'عملاء محتملون', count: totalCustomers },
    { stage: 'مؤهلون ومعاينات', count: qualifiedOrHigher },
    { stage: 'حجوزات فعلية', count: reservedOrHigher },
    { stage: 'عقود مبرمة', count: contracted },
  ];
}

export function selectRepPerformance(contracts: Contract[], customers: Customer[]) {
  const map = new Map<string, { rep: string; deals: number; sales: number; leads: number }>();
  for (const c of customers) {
    const cur = map.get(c.assignedRep) || { rep: c.assignedRep, deals: 0, sales: 0, leads: 0 };
    cur.leads += 1;
    map.set(c.assignedRep, cur);
  }
  for (const ct of contracts) {
    if (ct.status === 'cancelled') continue;
    const cur = map.get(ct.rep) || { rep: ct.rep, deals: 0, sales: 0, leads: 0 };
    cur.deals += 1;
    cur.sales += ct.totalValue;
    map.set(ct.rep, cur);
  }
  return Array.from(map.values())
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 6);
}

export function selectCacMetrics(
  journals: JournalEntry[],
  customers: Customer[],
  contracts: Contract[]
) {
  let marketingSpend = 0;
  for (const je of journals) {
    if (je.status !== 'posted') continue;
    for (const l of je.lines) {
      if (normalizeAccountCode(l.accountCode) === '5201') {
        marketingSpend += l.debit - l.credit;
      }
    }
  }
  marketingSpend = Math.max(0, Math.round(marketingSpend));
  const totalLeads = Math.max(1, customers.length);
  const activeContracts = contracts.filter((c) => c.status !== 'cancelled');
  const contractedCustomerIds = new Set(activeContracts.map((c) => c.customerId));
  const totalContracted = Math.max(1, contractedCustomerIds.size);

  const cpl = Math.round(marketingSpend / totalLeads);
  const cac = Math.round(marketingSpend / totalContracted);
  const avgContractValue =
    activeContracts.length > 0
      ? Math.round(activeContracts.reduce((s, c) => s + c.totalValue, 0) / activeContracts.length)
      : 0;
  const ltvToCac = cac > 0 ? Number((avgContractValue / cac).toFixed(1)) : 0;

  // Channel breakdown derived strictly from customers & contracts
  const channelMap = new Map<string, { channel: string; leads: number; deals: number; revenue: number }>();
  for (const c of customers) {
    const ch = c.source || 'غير محدد';
    const row = channelMap.get(ch) || { channel: ch, leads: 0, deals: 0, revenue: 0 };
    row.leads += 1;
    channelMap.set(ch, row);
  }
  const customerById = new Map(customers.map((c) => [c.id, c]));
  for (const ct of activeContracts) {
    const ch = customerById.get(ct.customerId)?.source || 'غير محدد';
    const row = channelMap.get(ch) || { channel: ch, leads: 0, deals: 0, revenue: 0 };
    row.deals += 1;
    row.revenue += ct.totalValue;
    channelMap.set(ch, row);
  }

  const channels = Array.from(channelMap.values())
    .map((row) => {
      const share = customers.length > 0 ? row.leads / customers.length : 0;
      const spend = Math.round(marketingSpend * share);
      return {
        ...row,
        spend,
        cac: row.deals > 0 ? Math.round(spend / row.deals) : 0,
        conversionPct: row.leads > 0 ? Number(((row.deals / row.leads) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.leads - a.leads);

  return {
    marketingSpend,
    totalLeads: customers.length,
    totalContracted: contractedCustomerIds.size,
    cpl,
    cac,
    avgContractValue,
    ltvToCac,
    channels,
  };
}

export function selectDashboardMetrics(input: ErpSelectorsInput) {
  const computedIns = selectComputedInstallments(input.installments, input.todayIso, input.graceDays);
  const activeContracts = input.contracts.filter((c) => c.status !== 'cancelled');
  const totalSales = activeContracts.reduce((s, c) => s + c.totalValue, 0);
  const postedReceipts = input.receipts.filter((r) => r.status === 'posted');
  const totalCollected = postedReceipts.reduce((s, r) => s + r.amount, 0);
  const tieOut = selectReceivablesTieOut(computedIns, input.accounts);
  const bs = computeBalanceSheet(input.accounts);
  const is = computeIncomeStatement(input.accounts);
  const tb = computePostableTrialBalance(input.accounts);
  const calcBanks = selectBankCalculatedBalances(input.banks, input.bankTxns);
  const totalBankCash = calcBanks.reduce((s, b) => s + b.balance, 0);

  const dueTodayList = computedIns.filter((i) => i.status === 'due_today');
  const overdueList = computedIns.filter(
    (i) => (i.status === 'overdue' || (i.status === 'partial' && i.daysOverdue > 0)) && i.amount - i.paidAmount > 0
  );
  const dueTodayAmount = dueTodayList.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
  const overdueAmount = overdueList.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);

  const availableUnits = input.units.filter((u) => u.status === 'available').length;
  const soldUnits = input.units.filter((u) => u.status === 'sold').length;
  const reservedUnits = input.units.filter((u) => u.status === 'reserved').length;

  const expiringReservations = input.reservations.filter((r) => {
    if (r.status !== 'active' && r.status !== 'confirmed' && r.status !== 'pending') return false;
    const remDays = daysBetweenIso(input.todayIso, r.expiryDate);
    return remDays >= 0 && remDays <= 3;
  });

  const openFollowups = input.followups.filter((f) => f.status !== 'مكتمل').length;
  const unmatchedBankCount = input.bankTxns.filter((t) => !t.reconciled).length;

  return {
    totalSales,
    activeContractsCount: activeContracts.length,
    totalCollected,
    collectionRatePct: tieOut.aging.collectionRatePct,
    receivablesTotal: tieOut.installmentsRemaining,
    glReceivables: tieOut.glReceivables,
    isReceivablesTiedOut: tieOut.isTiedOut,
    dueTodayCount: dueTodayList.length,
    dueTodayAmount,
    overdueCount: overdueList.length,
    overdueAmount,
    totalBankCash,
    cashAndBanksGl: bs.cashAndBanks,
    totalAssets: bs.totalAssets,
    totalLiabilities: bs.totalLiabilities,
    totalEquityWithNetIncome: bs.totalEquityWithNetIncome,
    isEquationBalanced: bs.isEquationBalanced,
    isTrialBalanced: tb.isBalanced,
    totalRevenue: is.totalRevenue,
    grossProfit: is.grossProfit,
    netIncome: is.netIncome,
    netMarginPct: is.netMarginPct,
    payablesBalance: bs.payablesBalance,
    availableUnits,
    soldUnits,
    reservedUnits,
    totalUnits: input.units.length,
    expiringReservationsCount: expiringReservations.length,
    openFollowups,
    unmatchedBankCount,
    monthlySeries: selectMonthlySeries(input.contracts, input.receipts, input.todayIso),
    funnel: selectSalesFunnel(input.customers, input.reservations, input.contracts),
    repPerformance: selectRepPerformance(input.contracts, input.customers),
  };
}

export function selectProjectAccountingSummary(
  projects: Project[],
  contracts: Contract[],
  installments: Installment[],
  journals: JournalEntry[],
  vendorInvoices: VendorInvoice[],
  units: Unit[]
) {
  return projects.map((p) => {
    const pContracts = contracts.filter((c) => c.projectId === p.id && c.status !== 'cancelled');
    const pIns = installments.filter((i) => i.projectId === p.id && i.status !== 'cancelled');
    const revenue = pContracts.reduce((s, c) => s + c.totalValue, 0);
    const collected = pIns.reduce((s, i) => s + i.paidAmount, 0);
    const ar = pIns.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
    const ap = vendorInvoices
      .filter((v) => v.projectId === p.id || v.projectName === p.name)
      .filter((v) => v.status !== 'مسددة')
      .reduce((s, v) => s + Math.max(0, v.amount - (v.paidAmount || 0)), 0);

    let cogs = 0;
    let wip = 0;
    let provision = 0;
    for (const je of journals) {
      if (je.status !== 'posted') continue;
      for (const l of je.lines) {
        if (l.projectId !== p.id) continue;
        const code = normalizeAccountCode(l.accountCode);
        if (code === '5101') cogs += l.debit - l.credit;
        if (code === '1201') wip += l.debit - l.credit;
        if (code === '2111') provision += l.credit - l.debit;
      }
    }
    const pUnits = units.filter((u) => u.projectId === p.id);
    const soldUnitsCount = pUnits.filter((u) => u.status === 'sold').length;
    const grossProfit = revenue - cogs;
    const grossMarginPct = revenue > 0 ? Number(((grossProfit / revenue) * 100).toFixed(1)) : 0;

    return {
      project: p,
      contractsCount: pContracts.length,
      soldUnitsCount,
      totalUnitsCount: pUnits.length || p.totalUnits,
      revenue: Math.round(revenue),
      cogs: Math.round(cogs),
      grossProfit: Math.round(grossProfit),
      grossMarginPct,
      collected: Math.round(collected),
      ar: Math.round(ar),
      ap: Math.round(ap),
      wip: Math.round(Math.max(0, wip)),
      provision: Math.round(Math.max(0, provision)),
      budgetUtilizationPct: p.totalBudget > 0 ? Math.round((p.spentCost / p.totalBudget) * 100) : 0,
    };
  });
}

export function selectCompanyExpenses(journals: JournalEntry[], accounts: AccountNode[]) {
  const accMap = new Map(accounts.map((a) => [a.code, a]));
  const rows: {
    code: string;
    name: string;
    amount: number;
    entriesCount: number;
  }[] = [];

  const sums = new Map<string, { amount: number; count: number }>();
  for (const je of journals) {
    if (je.status !== 'posted') continue;
    for (const l of je.lines) {
      const code = normalizeAccountCode(l.accountCode);
      // Exclude project WIP (1201) & COGS (5101); keep company overhead 52xx & 53xx
      if (code.startsWith('52') || code.startsWith('53')) {
        const cur = sums.get(code) || { amount: 0, count: 0 };
        cur.amount += l.debit - l.credit;
        cur.count += 1;
        sums.set(code, cur);
      }
    }
  }

  for (const [code, data] of sums.entries()) {
    rows.push({
      code,
      name: accMap.get(code)?.name || code,
      amount: Math.round(data.amount),
      entriesCount: data.count,
    });
  }
  return rows.sort((a, b) => b.amount - a.amount);
}

export function selectMonthlyAccountingTable(
  journals: JournalEntry[],
  periods: AccountingPeriod[]
) {
  return periods.map((period) => {
    const ym = period.id;
    let revenue = 0;
    let cogs = 0;
    let overhead = 0;
    let netCash = 0;
    let entriesCount = 0;

    for (const je of journals) {
      if (je.status !== 'posted' || je.sourceType === 'opening') continue;
      if (!je.date.startsWith(ym)) continue;
      entriesCount += 1;
      for (const l of je.lines) {
        const code = normalizeAccountCode(l.accountCode);
        if (code.startsWith('4')) revenue += l.credit - l.debit;
        if (code === '5101') cogs += l.debit - l.credit;
        if (code.startsWith('52') || code.startsWith('53')) overhead += l.debit - l.credit;
        if (code === '1101' || code.startsWith('1101') || code.startsWith('11020')) {
          netCash += l.debit - l.credit;
        }
      }
    }

    const netProfit = Math.round(revenue - cogs - overhead);
    return {
      period,
      revenue: Math.round(revenue),
      cogs: Math.round(cogs),
      overhead: Math.round(overhead),
      netProfit,
      netCash: Math.round(netCash),
      entriesCount,
    };
  });
}

export function selectCostCentersSummary(journals: JournalEntry[]) {
  const map = new Map<string, { costCenter: string; entriesCount: number; debitTotal: number; expenseTotal: number }>();
  for (const je of journals) {
    if (je.status !== 'posted' || je.sourceType === 'opening') continue;
    for (const l of je.lines) {
      const cc = l.costCenter || je.costCenter || 'الإدارة العامة';
      const cur = map.get(cc) || { costCenter: cc, entriesCount: 0, debitTotal: 0, expenseTotal: 0 };
      cur.entriesCount += 1;
      cur.debitTotal += l.debit;
      const code = normalizeAccountCode(l.accountCode);
      if (code.startsWith('5') || code === '1201') {
        cur.expenseTotal += l.debit - l.credit;
      }
      map.set(cc, cur);
    }
  }
  return Array.from(map.values())
    .map((x) => ({
      ...x,
      debitTotal: Math.round(x.debitTotal),
      expenseTotal: Math.round(Math.max(0, x.expenseTotal)),
    }))
    .sort((a, b) => b.expenseTotal - a.expenseTotal);
}

export function selectBudgetVsActual(
  budgets: BudgetAllocation[],
  journals: JournalEntry[]
) {
  return budgets.map((b) => {
    let actual = 0;
    for (const je of journals) {
      if (je.status !== 'posted' || je.sourceType === 'opening') continue;
      for (const l of je.lines) {
        const code = normalizeAccountCode(l.accountCode);
        const matchesProject = b.projectId ? l.projectId === b.projectId : (l.costCenter || je.costCenter) === b.costCenter;
        const matchesPrefix = code.startsWith(b.accountPrefix);
        if (matchesProject && matchesPrefix) {
          actual += l.debit - l.credit;
        }
      }
    }
    actual = Math.round(Math.max(0, actual));
    const variance = b.approvedAnnual - actual;
    const consumedPct = b.approvedAnnual > 0 ? Math.round((actual / b.approvedAnnual) * 100) : 0;
    return {
      ...b,
      actual,
      variance,
      consumedPct,
      isOverBudget: actual > b.approvedAnnual,
    };
  });
}

export function selectVatReturnSummary(accounts: AccountNode[]) {
  const outputAcc = accounts.find((a) => a.code === '2109');
  const inputAcc = accounts.find((a) => a.code === '1105');
  const rettAcc = accounts.find((a) => a.code === '2110');
  const vatOutput = outputAcc ? Math.round(outputAcc.credit - outputAcc.debit) : 0;
  const vatInput = inputAcc ? Math.round(inputAcc.debit - inputAcc.credit) : 0;
  const netVatPayable = vatOutput - vatInput;
  const rettPayable = rettAcc ? Math.round(rettAcc.credit - rettAcc.debit) : 0;
  return {
    vatOutput,
    vatInput,
    netVatPayable,
    rettPayable,
  };
}
