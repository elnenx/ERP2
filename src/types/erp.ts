export type RoleId =
  | 'owner'
  | 'gm'
  | 'sales_manager'
  | 'sales_rep'
  | 'collector'
  | 'accountant'
  | 'auditor';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortName: string;
  description: string;
  userName: string;
  userTitle: string;
  expectedRouteCount: number;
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
}

export interface Followup {
  id: string;
  customerId: string;
  customerName: string;
  rep: string;
  type: 'اتصال هاتفي' | 'زيارة موقع' | 'اجتماع مكتب' | 'واتساب';
  dueDate: string;
  status: 'مجدول' | 'متأخر' | 'مكتمل';
  note: string;
}

export interface Interaction {
  id: string;
  customerId: string;
  customerName: string;
  channel: 'مكالمة' | 'معاينة ميدانية' | 'بريد إلكتروني' | 'لقاء مباشر';
  rep: string;
  date: string;
  summary: string;
  outcome: 'إيجابي' | 'قيد المتابعة' | 'مؤجل';
}

export type OpportunityStage = 'جديد' | 'تأهيل' | 'معاينة' | 'عرض سعر' | 'تفاوض' | 'مغلق - ربح';

export interface Opportunity {
  id: string;
  title: string;
  customerId: string;
  customerName: string;
  unitId: string;
  value: number;
  probability: number;
  stage: OpportunityStage;
  rep: string;
  expectedClose: string;
}

export type ReservationStatus = 'pending' | 'confirmed' | 'converted' | 'cancelled';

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
}

export interface Contract {
  id: string;
  contractNumber: string;
  customerId: string;
  customerName: string;
  unitId: string;
  projectId: string;
  totalValue: number;
  paidAmount: number;
  signedDate: string;
  status: 'active' | 'completed' | 'cancelled';
  rep: string;
}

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

export type UnitStatus = 'available' | 'reserved' | 'sold';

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
  status: 'due_today' | 'overdue' | 'upcoming' | 'paid';
  daysOverdue: number;
}

export interface Receipt {
  id: string; // pay-01598
  receiptNumber: string; // REC-2026-01598
  customerId: string;
  customerName: string;
  unitId: string;
  amount: number;
  method: 'تحويل بنكي' | 'شيك' | 'نقدي' | 'مدى / بطاقة';
  bankAccount: string;
  status: 'posted' | 'pending' | 'reversed';
  date: string;
  collector: string;
  notes?: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountName: string;
  iban: string;
  currency: string;
  balance: number;
  pendingReconciliation: number;
  lastSynced: string;
}

export interface BankTransaction {
  id: string;
  bankId: string;
  bankName: string;
  date: string;
  type: 'deposit' | 'withdrawal';
  description: string;
  reference: string;
  amount: number;
  reconciled: boolean;
  matchedReceipt?: string;
}

export interface AccountNode {
  code: string;
  name: string;
  category: 'الأصول' | 'الالتزامات' | 'حقوق الملكية' | 'الإيرادات' | 'المصروفات';
  parentCode?: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface JournalEntry {
  id: string;
  reference: string;
  date: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  status: 'draft' | 'posted';
  costCenter: string;
  createdBy: string;
}

export interface Vendor {
  id: string;
  name: string;
  specialty: string;
  crNumber: string;
  activeContracts: number;
  totalBilled: number;
  balanceDue: number;
  rating: number;
}

export interface VendorInvoice {
  id: string;
  invoiceNo: string;
  vendorName: string;
  projectName: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: 'مسددة' | 'مستحقة' | 'قيد المراجعة';
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: string;
  projectName: string;
  description: string;
  amount: number;
  approvedBy: string;
  status: 'معتمد' | 'قيد الاعتماد';
}

export interface Employee {
  id: string;
  name: string;
  roleId: RoleId;
  department: string;
  email: string;
  phone: string;
  salary: number;
  commissionRate: number;
  salesAchieved: number;
  dealsClosed: number;
  status: 'نشط' | 'إجازة';
}

export interface ActivityLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  entityRef: string;
  timestamp: string;
  category: 'مبيعات' | 'تحصيل' | 'محاسبة' | 'عملاء' | 'نظام';
}
