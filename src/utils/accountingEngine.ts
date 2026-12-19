import {
  AccountCategory,
  AccountNode,
  AccountingPeriod,
  JournalEntry,
  JournalLine,
  JournalSourceType,
} from '../types/erp';
import { isDateInClosedPeriod } from './erpLogic';

export interface AccountTemplate {
  code: string;
  name: string;
  category: AccountCategory;
  parentCode?: string;
  isPostable: boolean;
  normalSide: 'debit' | 'credit';
}

export const CHART_OF_ACCOUNTS_TEMPLATE: AccountTemplate[] = [
  // 1000 Assets
  { code: '1000', name: 'الأصول', category: 'الأصول', isPostable: false, normalSide: 'debit' },
  { code: '1100', name: 'الأصول المتداولة', category: 'الأصول', parentCode: '1000', isPostable: false, normalSide: 'debit' },
  { code: '1101', name: 'النقدية بالخزينة', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '110101', name: 'خزينة المبيعات الرئيسية', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '110201', name: 'مصرف الراجحي — حساب التحصيل', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '110202', name: 'البنك الأهلي السعودي — التشغيل والمقاولين', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '110203', name: 'بنك الرياض — الرواتب والمصاريف', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '110204', name: 'بنك الإنماء — حساب الضمان العقاري', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '1102', name: 'ذمم العملاء (الأقساط المستحقة)', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '1103', name: 'سلف وعهد الموظفين', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '1104', name: 'مصروفات مدفوعة مقدماً', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '1105', name: 'ضريبة القيمة المضافة — مدخلات', category: 'الأصول', parentCode: '1100', isPostable: true, normalSide: 'debit' },
  { code: '1200', name: 'المخزون العقاري ومشاريع قيد التنفيذ', category: 'الأصول', parentCode: '1000', isPostable: false, normalSide: 'debit' },
  { code: '1201', name: 'مشاريع عقارية قيد التطوير (WIP)', category: 'الأصول', parentCode: '1200', isPostable: true, normalSide: 'debit' },
  { code: '1202', name: 'وحدات جاهزة للبيع', category: 'الأصول', parentCode: '1200', isPostable: true, normalSide: 'debit' },
  { code: '1300', name: 'الأصول الثابتة', category: 'الأصول', parentCode: '1000', isPostable: false, normalSide: 'debit' },
  { code: '1301', name: 'الممتلكات والمعدات والمكاتب', category: 'الأصول', parentCode: '1300', isPostable: true, normalSide: 'debit' },
  { code: '1390', name: 'مجمع إهلاك الأصول الثابتة', category: 'الأصول', parentCode: '1300', isPostable: true, normalSide: 'credit' },

  // 2000 Liabilities
  { code: '2000', name: 'الالتزامات', category: 'الالتزامات', isPostable: false, normalSide: 'credit' },
  { code: '2100', name: 'الالتزامات المتداولة', category: 'الالتزامات', parentCode: '2000', isPostable: false, normalSide: 'credit' },
  { code: '2101', name: 'ذمم الموردين والمقاولين', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2104', name: 'محجوزات ضمان الأعمال (مقاولين)', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2105', name: 'مصروفات مستحقة الدفع', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2107', name: 'رواتب ومستحقات موظفين مستحقة', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2108', name: 'عمولات مبيعات مستحقة', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2109', name: 'ضريبة القيمة المضافة — مخرجات', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2110', name: 'ضريبة التصرفات العقارية المستحقة (RETT)', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2111', name: 'مخصص استكمال المشاريع المباعة', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2112', name: 'عرابين ومقدمات حجز العملاء', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },
  { code: '2190', name: 'حساب معلق — إيداعات قيد التسوية', category: 'الالتزامات', parentCode: '2100', isPostable: true, normalSide: 'credit' },

  // 3000 Equity
  { code: '3000', name: 'حقوق الملكية', category: 'حقوق الملكية', isPostable: false, normalSide: 'credit' },
  { code: '3101', name: 'رأس المال المدفوع', category: 'حقوق الملكية', parentCode: '3000', isPostable: true, normalSide: 'credit' },
  { code: '3201', name: 'الأرباح المبقاة', category: 'حقوق الملكية', parentCode: '3000', isPostable: true, normalSide: 'credit' },
  { code: '3301', name: 'احتياطي نظامي', category: 'حقوق الملكية', parentCode: '3000', isPostable: true, normalSide: 'credit' },

  // 4000 Revenue
  { code: '4000', name: 'الإيرادات', category: 'الإيرادات', isPostable: false, normalSide: 'credit' },
  { code: '4101', name: 'إيرادات مبيعات الوحدات السكنية', category: 'الإيرادات', parentCode: '4000', isPostable: true, normalSide: 'credit' },
  { code: '4102', name: 'إيرادات مبيعات الفلل والمكاتب', category: 'الإيرادات', parentCode: '4000', isPostable: true, normalSide: 'credit' },
  { code: '4190', name: 'إيرادات إدارية وخدمات صيانة', category: 'الإيرادات', parentCode: '4000', isPostable: true, normalSide: 'credit' },

  // 5000 Expenses
  { code: '5000', name: 'المصروفات والتكاليف', category: 'المصروفات', isPostable: false, normalSide: 'debit' },
  { code: '5101', name: 'تكلفة الوحدات المباعة (COGS)', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5201', name: 'مصروفات التسويق والإعلانات (CAC)', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5202', name: 'عمولات المبيعات والوسطاء', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5301', name: 'الرواتب والأجور والمزايا', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5302', name: 'إيجارات المقرات والمكاتب', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5303', name: 'مرافق واتصالات وتقنية معلومات', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5304', name: 'مصروفات إدارية واستشارات مهنية', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5305', name: 'صيانة وتشغيل المكاتب', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5306', name: 'رسوم بنكية وحكومية', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5307', name: 'مصروف إهلاك الأصول الثابتة', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
  { code: '5390', name: 'مصروفات عمومية أخرى', category: 'المصروفات', parentCode: '5000', isPostable: true, normalSide: 'debit' },
];

export const CASH_GL_CODES = new Set(['1101', '110101', '110201', '110202', '110203', '110204']);

export function normalizeAccountCode(raw: string): string {
  const m = /^(\d{4,6})/.exec(raw.trim());
  return m ? m[1] : raw.trim();
}

export function formatAccountLabel(code: string, accounts: Pick<AccountNode, 'code' | 'name'>[]): string {
  const found = accounts.find((a) => a.code === code);
  return found ? `${found.code} — ${found.name}` : code;
}

export function validateJournalLines(
  lines: JournalLine[],
  accountsCatalog: Pick<AccountNode, 'code' | 'isPostable'>[]
): { ok: true; total: number } | { ok: false; error: string } {
  if (!Array.isArray(lines) || lines.length < 2) {
    return { ok: false, error: 'يجب أن يحتوي القيد المحاسبي على سطرين على الأقل (مدين ودائن).' };
  }

  let totalDebit = 0;
  let totalCredit = 0;
  const catalogMap = new Map(accountsCatalog.map((a) => [a.code, a]));

  for (const line of lines) {
    const code = normalizeAccountCode(line.accountCode);
    const acc = catalogMap.get(code);
    if (!acc) {
      return { ok: false, error: `الحساب (${code}) غير موجود في دليل الحسابات.` };
    }
    if (acc.isPostable === false) {
      return { ok: false, error: `الحساب (${code}) حساب تجميعي رئيسي ولا يقبل الترحيل المباشر.` };
    }
    const d = Number(line.debit) || 0;
    const c = Number(line.credit) || 0;
    if (d < 0 || c < 0) {
      return { ok: false, error: 'لا يمكن إدخال مبالغ سالبة في سطور القيد.' };
    }
    if ((d > 0 && c > 0) || (d === 0 && c === 0)) {
      return { ok: false, error: 'يجب أن يحتوي كل سطر على مبلغ مدين أو دائن فقط أكبر من صفر.' };
    }
    totalDebit += d;
    totalCredit += c;
  }

  if (totalDebit <= 0) {
    return { ok: false, error: 'إجمالي القيد يجب أن يكون أكبر من صفر.' };
  }

  if (Math.abs(totalDebit - totalCredit) > 0.005) {
    return {
      ok: false,
      error: `القيد غير متوازن: إجمالي المدين (${totalDebit.toFixed(2)}) لا يساوي الدائن (${totalCredit.toFixed(2)}).`,
    };
  }

  return { ok: true, total: Math.round(totalDebit * 100) / 100 };
}

export interface PostJournalParams {
  id: string;
  reference: string;
  date: string;
  description: string;
  lines: JournalLine[];
  sourceType: JournalSourceType;
  sourceId?: string;
  costCenter: string;
  createdBy: string;
  status?: 'draft' | 'posted';
  reversedRef?: string;
}

export function postJournal(
  params: PostJournalParams,
  accountsCatalog: Pick<AccountNode, 'code' | 'name' | 'isPostable'>[],
  periods: Pick<AccountingPeriod, 'year' | 'month' | 'status'>[]
): { ok: true; entry: JournalEntry } | { ok: false; error: string } {
  if (!params.description.trim()) {
    return { ok: false, error: 'يرجى إدخال بيان واضح للقيد المحاسبي.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
    return { ok: false, error: 'صيغة تاريخ القيد غير صحيحة (YYYY-MM-DD).' };
  }
  if (params.sourceType !== 'opening' && isDateInClosedPeriod(periods, params.date)) {
    return { ok: false, error: `لا يمكن الترحيل في تاريخ (${params.date}) لأنه يقع ضمن فترة محاسبية مقفلة.` };
  }

  const normalizedLines: JournalLine[] = params.lines.map((l) => ({
    ...l,
    accountCode: normalizeAccountCode(l.accountCode),
    debit: Math.round((Number(l.debit) || 0) * 100) / 100,
    credit: Math.round((Number(l.credit) || 0) * 100) / 100,
  }));

  const validation = validateJournalLines(normalizedLines, accountsCatalog);
  if (!validation.ok) return validation;

  const firstDebit = normalizedLines.find((l) => l.debit > 0);
  const firstCredit = normalizedLines.find((l) => l.credit > 0);
  const debitCount = normalizedLines.filter((l) => l.debit > 0).length;
  const creditCount = normalizedLines.filter((l) => l.credit > 0).length;

  const debitLabel = firstDebit
    ? `${formatAccountLabel(firstDebit.accountCode, accountsCatalog)}${debitCount > 1 ? ` (+${debitCount - 1})` : ''}`
    : '';
  const creditLabel = firstCredit
    ? `${formatAccountLabel(firstCredit.accountCode, accountsCatalog)}${creditCount > 1 ? ` (+${creditCount - 1})` : ''}`
    : '';

  const entry: JournalEntry = {
    id: params.id,
    reference: params.reference,
    date: params.date,
    description: params.description.trim(),
    lines: normalizedLines,
    debitAccount: debitLabel,
    creditAccount: creditLabel,
    amount: validation.total,
    status: params.status ?? 'posted',
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    periodId: params.date.slice(0, 7),
    costCenter: params.costCenter || 'الإدارة العامة',
    createdBy: params.createdBy,
    reversedRef: params.reversedRef,
  };

  return { ok: true, entry };
}

export function buildReversalLines(entry: JournalEntry): JournalLine[] {
  return entry.lines.map((l) => ({
    accountCode: l.accountCode,
    debit: l.credit,
    credit: l.debit,
    projectId: l.projectId,
    costCenter: l.costCenter,
    memo: `عكس: ${l.memo || entry.description}`,
  }));
}

/**
 * Pure single-source-of-truth balance computation:
 * Computes every leaf and rollup account balance directly from posted JournalEntry lines.
 */
export function computeAccountBalancesFromJournals(
  catalog: AccountTemplate[],
  journals: JournalEntry[]
): AccountNode[] {
  const debitSums = new Map<string, number>();
  const creditSums = new Map<string, number>();

  for (const je of journals) {
    if (je.status !== 'posted') continue;
    const lines = je.lines && je.lines.length > 0 ? je.lines : [];
    for (const line of lines) {
      const code = normalizeAccountCode(line.accountCode);
      debitSums.set(code, (debitSums.get(code) || 0) + (line.debit || 0));
      creditSums.set(code, (creditSums.get(code) || 0) + (line.credit || 0));
    }
  }

  // First pass: leaf accounts
  const nodes: AccountNode[] = catalog.map((tpl) => {
    const rawDebit = Math.round((debitSums.get(tpl.code) || 0) * 100) / 100;
    const rawCredit = Math.round((creditSums.get(tpl.code) || 0) * 100) / 100;
    const signed = tpl.normalSide === 'debit' ? rawDebit - rawCredit : rawCredit - rawDebit;
    return {
      code: tpl.code,
      name: tpl.name,
      category: tpl.category,
      parentCode: tpl.parentCode,
      isPostable: tpl.isPostable,
      normalSide: tpl.normalSide,
      debit: rawDebit,
      credit: rawCredit,
      balance: Math.round(signed * 100) / 100,
    };
  });

  // Second pass: roll up children into non-postable parent groups (bottom-up by code length descending)
  const byCode = new Map(nodes.map((n) => [n.code, n]));
  const nonPostable = [...nodes]
    .filter((n) => !n.isPostable)
    .sort((a, b) => b.code.length - a.code.length);

  for (const parent of nonPostable) {
    const directChildren = nodes.filter((n) => n.parentCode === parent.code);
    let dSum = 0;
    let cSum = 0;
    for (const ch of directChildren) {
      dSum += ch.debit;
      cSum += ch.credit;
    }
    const p = byCode.get(parent.code)!;
    p.debit = Math.round(dSum * 100) / 100;
    p.credit = Math.round(cSum * 100) / 100;
    p.balance =
      p.normalSide === 'debit'
        ? Math.round((p.debit - p.credit) * 100) / 100
        : Math.round((p.credit - p.debit) * 100) / 100;
  }

  return nodes;
}

export function computePostableTrialBalance(accounts: AccountNode[]) {
  const postable = accounts.filter((a) => a.isPostable !== false && Boolean(a.parentCode));
  let totalDebit = 0;
  let totalCredit = 0;
  for (const a of postable) {
    totalDebit += a.debit;
    totalCredit += a.credit;
  }
  totalDebit = Math.round(totalDebit * 100) / 100;
  totalCredit = Math.round(totalCredit * 100) / 100;
  const difference = Math.round((totalDebit - totalCredit) * 100) / 100;
  return {
    rows: postable,
    totalDebit,
    totalCredit,
    difference,
    isBalanced: Math.abs(difference) < 0.01,
  };
}

export function computeIncomeStatement(accounts: AccountNode[]) {
  const postable = accounts.filter((a) => a.isPostable !== false && Boolean(a.parentCode));
  const revenueAccounts = postable.filter((a) => a.category === 'الإيرادات');
  const expenseAccounts = postable.filter((a) => a.category === 'المصروفات');

  const totalRevenue = Math.round(revenueAccounts.reduce((s, a) => s + a.balance, 0) * 100) / 100;
  const cogsAccount = expenseAccounts.find((a) => a.code === '5101');
  const cogs = Math.round((cogsAccount?.balance || 0) * 100) / 100;
  const grossProfit = Math.round((totalRevenue - cogs) * 100) / 100;

  const operatingExpensesList = expenseAccounts.filter((a) => a.code !== '5101');
  const operatingExpenses = Math.round(operatingExpensesList.reduce((s, a) => s + a.balance, 0) * 100) / 100;
  const totalExpenses = Math.round((cogs + operatingExpenses) * 100) / 100;
  const netIncome = Math.round((totalRevenue - totalExpenses) * 100) / 100;
  const grossMarginPct = totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0;
  const netMarginPct = totalRevenue > 0 ? Number(((netIncome / totalRevenue) * 100).toFixed(1)) : 0;

  return {
    revenueAccounts,
    expenseAccounts,
    operatingExpensesList,
    totalRevenue,
    cogs,
    grossProfit,
    operatingExpenses,
    totalExpenses,
    netIncome,
    grossMarginPct,
    netMarginPct,
  };
}

export function computeBalanceSheet(accounts: AccountNode[]) {
  const postable = accounts.filter((a) => a.isPostable !== false && Boolean(a.parentCode));
  const income = computeIncomeStatement(accounts);

  // Note: contra-asset 1390 has normalSide='credit', so its asset contribution is -balance (i.e. debit - credit)
  const assetAccounts = postable.filter((a) => a.category === 'الأصول');
  const liabilityAccounts = postable.filter((a) => a.category === 'الالتزامات');
  const equityAccounts = postable.filter((a) => a.category === 'حقوق الملكية');

  const totalAssets = Math.round(
    assetAccounts.reduce((s, a) => s + (a.debit - a.credit), 0) * 100
  ) / 100;

  const totalLiabilities = Math.round(
    liabilityAccounts.reduce((s, a) => s + (a.credit - a.debit), 0) * 100
  ) / 100;

  const baseEquity = Math.round(
    equityAccounts.reduce((s, a) => s + (a.credit - a.debit), 0) * 100
  ) / 100;

  const totalEquityWithNetIncome = Math.round((baseEquity + income.netIncome) * 100) / 100;
  const liabilitiesAndEquity = Math.round((totalLiabilities + totalEquityWithNetIncome) * 100) / 100;
  const difference = Math.round((totalAssets - liabilitiesAndEquity) * 100) / 100;

  const cashAndBanks = Math.round(
    assetAccounts
      .filter((a) => CASH_GL_CODES.has(a.code))
      .reduce((s, a) => s + (a.debit - a.credit), 0) * 100
  ) / 100;

  const receivablesBalance = Math.round(
    ((assetAccounts.find((a) => a.code === '1102')?.debit || 0) -
      (assetAccounts.find((a) => a.code === '1102')?.credit || 0)) *
      100
  ) / 100;

  const payablesBalance = Math.round(
    ((liabilityAccounts.find((a) => a.code === '2101')?.credit || 0) -
      (liabilityAccounts.find((a) => a.code === '2101')?.debit || 0)) *
      100
  ) / 100;

  return {
    assetAccounts,
    liabilityAccounts,
    equityAccounts,
    totalAssets,
    totalLiabilities,
    baseEquity,
    netIncome: income.netIncome,
    totalEquityWithNetIncome,
    liabilitiesAndEquity,
    difference,
    isEquationBalanced: Math.abs(difference) < 0.01,
    cashAndBanks,
    receivablesBalance,
    payablesBalance,
  };
}

export interface LedgerRow {
  journalId: string;
  reference: string;
  date: string;
  description: string;
  sourceType: JournalSourceType;
  sourceId?: string;
  costCenter: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export function computeGeneralLedgerWithRunningBalance(
  accountCode: string,
  accounts: AccountNode[],
  journals: JournalEntry[]
): LedgerRow[] {
  const code = normalizeAccountCode(accountCode);
  const acc = accounts.find((a) => a.code === code);
  const isDebitNormal = (acc?.normalSide ?? 'debit') === 'debit';

  const posted = journals
    .filter((j) => j.status === 'posted')
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  let running = 0;
  const rows: LedgerRow[] = [];

  for (const je of posted) {
    for (const line of je.lines) {
      if (normalizeAccountCode(line.accountCode) !== code) continue;
      running += isDebitNormal ? line.debit - line.credit : line.credit - line.debit;
      rows.push({
        journalId: je.id,
        reference: je.reference,
        date: je.date,
        description: line.memo || je.description,
        sourceType: je.sourceType,
        sourceId: je.sourceId,
        costCenter: line.costCenter || je.costCenter,
        debit: line.debit,
        credit: line.credit,
        runningBalance: Math.round(running * 100) / 100,
      });
    }
  }

  return rows;
}

export interface CashFlowDirectSummary {
  openingCash: number;
  operatingInflows: number;
  operatingOutflows: number;
  netOperating: number;
  investingOutflows: number;
  investingInflows: number;
  netInvesting: number;
  financingInflows: number;
  financingOutflows: number;
  netFinancing: number;
  netChange: number;
  closingCash: number;
  items: {
    group: 'تشغيلية' | 'استثمارية' | 'تمويلية';
    label: string;
    amount: number;
  }[];
}

export function computeCashFlowDirect(journals: JournalEntry[]): CashFlowDirectSummary {
  let openingCash = 0;
  let customerCollections = 0;
  let reservationDeposits = 0;
  let vendorPayments = 0;
  let operatingExpensesPaid = 0;
  let payrollAndCommissionsPaid = 0;
  let otherOperating = 0;
  let investingNet = 0;
  let financingNet = 0;

  for (const je of journals) {
    if (je.status !== 'posted') continue;
    // Exclude internal transfers where both debit & credit are cash accounts
    const allCash = je.lines.every((l) => CASH_GL_CODES.has(normalizeAccountCode(l.accountCode)));
    if (allCash || je.sourceType === 'transfer') continue;

    let netCashEffect = 0;
    for (const line of je.lines) {
      if (CASH_GL_CODES.has(normalizeAccountCode(line.accountCode))) {
        netCashEffect += line.debit - line.credit;
      }
    }
    if (Math.abs(netCashEffect) < 0.005) continue;

    if (je.sourceType === 'opening') {
      openingCash += netCashEffect;
      continue;
    }

    const hasAssetPurchase = je.lines.some((l) => normalizeAccountCode(l.accountCode).startsWith('13'));
    const hasEquityLine = je.lines.some((l) => normalizeAccountCode(l.accountCode).startsWith('3'));

    if (hasAssetPurchase) {
      investingNet += netCashEffect;
    } else if (hasEquityLine) {
      financingNet += netCashEffect;
    } else if (je.sourceType === 'collection') {
      customerCollections += netCashEffect;
    } else if (je.sourceType === 'reservation') {
      reservationDeposits += netCashEffect;
    } else if (je.sourceType === 'vendor_payment') {
      vendorPayments += netCashEffect; // negative
    } else if (je.sourceType === 'expense') {
      operatingExpensesPaid += netCashEffect; // negative
    } else if (je.sourceType === 'payroll' || je.sourceType === 'commission' || je.sourceType === 'advance') {
      payrollAndCommissionsPaid += netCashEffect; // negative
    } else {
      otherOperating += netCashEffect;
    }
  }

  const operatingInflows = Math.max(0, customerCollections) + Math.max(0, reservationDeposits) + Math.max(0, otherOperating);
  const operatingOutflows =
    Math.abs(Math.min(0, customerCollections)) +
    Math.abs(Math.min(0, reservationDeposits)) +
    Math.abs(Math.min(0, vendorPayments)) +
    Math.abs(Math.min(0, operatingExpensesPaid)) +
    Math.abs(Math.min(0, payrollAndCommissionsPaid)) +
    Math.abs(Math.min(0, otherOperating));

  const netOperating = Math.round((operatingInflows - operatingOutflows) * 100) / 100;
  const investingInflows = Math.max(0, investingNet);
  const investingOutflows = Math.abs(Math.min(0, investingNet));
  const netInvesting = Math.round(investingNet * 100) / 100;
  const financingInflows = Math.max(0, financingNet);
  const financingOutflows = Math.abs(Math.min(0, financingNet));
  const netFinancing = Math.round(financingNet * 100) / 100;
  const netChange = Math.round((netOperating + netInvesting + netFinancing) * 100) / 100;
  const closingCash = Math.round((openingCash + netChange) * 100) / 100;

  return {
    openingCash: Math.round(openingCash * 100) / 100,
    operatingInflows: Math.round(operatingInflows * 100) / 100,
    operatingOutflows: Math.round(operatingOutflows * 100) / 100,
    netOperating,
    investingInflows: Math.round(investingInflows * 100) / 100,
    investingOutflows: Math.round(investingOutflows * 100) / 100,
    netInvesting,
    financingInflows: Math.round(financingInflows * 100) / 100,
    financingOutflows: Math.round(financingOutflows * 100) / 100,
    netFinancing,
    netChange,
    closingCash,
    items: [
      { group: 'تشغيلية', label: 'تحصيلات الأقساط والدفعات من العملاء', amount: Math.round(customerCollections) },
      { group: 'تشغيلية', label: 'عرابين ومقدمات الحجوزات الجديدة', amount: Math.round(reservationDeposits) },
      { group: 'تشغيلية', label: 'مدفوعات الموردين والمقاولين', amount: Math.round(vendorPayments) },
      { group: 'تشغيلية', label: 'مدفوعات المصروفات العمومية والتسويقية', amount: Math.round(operatingExpensesPaid) },
      { group: 'تشغيلية', label: 'صرف الرواتب والعمولات وسلف الموظفين', amount: Math.round(payrollAndCommissionsPaid) },
      { group: 'تشغيلية', label: 'حركات نقدية تشغيلية أخرى وتسويات', amount: Math.round(otherOperating) },
      { group: 'استثمارية', label: 'شراء وتجهيز الأصول الثابتة والمقرات', amount: Math.round(investingNet) },
      { group: 'تمويلية', label: 'حركات رأس المال والتمويل والتوزيعات', amount: Math.round(financingNet) },
    ],
  };
}
