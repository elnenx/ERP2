import {
  AccountNode,
  ActivityLog,
  BankAccount,
  BankTransaction,
  Building,
  Contract,
  Customer,
  Employee,
  ExpenseRecord,
  Followup,
  Installment,
  Interaction,
  JournalEntry,
  Opportunity,
  Project,
  Receipt,
  Reservation,
  Unit,
  Vendor,
  VendorInvoice,
} from '../types/erp';

export const SEED_PROJECTS: Project[] = [
  {
    id: 'prj-01',
    name: 'أبراج ضفاف الخليج',
    city: 'الرياض',
    district: 'الملقا',
    type: 'سكني فاخر',
    totalUnits: 120,
    soldUnits: 92,
    reservedUnits: 14,
    availableUnits: 14,
    completionRate: 88,
    totalBudget: 165_000_000,
    spentCost: 142_500_000,
    projectedRevenue: 238_000_000,
    collectedRevenue: 184_200_000,
    deliveryQuarter: 'Q2 2027',
    accentHue: '#0071E3',
  },
  {
    id: 'prj-02',
    name: 'مارينا ريزيدنس',
    city: 'الخبر',
    district: 'الكورنيش الشمالي',
    type: 'فلل ساحلية',
    totalUnits: 64,
    soldUnits: 51,
    reservedUnits: 6,
    availableUnits: 7,
    completionRate: 94,
    totalBudget: 128_000_000,
    spentCost: 119_200_000,
    projectedRevenue: 192_000_000,
    collectedRevenue: 158_600_000,
    deliveryQuarter: 'Q1 2027',
    accentHue: '#0E7490',
  },
  {
    id: 'prj-03',
    name: 'بوابة النرجس',
    city: 'الرياض',
    district: 'النرجس',
    type: 'متعدد الاستخدام',
    totalUnits: 96,
    soldUnits: 68,
    reservedUnits: 12,
    availableUnits: 16,
    completionRate: 71,
    totalBudget: 112_000_000,
    spentCost: 78_400_000,
    projectedRevenue: 164_000_000,
    collectedRevenue: 109_500_000,
    deliveryQuarter: 'Q4 2027',
    accentHue: '#334155',
  },
  {
    id: 'prj-04',
    name: 'واحة الياسمين',
    city: 'جدة',
    district: 'أبحر الشمالية',
    type: 'سكني فاخر',
    totalUnits: 80,
    soldUnits: 56,
    reservedUnits: 10,
    availableUnits: 14,
    completionRate: 63,
    totalBudget: 94_000_000,
    spentCost: 59_800_000,
    projectedRevenue: 138_000_000,
    collectedRevenue: 87_900_000,
    deliveryQuarter: 'Q1 2028',
    accentHue: '#1D4ED8',
  },
  {
    id: 'prj-05',
    name: 'برج الأعمال التنفيذي',
    city: 'الرياض',
    district: 'طريق الملك فهد',
    type: 'أبراج مكتبية',
    totalUnits: 48,
    soldUnits: 34,
    reservedUnits: 5,
    availableUnits: 9,
    completionRate: 82,
    totalBudget: 145_000_000,
    spentCost: 118_000_000,
    projectedRevenue: 215_000_000,
    collectedRevenue: 146_400_000,
    deliveryQuarter: 'Q3 2027',
    accentHue: '#0F766E',
  },
  {
    id: 'prj-06',
    name: 'ضفاف النخيل',
    city: 'الرياض',
    district: 'حطين',
    type: 'سكني فاخر',
    totalUnits: 72,
    soldUnits: 46,
    reservedUnits: 11,
    availableUnits: 15,
    completionRate: 76,
    totalBudget: 98_000_000,
    spentCost: 74_100_000,
    projectedRevenue: 146_000_000,
    collectedRevenue: 94_800_000,
    deliveryQuarter: 'Q4 2027',
    accentHue: '#475569',
  },
];

export const SEED_BUILDINGS: Building[] = [
  { id: 'bld-A', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', code: 'A', name: 'البرج الشرقي A', floors: 12, unitsCount: 48, soldCount: 40, status: 'قيد التشطيب' },
  { id: 'bld-B', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', code: 'B', name: 'البرج الغربي B', floors: 12, unitsCount: 48, soldCount: 36, status: 'قيد التشطيب' },
  { id: 'bld-C', projectId: 'prj-02', projectName: 'مارينا ريزيدنس', code: 'C', name: 'صف الفلل البحرية C', floors: 3, unitsCount: 32, soldCount: 28, status: 'جاهز للتسليم' },
  { id: 'bld-D', projectId: 'prj-03', projectName: 'بوابة النرجس', code: 'D', name: 'مبنى النرجس D', floors: 6, unitsCount: 48, soldCount: 34, status: 'إنشاءات هيكلية' },
  { id: 'bld-E', projectId: 'prj-04', projectName: 'واحة الياسمين', code: 'E', name: 'أجنحة الياسمين E', floors: 5, unitsCount: 40, soldCount: 29, status: 'إنشاءات هيكلية' },
  { id: 'bld-I', projectId: 'prj-06', projectName: 'ضفاف النخيل', code: 'I', name: 'مبنى النخيل I', floors: 4, unitsCount: 36, soldCount: 23, status: 'قيد التشطيب' },
];

export const SEED_UNITS: Unit[] = [
  // Building I (prj-06) — includes unt-I-303 from sitemap!
  { id: 'unt-I-101', code: 'I-101', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 1, type: 'شقة 3 غرف', areaSqm: 178, price: 1_380_000, cost: 970_000, status: 'sold', view: 'حديقة داخلية', customerId: 'cus-0221' },
  { id: 'unt-I-102', code: 'I-102', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 1, type: 'شقة 3 غرف', areaSqm: 182, price: 1_420_000, cost: 990_000, status: 'available', view: 'شارع رئيسي' },
  { id: 'unt-I-103', code: 'I-103', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 1, type: 'دوبلكس', areaSqm: 245, price: 2_150_000, cost: 1_480_000, status: 'reserved', view: 'حديقة خاصة', customerId: 'cus-0224' },
  { id: 'unt-I-104', code: 'I-104', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 1, type: 'شقة 3 غرف', areaSqm: 176, price: 1_350_000, cost: 950_000, status: 'sold', view: 'واجهة شمالية', customerId: 'cus-0220' },
  { id: 'unt-I-201', code: 'I-201', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 2, type: 'شقة 3 غرف', areaSqm: 185, price: 1_460_000, cost: 1_010_000, status: 'sold', view: 'حديقة داخلية', customerId: 'cus-0219' },
  { id: 'unt-I-202', code: 'I-202', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 2, type: 'شقة 3 غرف', areaSqm: 185, price: 1_475_000, cost: 1_015_000, status: 'available', view: 'مسبح مركزي' },
  { id: 'unt-I-203', code: 'I-203', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 2, type: 'دوبلكس', areaSqm: 250, price: 2_240_000, cost: 1_510_000, status: 'available', view: 'إطلالة مفتوحة' },
  { id: 'unt-I-204', code: 'I-204', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 2, type: 'شقة 3 غرف', areaSqm: 180, price: 1_410_000, cost: 985_000, status: 'reserved', view: 'واجهة شرقية', customerId: 'cus-0223' },
  { id: 'unt-I-301', code: 'I-301', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 3, type: 'شقة 3 غرف', areaSqm: 190, price: 1_520_000, cost: 1_040_000, status: 'sold', view: 'إطلالة بانورامية', customerId: 'cus-0218' },
  { id: 'unt-I-302', code: 'I-302', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 3, type: 'شقة 3 غرف', areaSqm: 188, price: 1_495_000, cost: 1_030_000, status: 'available', view: 'حديقة مركزية' },
  { id: 'unt-I-303', code: 'I-303', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 3, type: 'شقة 3 غرف', areaSqm: 192, price: 1_540_000, cost: 1_060_000, status: 'sold', view: 'إطلالة بوليفارد', customerId: 'cus-0225' },
  { id: 'unt-I-304', code: 'I-304', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 3, type: 'بنتهاوس', areaSqm: 310, price: 2_890_000, cost: 1_920_000, status: 'available', view: 'تراس بانورامي' },
  { id: 'unt-I-401', code: 'I-401', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 4, type: 'بنتهاوس', areaSqm: 325, price: 3_120_000, cost: 2_050_000, status: 'reserved', view: 'إطلالة كاملة', customerId: 'cus-0222' },
  { id: 'unt-I-402', code: 'I-402', projectId: 'prj-06', projectName: 'ضفاف النخيل', buildingCode: 'I', floor: 4, type: 'بنتهاوس', areaSqm: 318, price: 2_980_000, cost: 1_990_000, status: 'available', view: 'تراس جنوبي' },

  // Building A (prj-01)
  { id: 'unt-A-401', code: 'A-401', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 4, type: 'شقة 3 غرف', areaSqm: 205, price: 1_980_000, cost: 1_340_000, status: 'sold', view: 'أفق الرياض', customerId: 'cus-0217' },
  { id: 'unt-A-402', code: 'A-402', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 4, type: 'شقة 3 غرف', areaSqm: 208, price: 2_050_000, cost: 1_360_000, status: 'available', view: 'طريق أنس بن مالك' },
  { id: 'unt-A-501', code: 'A-501', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 5, type: 'دوبلكس', areaSqm: 275, price: 2_680_000, cost: 1_790_000, status: 'available', view: 'إطلالة كافد' },
  { id: 'unt-A-502', code: 'A-502', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 5, type: 'دوبلكس', areaSqm: 280, price: 2_740_000, cost: 1_810_000, status: 'sold', view: 'إطلالة كافد', customerId: 'cus-0216' },
  { id: 'unt-A-601', code: 'A-601', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 6, type: 'بنتهاوس', areaSqm: 360, price: 3_850_000, cost: 2_480_000, status: 'reserved', view: 'بانوراما 360', customerId: 'cus-0226' },
  { id: 'unt-A-602', code: 'A-602', projectId: 'prj-01', projectName: 'أبراج ضفاف الخليج', buildingCode: 'A', floor: 6, type: 'بنتهاوس', areaSqm: 355, price: 3_790_000, cost: 2_450_000, status: 'available', view: 'بانوراما شمالية' },

  // Building C (prj-02 Marina)
  { id: 'unt-C-101', code: 'C-101', projectId: 'prj-02', projectName: 'مارينا ريزيدنس', buildingCode: 'C', floor: 1, type: 'فيلا مستقلة', areaSqm: 410, price: 4_250_000, cost: 2_820_000, status: 'sold', view: 'واجهة بحرية مباشرة', customerId: 'cus-0215' },
  { id: 'unt-C-102', code: 'C-102', projectId: 'prj-02', projectName: 'مارينا ريزيدنس', buildingCode: 'C', floor: 1, type: 'فيلا مستقلة', areaSqm: 420, price: 4_400_000, cost: 2_890_000, status: 'available', view: 'واجهة بحرية مباشرة' },
  { id: 'unt-C-103', code: 'C-103', projectId: 'prj-02', projectName: 'مارينا ريزيدنس', buildingCode: 'C', floor: 1, type: 'فيلا مستقلة', areaSqm: 390, price: 3_950_000, cost: 2_610_000, status: 'available', view: 'مارينا اليخوت' },
  { id: 'unt-C-104', code: 'C-104', projectId: 'prj-02', projectName: 'مارينا ريزيدنس', buildingCode: 'C', floor: 1, type: 'فيلا مستقلة', areaSqm: 395, price: 4_050_000, cost: 2_670_000, status: 'sold', view: 'مارينا اليخوت', customerId: 'cus-0214' },

  // Building D & E (prj-03 & prj-04 & prj-05)
  { id: 'unt-D-201', code: 'D-201', projectId: 'prj-03', projectName: 'بوابة النرجس', buildingCode: 'D', floor: 2, type: 'شقة 3 غرف', areaSqm: 165, price: 1_240_000, cost: 860_000, status: 'available', view: 'حديقة النرجس' },
  { id: 'unt-D-202', code: 'D-202', projectId: 'prj-03', projectName: 'بوابة النرجس', buildingCode: 'D', floor: 2, type: 'شقة 3 غرف', areaSqm: 170, price: 1_290_000, cost: 890_000, status: 'sold', view: 'بوليفارد النرجس', customerId: 'cus-0213' },
  { id: 'unt-E-101', code: 'E-101', projectId: 'prj-04', projectName: 'واحة الياسمين', buildingCode: 'E', floor: 1, type: 'دوبلكس', areaSqm: 230, price: 1_780_000, cost: 1_210_000, status: 'available', view: 'خليج أبحر' },
  { id: 'unt-B-801', code: 'B-801', projectId: 'prj-05', projectName: 'برج الأعمال التنفيذي', buildingCode: 'B', floor: 8, type: 'مكتب تنفيذي', areaSqm: 260, price: 3_450_000, cost: 2_250_000, status: 'available', view: 'طريق الملك فهد' },
];

export const SEED_CUSTOMERS: Customer[] = [
  { id: 'cus-0225', name: 'د. عبدالمجيد الراجحي', phone: '0554821901', email: 'm.alrajhi@khaleejmail.sa', stage: 'contracted', source: 'توصية عميل', assignedRep: 'أ. عمر الحربي', projectId: 'prj-06', budget: 1_600_000, city: 'الرياض', lastContact: '2026-12-14', notes: 'متعاقد على الوحدة unt-I-303 وملتزم بالدفعات.' },
  { id: 'cus-0224', name: 'سلمان بن فهد العجلان', phone: '0503912844', email: 's.alajlan@domain.sa', stage: 'reserved', source: 'معرض ريستاتكس', assignedRep: 'أ. ريم الشهري', projectId: 'prj-06', budget: 2_200_000, city: 'الرياض', lastContact: '2026-12-13', notes: 'حجز مؤقت للوحدة unt-I-103 بانتظار توقيع العقد.' },
  { id: 'cus-0223', name: 'أ. لمى بنت ناصر السديري', phone: '0548291033', email: 'lama.s@domain.sa', stage: 'reserved', source: 'إعلانات رقمية', assignedRep: 'أ. عمر الحربي', projectId: 'prj-06', budget: 1_500_000, city: 'الرياض', lastContact: '2026-12-12' },
  { id: 'cus-0222', name: 'م. ماجد بن صالح الزهراني', phone: '0567723109', email: 'majed.z@domain.sa', stage: 'reserved', source: 'الموقع الإلكتروني', assignedRep: 'أ. فيصل المطيري', projectId: 'prj-06', budget: 3_200_000, city: 'جدة', lastContact: '2026-12-11' },
  { id: 'cus-0221', name: 'شركة آفاق للاستثمار العقاري', phone: '0114892200', email: 'invest@afaq-re.sa', stage: 'contracted', source: 'مبيعات شركات', assignedRep: 'أ. خالد الدوسري', projectId: 'prj-06', budget: 4_500_000, city: 'الرياض', lastContact: '2026-12-10' },
  { id: 'cus-0220', name: 'نواف بن تركي الخالدي', phone: '0531094482', email: 'nawaf.k@domain.sa', stage: 'contracted', source: 'زيارة مكتب المبيعات', assignedRep: 'أ. ريم الشهري', projectId: 'prj-01', budget: 2_100_000, city: 'الخبر', lastContact: '2026-12-09' },
  { id: 'cus-0219', name: 'د. هدى بنت إبراهيم المالك', phone: '0592218490', email: 'huda.m@domain.sa', stage: 'qualified', source: 'إعلانات رقمية', assignedRep: 'أ. عمر الحربي', projectId: 'prj-01', budget: 2_700_000, city: 'الرياض', lastContact: '2026-12-13' },
  { id: 'cus-0218', name: 'راكان بن سعود القحطاني', phone: '0559012388', email: 'rakan.q@domain.sa', stage: 'lead', source: 'إنستغرام', assignedRep: 'أ. فيصل المطيري', projectId: 'prj-02', budget: 4_300_000, city: 'الدمام', lastContact: '2026-12-14' },
  { id: 'cus-0217', name: 'ياسر بن عبدالله الغامدي', phone: '0506183920', email: 'yasser.g@domain.sa', stage: 'contracted', source: 'توصية عميل', assignedRep: 'أ. خالد الدوسري', projectId: 'prj-01', budget: 2_000_000, city: 'الرياض', lastContact: '2026-12-08' },
  { id: 'cus-0216', name: 'منيرة بنت عبدالعزيز التويجري', phone: '0541190822', email: 'munira.t@domain.sa', stage: 'qualified', source: 'معرض ريستاتكس', assignedRep: 'أ. ريم الشهري', projectId: 'prj-03', budget: 1_350_000, city: 'الرياض', lastContact: '2026-12-14' },
  { id: 'cus-0215', name: 'مجموعة المدار التجارية', phone: '0138829100', email: 'assets@almadar.sa', stage: 'contracted', source: 'مبيعات شركات', assignedRep: 'أ. خالد الدوسري', projectId: 'prj-02', budget: 4_500_000, city: 'الخبر', lastContact: '2026-12-07' },
  { id: 'cus-0214', name: 'وليد بن محمد الشهري', phone: '0568831294', email: 'waleed.s@domain.sa', stage: 'lead', source: 'الموقع الإلكتروني', assignedRep: 'أ. عمر الحربي', projectId: 'prj-06', budget: 1_500_000, city: 'الرياض', lastContact: '2026-12-14' },
];

export const SEED_FOLLOWUPS: Followup[] = [
  { id: 'flw-01', customerId: 'cus-0224', customerName: 'سلمان بن فهد العجلان', rep: 'أ. ريم الشهري', type: 'اجتماع مكتب', dueDate: '2026-12-14', status: 'مجدول', note: 'مراجعة مسودة العقد النهائي واستكمال الدفعة الأولى' },
  { id: 'flw-02', customerId: 'cus-0219', customerName: 'د. هدى بنت إبراهيم المالك', rep: 'أ. عمر الحربي', type: 'زيارة موقع', dueDate: '2026-12-14', status: 'مجدول', note: 'معاينة دوبلكس A-501 في أبراج ضفاف الخليج' },
  { id: 'flw-03', customerId: 'cus-0218', customerName: 'راكان بن سعود القحطاني', rep: 'أ. فيصل المطيري', type: 'اتصال هاتفي', dueDate: '2026-12-12', status: 'متأخر', note: 'تقديم عرض السداد المرن لفيلا مارينا C-102' },
  { id: 'flw-04', customerId: 'cus-0216', customerName: 'منيرة بنت عبدالعزيز التويجري', rep: 'أ. ريم الشهري', type: 'واتساب', dueDate: '2026-12-13', status: 'متأخر', note: 'إرسال المخطط الهندسي لوحدة D-201' },
  { id: 'flw-05', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', rep: 'أ. عمر الحربي', type: 'اتصال هاتفي', dueDate: '2026-12-14', status: 'مكتمل', note: 'تأكيد استلام إيصال الدفعة الربع سنوية' },
  { id: 'flw-06', customerId: 'cus-0214', customerName: 'وليد بن محمد الشهري', rep: 'أ. عمر الحربي', type: 'اتصال هاتفي', dueDate: '2026-12-15', status: 'مجدول', note: 'تأهيل الميزانية وترشيح شقق ضفاف النخيل' },
];

export const SEED_INTERACTIONS: Interaction[] = [
  { id: 'int-101', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', channel: 'مكالمة', rep: 'أ. عمر الحربي', date: '2026-12-14 10:15', summary: 'تأكيد مطابقة التحويل البنكي للقسط الرابع للوحدة I-303', outcome: 'إيجابي' },
  { id: 'int-102', customerId: 'cus-0224', customerName: 'سلمان بن فهد العجلان', channel: 'معاينة ميدانية', rep: 'أ. ريم الشهري', date: '2026-12-13 16:30', summary: 'زيارة ميدانية لمبنى النخيل I وإبداء إعجاب بالتشطيبات', outcome: 'إيجابي' },
  { id: 'int-103', customerId: 'cus-0219', customerName: 'د. هدى بنت إبراهيم المالك', channel: 'لقاء مباشر', rep: 'أ. عمر الحربي', date: '2026-12-13 11:00', summary: 'مناقشة خطة الدفع على 36 شهراً بدون فوائد', outcome: 'قيد المتابعة' },
  { id: 'int-104', customerId: 'cus-0218', customerName: 'راكان بن سعود القحطاني', channel: 'بريد إلكتروني', rep: 'أ. فيصل المطيري', date: '2026-12-12 14:45', summary: 'إرسال البروشور التفصيلي لمشروع مارينا ريزيدنس', outcome: 'قيد المتابعة' },
  { id: 'int-105', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', channel: 'لقاء مباشر', rep: 'أ. خالد الدوسري', date: '2026-12-10 13:00', summary: 'التفاوض على حزمة 3 وحدات إضافية في برج الأعمال', outcome: 'إيجابي' },
];

export const SEED_OPPORTUNITIES: Opportunity[] = [
  { id: 'opp-01', title: 'شراء دوبلكس A-501 — أبراج ضفاف الخليج', customerId: 'cus-0219', customerName: 'د. هدى بنت إبراهيم المالك', unitId: 'unt-A-501', value: 2_680_000, probability: 75, stage: 'عرض سعر', rep: 'أ. عمر الحربي', expectedClose: '2026-12-28' },
  { id: 'opp-02', title: 'فيلا بحرية C-102 — مارينا ريزيدنس', customerId: 'cus-0218', customerName: 'راكان بن سعود القحطاني', unitId: 'unt-C-102', value: 4_400_000, probability: 45, stage: 'معاينة', rep: 'أ. فيصل المطيري', expectedClose: '2027-01-15' },
  { id: 'opp-03', title: 'مكتب تنفيذي B-801 — برج الأعمال', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', unitId: 'unt-B-801', value: 3_450_000, probability: 85, stage: 'تفاوض', rep: 'أ. خالد الدوسري', expectedClose: '2026-12-22' },
  { id: 'opp-04', title: 'شقة D-201 — بوابة النرجس', customerId: 'cus-0216', customerName: 'منيرة بنت عبدالعزيز التويجري', unitId: 'unt-D-201', value: 1_240_000, probability: 60, stage: 'تأهيل', rep: 'أ. ريم الشهري', expectedClose: '2027-01-05' },
  { id: 'opp-05', title: 'شقة I-202 — ضفاف النخيل', customerId: 'cus-0214', customerName: 'وليد بن محمد الشهري', unitId: 'unt-I-202', value: 1_475_000, probability: 30, stage: 'جديد', rep: 'أ. عمر الحربي', expectedClose: '2027-01-20' },
  { id: 'opp-06', title: 'شقة I-303 — ضفاف النخيل', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', value: 1_540_000, probability: 100, stage: 'مغلق - ربح', rep: 'أ. عمر الحربي', expectedClose: '2026-12-01' },
];

export const SEED_RESERVATIONS: Reservation[] = [
  { id: 'res-0410', customerId: 'cus-0224', customerName: 'سلمان بن فهد العجلان', unitId: 'unt-I-103', projectId: 'prj-06', depositAmount: 75_000, date: '2026-12-11', expiryDate: '2026-12-21', status: 'confirmed', rep: 'أ. ريم الشهري' },
  { id: 'res-0409', customerId: 'cus-0223', customerName: 'أ. لمى بنت ناصر السديري', unitId: 'unt-I-204', projectId: 'prj-06', depositAmount: 50_000, date: '2026-12-10', expiryDate: '2026-12-20', status: 'pending', rep: 'أ. عمر الحربي' },
  { id: 'res-0408', customerId: 'cus-0222', customerName: 'م. ماجد بن صالح الزهراني', unitId: 'unt-I-401', projectId: 'prj-06', depositAmount: 100_000, date: '2026-12-08', expiryDate: '2026-12-18', status: 'confirmed', rep: 'أ. فيصل المطيري' },
  { id: 'res-0407', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', projectId: 'prj-06', depositAmount: 60_000, date: '2026-11-25', expiryDate: '2026-12-05', status: 'converted', rep: 'أ. عمر الحربي' },
];

export const SEED_CONTRACTS: Contract[] = [
  { id: 'cnt-2026-118', contractNumber: 'DK-2026-0118', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', projectId: 'prj-06', totalValue: 1_540_000, paidAmount: 620_000, signedDate: '2026-12-01', status: 'active', rep: 'أ. عمر الحربي' },
  { id: 'cnt-2026-117', contractNumber: 'DK-2026-0117', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', unitId: 'unt-I-101', projectId: 'prj-06', totalValue: 1_380_000, paidAmount: 1_380_000, signedDate: '2026-11-18', status: 'completed', rep: 'أ. خالد الدوسري' },
  { id: 'cnt-2026-116', contractNumber: 'DK-2026-0116', customerId: 'cus-0217', customerName: 'ياسر بن عبدالله الغامدي', unitId: 'unt-A-401', projectId: 'prj-01', totalValue: 1_980_000, paidAmount: 990_000, signedDate: '2026-10-22', status: 'active', rep: 'أ. خالد الدوسري' },
  { id: 'cnt-2026-115', contractNumber: 'DK-2026-0115', customerId: 'cus-0215', customerName: 'مجموعة المدار التجارية', unitId: 'unt-C-101', projectId: 'prj-02', totalValue: 4_250_000, paidAmount: 2_550_000, signedDate: '2026-09-14', status: 'active', rep: 'أ. خالد الدوسري' },
  { id: 'cnt-2026-114', contractNumber: 'DK-2026-0114', customerId: 'cus-0220', customerName: 'نواف بن تركي الخالدي', unitId: 'unt-A-502', projectId: 'prj-01', totalValue: 2_740_000, paidAmount: 1_100_000, signedDate: '2026-08-30', status: 'active', rep: 'أ. ريم الشهري' },
];

export const SEED_INSTALLMENTS: Installment[] = [
  { id: 'ins-901', contractNumber: 'DK-2026-0118', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', projectId: 'prj-06', label: 'القسط الربع سنوي #4', dueDate: '2026-12-14', amount: 115_000, paidAmount: 0, status: 'due_today', daysOverdue: 0 },
  { id: 'ins-902', contractNumber: 'DK-2026-0116', customerId: 'cus-0217', customerName: 'ياسر بن عبدالله الغامدي', unitId: 'unt-A-401', projectId: 'prj-01', label: 'دفعة استلام الهيكل #3', dueDate: '2026-12-14', amount: 185_000, paidAmount: 0, status: 'due_today', daysOverdue: 0 },
  { id: 'ins-903', contractNumber: 'DK-2026-0115', customerId: 'cus-0215', customerName: 'مجموعة المدار التجارية', unitId: 'unt-C-101', projectId: 'prj-02', label: 'القسط الخامس — مارينا', dueDate: '2026-11-10', amount: 425_000, paidAmount: 100_000, status: 'overdue', daysOverdue: 34 },
  { id: 'ins-904', contractNumber: 'DK-2026-0114', customerId: 'cus-0220', customerName: 'نواف بن تركي الخالدي', unitId: 'unt-A-502', projectId: 'prj-01', label: 'القسط الرابع — أبراج الخليج', dueDate: '2026-10-25', amount: 240_000, paidAmount: 0, status: 'overdue', daysOverdue: 50 },
  { id: 'ins-905', contractNumber: 'DK-2026-0109', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', unitId: 'unt-D-202', projectId: 'prj-03', label: 'القسط الثالث — النرجس', dueDate: '2026-11-28', amount: 160_000, paidAmount: 0, status: 'overdue', daysOverdue: 16 },
  { id: 'ins-906', contractNumber: 'DK-2026-0104', customerId: 'cus-0224', customerName: 'سلمان بن فهد العجلان', unitId: 'unt-I-103', projectId: 'prj-06', label: 'دفعة استكمال التعاقد', dueDate: '2026-11-01', amount: 195_000, paidAmount: 0, status: 'overdue', daysOverdue: 43 },
  { id: 'ins-907', contractNumber: 'DK-2026-0118', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', projectId: 'prj-06', label: 'القسط الربع سنوي #5', dueDate: '2027-03-14', amount: 115_000, paidAmount: 0, status: 'upcoming', daysOverdue: 0 },
  { id: 'ins-908', contractNumber: 'DK-2026-0117', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', unitId: 'unt-I-101', projectId: 'prj-06', label: 'الدفعة النهائية', dueDate: '2026-11-20', amount: 345_000, paidAmount: 345_000, status: 'paid', daysOverdue: 0 },
];

export const SEED_RECEIPTS: Receipt[] = [
  { id: 'pay-01598', receiptNumber: 'REC-2026-01598', customerId: 'cus-0225', customerName: 'د. عبدالمجيد الراجحي', unitId: 'unt-I-303', amount: 154_000, method: 'تحويل بنكي', bankAccount: 'مصرف الراجحي — حساب المبيعات', status: 'posted', date: '2026-12-13', collector: 'أ. نورة القحطاني', notes: 'سداد الدفعة الثالثة للوحدة unt-I-303 بمشروع ضفاف النخيل' },
  { id: 'pay-01597', receiptNumber: 'REC-2026-01597', customerId: 'cus-0221', customerName: 'شركة آفاق للاستثمار العقاري', unitId: 'unt-I-101', amount: 345_000, method: 'شيك', bankAccount: 'البنك الأهلي السعودي — الرئيسي', status: 'posted', date: '2026-12-12', collector: 'أ. نورة القحطاني', notes: 'الدفعة النهائية واستلام المفتاح' },
  { id: 'pay-01596', receiptNumber: 'REC-2026-01596', customerId: 'cus-0217', customerName: 'ياسر بن عبدالله الغامدي', unitId: 'unt-A-401', amount: 198_000, method: 'تحويل بنكي', bankAccount: 'مصرف الراجحي — حساب المبيعات', status: 'posted', date: '2026-12-10', collector: 'أ. سارة العتيبي' },
  { id: 'pay-01595', receiptNumber: 'REC-2026-01595', customerId: 'cus-0224', customerName: 'سلمان بن فهد العجلان', unitId: 'unt-I-103', amount: 75_000, method: 'مدى / بطاقة', bankAccount: 'بنك الرياض — حساب الضمان (وافي)', status: 'posted', date: '2026-12-09', collector: 'أ. نورة القحطاني', notes: 'عربون حجز مبدئي' },
  { id: 'pay-01594', receiptNumber: 'REC-2026-01594', customerId: 'cus-0215', customerName: 'مجموعة المدار التجارية', unitId: 'unt-C-101', amount: 425_000, method: 'تحويل بنكي', bankAccount: 'البنك الأهلي السعودي — الرئيسي', status: 'pending', date: '2026-12-08', collector: 'أ. سارة العتيبي' },
];

export const SEED_BANKS: BankAccount[] = [
  { id: 'bnk-01', bankName: 'مصرف الراجحي', accountName: 'مصرف الراجحي — حساب المبيعات', iban: 'SA44 8000 0219 6080 1044 2190', currency: 'SAR', balance: 28_450_000, pendingReconciliation: 62, lastSynced: '2026-12-14 09:40' },
  { id: 'bnk-02', bankName: 'البنك الأهلي السعودي', accountName: 'البنك الأهلي السعودي — الرئيسي', iban: 'SA18 1000 0041 9000 8821 0401', currency: 'SAR', balance: 19_820_500, pendingReconciliation: 48, lastSynced: '2026-12-14 09:35' },
  { id: 'bnk-03', bankName: 'بنك الرياض', accountName: 'بنك الرياض — حساب الضمان (وافي)', iban: 'SA71 2000 0002 7419 5510 9940', currency: 'SAR', balance: 14_190_000, pendingReconciliation: 21, lastSynced: '2026-12-14 08:50' },
  { id: 'bnk-04', bankName: 'مصرف الإنماء', accountName: 'مصرف الإنماء — مصروفات التشغيل', iban: 'SA03 0500 0068 2019 4412 0001', currency: 'SAR', balance: 4_680_200, pendingReconciliation: 9, lastSynced: '2026-12-14 09:10' },
];

export const SEED_BANK_TXNS: BankTransaction[] = [
  { id: 'btx-501', bankId: 'bnk-01', bankName: 'مصرف الراجحي', date: '2026-12-13', type: 'deposit', description: 'تحويل وارد — د. عبدالمجيد الراجحي (unt-I-303)', reference: 'TRX-884120', amount: 154_000, reconciled: true, matchedReceipt: 'REC-2026-01598' },
  { id: 'btx-502', bankId: 'bnk-02', bankName: 'البنك الأهلي السعودي', date: '2026-12-12', type: 'deposit', description: 'إيداع شيك مصدق — شركة آفاق للاستثمار', reference: 'CHK-209114', amount: 345_000, reconciled: true, matchedReceipt: 'REC-2026-01597' },
  { id: 'btx-503', bankId: 'bnk-01', bankName: 'مصرف الراجحي', date: '2026-12-12', type: 'deposit', description: 'حوالة سريعة — دفعة عميل غير مصنفة #409', reference: 'SARIE-99210', amount: 115_000, reconciled: false },
  { id: 'btx-504', bankId: 'bnk-04', bankName: 'مصرف الإنماء', date: '2026-12-11', type: 'withdrawal', description: 'سداد مستخلص مقاولات — شركة البنيان الحديث', reference: 'PAY-44019', amount: 680_000, reconciled: false },
  { id: 'btx-505', bankId: 'bnk-03', bankName: 'بنك الرياض', date: '2026-12-09', type: 'deposit', description: 'عربون حجز وحدة I-103 — سلمان العجلان', reference: 'MADA-77102', amount: 75_000, reconciled: true, matchedReceipt: 'REC-2026-01595' },
  { id: 'btx-506', bankId: 'bnk-02', bankName: 'البنك الأهلي السعودي', date: '2026-12-08', type: 'deposit', description: 'حوالة بنكية — مجموعة المدار التجارية', reference: 'SWIFT-31094', amount: 425_000, reconciled: false },
  { id: 'btx-507', bankId: 'bnk-04', bankName: 'مصرف الإنماء', date: '2026-12-06', type: 'withdrawal', description: 'مصروفات حملة إعلانية — الربع الرابع', reference: 'EXP-11028', amount: 94_500, reconciled: true },
];

export const SEED_ACCOUNTS: AccountNode[] = [
  { code: '1000', name: 'الأصول', category: 'الأصول', debit: 245_140_700, credit: 0, balance: 245_140_700 },
  { code: '1101', name: 'النقدية والبنوك', category: 'الأصول', parentCode: '1000', debit: 67_140_700, credit: 0, balance: 67_140_700 },
  { code: '1102', name: 'الذمم المدينة — عملاء الوحدات', category: 'الأصول', parentCode: '1000', debit: 48_600_000, credit: 0, balance: 48_600_000 },
  { code: '1201', name: 'المخزون العقاري ومشاريع تحت التنفيذ', category: 'الأصول', parentCode: '1000', debit: 112_900_000, credit: 0, balance: 112_900_000 },
  { code: '1301', name: 'الأصول الثابتة (صافي)', category: 'الأصول', parentCode: '1000', debit: 16_500_000, credit: 0, balance: 16_500_000 },

  { code: '2000', name: 'الالتزامات', category: 'الالتزامات', debit: 0, credit: 84_340_700, balance: 84_340_700 },
  { code: '2101', name: 'الذمم الدائنة — المقاولون والموردون', category: 'الالتزامات', parentCode: '2000', debit: 0, credit: 29_400_000, balance: 29_400_000 },
  { code: '2102', name: 'دفعات مقدمة من العملاء (التزامات تعاقدية)', category: 'الالتزامات', parentCode: '2000', debit: 0, credit: 46_200_000, balance: 46_200_000 },
  { code: '2103', name: 'ضريبة القيمة المضافة والتصرفات العقارية', category: 'الالتزامات', parentCode: '2000', debit: 0, credit: 8_740_700, balance: 8_740_700 },

  { code: '3000', name: 'حقوق الملكية', category: 'حقوق الملكية', debit: 0, credit: 115_000_000, balance: 115_000_000 },
  { code: '3101', name: 'رأس المال المدفوع', category: 'حقوق الملكية', parentCode: '3000', debit: 0, credit: 90_000_000, balance: 90_000_000 },
  { code: '3201', name: 'الأرباح المبقاة', category: 'حقوق الملكية', parentCode: '3000', debit: 0, credit: 25_000_000, balance: 25_000_000 },

  { code: '4000', name: 'الإيرادات', category: 'الإيرادات', debit: 0, credit: 142_800_000, balance: 142_800_000 },
  { code: '4101', name: 'إيرادات مبيعات الوحدات السكنية', category: 'الإيرادات', parentCode: '4000', debit: 0, credit: 118_500_000, balance: 118_500_000 },
  { code: '4102', name: 'إيرادات الوحدات التجارية والمكتبية', category: 'الإيرادات', parentCode: '4000', debit: 0, credit: 24_300_000, balance: 24_300_000 },

  { code: '5000', name: 'المصروفات والتكاليف', category: 'المصروفات', debit: 97_000_000, credit: 0, balance: 97_000_000 },
  { code: '5101', name: 'تكلفة الإيرادات والإنشاءات', category: 'المصروفات', parentCode: '5000', debit: 78_400_000, credit: 0, balance: 78_400_000 },
  { code: '5201', name: 'مصروفات التسويق والعمولات البيعية', category: 'المصروفات', parentCode: '5000', debit: 8_900_000, credit: 0, balance: 8_900_000 },
  { code: '5301', name: 'الرواتب والمصروفات العمومية والإدارية', category: 'المصروفات', parentCode: '5000', debit: 9_700_000, credit: 0, balance: 9_700_000 },
];

export const SEED_JOURNALS: JournalEntry[] = [
  { id: 'je-0820', reference: 'JV-2026-0820', date: '2026-12-13', description: 'تحصيل دفعة عميل د. عبدالمجيد الراجحي — إيصال REC-2026-01598', debitAccount: '1101 النقدية والبنوك', creditAccount: '1102 الذمم المدينة — عملاء الوحدات', amount: 154_000, status: 'posted', costCenter: 'ضفاف النخيل', createdBy: 'أ. سارة العتيبي' },
  { id: 'je-0819', reference: 'JV-2026-0819', date: '2026-12-12', description: 'إثبات مستخلص مقاولات رقم 14 — شركة البنيان الحديث', debitAccount: '1201 المخزون العقاري ومشاريع تحت التنفيذ', creditAccount: '2101 الذمم الدائنة — المقاولون والموردون', amount: 680_000, status: 'posted', costCenter: 'أبراج ضفاف الخليج', createdBy: 'أ. سارة العتيبي' },
  { id: 'je-0818', reference: 'JV-2026-0818', date: '2026-12-10', description: 'إثبات عمولات مبيعات شهر نوفمبر 2026', debitAccount: '5201 مصروفات التسويق والعمولات البيعية', creditAccount: '1101 النقدية والبنوك', amount: 142_500, status: 'posted', costCenter: 'قطاع المبيعات', createdBy: 'أ. سارة العتيبي' },
  { id: 'je-0817', reference: 'JV-2026-0817', date: '2026-12-09', description: 'تسوية استحقاق رواتب شهر ديسمبر 2026 (مسودة)', debitAccount: '5301 الرواتب والمصروفات العمومية والإدارية', creditAccount: '2101 الذمم الدائنة — المقاولون والموردون', amount: 485_000, status: 'draft', costCenter: 'الإدارة العامة', createdBy: 'أ. سارة العتيبي' },
];

export const SEED_VENDORS: Vendor[] = [
  { id: 'vnd-01', name: 'شركة البنيان الحديث للمقاولات', specialty: 'أعمال إنشائية وهيكلية', crNumber: '1010449281', activeContracts: 3, totalBilled: 48_200_000, balanceDue: 4_120_000, rating: 4.8 },
  { id: 'vnd-02', name: 'مجموعة المدار للتكييف والكهروميكانيك', specialty: 'أعمال MEP والتكييف', crNumber: '1010628194', activeContracts: 2, totalBilled: 19_500_000, balanceDue: 1_850_000, rating: 4.6 },
  { id: 'vnd-03', name: 'دار المعمار للاستشارات الهندسية', specialty: 'تصميم وإشراف هندسي', crNumber: '1010319044', activeContracts: 4, totalBilled: 8_400_000, balanceDue: 420_000, rating: 4.9 },
  { id: 'vnd-04', name: 'شركة النخبة للواجهات الزجاجية', specialty: 'ألمنيوم وواجهات', crNumber: '2050192841', activeContracts: 2, totalBilled: 12_900_000, balanceDue: 980_000, rating: 4.7 },
];

export const SEED_VENDOR_INVOICES: VendorInvoice[] = [
  { id: 'vinv-01', invoiceNo: 'INV-BM-8841', vendorName: 'شركة البنيان الحديث للمقاولات', projectName: 'أبراج ضفاف الخليج', issueDate: '2026-12-01', dueDate: '2026-12-31', amount: 1_450_000, status: 'مستحقة' },
  { id: 'vinv-02', invoiceNo: 'INV-MD-4120', vendorName: 'مجموعة المدار للتكييف والكهروميكانيك', projectName: 'ضفاف النخيل', issueDate: '2026-12-04', dueDate: '2027-01-03', amount: 640_000, status: 'قيد المراجعة' },
  { id: 'vinv-03', invoiceNo: 'INV-DM-2019', vendorName: 'دار المعمار للاستشارات الهندسية', projectName: 'مارينا ريزيدنس', issueDate: '2026-11-15', dueDate: '2026-12-10', amount: 310_000, status: 'مسددة' },
  { id: 'vinv-04', invoiceNo: 'INV-NK-7721', vendorName: 'شركة النخبة للواجهات الزجاجية', projectName: 'برج الأعمال التنفيذي', issueDate: '2026-11-28', dueDate: '2026-12-28', amount: 890_000, status: 'مستحقة' },
];

export const SEED_EXPENSES: ExpenseRecord[] = [
  { id: 'exp-01', date: '2026-12-12', category: 'تسويق وحملات رقمية', projectName: 'ضفاف النخيل', description: 'حملة إطلاق المرحلة الثانية — الربع الرابع', amount: 94_500, approvedBy: 'م. طارق المنصور', status: 'معتمد' },
  { id: 'exp-02', date: '2026-12-10', category: 'تراخيص ورسوم بلدية', projectName: 'بوابة النرجس', description: 'تجديد رخصة البناء والبيع على الخارطة (وافي)', amount: 42_000, approvedBy: 'الشيخ فيصل آل ثاني', status: 'معتمد' },
  { id: 'exp-03', date: '2026-12-08', category: 'صيانة وتشغيل مكاتب', projectName: 'الإدارة العامة', description: 'ضيافة وتشغيل مركز المبيعات الرئيسي بالرياض', amount: 28_400, approvedBy: 'أ. خالد الدوسري', status: 'قيد الاعتماد' },
  { id: 'exp-04', date: '2026-12-05', category: 'استشارات قانونية', projectName: 'مارينا ريزيدنس', description: 'مراجعة عقود البيع والفرز العقاري', amount: 55_000, approvedBy: 'م. طارق المنصور', status: 'معتمد' },
];

export const SEED_EMPLOYEES: Employee[] = [
  { id: 'emp-01', name: 'الشيخ فيصل آل ثاني', roleId: 'owner', department: 'مجلس الإدارة', email: 'faisal@difaf-khaleej.sa', phone: '0550001001', salary: 65_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
  { id: 'emp-02', name: 'م. طارق المنصور', roleId: 'gm', department: 'الإدارة التنفيذية', email: 'tariq@difaf-khaleej.sa', phone: '0550001002', salary: 48_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
  { id: 'emp-03', name: 'أ. خالد الدوسري', roleId: 'sales_manager', department: 'المبيعات', email: 'khalid@difaf-khaleej.sa', phone: '0550001003', salary: 28_000, commissionRate: 1.25, salesAchieved: 38_400_000, dealsClosed: 16, status: 'نشط' },
  { id: 'emp-04', name: 'أ. عمر الحربي', roleId: 'sales_rep', department: 'المبيعات', email: 'omar@difaf-khaleej.sa', phone: '0550001004', salary: 14_000, commissionRate: 1.5, salesAchieved: 26_900_000, dealsClosed: 14, status: 'نشط' },
  { id: 'emp-05', name: 'أ. ريم الشهري', roleId: 'sales_rep', department: 'المبيعات', email: 'reem@difaf-khaleej.sa', phone: '0550001005', salary: 14_000, commissionRate: 1.5, salesAchieved: 23_150_000, dealsClosed: 12, status: 'نشط' },
  { id: 'emp-06', name: 'أ. فيصل المطيري', roleId: 'sales_rep', department: 'المبيعات', email: 'f.mutairi@difaf-khaleej.sa', phone: '0550001006', salary: 13_500, commissionRate: 1.5, salesAchieved: 18_700_000, dealsClosed: 9, status: 'نشط' },
  { id: 'emp-07', name: 'أ. نورة القحطاني', roleId: 'collector', department: 'التحصيل', email: 'noura@difaf-khaleej.sa', phone: '0550001007', salary: 16_000, commissionRate: 0.4, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
  { id: 'emp-08', name: 'أ. سارة العتيبي', roleId: 'accountant', department: 'المالية والحسابات', email: 'sara@difaf-khaleej.sa', phone: '0550001008', salary: 21_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
  { id: 'emp-09', name: 'أ. عبدالإله السبيعي', roleId: 'auditor', department: 'التدقيق الداخلي', email: 'abdulelah@difaf-khaleej.sa', phone: '0550001009', salary: 24_000, commissionRate: 0, salesAchieved: 0, dealsClosed: 0, status: 'نشط' },
];

export const SEED_ACTIVITIES: ActivityLog[] = [
  { id: 'act-1006', actor: 'أ. نورة القحطاني', role: 'مسؤول تحصيل', action: 'إصدار إيصال قبض REC-2026-01598 بمبلغ 154,000 ر.س', entityRef: 'pay-01598', timestamp: '2026-12-14 09:42', category: 'تحصيل' },
  { id: 'act-1005', actor: 'أ. سارة العتيبي', role: 'محاسب', action: 'ترحيل قيد يومية JV-2026-0820 لحساب مصرف الراجحي', entityRef: 'je-0820', timestamp: '2026-12-13 17:15', category: 'محاسبة' },
  { id: 'act-1004', actor: 'أ. ريم الشهري', role: 'مندوب مبيعات', action: 'تأكيد حجز الوحدة unt-I-103 لصالح سلمان بن فهد العجلان', entityRef: 'res-0410', timestamp: '2026-12-13 14:20', category: 'مبيعات' },
  { id: 'act-1003', actor: 'أ. عمر الحربي', role: 'مندوب مبيعات', action: 'تحديث مرحلة العميل د. عبدالمجيد الراجحي إلى «متعاقد»', entityRef: 'cus-0225', timestamp: '2026-12-12 16:05', category: 'عملاء' },
  { id: 'act-1002', actor: 'أ. خالد الدوسري', role: 'مدير المبيعات', action: 'اعتماد عرض سعر لمكتب تنفيذي B-801 بقيمة 3,450,000 ر.س', entityRef: 'opp-03', timestamp: '2026-12-12 11:30', category: 'مبيعات' },
  { id: 'act-1001', actor: 'م. طارق المنصور', role: 'المدير العام', action: 'اعتماد مستخلص شركة البنيان الحديث لمشروع أبراج ضفاف الخليج', entityRef: 'vinv-01', timestamp: '2026-12-11 15:48', category: 'نظام' },
];

export const MONTHLY_SALES_SERIES = [
  { month: 'يوليو', sales: 18.4, collected: 14.2, target: 17.0 },
  { month: 'أغسطس', sales: 21.8, collected: 17.6, target: 19.5 },
  { month: 'سبتمبر', sales: 24.5, collected: 19.9, target: 22.0 },
  { month: 'أكتوبر', sales: 27.2, collected: 23.4, target: 25.0 },
  { month: 'نوفمبر', sales: 31.6, collected: 26.8, target: 28.0 },
  { month: 'ديسمبر', sales: 34.9, collected: 29.5, target: 30.0 },
];

export const SALES_FUNNEL_DATA = [
  { stage: 'عملاء محتملون', count: 412, value: 640_000_000, rate: 100 },
  { stage: 'تأهيل ومعاينة', count: 218, value: 365_000_000, rate: 53 },
  { stage: 'حجز مبدئي', count: 84, value: 158_000_000, rate: 20 },
  { stage: 'تعاقد نهائي', count: 52, value: 112_400_000, rate: 13 },
];
