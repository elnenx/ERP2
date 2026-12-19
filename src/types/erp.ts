export type RoleId =
  | 'owner'
  | 'gm'
  | 'sales_manager'
  | 'sales_rep'
  | 'collector'
  | 'accountant'
  | 'auditor';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export';

export type PermissionResourceId =
  | 'customers'
  | 'leads'
  | 'units'
  | 'projects'
  | 'reservations'
  | 'contracts'
  | 'installments'
  | 'collections'
  | 'bank_accounts'
  | 'financial_reports'
  | 'journal_entries'
  | 'project_costs'
  | 'vendors_invoices'
  | 'payroll_commissions'
  | 'fixed_assets'
  | 'budgets'
  | 'reports'
  | 'employees'
  | 'settings';

export interface PermissionEntry {
  id: string;
  resource: PermissionResourceId;
  resourceLabel: string;
  action: PermissionAction;
  actionLabel: string;
  roles: RoleId[];
}

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  userName: string;
  userTitle: string;
  employeeCount: number;
  expectedPermissionCount: number;
  expectedRouteCount: number;
  locked: boolean;
  canAddCustomer: boolean;
  canRecordCollection: boolean;
  canAddReservation: boolean;
  canSeeFinancialPosition: boolean;
  isReadOnly: boolean;
  canEditAccounting: boolean;
}

export type NavGroupId =
  | 'main'
  | 'crm'
  | 'sales'
  | 'projects'
  | 'collections'
  | 'banks'
  | 'accounting'
  | 'costing'
  | 'operations'
  | 'reports'
  | 'admin';

export interface NavRouteItem {
  path: string;
  label: string;
  group: NavGroupId;
  roles: RoleId[];
  badgeKey?: 'followups' | 'dueToday' | 'overdue' | 'reconciliation';
  keywords?: string[];
}

export interface NavGroupMeta {
  id: NavGroupId;
  label: string;
}

export type CustomerStage = 'lead' | 'qualified' | 'reserved' | 'contracted';

export interface Customer {
  id: string; // cus-0225
  name: string;
  phone: string;
  email: string;
  stage: CustomerStage;
  source: string;
  assignedRep: string;
  projectId: string;
  budget: number;
  city: string;
  lastContact: string;
  notes?: string;
  interestRating?: number; // 1..5
  createdAt?: string;
}

export interface Followup {
  id: string;
  customerId: string;
  customerName: string;
  rep: string;
  type: 'اتصال هاتفي' | 'زيارة موقع' | 'اجتماع مكتب' | 'واتساب';
  dueDate: string;
  status: 'مجدول' | 'متأخر' | 'مكتمل';
  priority?: 'عاجل' | 'مرتفع' | 'عادي';
  note: string;
}

export interface Interaction {
  id: string;
  customerId: string;
  customerName: string;
  channel: 'مكالمة' | 'معاينة ميدانية' | 'بريد إلكتروني' | 'لقاء مباشر' | 'واتساب' | 'النظام';
  rep: string;
  date: string;
  summary: string;
  outcome: 'إيجابي' | 'قيد المتابعة' | 'مؤجل';
  isAuto?: boolean;
}

export type OpportunityStage = 'جديد' | 'تأهيل' | 'معاينة' | 'عرض سعر' | 'تفاوض' | 'مغلق - ربح';

export interface Opportunity {
  id: string;
  title: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId?: string;
  source?: string;
  interestRating?: number;
  createdAt?: string;
  value: number;
  probability: number;
  stage: OpportunityStage;
  rep: string;
  expectedClose: string;
}

export type ReservationStatus = 'active' | 'expired' | 'converted' | 'cancelled' | 'pending' | 'confirmed';

export interface Reservation {
  id: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId: string;
  depositAmount: number;
  date: string;
  expiryDate: string;
  status: ReservationStatus;
  rep: string;
  paymentMethod?: 'تحويل بنكي' | 'شيك' | 'نقدي' | 'مدى / بطاقة' | 'InstaPay';
  bankAccountId?: string;
  cancelReason?: string;
}

export interface Contract {
  id: string;
  contractNumber: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId: string;
  listPrice?: number;
  discount?: number;
  totalValue: number;
  paidAmount: number;
  downPayment?: number;
  installmentsCount?: number;
  frequency?: 'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي';
  signedDate: string;
  status: 'active' | 'completed' | 'cancelled';
  cancelReason?: string;
  rep: string;
}

export type CostAllocationBasis = 'area' | 'unit_type' | 'building' | 'value';

export interface Project {
  id: string; // prj-06
  name: string;
  city: string;
  district: string;
  type: 'سكني فاخر' | 'متعدد الاستخدام' | 'فلل ساحلية' | 'أبراج مكتبية';
  totalUnits: number;
  soldUnits: number;
  reservedUnits: number;
  availableUnits: number;
  completionRate: number;
  totalBudget: number;
  spentCost: number;
  projectedRevenue: number;
  collectedRevenue: number;
  deliveryQuarter: string;
  accentHue: string;
  costAllocationBasis?: CostAllocationBasis;
  manager?: string;
}

export interface Building {
  id: string;
  projectId: string;
  projectName: string;
  code: string;
  name: string;
  floors: number;
  unitsCount: number;
  soldCount: number;
  status: 'جاهز للتسليم' | 'قيد التشطيب' | 'إنشاءات هيكلية';
}

export type UnitStatus = 'available' | 'reserved' | 'sold' | 'blocked';

export interface UnitStatusEvent {
  date: string;
  fromStatus?: UnitStatus;
  toStatus: UnitStatus;
  reason: string;
  ref?: string;
}

export interface Unit {
  id: string; // unt-I-303
  code: string;
  projectId: string;
  projectName: string;
  buildingCode: string;
  floor: number;
  type: 'شقة 3 غرف' | 'دوبلكس' | 'بنتهاوس' | 'فيلا مستقلة' | 'مكتب تنفيذي';
  areaSqm: number;
  price: number;
  cost: number;
  status: UnitStatus;
  view: string;
  customerId?: string;
  finishing?: string;
  bedrooms?: number;
  bathrooms?: number;
  blockReason?: string;
  statusHistory?: UnitStatusEvent[];
}

export interface Installment {
  id: string;
  contractNumber: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId: string;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: 'due_today' | 'overdue' | 'upcoming' | 'paid' | 'partial' | 'cancelled';
  daysOverdue: number;
}

export interface Receipt {
  id: string; // pay-01598
  receiptNumber: string; // REC-2026-01598
  customerId: string;
  customerName: string;
  unitId: string;
  installmentId?: string;
  amount: number;
  method: 'تحويل بنكي' | 'شيك' | 'نقدي' | 'مدى / بطاقة' | 'InstaPay';
  bankAccount: string;
  bankAccountId?: string;
  status: 'posted' | 'pending' | 'reversed' | 'bounced';
  date: string;
  collector: string;
  notes?: string;
  journalId?: string;
}

export interface BankAccount {
  id: string;
  glCode: string; // e.g., 110201
  bankName: string;
  accountName: string;
  iban: string;
  currency: string;
  openingBalance: number;
  balance: number;
  pendingReconciliation: number;
  lastSynced: string;
  accountType?: 'تحصيل' | 'تشغيل' | 'رواتب' | 'ضمان';
}

export type BankMatchStatus = 'matched' | 'review' | 'unmatched';

export interface BankTransaction {
  id: string;
  bankId: string;
  bankName: string;
  date: string;
  type: 'deposit' | 'withdrawal';
  category?: 'تحصيل أقساط' | 'عربون حجز' | 'سداد مورد' | 'مصروفات تشغيل' | 'رواتب وعمولات' | 'تحويل داخلي' | 'أخرى';
  description: string;
  reference: string;
  amount: number;
  reconciled: boolean;
  matchStatus?: BankMatchStatus;
  matchedReceipt?: string;
  suspenseRouted?: boolean;
  isInternalTransfer?: boolean;
}

export type AccountCategory = 'الأصول' | 'الالتزامات' | 'حقوق الملكية' | 'الإيرادات' | 'المصروفات';

export interface AccountNode {
  code: string;
  name: string;
  category: AccountCategory;
  parentCode?: string;
  isPostable?: boolean;
  normalSide?: 'debit' | 'credit';
  debit: number;
  credit: number;
  balance: number;
}

export type JournalSourceType =
  | 'opening'
  | 'collection'
  | 'contract'
  | 'reservation'
  | 'vendor_invoice'
  | 'vendor_payment'
  | 'expense'
  | 'payroll'
  | 'commission'
  | 'depreciation'
  | 'advance'
  | 'suspense'
  | 'transfer'
  | 'manual'
  | 'reversal';

export interface JournalLine {
  accountCode: string;
  debit: number;
  credit: number;
  projectId?: string;
  costCenter?: string;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  reference: string;
  date: string;
  description: string;
  lines: JournalLine[];
  // Legacy summary helpers kept in sync with lines[0]/lines[1] for search & quick display
  debitAccount: string;
  creditAccount: string;
  amount: number;
  status: 'draft' | 'posted';
  sourceType: JournalSourceType;
  sourceId?: string;
  periodId?: string;
  costCenter: string;
  createdBy: string;
  reversedRef?: string;
  reversedBy?: string;
}

export interface AccountingPeriod {
  id: string; // 2026-01
  year: number;
  month: number;
  label: string;
  status: 'open' | 'closed';
  closedDate?: string;
  entriesCount: number;
}

export type CommissionStatus = 'due' | 'approved' | 'paid';

export interface CommissionRecord {
  id: string;
  contractNumber: string;
  unitId: string;
  beneficiary: string;
  roleLabel: string;
  contractValue: number;
  rate: number;
  amount: number;
  status: CommissionStatus;
  createdAt: string;
  approvedAt?: string;
  paidAt?: string;
}

export interface ErpBusinessSettings {
  companyTradeName: string;
  companyLegalName: string;
  commercialRegister: string;
  taxCard: string;
  hotline: string;
  email: string;
  address: string;
  reservationDays: number;
  graceDays: number;
  maintenanceDepositPct: number;
  fiscalYearStart: string;
  paymentFrequency: 'شهري' | 'ربع سنوي';
  demoDate?: string; // If set (e.g. '2026-12-14'), used as app "today"; if empty, real system date is used
  brandAccent?: string;
  editableLists?: {
    leadSources: string[];
    expenseCategories: string[];
    unitTypes: string[];
    branches: string[];
  };
  notifications: {
    dueToday: boolean;
    overdue: boolean;
    expiringReservations: boolean;
    newCollections: boolean;
    dailyEmailSummary: boolean;
    customerSms: boolean;
  };
}

export interface Vendor {
  id: string;
  name: string;
  specialty: string;
  crNumber: string;
  phone?: string;
  activeContracts: number;
  totalBilled: number;
  balanceDue: number;
  rating: number;
}

export interface VendorInvoice {
  id: string;
  invoiceNo: string;
  vendorId?: string;
  vendorName: string;
  projectId?: string;
  projectName: string;
  costCategory?: 'أراضي وتصاريح' | 'أعمال إنشائية' | 'تشطيبات' | 'استشارات هندسية' | 'بنية تحتية';
  issueDate: string;
  dueDate: string;
  amount: number;
  retention?: number;
  paidAmount?: number;
  status: 'مسددة' | 'مستحقة' | 'قيد المراجعة';
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: string;
  accountCode?: string;
  projectName: string;
  costCenter?: string;
  description: string;
  amount: number;
  bankAccountId?: string;
  approvedBy: string;
  status: 'معتمد' | 'قيد الاعتماد';
}

export interface Employee {
  id: string;
  name: string;
  roleId: RoleId;
  department: string;
  branch?: string;
  email: string;
  phone: string;
  salary: number;
  commissionRate: number;
  targetSales?: number;
  salesAchieved: number;
  dealsClosed: number;
  status: 'نشط' | 'إجازة';
}

export interface PayrollRun {
  id: string;
  month: string; // YYYY-MM
  label: string;
  employeesCount: number;
  grossTotal: number;
  advanceDeductions: number;
  netTotal: number;
  status: 'مسودة' | 'معتمد' | 'مصروف';
  createdAt: string;
  paidAt?: string;
}

export interface EmployeeAdvance {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  totalAmount: number;
  monthlyDeduction: number;
  remainingAmount: number;
  reason: string;
  status: 'نشط' | 'مسدد';
}

export interface FixedAsset {
  id: string;
  code: string;
  name: string;
  category: 'مباني ومكاتب' | 'مركبات' | 'أجهزة وتقنية' | 'أثاث وتجهيزات';
  purchaseDate: string;
  cost: number;
  usefulLifeMonths: number;
  accumulatedDepreciation: number;
  lastDepreciationMonth?: string;
  status: 'نشط' | 'مهلك بالكامل';
}

export interface TaxCodeItem {
  id: string;
  code: string;
  name: string;
  ratePct: number;
  appliesTo: string;
  glAccountCode: string;
  active: boolean;
}

export interface ProjectCostRecord {
  id: string; // PC-2026-001
  date: string;
  projectId: string;
  projectName: string;
  category: 'أراضي وتصاريح' | 'أعمال إنشائية' | 'تشطيبات' | 'استشارات هندسية' | 'بنية تحتية';
  vendorName: string;
  reference: string;
  amount: number;
  status: 'مرحل' | 'معلق';
}

export interface BudgetAllocation {
  id: string;
  costCenter: string;
  department: string;
  projectId?: string;
  accountPrefix: string;
  approvedAnnual: number;
  manager: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  entityRef: string;
  timestamp: string;
  category: 'مبيعات' | 'تحصيل' | 'محاسبة' | 'عملاء' | 'نظام';
  ipAddress?: string;
  operationType?: 'تسجيل دخول' | 'إضافة' | 'تغيير حالة' | 'اعتماد' | 'تصدير';
}
