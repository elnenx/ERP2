import {
  AccountNode,
  AccountingPeriod,
  ActivityLog,
  BankAccount,
  BankTransaction,
  BudgetAllocation,
  Building,
  CommissionRecord,
  Contract,
  Customer,
  Employee,
  EmployeeAdvance,
  ErpBusinessSettings,
  ExpenseRecord,
  FixedAsset,
  Followup,
  Installment,
  Interaction,
  JournalEntry,
  Opportunity,
  PayrollRun,
  Project,
  ProjectCostRecord,
  Receipt,
  Reservation,
  TaxCodeItem,
  Unit,
  Vendor,
  VendorInvoice,
} from '../types/erp';
import { BRANDING } from '../config/branding';
import {
  CHART_OF_ACCOUNTS_TEMPLATE,
  computeAccountBalancesFromJournals,
  postJournal,
} from '../utils/accountingEngine';
import { buildInstallmentSchedule, computeInstallmentStatus } from '../utils/erpLogic';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARABIC_FIRST = [
  'فهد', 'سلمان', 'عبدالله', 'تركي', 'خالد', 'محمد', 'سلطان', 'نايف', 'ماجد', 'وليد',
  'بندر', 'راشد', 'عادل', 'سعود', 'طلال', 'أحمد', 'عمر', 'زياد', 'نورة', 'سارة',
  'العنود', 'مها', 'ريم', 'هند', 'لولوة', 'جواهر', 'فيصل', 'منصور', 'ياسر', 'إبراهيم',
];

const ARABIC_LAST = [
  'العجلان', 'الفهد', 'الدوسري', 'القحطاني', 'العتيبي', 'الحربي', 'السبيعي', 'الشمراني',
  'الزهراني', 'الغامدي', 'المطيري', 'الشهري', 'التميمي', 'الراجحي', 'العيسى', 'الماجد',
  'السديري', 'المهيدب', 'العثيم', 'المنصور', 'العمران', 'الشمري', 'الخليفة', 'الرشيد',
];

const LEAD_SOURCES = [
  'إعلانات رقمية',
  'زيارة المعرض',
  'توصية عملاء',
  'منصة عقار',
  'وسيط معتمد',
  'الموقع الإلكتروني',
];

const SALES_REPS = [
  'أ. عمر الحربي',
  'أ. فهد العنزي',
  'أ. ريم الشهري',
  'أ. طلال المطيري',
  'أ. خالد الدوسري',
];

const CITIES = ['الرياض', 'جدة', 'الخبر', 'الدمام', 'الدرعية'];

export interface GeneratedErpSeed {
  projects: Project[];
  buildings: Building[];
  units: Unit[];
  customers: Customer[];
  followups: Followup[];
  interactions: Interaction[];
  opportunities: Opportunity[];
  reservations: Reservation[];
  contracts: Contract[];
  installments: Installment[];
  receipts: Receipt[];
  banks: BankAccount[];
  bankTxns: BankTransaction[];
  accounts: AccountNode[];
  journals: JournalEntry[];
  periods: AccountingPeriod[];
  commissions: CommissionRecord[];
  vendors: Vendor[];
  vendorInvoices: VendorInvoice[];
  expenses: ExpenseRecord[];
  employees: Employee[];
  payrollRuns: PayrollRun[];
  advances: EmployeeAdvance[];
  fixedAssets: FixedAsset[];
  taxCodes: TaxCodeItem[];
  projectCosts: ProjectCostRecord[];
  budgets: BudgetAllocation[];
  activityLogs: ActivityLog[];
  settings: ErpBusinessSettings;
}

export function generateDeterministicSeed(): GeneratedErpSeed {
  const rand = mulberry32(20261214);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const todayIso = BRANDING.defaultDemoDate; // '2026-12-14'

  // 1. Accounting Periods (Jan..Dec 2026 — Jan..Aug closed, Sep..Dec open)
  const monthNames = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ];
  const periods: AccountingPeriod[] = monthNames.map((m, idx) => {
    const month = idx + 1;
    const id = `2026-${String(month).padStart(2, '0')}`;
    const isClosed = month <= 8;
    return {
      id,
      year: 2026,
      month,
      label: `${m} 2026`,
      status: isClosed ? 'closed' : 'open',
      closedDate: isClosed ? `2026-${String(month).padStart(2, '0')}-28` : undefined,
      entriesCount: 0,
    };
  });

  // Temporary all-open periods used ONLY while constructing historical seed entries
  const openSeedPeriods = periods.map((p) => ({ ...p, status: 'open' as const }));

  // 2. Projects (6 flagship projects, including prj-06)
  const projects: Project[] = [
    {
      id: 'prj-01',
      name: 'أبراج الخليج التنفيذية',
      city: 'الرياض',
      district: 'حي العليا',
      type: 'أبراج مكتبية',
      totalUnits: 16,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 84,
      totalBudget: 32_000_000,
      spentCost: 26_400_000,
      projectedRevenue: 44_500_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q2 2027',
      accentHue: '#0071E3',
      costAllocationBasis: 'area',
      manager: 'م. عبدالله السديري',
    },
    {
      id: 'prj-02',
      name: 'فلل المرجان الساحلية',
      city: 'جدة',
      district: 'أبحر الشمالية',
      type: 'فلل ساحلية',
      totalUnits: 14,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 76,
      totalBudget: 28_500_000,
      spentCost: 21_200_000,
      projectedRevenue: 39_800_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q3 2027',
      accentHue: '#0EA5E9',
      costAllocationBasis: 'value',
      manager: 'م. سلطان الزهراني',
    },
    {
      id: 'prj-03',
      name: 'مجمع الياسمين ريزيدنس',
      city: 'الرياض',
      district: 'حي الياسمين',
      type: 'سكني فاخر',
      totalUnits: 16,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 92,
      totalBudget: 21_000_000,
      spentCost: 19_100_000,
      projectedRevenue: 29_400_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q1 2027',
      accentHue: '#10B981',
      costAllocationBasis: 'area',
      manager: 'م. ماجد الحربي',
    },
    {
      id: 'prj-04',
      name: 'بوليفارد الخبر للأعمال',
      city: 'الخبر',
      district: 'الكورنيش الشمالي',
      type: 'متعدد الاستخدام',
      totalUnits: 14,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 68,
      totalBudget: 24_000_000,
      spentCost: 16_200_000,
      projectedRevenue: 33_600_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q4 2027',
      accentHue: '#6366F1',
      costAllocationBasis: 'building',
      manager: 'م. بدر القحطاني',
    },
    {
      id: 'prj-05',
      name: 'بوابة الدرعية التراثية',
      city: 'الدرعية',
      district: 'حي الطريف',
      type: 'سكني فاخر',
      totalUnits: 12,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 62,
      totalBudget: 25_000_000,
      spentCost: 15_500_000,
      projectedRevenue: 35_200_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q1 2028',
      accentHue: '#F59E0B',
      costAllocationBasis: 'unit_type',
      manager: 'م. نايف التميمي',
    },
    {
      id: 'prj-06',
      name: 'ضفاف النخيل ريزيدنس',
      city: 'الرياض',
      district: 'حي النرجس',
      type: 'سكني فاخر',
      totalUnits: 16,
      soldUnits: 0,
      reservedUnits: 0,
      availableUnits: 0,
      completionRate: 88,
      totalBudget: 26_000_000,
      spentCost: 22_800_000,
      projectedRevenue: 36_800_000,
      collectedRevenue: 0,
      deliveryQuarter: 'Q1 2027',
      accentHue: '#0071E3',
      costAllocationBasis: 'area',
      manager: 'م. طارق المنصور',
    },
  ];

  // 3. Buildings (12 buildings, 2 per project)
  const buildingCodes = [
    ['A', 'B'],
    ['C', 'D'],
    ['E', 'F'],
    ['G', 'H'],
    ['J', 'K'],
    ['I', 'L'],
  ];
  const buildings: Building[] = [];
  projects.forEach((p, idx) => {
    buildingCodes[idx].forEach((code, bIdx) => {
      buildings.push({
        id: `bld-${p.id}-${code}`,
        projectId: p.id,
        projectName: p.name,
        code,
        name: `برج ${code} — ${p.name}`,
        floors: p.type === 'فلل ساحلية' ? 2 : 6,
        unitsCount: Math.ceil(p.totalUnits / 2),
        soldCount: 0,
        status: p.completionRate >= 85 ? 'جاهز للتسليم' : p.completionRate >= 72 ? 'قيد التشطيب' : 'إنشاءات هيكلية',
      });
      void bIdx;
    });
  });

  // 4. Units (~88 units across 6 projects, guaranteeing unt-I-303 available in prj-06)
  const units: Unit[] = [];
  const unitTypesByProject: Record<string, Unit['type'][]> = {
    'prj-01': ['مكتب تنفيذي', 'بنتهاوس', 'دوبلكس'],
    'prj-02': ['فيلا مستقلة', 'دوبلكس'],
    'prj-03': ['شقة 3 غرف', 'دوبلكس', 'بنتهاوس'],
    'prj-04': ['مكتب تنفيذي', 'شقة 3 غرف', 'دوبلكس'],
    'prj-05': ['فيلا مستقلة', 'شقة 3 غرف', 'دوبلكس'],
    'prj-06': ['شقة 3 غرف', 'دوبلكس', 'بنتهاوس'],
  };
  const views = ['إطلالة حديقة مركزية', 'واجهة رئيسية', 'إطلالة بانورامية', 'واجهة بحرية', 'زاوية شمالية شرقية'];

  // Add guaranteed anchor unit unt-I-303 first in prj-06
  units.push({
    id: 'unt-I-303',
    code: 'I-303',
    projectId: 'prj-06',
    projectName: 'ضفاف النخيل ريزيدنس',
    buildingCode: 'I',
    floor: 3,
    type: 'شقة 3 غرف',
    areaSqm: 192,
    price: 1_540_000,
    cost: 1_060_000,
    status: 'available',
    view: 'إطلالة حديقة مركزية',
    finishing: 'سوبر لوكس — ذكي',
    bedrooms: 3,
    bathrooms: 3,
    statusHistory: [{ date: '2026-06-01', toStatus: 'available', reason: 'طرح الوحدة للبيع في المرحلة الأولى' }],
  });

  projects.forEach((p, pIdx) => {
    const codes = buildingCodes[pIdx];
    const targetCount = p.id === 'prj-06' ? p.totalUnits - 1 : p.totalUnits;
    for (let i = 0; i < targetCount; i++) {
      const bCode = codes[i % 2];
      const floor = (i % 5) + 1;
      const roomNum = (Math.floor(i / 5) + 1) * 100 + (i % 9) + 1;
      const code = `${bCode}-${roomNum}`;
      const id = `unt-${code}`;
      if (id === 'unt-I-303') continue;
      const uType = pick(unitTypesByProject[p.id]);
      const baseArea =
        uType === 'فيلا مستقلة'
          ? 340
          : uType === 'بنتهاوس'
          ? 275
          : uType === 'دوبلكس'
          ? 230
          : uType === 'مكتب تنفيذي'
          ? 165
          : 185;
      const areaSqm = baseArea + Math.floor(rand() * 45);
      const pricePerSqm =
        uType === 'فيلا مستقلة' ? 9_200 : uType === 'بنتهاوس' ? 8_900 : uType === 'مكتب تنفيذي' ? 9_500 : 8_100;
      const price = Math.round((areaSqm * pricePerSqm) / 10_000) * 10_000;
      const cost = Math.round((price * (0.66 + rand() * 0.08)) / 10_000) * 10_000;

      units.push({
        id,
        code,
        projectId: p.id,
        projectName: p.name,
        buildingCode: bCode,
        floor,
        type: uType,
        areaSqm,
        price,
        cost,
        status: 'available',
        view: pick(views),
        finishing: uType === 'مكتب تنفيذي' ? 'نصف تشطيب — Core & Shell' : 'تشطيب فاخر',
        bedrooms: uType === 'مكتب تنفيذي' ? 0 : uType === 'فيلا مستقلة' ? 5 : uType === 'بنتهاوس' ? 4 : 3,
        bathrooms: uType === 'مكتب تنفيذي' ? 2 : uType === 'فيلا مستقلة' ? 5 : 3,
        statusHistory: [{ date: '2026-05-15', toStatus: 'available', reason: 'إدراج الوحدة في مخزون المشروع' }],
      });
    }
  });

  // Mark 2 units as blocked for realistic inventory variety
  const blockedCandidates = units.filter((u) => u.id !== 'unt-I-303').slice(-2);
  blockedCandidates.forEach((u, idx) => {
    u.status = 'blocked';
    u.blockReason = idx === 0 ? 'مخصصة كشقة عرض للمشروع' : 'تعديلات معمارية مؤقتة';
    u.statusHistory?.push({
      date: '2026-10-05',
      fromStatus: 'available',
      toStatus: 'blocked',
      reason: u.blockReason,
    });
  });

  // 5. Customers (54 customers across stages, ensuring cus-0225 exists)
  const customers: Customer[] = [];
  // Anchor customer cus-0225
  customers.push({
    id: 'cus-0225',
    name: 'تركي العجلان',
    phone: '0551234567',
    email: 'turki.ajlan@example.sa',
    stage: 'qualified',
    source: 'إعلانات رقمية',
    assignedRep: 'أ. عمر الحربي',
    projectId: 'prj-06',
    budget: 1_600_000,
    city: 'الرياض',
    lastContact: '2026-12-13',
    interestRating: 5,
    createdAt: '2026-11-20',
    notes: 'مهتم بوحدة 3 غرف في ضفاف النخيل مع إطلالة حديقة — يفضل خطة سداد ربع سنوية.',
  });

  for (let i = 1; i <= 53; i++) {
    const id = `cus-${String(170 + i).padStart(4, '0')}`;
    const first = ARABIC_FIRST[i % ARABIC_FIRST.length];
    const last = ARABIC_LAST[(i * 3) % ARABIC_LAST.length];
    const name = `${first} ${last}`;
    const project = projects[i % projects.length];
    const rep = SALES_REPS[i % SALES_REPS.length];
    const budget = 1_250_000 + Math.floor(rand() * 22) * 120_000;
    const monthNum = 7 + (i % 6); // 07..12
    const dayNum = 1 + ((i * 7) % 26);
    const createdAt = `2026-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

    customers.push({
      id,
      name,
      phone: `05${String(50000000 + i * 13791).slice(0, 8)}`,
      email: `client.${170 + i}@${BRANDING.domain}`,
      stage: i <= 22 ? 'contracted' : i <= 29 ? 'reserved' : i <= 41 ? 'qualified' : 'lead',
      source: LEAD_SOURCES[i % LEAD_SOURCES.length],
      assignedRep: rep,
      projectId: project.id,
      budget,
      city: CITIES[i % CITIES.length],
      lastContact: `2026-12-${String(Math.min(14, 1 + (i % 14))).padStart(2, '0')}`,
      interestRating: 2 + (i % 4),
      createdAt,
    });
  }

  // 6. Bank Accounts (4 Saudi banks mapped 1-to-1 with GL 110201..110204)
  const banks: BankAccount[] = [
    {
      id: 'bnk-rajhi',
      glCode: '110201',
      bankName: 'مصرف الراجحي',
      accountName: 'حساب التحصيل الرئيسي — VORTX',
      iban: 'SA4880000412608010482910',
      currency: 'SAR',
      openingBalance: 14_500_000,
      balance: 14_500_000,
      pendingReconciliation: 0,
      lastSynced: `${todayIso} 09:30`,
      accountType: 'تحصيل',
    },
    {
      id: 'bnk-snb',
      glCode: '110202',
      bankName: 'البنك الأهلي السعودي',
      accountName: 'حساب التشغيل والمقاولين',
      iban: 'SA1910000020148892014500',
      currency: 'SAR',
      openingBalance: 11_200_000,
      balance: 11_200_000,
      pendingReconciliation: 0,
      lastSynced: `${todayIso} 09:30`,
      accountType: 'تشغيل',
    },
    {
      id: 'bnk-riyad',
      glCode: '110203',
      bankName: 'بنك الرياض',
      accountName: 'حساب الرواتب والمصاريف العمومية',
      iban: 'SA7720000001889402159940',
      currency: 'SAR',
      openingBalance: 5_800_000,
      balance: 5_800_000,
      pendingReconciliation: 0,
      lastSynced: `${todayIso} 09:30`,
      accountType: 'رواتب',
    },
    {
      id: 'bnk-inma',
      glCode: '110204',
      bankName: 'بنك الإنماء',
      accountName: 'حساب الضمان العقاري (وافي)',
      iban: 'SA6305000068204190551200',
      currency: 'SAR',
      openingBalance: 8_500_000,
      balance: 8_500_000,
      pendingReconciliation: 0,
      lastSynced: `${todayIso} 09:30`,
      accountType: 'ضمان',
    },
  ];

  // 7. Journal posting accumulator
  const journals: JournalEntry[] = [];
  let jeCounter = 1;
  const pushJournal = (params: Omit<Parameters<typeof postJournal>[0], 'id' | 'reference'> & { reference?: string }) => {
    const id = `je-${String(jeCounter).padStart(4, '0')}`;
    const reference = params.reference || `JV-2026-${String(jeCounter).padStart(4, '0')}`;
    jeCounter += 1;
    const res = postJournal(
      { ...params, id, reference },
      CHART_OF_ACCOUNTS_TEMPLATE,
      openSeedPeriods
    );
    if (!res.ok) {
      throw new Error(`Seed journal failed (${reference}): ${res.error}`);
    }
    journals.push(res.entry);
    return res.entry;
  };

  // Opening Balances Journal (JV-OPEN) — strictly balanced!
  // Debits:
  //   110101 Cash Vault: 450,000
  //   110201 Rajhi:      14,500,000
  //   110202 SNB:        11,200,000
  //   110203 Riyad:       5,800,000
  //   110204 Inma:        8,500,000
  //   1201   WIP Inv:   121,200,000 (sum of project spentCost across 6 projects)
  //   1301   FixedAssets: 4,850,000
  //   Total Debit = 166,500,000
  // Credits:
  //   1390   Accum Depr:    650,000
  //   3101   Capital:   140,000,000
  //   3201   Retained:   18,850,000
  //   3301   Stat Res:    7,000,000
  //   Total Credit = 166,500,000
  pushJournal({
    reference: 'JV-OPEN-2026',
    date: '2026-01-01',
    description: 'القيد الافتتاحي للأرصدة — بداية السنة المالية 2026 (VORTX العقارية)',
    sourceType: 'opening',
    costCenter: 'الإدارة العامة',
    createdBy: 'الشيخ فيصل آل ثاني',
    lines: [
      { accountCode: '110101', debit: 450_000, credit: 0, memo: 'رصيد خزينة المبيعات الافتتاحي' },
      { accountCode: '110201', debit: 14_500_000, credit: 0, memo: 'رصيد افتتاحي مصرف الراجحي' },
      { accountCode: '110202', debit: 11_200_000, credit: 0, memo: 'رصيد افتتاحي البنك الأهلي' },
      { accountCode: '110203', debit: 5_800_000, credit: 0, memo: 'رصيد افتتاحي بنك الرياض' },
      { accountCode: '110204', debit: 8_500_000, credit: 0, memo: 'رصيد افتتاحي بنك الإنماء' },
      // Project WIP opening split by projectId for exact project ledger
      { accountCode: '1201', debit: 26_400_000, credit: 0, projectId: 'prj-01', costCenter: 'أبراج الخليج التنفيذية' },
      { accountCode: '1201', debit: 21_200_000, credit: 0, projectId: 'prj-02', costCenter: 'فلل المرجان الساحلية' },
      { accountCode: '1201', debit: 19_100_000, credit: 0, projectId: 'prj-03', costCenter: 'مجمع الياسمين ريزيدنس' },
      { accountCode: '1201', debit: 16_200_000, credit: 0, projectId: 'prj-04', costCenter: 'بوليفارد الخبر للأعمال' },
      { accountCode: '1201', debit: 15_500_000, credit: 0, projectId: 'prj-05', costCenter: 'بوابة الدرعية التراثية' },
      { accountCode: '1201', debit: 22_800_000, credit: 0, projectId: 'prj-06', costCenter: 'ضفاف النخيل ريزيدنس' },
      { accountCode: '1301', debit: 4_850_000, credit: 0, memo: 'أصول ثابتة ومكاتب ومركبات' },
      { accountCode: '1390', debit: 0, credit: 650_000, memo: 'مجمع الإهلاك الافتتاحي' },
      { accountCode: '3101', debit: 0, credit: 140_000_000, memo: 'رأس المال المدفوع' },
      { accountCode: '3201', debit: 0, credit: 18_850_000, memo: 'أرباح مبقاة سنوات سابقة' },
      { accountCode: '3301', debit: 0, credit: 7_000_000, memo: 'احتياطي نظامي' },
    ],
  });

  // 8. Contracts, Installments, Receipts, Bank Transactions, Commissions (22 contracts)
  const contracts: Contract[] = [];
  const installments: Installment[] = [];
  const receipts: Receipt[] = [];
  const bankTxns: BankTransaction[] = [];
  const commissions: CommissionRecord[] = [];
  const reservations: Reservation[] = [];

  let paySeq = 1550;
  let txnSeq = 1;
  const contractedCustomers = customers.filter((c) => c.stage === 'contracted');
  const availablePool = units.filter((u) => u.status === 'available' && u.id !== 'unt-I-303');

  const contractMonths = ['07', '07', '08', '08', '08', '09', '09', '09', '09', '10', '10', '10', '10', '11', '11', '11', '11', '11', '12', '12', '12', '12'];

  contractedCustomers.forEach((cust, idx) => {
    const unit = availablePool[idx];
    if (!unit) return;
    const project = projects.find((p) => p.id === unit.projectId)!;
    const contractNumber = `DK-2026-${String(101 + idx).padStart(4, '0')}`;
    const mm = contractMonths[idx % contractMonths.length];
    const dd = String(Math.min(14, 3 + ((idx * 3) % 12))).padStart(2, '0');
    const signedDate = `2026-${mm}-${dd}`;
    const listPrice = unit.price;
    const discount = idx % 3 === 0 ? 40_000 : 0;
    const totalValue = listPrice - discount;
    const downPayment = Math.round((totalValue * 0.2) / 5_000) * 5_000;
    const installmentsCount = 6;

    // Mark unit sold
    unit.status = 'sold';
    unit.customerId = cust.id;
    unit.statusHistory?.push({
      date: signedDate,
      fromStatus: 'available',
      toStatus: 'sold',
      reason: `توقيع عقد بيع ${contractNumber}`,
      ref: contractNumber,
    });

    // Revenue GL: 4101 residential vs 4102 villa/office
    const revAccount = unit.type === 'فيلا مستقلة' || unit.type === 'مكتب تنفيذي' ? '4102' : '4101';
    const spentPortion = Math.round(unit.cost * (project.completionRate / 100));
    const provisionPortion = Math.max(0, unit.cost - spentPortion);
    const commAmount = Math.round(totalValue * 0.015);

    // Post Contract Recognition + COGS + Commission Accrual
    const contractLines = [
      { accountCode: '1102', debit: totalValue, credit: 0, projectId: project.id, costCenter: project.name, memo: `استحقاق عقد ${contractNumber}` },
      { accountCode: revAccount, debit: 0, credit: totalValue, projectId: project.id, costCenter: project.name, memo: `إيراد بيع وحدة ${unit.code}` },
      { accountCode: '5101', debit: unit.cost, credit: 0, projectId: project.id, costCenter: project.name, memo: `تكلفة الوحدة المباعة ${unit.code}` },
      { accountCode: '1201', debit: 0, credit: spentPortion, projectId: project.id, costCenter: project.name, memo: `تخفيض المخزون تحت التطوير` },
      ...(provisionPortion > 0
        ? [{ accountCode: '2111', debit: 0, credit: provisionPortion, projectId: project.id, costCenter: project.name, memo: `مخصص استكمال الوحدة ${unit.code}` }]
        : []),
      { accountCode: '5202', debit: commAmount, credit: 0, projectId: project.id, costCenter: project.name, memo: `عمولة بيع ${contractNumber}` },
      { accountCode: '2108', debit: 0, credit: commAmount, projectId: project.id, costCenter: project.name, memo: `عمولة مستحقة لـ ${cust.assignedRep}` },
    ];

    pushJournal({
      date: signedDate,
      description: `إثبات عقد بيع ${contractNumber} — ${cust.name} (${unit.code})`,
      sourceType: 'contract',
      sourceId: contractNumber,
      costCenter: project.name,
      createdBy: 'أ. سارة العتيبي',
      lines: contractLines,
    });

    // Build installment schedule
    const schedule = buildInstallmentSchedule({
      contractNumber,
      customerId: cust.id,
      customerName: cust.name,
      unitId: unit.id,
      projectId: project.id,
      totalValue,
      downPayment,
      installmentsCount,
      startDate: signedDate,
      frequency: idx % 2 === 0 ? 'شهري' : 'ربع سنوي',
    });

    // Ensure downpayment is collected via receipt + bank + GL (Dr Bank / Cr 1102)
    const bankChoice = idx % 2 === 0 ? banks[0] : banks[3];
    let contractPaid = 0;

    const recordSeedCollection = (ins: Installment, payAmount: number, payDate: string, reconciled = true, method: Receipt['method'] = 'تحويل بنكي') => {
      paySeq += 1;
      const pid = `pay-${String(paySeq).padStart(5, '0')}`;
      const recNo = `REC-2026-${String(paySeq).padStart(5, '0')}`;
      const je = pushJournal({
        date: payDate,
        description: `تحصيل ${ins.label} — ${cust.name} (${recNo})`,
        sourceType: 'collection',
        sourceId: pid,
        costCenter: project.name,
        createdBy: 'أ. نورة القحطاني',
        lines: [
          { accountCode: bankChoice.glCode, debit: payAmount, credit: 0, projectId: project.id, costCenter: project.name, memo: recNo },
          { accountCode: '1102', debit: 0, credit: payAmount, projectId: project.id, costCenter: project.name, memo: `${cust.name} — ${contractNumber}` },
        ],
      });

      receipts.push({
        id: pid,
        receiptNumber: recNo,
        customerId: cust.id,
        customerName: cust.name,
        unitId: unit.id,
        installmentId: ins.id,
        amount: payAmount,
        method,
        bankAccount: bankChoice.bankName,
        bankAccountId: bankChoice.id,
        status: 'posted',
        date: payDate,
        collector: 'أ. نورة القحطاني',
        journalId: je.id,
      });

      bankTxns.push({
        id: `btx-${String(txnSeq++).padStart(4, '0')}`,
        bankId: bankChoice.id,
        bankName: bankChoice.bankName,
        date: payDate,
        type: 'deposit',
        category: 'تحصيل أقساط',
        description: `إيداع عميل: ${cust.name} (${unit.code})`,
        reference: reconciled ? `SWIFT-${recNo}` : `WIRE-${30000 + txnSeq}`,
        amount: payAmount,
        reconciled,
        matchStatus: reconciled ? 'matched' : 'unmatched',
        matchedReceipt: reconciled ? recNo : undefined,
      });

      ins.paidAmount = Math.min(ins.amount, ins.paidAmount + payAmount);
      contractPaid += payAmount;
    };

    // Reset downPayment paidAmount to 0 so recordSeedCollection handles it cleanly & updates GL/bank identically
    const downIns = schedule[0];
    if (downIns && downIns.amount === downPayment) {
      downIns.paidAmount = 0;
      recordSeedCollection(downIns, downPayment, signedDate, true, idx % 4 === 0 ? 'شيك' : 'تحويل بنكي');
    }

    // Force a couple of installments to be due TODAY ('2026-12-14') and a few overdue for rich realistic KPIs
    schedule.slice(1).forEach((ins, sIdx) => {
      if (idx < 3 && sIdx === 0) {
        ins.dueDate = todayIso; // Due today!
      } else if (ins.dueDate < todayIso) {
        // Pay ~65% of past-due installments, leave ~35% overdue or partial
        if ((idx + sIdx) % 3 !== 0) {
          const method: Receipt['method'] =
            (idx + sIdx) % 5 === 0 ? 'مدى / بطاقة' : (idx + sIdx) % 4 === 0 ? 'شيك' : 'تحويل بنكي';
          const isUnmatched = idx >= 18 && sIdx === 0;
          recordSeedCollection(ins, ins.amount, ins.dueDate, !isUnmatched, method);
        } else if (sIdx === 1 && idx % 2 === 0) {
          // Partial payment
          const part = Math.round(ins.amount * 0.45);
          recordSeedCollection(ins, part, ins.dueDate, true, 'InstaPay');
        }
      }
      const computed = computeInstallmentStatus(ins, todayIso, 0);
      ins.status = computed.status;
      ins.daysOverdue = computed.daysOverdue;
    });

    installments.push(...schedule);

    contracts.push({
      id: `cnt-${String(idx + 1).padStart(4, '0')}`,
      contractNumber,
      customerId: cust.id,
      customerName: cust.name,
      unitId: unit.id,
      projectId: project.id,
      listPrice,
      discount,
      totalValue,
      paidAmount: contractPaid,
      downPayment,
      installmentsCount,
      frequency: idx % 2 === 0 ? 'شهري' : 'ربع سنوي',
      signedDate,
      status: contractPaid >= totalValue ? 'completed' : 'active',
      rep: cust.assignedRep,
    });

    // Commission record
    const commStatus: CommissionRecord['status'] = idx < 8 ? 'paid' : idx < 15 ? 'approved' : 'due';
    commissions.push({
      id: `com-${String(idx + 1).padStart(4, '0')}`,
      contractNumber,
      unitId: unit.id,
      beneficiary: cust.assignedRep,
      roleLabel: 'مندوب مبيعات',
      contractValue: totalValue,
      rate: 1.5,
      amount: commAmount,
      status: commStatus,
      createdAt: signedDate,
      approvedAt: commStatus !== 'due' ? signedDate : undefined,
      paidAt: commStatus === 'paid' ? '2026-11-28' : undefined,
    });

    if (commStatus === 'paid') {
      pushJournal({
        date: '2026-11-28',
        description: `صرف عمولة مبيعات ${contractNumber} — ${cust.assignedRep}`,
        sourceType: 'commission',
        sourceId: `com-${String(idx + 1).padStart(4, '0')}`,
        costCenter: 'إدارة المبيعات',
        createdBy: 'أ. سارة العتيبي',
        lines: [
          { accountCode: '2108', debit: commAmount, credit: 0, costCenter: 'إدارة المبيعات' },
          { accountCode: banks[2].glCode, debit: 0, credit: commAmount, costCenter: 'إدارة المبيعات' },
        ],
      });
      bankTxns.push({
        id: `btx-${String(txnSeq++).padStart(4, '0')}`,
        bankId: banks[2].id,
        bankName: banks[2].bankName,
        date: '2026-11-28',
        type: 'withdrawal',
        category: 'رواتب وعمولات',
        description: `صرف عمولة مبيعات: ${cust.assignedRep} (${contractNumber})`,
        reference: `COMM-${contractNumber}`,
        amount: commAmount,
        reconciled: true,
        matchStatus: 'matched',
      });
    }
  });

  // Guarantee anchor receipt id pay-01598 exists (for bookmark/deep-link compatibility)
  if (receipts.length > 0 && !receipts.some((r) => r.id === 'pay-01598')) {
    receipts[0].id = 'pay-01598';
    receipts[0].receiptNumber = 'REC-2026-01598';
  }

  // 9. Active & Converted Reservations (7 reserved customers)
  const reservedCustomers = customers.filter((c) => c.stage === 'reserved');
  const reserveUnitsPool = units.filter((u) => u.status === 'available' && u.id !== 'unt-I-303');
  reservedCustomers.forEach((cust, idx) => {
    const unit = reserveUnitsPool[idx];
    if (!unit) return;
    const deposit = 50_000 + (idx % 3) * 25_000;
    const resDate = `2026-12-${String(Math.max(1, 13 - idx)).padStart(2, '0')}`;
    const expiryDate = `2026-12-${String(Math.min(28, 16 + idx)).padStart(2, '0')}`;
    const resId = `res-${String(401 + idx).padStart(4, '0')}`;

    unit.status = 'reserved';
    unit.customerId = cust.id;
    unit.statusHistory?.push({
      date: resDate,
      fromStatus: 'available',
      toStatus: 'reserved',
      reason: `حجز وحدة بعربون ${deposit.toLocaleString('en-US')} ر.س`,
      ref: resId,
    });

    reservations.push({
      id: resId,
      customerId: cust.id,
      customerName: cust.name,
      unitId: unit.id,
      projectId: unit.projectId,
      depositAmount: deposit,
      date: resDate,
      expiryDate,
      status: 'active',
      rep: cust.assignedRep,
      paymentMethod: idx % 2 === 0 ? 'تحويل بنكي' : 'مدى / بطاقة',
      bankAccountId: banks[0].id,
    });

    // Post reservation deposit Dr Bank / Cr 2112 Customer Deposits
    pushJournal({
      date: resDate,
      description: `عربون حجز وحدة ${unit.code} — ${cust.name} (${resId})`,
      sourceType: 'reservation',
      sourceId: resId,
      costCenter: unit.projectName,
      createdBy: cust.assignedRep,
      lines: [
        { accountCode: banks[0].glCode, debit: deposit, credit: 0, projectId: unit.projectId, costCenter: unit.projectName },
        { accountCode: '2112', debit: 0, credit: deposit, projectId: unit.projectId, costCenter: unit.projectName },
      ],
    });
    bankTxns.push({
      id: `btx-${String(txnSeq++).padStart(4, '0')}`,
      bankId: banks[0].id,
      bankName: banks[0].bankName,
      date: resDate,
      type: 'deposit',
      category: 'عربون حجز',
      description: `عربون حجز ${resId} — ${cust.name}`,
      reference: `DEP-${resId}`,
      amount: deposit,
      reconciled: idx < 4,
      matchStatus: idx < 4 ? 'matched' : 'review',
    });
  });

  // Add 2 converted reservations for historical completeness
  contracts.slice(0, 2).forEach((ct, idx) => {
    reservations.push({
      id: `res-${String(395 + idx).padStart(4, '0')}`,
      customerId: ct.customerId,
      customerName: ct.customerName,
      unitId: ct.unitId,
      projectId: ct.projectId,
      depositAmount: 50_000,
      date: ct.signedDate,
      expiryDate: ct.signedDate,
      status: 'converted',
      rep: ct.rep,
      paymentMethod: 'تحويل بنكي',
      bankAccountId: banks[0].id,
    });
  });

  // 10. Vendors, Vendor Invoices (Contractor Progress Claims) & Capitalized Project Costs
  const vendors: Vendor[] = [
    { id: 'vnd-01', name: 'شركة البنيان الحديث للمقاولات', specialty: 'أعمال إنشائية وخرسانة', crNumber: '1010451209', phone: '0114829100', activeContracts: 3, totalBilled: 0, balanceDue: 0, rating: 4.8 },
    { id: 'vnd-02', name: 'مجموعة الرؤية الهندسية للاستشارات', specialty: 'إشراف وتصميم معماري', crNumber: '1010778412', phone: '0112940311', activeContracts: 4, totalBilled: 0, balanceDue: 0, rating: 4.9 },
    { id: 'vnd-03', name: 'مصنع الأفق للزجاج والألمنيوم', specialty: 'واجهات زجاجية وألمنيوم', crNumber: '2050192844', phone: '0138491022', activeContracts: 2, totalBilled: 0, balanceDue: 0, rating: 4.6 },
    { id: 'vnd-04', name: 'الشركة السعودية للأنظمة الكهروميكانيكية', specialty: 'تكييف وكهرباء MEP', crNumber: '4030289175', phone: '0126619400', activeContracts: 3, totalBilled: 0, balanceDue: 0, rating: 4.7 },
    { id: 'vnd-05', name: 'شركة نخبة التشطيبات الفاخرة', specialty: 'تشطيبات داخلية ورخام', crNumber: '1010629018', phone: '0115102944', activeContracts: 2, totalBilled: 0, balanceDue: 0, rating: 4.8 },
    { id: 'vnd-06', name: 'مؤسسة أوتاد البنية التحتية', specialty: 'شبكات مياه وصرف وطرق', crNumber: '1010884310', phone: '0114908821', activeContracts: 2, totalBilled: 0, balanceDue: 0, rating: 4.5 },
    { id: 'vnd-07', name: 'شركة إبداع للحلول الذكية والأمنية', specialty: 'منازل ذكية وكاميرات', crNumber: '1010912345', phone: '0112009188', activeContracts: 2, totalBilled: 0, balanceDue: 0, rating: 4.9 },
    { id: 'vnd-08', name: 'شركة سواعد لتوريد الحديد والإسمنت', specialty: 'مواد بناء أساسية', crNumber: '2050339182', phone: '0138912200', activeContracts: 3, totalBilled: 0, balanceDue: 0, rating: 4.6 },
  ];

  const vendorInvoices: VendorInvoice[] = [];
  const projectCosts: ProjectCostRecord[] = [];
  const costCategories: ProjectCostRecord['category'][] = [
    'أعمال إنشائية',
    'استشارات هندسية',
    'تشطيبات',
    'بنية تحتية',
    'أراضي وتصاريح',
  ];

  const seedInvoiceSpecs = [
    { vIdx: 0, pIdx: 0, cat: 'أعمال إنشائية' as const, amount: 1_850_000, date: '2026-09-10', due: '2026-10-10', paid: true },
    { vIdx: 1, pIdx: 5, cat: 'استشارات هندسية' as const, amount: 420_000, date: '2026-09-22', due: '2026-10-22', paid: true },
    { vIdx: 2, pIdx: 1, cat: 'تشطيبات' as const, amount: 1_120_000, date: '2026-10-08', due: '2026-11-08', paid: true },
    { vIdx: 3, pIdx: 2, cat: 'بنية تحتية' as const, amount: 940_000, date: '2026-10-18', due: '2026-11-18', paid: true },
    { vIdx: 4, pIdx: 5, cat: 'تشطيبات' as const, amount: 1_360_000, date: '2026-11-05', due: '2026-12-05', paid: false },
    { vIdx: 5, pIdx: 3, cat: 'بنية تحتية' as const, amount: 880_000, date: '2026-11-14', due: '2026-12-14', paid: false },
    { vIdx: 6, pIdx: 4, cat: 'تشطيبات' as const, amount: 610_000, date: '2026-11-26', due: '2026-12-26', paid: false },
    { vIdx: 7, pIdx: 0, cat: 'أعمال إنشائية' as const, amount: 1_240_000, date: '2026-12-04', due: '2027-01-04', paid: false },
  ];

  seedInvoiceSpecs.forEach((spec, idx) => {
    const v = vendors[spec.vIdx];
    const p = projects[spec.pIdx];
    const invNo = `INV-V-2026-${String(401 + idx).padStart(4, '0')}`;
    const retention = Math.round(spec.amount * 0.1);
    const netPayable = spec.amount - retention;
    const vatInput = Math.round(spec.amount * 0.15);

    vendorInvoices.push({
      id: `vinv-${idx + 1}`,
      invoiceNo: invNo,
      vendorId: v.id,
      vendorName: v.name,
      projectId: p.id,
      projectName: p.name,
      costCategory: spec.cat,
      issueDate: spec.date,
      dueDate: spec.due,
      amount: netPayable + vatInput,
      retention,
      paidAmount: spec.paid ? netPayable + vatInput : 0,
      status: spec.paid ? 'مسددة' : 'مستحقة',
    });

    v.totalBilled += netPayable + vatInput;
    if (!spec.paid) v.balanceDue += netPayable + vatInput;

    projectCosts.push({
      id: `PC-2026-${String(idx + 1).padStart(3, '0')}`,
      date: spec.date,
      projectId: p.id,
      projectName: p.name,
      category: spec.cat || costCategories[idx % costCategories.length],
      vendorName: v.name,
      reference: invNo,
      amount: spec.amount,
      status: 'مرحل',
    });

    // Post Vendor Invoice: Dr 1201 WIP + Dr 1105 VAT Input / Cr 2101 AP + Cr 2104 Retention
    pushJournal({
      date: spec.date,
      description: `مستخلص مقاول ${invNo} — ${v.name} (${p.name})`,
      sourceType: 'vendor_invoice',
      sourceId: invNo,
      costCenter: p.name,
      createdBy: 'أ. سارة العتيبي',
      lines: [
        { accountCode: '1201', debit: spec.amount, credit: 0, projectId: p.id, costCenter: p.name },
        { accountCode: '1105', debit: vatInput, credit: 0, projectId: p.id, costCenter: p.name, memo: 'ضريبة مدخلات 15%' },
        { accountCode: '2101', debit: 0, credit: netPayable + vatInput, projectId: p.id, costCenter: p.name },
        { accountCode: '2104', debit: 0, credit: retention, projectId: p.id, costCenter: p.name, memo: 'محجوز ضمان 10%' },
      ],
    });

    if (spec.paid) {
      const payAmt = netPayable + vatInput;
      pushJournal({
        date: spec.due,
        description: `سداد مستخلص ${invNo} — ${v.name}`,
        sourceType: 'vendor_payment',
        sourceId: invNo,
        costCenter: p.name,
        createdBy: 'أ. سارة العتيبي',
        lines: [
          { accountCode: '2101', debit: payAmt, credit: 0, projectId: p.id, costCenter: p.name },
          { accountCode: banks[1].glCode, debit: 0, credit: payAmt, projectId: p.id, costCenter: p.name },
        ],
      });
      bankTxns.push({
        id: `btx-${String(txnSeq++).padStart(4, '0')}`,
        bankId: banks[1].id,
        bankName: banks[1].bankName,
        date: spec.due,
        type: 'withdrawal',
        category: 'سداد مورد',
        description: `تحويل لمقاول: ${v.name} (${invNo})`,
        reference: `PAY-${invNo}`,
        amount: payAmt,
        reconciled: true,
        matchStatus: 'matched',
      });
    }
  });

  // 11. Operating & Marketing Expenses (incl. 5201 marketing spend so CAC is 100% live from GL!)
  const expenseSpecs = [
    { date: '2026-09-12', category: 'تسويق وإعلانات رقمية', accountCode: '5201', projectName: 'ضفاف النخيل ريزيدنس', costCenter: 'التسويق والمبيعات', description: 'حملات جوجل وإنستغرام ومنصة عقار — سبتمبر', amount: 185_000 },
    { date: '2026-10-12', category: 'تسويق وإعلانات رقمية', accountCode: '5201', projectName: 'أبراج الخليج التنفيذية', costCenter: 'التسويق والمبيعات', description: 'حملة إطلاق المكاتب التنفيذية ومعرض سيتي سكيب', amount: 240_000 },
    { date: '2026-11-12', category: 'تسويق وإعلانات رقمية', accountCode: '5201', projectName: 'فلل المرجان الساحلية', costCenter: 'التسويق والمبيعات', description: 'إعلانات ممولة واستقطاب عملاء الربع الرابع', amount: 215_000 },
    { date: '2026-12-05', category: 'تسويق وإعلانات رقمية', accountCode: '5201', projectName: 'ضفاف النخيل ريزيدنس', costCenter: 'التسويق والمبيعات', description: 'حملات ديسمبر الرقمية وإنتاج جولات ثلاثية الأبعاد', amount: 160_000 },
    { date: '2026-10-01', category: 'إيجارات المقرات', accountCode: '5302', projectName: 'المقر الرئيسي', costCenter: 'الإدارة العامة', description: 'إيجار المقر التنفيذي وصالة المبيعات — Q4', amount: 320_000 },
    { date: '2026-11-03', category: 'مرافق وتقنية معلومات', accountCode: '5303', projectName: 'المقر الرئيسي', costCenter: 'تقنية المعلومات', description: 'تراخيص سحابية واتصالات وأنظمة ERP', amount: 94_000 },
    { date: '2026-11-20', category: 'استشارات مهنية وقانونية', accountCode: '5304', projectName: 'المقر الرئيسي', costCenter: 'الإدارة العامة', description: 'مراجعة قانونية وتدقيق عقود التطوير العقاري', amount: 118_000 },
    { date: '2026-12-08', category: 'صيانة وتشغيل المكاتب', accountCode: '5305', projectName: 'المقر الرئيسي', costCenter: 'الإدارة العامة', description: 'صيانة مكاتب المبيعات والضيافة التشغيلية', amount: 62_000 },
  ];

  const expenses: ExpenseRecord[] = [];
  expenseSpecs.forEach((sp, idx) => {
    const expId = `exp-${String(idx + 1).padStart(4, '0')}`;
    expenses.push({
      id: expId,
      date: sp.date,
      category: sp.category,
      accountCode: sp.accountCode,
      projectName: sp.projectName,
      costCenter: sp.costCenter,
      description: sp.description,
      amount: sp.amount,
      bankAccountId: banks[2].id,
      approvedBy: 'م. طارق المنصور',
      status: 'معتمد',
    });
    pushJournal({
      date: sp.date,
      description: `مصروف: ${sp.description}`,
      sourceType: 'expense',
      sourceId: expId,
      costCenter: sp.costCenter,
      createdBy: 'أ. سارة العتيبي',
      lines: [
        { accountCode: sp.accountCode, debit: sp.amount, credit: 0, costCenter: sp.costCenter },
        { accountCode: banks[2].glCode, debit: 0, credit: sp.amount, costCenter: sp.costCenter },
      ],
    });
    bankTxns.push({
      id: `btx-${String(txnSeq++).padStart(4, '0')}`,
      bankId: banks[2].id,
      bankName: banks[2].bankName,
      date: sp.date,
      type: 'withdrawal',
      category: 'مصروفات تشغيل',
      description: sp.description,
      reference: `EXP-${expId.toUpperCase()}`,
      amount: sp.amount,
      reconciled: true,
      matchStatus: 'matched',
    });
  });

  // 12. Employees (16 realistic employees across 4 branches)
  const employees: Employee[] = [
    { id: 'emp-01', name: 'الشيخ فيصل آل ثاني', roleId: 'owner', department: 'الإدارة العليا', branch: 'الرياض — المقر الرئيسي', email: `faisal@${BRANDING.domain}`, phone: '0501000001', salary: 45_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-02', name: 'م. طارق المنصور', roleId: 'gm', department: 'الإدارة التنفيذية', branch: 'الرياض — المقر الرئيسي', email: `tariq@${BRANDING.domain}`, phone: '0501000002', salary: 38_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-03', name: 'أ. خالد الدوسري', roleId: 'sales_manager', department: 'قطاع المبيعات', branch: 'الرياض — المقر الرئيسي', email: `khalid@${BRANDING.domain}`, phone: '0501000003', salary: 26_000, commissionRate: 0.5, targetSales: 12_000_000, salesAchieved: 10_400_000, dealsClosed: 5, status: 'نشط' },
    { id: 'emp-04', name: 'أ. عمر الحربي', roleId: 'sales_rep', department: 'قطاع المبيعات', branch: 'الرياض — معرض النرجس', email: `omar@${BRANDING.domain}`, phone: '0501000004', salary: 12_500, commissionRate: 1.5, targetSales: 9_000_000, salesAchieved: 8_640_000, dealsClosed: 5, status: 'نشط' },
    { id: 'emp-05', name: 'أ. فهد العنزي', roleId: 'sales_rep', department: 'قطاع المبيعات', branch: 'جدة — أبحر', email: `fahad@${BRANDING.domain}`, phone: '0501000005', salary: 12_000, commissionRate: 1.5, targetSales: 8_500_000, salesAchieved: 7_920_000, dealsClosed: 4, status: 'نشط' },
    { id: 'emp-06', name: 'أ. ريم الشهري', roleId: 'sales_rep', department: 'قطاع المبيعات', branch: 'الرياض — المقر الرئيسي', email: `reem@${BRANDING.domain}`, phone: '0501000006', salary: 12_000, commissionRate: 1.5, targetSales: 8_000_000, salesAchieved: 8_350_000, dealsClosed: 4, status: 'نشط' },
    { id: 'emp-07', name: 'أ. طلال المطيري', roleId: 'sales_rep', department: 'قطاع المبيعات', branch: 'الخبر — الكورنيش', email: `talal@${BRANDING.domain}`, phone: '0501000007', salary: 11_500, commissionRate: 1.5, targetSales: 7_500_000, salesAchieved: 6_800_000, dealsClosed: 4, status: 'نشط' },
    { id: 'emp-08', name: 'أ. نورة القحطاني', roleId: 'collector', department: 'التحصيل الائتماني', branch: 'الرياض — المقر الرئيسي', email: `noura@${BRANDING.domain}`, phone: '0501000008', salary: 13_500, commissionRate: 0.25, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-09', name: 'أ. ياسر الغامدي', roleId: 'collector', department: 'التحصيل الائتماني', branch: 'جدة — أبحر', email: `yasser@${BRANDING.domain}`, phone: '0501000009', salary: 12_000, commissionRate: 0.25, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-10', name: 'أ. سارة العتيبي', roleId: 'accountant', department: 'الإدارة المالية', branch: 'الرياض — المقر الرئيسي', email: `sara@${BRANDING.domain}`, phone: '0501000010', salary: 19_500, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-11', name: 'أ. زياد الشمراني', roleId: 'accountant', department: 'الإدارة المالية', branch: 'الرياض — المقر الرئيسي', email: `ziad@${BRANDING.domain}`, phone: '0501000011', salary: 16_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-12', name: 'أ. عبدالإله السبيعي', roleId: 'auditor', department: 'التدقيق الداخلي', branch: 'الرياض — المقر الرئيسي', email: `abdulelah@${BRANDING.domain}`, phone: '0501000012', salary: 22_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-13', name: 'م. عبدالله السديري', roleId: 'sales_manager', department: 'إدارة المشروعات', branch: 'الرياض — المقر الرئيسي', email: `abdullah@${BRANDING.domain}`, phone: '0501000013', salary: 25_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
    { id: 'emp-14', name: 'أ. مها التميمي', roleId: 'sales_rep', department: 'قطاع المبيعات', branch: 'الدرعية — المعرض', email: `maha@${BRANDING.domain}`, phone: '0501000014', salary: 11_500, commissionRate: 1.5, targetSales: 6_500_000, salesAchieved: 5_100_000, dealsClosed: 3, status: 'نشط' },
    { id: 'emp-15', name: 'أ. بدر الرشيد', roleId: 'collector', department: 'التحصيل الائتماني', branch: 'الخبر — الكورنيش', email: `badr@${BRANDING.domain}`, phone: '0501000015', salary: 11_800, commissionRate: 0.25, salesAchieved: 0, dealsClosed: 0, status: 'إجازة' },
    { id: 'emp-16', name: 'أ. العنود العيسى', roleId: 'accountant', department: 'الإدارة المالية', branch: 'جدة — أبحر', email: `alanoud@${BRANDING.domain}`, phone: '0501000016', salary: 15_500, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
  ];

  // 13. Employee Advances (Dr 1103 / Cr Bank)
  const advances: EmployeeAdvance[] = [
    { id: 'adv-01', employeeId: 'emp-04', employeeName: 'أ. عمر الحربي', date: '2026-10-05', totalAmount: 24_000, monthlyDeduction: 4_000, remainingAmount: 16_000, reason: 'سلفة سكن سنوية', status: 'نشط' },
    { id: 'adv-02', employeeId: 'emp-08', employeeName: 'أ. نورة القحطاني', date: '2026-11-02', totalAmount: 15_000, monthlyDeduction: 2_500, remainingAmount: 12_500, reason: 'سلفة طارئة', status: 'نشط' },
    { id: 'adv-03', employeeId: 'emp-11', employeeName: 'أ. زياد الشمراني', date: '2026-09-10', totalAmount: 18_000, monthlyDeduction: 3_000, remainingAmount: 9_000, reason: 'رسوم دراسية', status: 'نشط' },
  ];
  advances.forEach((adv) => {
    pushJournal({
      date: adv.date,
      description: `صرف سلفة موظف — ${adv.employeeName}`,
      sourceType: 'advance',
      sourceId: adv.id,
      costCenter: 'الموارد البشرية',
      createdBy: 'أ. سارة العتيبي',
      lines: [
        { accountCode: '1103', debit: adv.remainingAmount, credit: 0, costCenter: 'الموارد البشرية' },
        { accountCode: banks[2].glCode, debit: 0, credit: adv.remainingAmount, costCenter: 'الموارد البشرية' },
      ],
    });
    bankTxns.push({
      id: `btx-${String(txnSeq++).padStart(4, '0')}`,
      bankId: banks[2].id,
      bankName: banks[2].bankName,
      date: adv.date,
      type: 'withdrawal',
      category: 'رواتب وعمولات',
      description: `سلفة موظف: ${adv.employeeName}`,
      reference: `ADV-${adv.id.toUpperCase()}`,
      amount: adv.remainingAmount,
      reconciled: true,
      matchStatus: 'matched',
    });
  });

  // 14. Monthly Payroll Runs (Nov 2026 Paid)
  const monthlyGross = employees.reduce((s, e) => s + e.salary, 0);
  const novAdvanceDeductions = 9_500;
  const payrollRuns: PayrollRun[] = [
    {
      id: 'pr-2026-11',
      month: '2026-11',
      label: 'مسير رواتب نوفمبر 2026',
      employeesCount: employees.length,
      grossTotal: monthlyGross,
      advanceDeductions: novAdvanceDeductions,
      netTotal: monthlyGross - novAdvanceDeductions,
      status: 'مصروف',
      createdAt: '2026-11-25',
      paidAt: '2026-11-27',
    },
  ];
  pushJournal({
    date: '2026-11-27',
    description: 'صرف مسير رواتب شهر نوفمبر 2026',
    sourceType: 'payroll',
    sourceId: 'pr-2026-11',
    costCenter: 'الموارد البشرية',
    createdBy: 'أ. سارة العتيبي',
    lines: [
      { accountCode: '5301', debit: monthlyGross, credit: 0, costCenter: 'الموارد البشرية' },
      { accountCode: banks[2].glCode, debit: 0, credit: monthlyGross, costCenter: 'الموارد البشرية' },
    ],
  });
  bankTxns.push({
    id: `btx-${String(txnSeq++).padStart(4, '0')}`,
    bankId: banks[2].id,
    bankName: banks[2].bankName,
    date: '2026-11-27',
    type: 'withdrawal',
    category: 'رواتب وعمولات',
    description: 'تحويل رواتب الموظفين — نوفمبر 2026 (WPS)',
    reference: 'WPS-2026-11',
    amount: monthlyGross,
    reconciled: true,
    matchStatus: 'matched',
  });

  // 15. Fixed Assets & Nov Depreciation
  const fixedAssets: FixedAsset[] = [
    { id: 'fa-01', code: 'FA-101', name: 'تجهيزات المقر الرئيسي وصالة العرض', category: 'مباني ومكاتب', purchaseDate: '2025-01-15', cost: 2_600_000, usefulLifeMonths: 120, accumulatedDepreciation: 455_000, lastDepreciationMonth: '2026-11', status: 'نشط' },
    { id: 'fa-02', code: 'FA-102', name: 'أسطول مركبات المعاينة الميدانية (6 سيارات)', category: 'مركبات', purchaseDate: '2025-04-01', cost: 1_080_000, usefulLifeMonths: 60, accumulatedDepreciation: 324_000, lastDepreciationMonth: '2026-11', status: 'نشط' },
    { id: 'fa-03', code: 'FA-103', name: 'خوادم وأجهزة حاسب وشاشات عرض تفاعلية', category: 'أجهزة وتقنية', purchaseDate: '2025-06-10', cost: 690_000, usefulLifeMonths: 48, accumulatedDepreciation: 229_500, lastDepreciationMonth: '2026-11', status: 'نشط' },
    { id: 'fa-04', code: 'FA-104', name: 'أثاث مكاتب الفروع (جدة والخبر)', category: 'أثاث وتجهيزات', purchaseDate: '2025-09-01', cost: 480_000, usefulLifeMonths: 60, accumulatedDepreciation: 112_000, lastDepreciationMonth: '2026-11', status: 'نشط' },
  ];
  const novDepr = fixedAssets.reduce((s, a) => s + Math.round(a.cost / a.usefulLifeMonths), 0);
  pushJournal({
    date: '2026-11-30',
    description: 'قيد إهلاك الأصول الثابتة الشهري — نوفمبر 2026',
    sourceType: 'depreciation',
    sourceId: 'dep-2026-11',
    costCenter: 'الإدارة العامة',
    createdBy: 'أ. سارة العتيبي',
    lines: [
      { accountCode: '5307', debit: novDepr, credit: 0, costCenter: 'الإدارة العامة' },
      { accountCode: '1390', debit: 0, credit: novDepr, costCenter: 'الإدارة العامة' },
    ],
  });

  // 16. Tax Codes (Saudi defaults per spec: VAT 15%, RETT 5%)
  const taxCodes: TaxCodeItem[] = [
    { id: 'tax-vat', code: 'VAT-15', name: 'ضريبة القيمة المضافة (القياسية)', ratePct: 15, appliesTo: 'الخدمات التجارية والمقاولات والمكاتب', glAccountCode: '2109', active: true },
    { id: 'tax-rett', code: 'RETT-5', name: 'ضريبة التصرفات العقارية', ratePct: 5, appliesTo: 'بيع العقارات السكنية والأراضي', glAccountCode: '2110', active: true },
    { id: 'tax-wht', code: 'WHT-5', name: 'ضريبة الاستقطاع (موردون غير مقيمين)', ratePct: 5, appliesTo: 'خدمات تقنية واستشارات خارجية', glAccountCode: '2105', active: true },
    { id: 'tax-zero', code: 'EXEMPT-0', name: 'معفى من ضريبة القيمة المضافة', ratePct: 0, appliesTo: 'الوحدات السكنية الخاضعة لـ RETT', glAccountCode: '2109', active: true },
  ];

  // 17. Budgets
  const budgets: BudgetAllocation[] = [
    { id: 'bdg-01', costCenter: 'التسويق والمبيعات', department: 'التسويق الرقمي والفعاليات', accountPrefix: '5201', approvedAnnual: 1_000_000, manager: 'أ. خالد الدوسري' },
    { id: 'bdg-02', costCenter: 'الإدارة العامة', department: 'الإيجارات والاستشارات والتشغيل', accountPrefix: '53', approvedAnnual: 950_000, manager: 'م. طارق المنصور' },
    { id: 'bdg-03', costCenter: 'الموارد البشرية', department: 'الرواتب والأجور السنوية', accountPrefix: '5301', approvedAnnual: 3_600_000, manager: 'م. طارق المنصور' },
    { id: 'bdg-04', costCenter: 'ضفاف النخيل ريزيدنس', department: 'مشروع ضفاف النخيل', projectId: 'prj-06', accountPrefix: '1201', approvedAnnual: 26_000_000, manager: 'م. طارق المنصور' },
    { id: 'bdg-05', costCenter: 'أبراج الخليج التنفيذية', department: 'مشروع أبراج الخليج', projectId: 'prj-01', accountPrefix: '1201', approvedAnnual: 32_000_000, manager: 'م. عبدالله السديري' },
    { id: 'bdg-06', costCenter: 'فلل المرجان الساحلية', department: 'مشروع فلل المرجان', projectId: 'prj-02', accountPrefix: '1201', approvedAnnual: 28_500_000, manager: 'م. سلطان الزهراني' },
  ];

  // 18. Followups, Interactions, Opportunities
  const followups: Followup[] = [];
  const followupTypes: Followup['type'][] = ['اتصال هاتفي', 'زيارة موقع', 'اجتماع مكتب', 'واتساب'];
  const priorities: Followup['priority'][] = ['عاجل', 'مرتفع', 'عادي'];

  customers.slice(0, 18).forEach((c, idx) => {
    const dueDate =
      idx < 4
        ? todayIso
        : idx < 9
        ? `2026-12-${String(8 + (idx % 5)).padStart(2, '0')}`
        : `2026-12-${String(15 + (idx % 8)).padStart(2, '0')}`;
    const isCompleted = idx >= 14;
    const status: Followup['status'] = isCompleted ? 'مكتمل' : dueDate < todayIso ? 'متأخر' : 'مجدول';
    followups.push({
      id: `fup-${String(idx + 1).padStart(4, '0')}`,
      customerId: c.id,
      customerName: c.name,
      rep: c.assignedRep,
      type: followupTypes[idx % followupTypes.length],
      dueDate,
      status,
      priority: priorities[idx % priorities.length],
      note:
        idx === 0
          ? 'متابعة عرض السعر المرسل لوحدة I-303 وموعد المعاينة الميدانية'
          : idx % 2 === 0
          ? 'تأكيد استلام كراسة المواصفات وجدول الأقساط'
          : 'مكالمة متابعة بعد زيارة صالة العرض',
    });
  });

  const interactions: Interaction[] = customers.slice(0, 16).map((c, idx) => ({
    id: `int-${String(idx + 1).padStart(4, '0')}`,
    customerId: c.id,
    customerName: c.name,
    channel: idx % 4 === 0 ? 'معاينة ميدانية' : idx % 3 === 0 ? 'واتساب' : idx % 2 === 0 ? 'مكالمة' : 'لقاء مباشر',
    rep: c.assignedRep,
    date: `2026-12-${String(Math.max(1, 14 - (idx % 12))).padStart(2, '0')}`,
    summary:
      idx === 0
        ? 'معاينة ميدانية ناجحة في مشروع ضفاف النخيل وأبدى العميل اهتماماً عالياً بوحدة I-303.'
        : 'مناقشة خيارات السداد والدفعة الأولى وتوضيح موعد التسليم.',
    outcome: idx % 3 === 0 ? 'إيجابي' : idx % 3 === 1 ? 'قيد المتابعة' : 'مؤجل',
    isAuto: idx % 5 === 0,
  }));

  const oppStages: Opportunity['stage'][] = ['جديد', 'تأهيل', 'معاينة', 'عرض سعر', 'تفاوض', 'مغلق - ربح'];
  const opportunities: Opportunity[] = customers.slice(0, 14).map((c, idx) => {
    const u = units.find((x) => x.projectId === c.projectId && x.status === 'available') || units[0];
    const st = oppStages[idx % oppStages.length];
    return {
      id: `opp-${String(idx + 1).padStart(4, '0')}`,
      title: `صفقة ${u.type} — ${u.code}`,
      customerId: c.id,
      customerName: c.name,
      unitId: u.id,
      projectId: c.projectId,
      source: c.source,
      interestRating: c.interestRating || 4,
      createdAt: c.createdAt || '2026-11-22',
      value: u.price,
      probability: st === 'مغلق - ربح' ? 100 : st === 'تفاوض' ? 80 : st === 'عرض سعر' ? 65 : st === 'معاينة' ? 50 : 35,
      stage: st,
      rep: c.assignedRep,
      expectedClose: `2026-12-${String(Math.min(30, 16 + idx)).padStart(2, '0')}`,
    };
  });

  // 19. Recalculate project & building unit counts & collected revenue from actual units/installments
  projects.forEach((p) => {
    const pUnits = units.filter((u) => u.projectId === p.id);
    p.totalUnits = pUnits.length;
    p.soldUnits = pUnits.filter((u) => u.status === 'sold').length;
    p.reservedUnits = pUnits.filter((u) => u.status === 'reserved').length;
    p.availableUnits = pUnits.filter((u) => u.status === 'available').length;
    p.projectedRevenue = pUnits.reduce((s, u) => s + u.price, 0);
    p.collectedRevenue = installments
      .filter((i) => i.projectId === p.id && i.status !== 'cancelled')
      .reduce((s, i) => s + i.paidAmount, 0);
  });

  buildings.forEach((b) => {
    const bUnits = units.filter((u) => u.projectId === b.projectId && u.buildingCode === b.code);
    b.unitsCount = bUnits.length;
    b.soldCount = bUnits.filter((u) => u.status === 'sold').length;
  });

  // Update bank balances from opening + txns & period entry counts
  banks.forEach((b) => {
    const txns = bankTxns.filter((t) => t.bankId === b.id);
    const net = txns.reduce((s, t) => s + (t.type === 'deposit' ? t.amount : -t.amount), 0);
    b.balance = Math.round((b.openingBalance + net) * 100) / 100;
    b.pendingReconciliation = txns.filter((t) => !t.reconciled).length;
  });

  periods.forEach((p) => {
    p.entriesCount = journals.filter((j) => j.date.startsWith(p.id) && j.sourceType !== 'opening').length;
  });

  // Derive accounts 100% from posted journals!
  const accounts = computeAccountBalancesFromJournals(CHART_OF_ACCOUNTS_TEMPLATE, journals);

  // 20. Activity Logs
  const activityLogs: ActivityLog[] = [
    { id: 'act-01', actor: 'أ. سارة العتيبي', role: 'محاسب', action: 'ترحيل قيد إهلاك الأصول الثابتة لشهر نوفمبر 2026', entityRef: 'dep-2026-11', timestamp: `${todayIso} 09:15`, category: 'محاسبة', ipAddress: '10.24.8.14', operationType: 'اعتماد' },
    { id: 'act-02', actor: 'أ. نورة القحطاني', role: 'مسؤول تحصيل', action: 'إصدار سند قبض رقم REC-2026-01598 ومطابقته بنكياً', entityRef: 'pay-01598', timestamp: `${todayIso} 08:42`, category: 'تحصيل', ipAddress: '10.24.8.22', operationType: 'إضافة' },
    { id: 'act-03', actor: 'أ. عمر الحربي', role: 'مندوب مبيعات', action: 'تسجيل معاينة ميدانية للعميل تركي العجلان في ضفاف النخيل', entityRef: 'cus-0225', timestamp: '2026-12-13 16:20', category: 'عملاء', ipAddress: '10.24.9.105', operationType: 'إضافة' },
    { id: 'act-04', actor: 'أ. خالد الدوسري', role: 'مدير المبيعات', action: 'اعتماد حجز وحدة بعربون في مشروع ضفاف النخيل', entityRef: 'res-0401', timestamp: '2026-12-13 13:10', category: 'مبيعات', ipAddress: '10.24.9.11', operationType: 'اعتماد' },
    { id: 'act-05', actor: 'الشيخ فيصل آل ثاني', role: 'مالك الشركة', action: 'اعتماد مسير رواتب نوفمبر 2026 وإقفال الفترات السابقة', entityRef: 'pr-2026-11', timestamp: '2026-12-12 11:05', category: 'نظام', ipAddress: '10.24.1.1', operationType: 'اعتماد' },
  ];

  // 21. Business Settings
  const settings: ErpBusinessSettings = {
    companyTradeName: BRANDING.tradeName,
    companyLegalName: BRANDING.legalName,
    commercialRegister: BRANDING.commercialRegister,
    taxCard: BRANDING.taxCard,
    hotline: BRANDING.hotline,
    email: BRANDING.email,
    address: BRANDING.address,
    reservationDays: 7,
    graceDays: 3,
    maintenanceDepositPct: 8,
    fiscalYearStart: 'يناير',
    paymentFrequency: 'شهري',
    demoDate: BRANDING.defaultDemoDate,
    brandAccent: '#0071E3',
    editableLists: {
      leadSources: [...LEAD_SOURCES],
      expenseCategories: ['تسويق وإعلانات رقمية', 'إيجارات المقرات', 'مرافق وتقنية معلومات', 'استشارات مهنية وقانونية', 'صيانة وتشغيل المكاتب', 'رسوم بنكية وحكومية'],
      unitTypes: ['شقة 3 غرف', 'دوبلكس', 'بنتهاوس', 'فيلا مستقلة', 'مكتب تنفيذي'],
      branches: ['الرياض — المقر الرئيسي', 'الرياض — معرض النرجس', 'جدة — أبحر', 'الخبر — الكورنيش', 'الدرعية — المعرض'],
    },
    notifications: {
      dueToday: true,
      overdue: true,
      expiringReservations: true,
      newCollections: true,
      dailyEmailSummary: true,
      customerSms: false,
    },
  };

  return {
    projects,
    buildings,
    units,
    customers,
    followups,
    interactions,
    opportunities,
    reservations,
    contracts,
    installments,
    receipts,
    banks,
    bankTxns,
    accounts,
    journals,
    periods,
    commissions,
    vendors,
    vendorInvoices,
    expenses,
    employees,
    payrollRuns,
    advances,
    fixedAssets,
    taxCodes,
    projectCosts,
    budgets,
    activityLogs,
    settings,
  };
}
