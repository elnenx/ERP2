import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  AccountCategory,
  CustomerStage,
  Followup,
  Interaction,
  JournalLine,
  ProjectCostRecord,
  Receipt,
  RoleId,
} from '../types/erp';
import { ROLE_DEFINITIONS, ROLE_ORDER } from '../data/sitemap';
import {
  formatCurrency,
  validateContractInput,
  validateCustomerInput,
  validateReceiptInput,
  validateReservationInput,
} from '../utils/erpLogic';
import { PrimaryButton, SecondaryButton } from './ui/ApplePrimitives';

function ModalFrame({
  title,
  subtitle,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        } max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-2xl overflow-hidden`}
      >
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{title}</h2>
            {subtitle && <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-1.5 rounded-lg text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full h-10 px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] focus:bg-white dark:focus:bg-[#1C1C1E] text-sm text-[#1D1D1F] dark:text-[#F5F5F7] outline-none transition-colors';

const labelCls = 'block text-xs font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5';

export function ActionModals() {
  const {
    activeModal,
    setActiveModal,
    modalContext,
    todayIso,
    projects,
    customers,
    units,
    banks,
    installments,
    accounts,
    vendors,
    employees,
    businessSettings,
    addCustomer,
    recordCollection,
    addReservation,
    createContract,
    addJournalEntry,
    addFollowup,
    addInteraction,
    addAccountNode,
    addVendor,
    addVendorInvoice,
    addExpense,
    addAdvance,
    addEmployee,
    transferBetweenBanks,
  } = useErp();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Customer
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custStage, setCustStage] = useState<CustomerStage>('lead');
  const [custSource, setCustSource] = useState('إعلانات رقمية');
  const [custProject, setCustProject] = useState('prj-06');
  const [custBudget, setCustBudget] = useState('1500000');
  const [custRating, setCustRating] = useState('4');

  // Record Collection
  const [colCustomer, setColCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [colUnit, setColUnit] = useState('unt-I-303');
  const [colAmount, setColAmount] = useState('115000');
  const [colMethod, setColMethod] = useState<Receipt['method']>('تحويل بنكي');
  const [colBank, setColBank] = useState(banks[0]?.id || '');
  const [colInstallment, setColInstallment] = useState('');
  const [colNotes, setColNotes] = useState('');

  // Add Reservation (strict deposit > 0, no hidden fallback)
  const availableUnits = units.filter((u) => u.status === 'available');
  const [resCustomer, setResCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [resUnit, setResUnit] = useState(availableUnits[0]?.id || '');
  const [resDeposit, setResDeposit] = useState('50000');
  const [resMethod, setResMethod] = useState<Receipt['method']>('تحويل بنكي');
  const [resBank, setResBank] = useState(banks[0]?.id || '');

  // Create Contract
  const contractEligibleUnits = units.filter((u) => u.status === 'available' || u.status === 'reserved');
  const [ctCustomer, setCtCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [ctUnit, setCtUnit] = useState(contractEligibleUnits[0]?.id || '');
  const [ctListPrice, setCtListPrice] = useState('1540000');
  const [ctDiscount, setCtDiscount] = useState('0');
  const [ctDownPayment, setCtDownPayment] = useState('300000');
  const [ctInstallments, setCtInstallments] = useState('12');
  const [ctFrequency, setCtFrequency] = useState<'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي'>('ربع سنوي');
  const [ctFirstDue, setCtFirstDue] = useState(todayIso);
  const [ctDelivery, setCtDelivery] = useState('0');
  const [ctBank, setCtBank] = useState(banks[0]?.id || '');

  // Multi-line Journal Entry
  const postableAccounts = accounts.filter((a) => a.isPostable !== false && Boolean(a.parentCode));
  const [jeDesc, setJeDesc] = useState('');
  const [jeDate, setJeDate] = useState(todayIso);
  const [jeCenter, setJeCenter] = useState('الإدارة العامة');
  const [jeLines, setJeLines] = useState<JournalLine[]>([
    { accountCode: '110201', debit: 0, credit: 0 },
    { accountCode: '1102', debit: 0, credit: 0 },
  ]);

  // Followup
  const [fupCustomer, setFupCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [fupType, setFupType] = useState<Followup['type']>('اتصال هاتفي');
  const [fupDue, setFupDue] = useState(todayIso);
  const [fupPriority, setFupPriority] = useState<Followup['priority']>('مرتفع');
  const [fupNote, setFupNote] = useState('');

  // Interaction
  const [intCustomer, setIntCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [intChannel, setIntChannel] = useState<Interaction['channel']>('مكالمة');
  const [intOutcome, setIntOutcome] = useState<Interaction['outcome']>('إيجابي');
  const [intSummary, setIntSummary] = useState('');

  // Add Account
  const parentGroups = accounts.filter((a) => a.isPostable === false);
  const [accCode, setAccCode] = useState('');
  const [accName, setAccName] = useState('');
  const [accCategory, setAccCategory] = useState<AccountCategory>('المصروفات');
  const [accParent, setAccParent] = useState('5000');

  // Vendor
  const [vndName, setVndName] = useState('');
  const [vndSpec, setVndSpec] = useState('');
  const [vndCr, setVndCr] = useState('');
  const [vndPhone, setVndPhone] = useState('');

  // Vendor Invoice
  const [vinvVendor, setVinvVendor] = useState(vendors[0]?.id || '');
  const [vinvProject, setVinvProject] = useState(projects[0]?.id || 'prj-06');
  const [vinvCat, setVinvCat] = useState<ProjectCostRecord['category']>('أعمال إنشائية');
  const [vinvAmount, setVinvAmount] = useState('450000');
  const [vinvRet, setVinvRet] = useState('10');
  const [vinvDue, setVinvDue] = useState(todayIso);

  // Expense
  const [expCat, setExpCat] = useState('تسويق وإعلانات رقمية');
  const [expAcc, setExpAcc] = useState('5201');
  const [expCenter, setExpCenter] = useState('التسويق والمبيعات');
  const [expProject, setExpProject] = useState('المقر الرئيسي');
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expBank, setExpBank] = useState(banks[2]?.id || banks[0]?.id || '');

  // Employee Advance
  const [advEmp, setAdvEmp] = useState(employees[0]?.id || '');
  const [advAmt, setAdvAmt] = useState('10000');
  const [advMonthly, setAdvMonthly] = useState('2000');
  const [advReason, setAdvReason] = useState('');

  // Employee
  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState<RoleId>('sales_rep');
  const [empDept, setEmpDept] = useState('قطاع المبيعات');
  const [empBranch, setEmpBranch] = useState('الرياض — المقر الرئيسي');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empSalary, setEmpSalary] = useState('12000');
  const [empComm, setEmpComm] = useState('1.5');
  const [empTarget, setEmpTarget] = useState('8000000');

  // Bank Transfer
  const [trfFrom, setTrfFrom] = useState(banks[0]?.id || '');
  const [trfTo, setTrfTo] = useState(banks[1]?.id || '');
  const [trfAmt, setTrfAmt] = useState('');
  const [trfRef, setTrfRef] = useState('');

  useEffect(() => {
    setError(null);
    setJeDate(todayIso);
    setCtFirstDue(todayIso);
    setFupDue(todayIso);
    if (modalContext?.unitId) {
      setResUnit(modalContext.unitId);
      setColUnit(modalContext.unitId);
      setCtUnit(modalContext.unitId);
      const u = units.find((x) => x.id === modalContext.unitId);
      if (u) {
        setCtListPrice(String(u.price));
        setCtDownPayment(String(Math.round(u.price * 0.2)));
      }
    } else if (availableUnits[0]) {
      setResUnit(availableUnits[0].id);
      setCtUnit(availableUnits[0].id);
      setCtListPrice(String(availableUnits[0].price));
      setCtDownPayment(String(Math.round(availableUnits[0].price * 0.2)));
    }
    if (modalContext?.customerId) {
      setResCustomer(modalContext.customerId);
      setColCustomer(modalContext.customerId);
      setCtCustomer(modalContext.customerId);
      setFupCustomer(modalContext.customerId);
      setIntCustomer(modalContext.customerId);
    }
  }, [activeModal, modalContext]);

  if (!activeModal) return null;

  const close = () => {
    setError(null);
    setActiveModal(null);
  };

  const leadSources = businessSettings.editableLists?.leadSources || [
    'إعلانات رقمية',
    'زيارة المعرض',
    'توصية عملاء',
    'منصة عقار',
    'الموقع الإلكتروني',
  ];

  // 1. Add Customer
  if (activeModal === 'add_customer') {
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const budgetNum = Number(custBudget);
      const errMsg = validateCustomerInput({ name: custName, phone: custPhone, budget: budgetNum });
      if (errMsg) {
        setError(errMsg);
        return;
      }
      setSubmitting(true);
      try {
        const res = await addCustomer({
          name: custName,
          phone: custPhone,
          email: custEmail,
          stage: custStage,
          source: custSource,
          projectId: custProject,
          budget: budgetNum,
          interestRating: Number(custRating) || 4,
        });
        if (res) {
          setCustName('');
          setCustPhone('');
          setCustEmail('');
          close();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="إضافة عميل جديد" subtitle="يُنشئ ملفاً موحداً برقم cus-XXXX ويُربط بسجل المتابعات والكانبان" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cust-name" className={labelCls}>اسم العميل *</label>
              <input id="cust-name" required value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="مثال: عبدالعزيز السديري" className={inputCls} />
            </div>
            <div>
              <label htmlFor="cust-phone" className={labelCls}>رقم الجوال *</label>
              <input id="cust-phone" required value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="055XXXXXXX" className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cust-email" className={labelCls}>البريد الإلكتروني</label>
              <input id="cust-email" type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="name@domain.sa" className={inputCls} />
            </div>
            <div>
              <label htmlFor="cust-budget" className={labelCls}>الميزانية التقديرية (ر.س)</label>
              <input id="cust-budget" type="number" min="0" value={custBudget} onChange={(e) => setCustBudget(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="cust-project" className={labelCls}>المشروع</label>
              <select id="cust-project" value={custProject} onChange={(e) => setCustProject(e.target.value)} className={inputCls}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cust-stage" className={labelCls}>المرحلة</label>
              <select id="cust-stage" value={custStage} onChange={(e) => setCustStage(e.target.value as CustomerStage)} className={inputCls}>
                <option value="lead">محتمل</option>
                <option value="qualified">مؤهل</option>
                <option value="reserved">محجوز</option>
                <option value="contracted">متعاقد</option>
              </select>
            </div>
            <div>
              <label htmlFor="cust-source" className={labelCls}>المصدر</label>
              <select id="cust-source" value={custSource} onChange={(e) => setCustSource(e.target.value)} className={inputCls}>
                {leadSources.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cust-rating" className={labelCls}>الاهتمام</label>
              <select id="cust-rating" value={custRating} onChange={(e) => setCustRating(e.target.value)} className={inputCls}>
                <option value="5">5 نجوم (ساخن)</option>
                <option value="4">4 نجوم</option>
                <option value="3">3 نجوم</option>
                <option value="2">نجمتان</option>
              </select>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? 'جاري الحفظ…' : 'حفظ العميل'}</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 2. Record Collection
  if (activeModal === 'record_collection') {
    const unpaidInstallments = installments.filter((i) => i.status !== 'paid' && i.status !== 'cancelled');
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Number(colAmount);
      const errMsg = validateReceiptInput({ customerId: colCustomer, amount: amt, bankAccount: colBank });
      if (errMsg) {
        setError(errMsg);
        return;
      }
      setSubmitting(true);
      try {
        const res = await recordCollection({
          customerId: colCustomer,
          unitId: colUnit,
          amount: amt,
          method: colMethod,
          bankAccount: colBank,
          installmentId: colInstallment || undefined,
          notes: colNotes,
        });
        if (res) {
          setColNotes('');
          close();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="تسجيل تحصيل وإصدار إيصال قبض" subtitle="يرحّل القيد المزدوج (من حـ/ البنك إلى حـ/ ذمم العملاء 1102) ويحدّث الأقساط فوراً" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">{error}</div>}
          <div>
            <label htmlFor="col-ins" className={labelCls}>ربط بقسط مستحق (اختياري)</label>
            <select
              id="col-ins"
              value={colInstallment}
              onChange={(e) => {
                const val = e.target.value;
                setColInstallment(val);
                const found = unpaidInstallments.find((i) => i.id === val);
                if (found) {
                  setColCustomer(found.customerId);
                  setColUnit(found.unitId);
                  setColAmount(String(Math.max(0, found.amount - found.paidAmount)));
                }
              }}
              className={inputCls}
            >
              <option value="">توزيع تلقائي على أقدم قسط غير مسدد للعميل</option>
              {unpaidInstallments.slice(0, 60).map((ins) => (
                <option key={ins.id} value={ins.id}>
                  {ins.customerName} — {ins.label} (متبقي {formatCurrency(ins.amount - ins.paidAmount)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="col-cust" className={labelCls}>العميل *</label>
              <select id="col-cust" value={colCustomer} onChange={(e) => setColCustomer(e.target.value)} className={inputCls}>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="col-unit" className={labelCls}>الوحدة</label>
              <select id="col-unit" value={colUnit} onChange={(e) => setColUnit(e.target.value)} className={inputCls}>
                {units.map((u) => <option key={u.id} value={u.id}>{u.code} — {u.projectName}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="col-amt" className={labelCls}>المبلغ المحصّل (ر.س) *</label>
              <input id="col-amt" required type="number" min="1" value={colAmount} onChange={(e) => setColAmount(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="col-method" className={labelCls}>طريقة الدفع</label>
              <select id="col-method" value={colMethod} onChange={(e) => setColMethod(e.target.value as Receipt['method'])} className={inputCls}>
                <option value="تحويل بنكي">تحويل بنكي</option>
                <option value="InstaPay">InstaPay</option>
                <option value="شيك">شيك</option>
                <option value="مدى / بطاقة">مدى / بطاقة</option>
                <option value="نقدي">نقدي</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="col-bank" className={labelCls}>الحساب البنكي المودَع به *</label>
            <select id="col-bank" value={colBank} onChange={(e) => setColBank(e.target.value)} className={inputCls}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName} — {b.accountName}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="col-notes" className={labelCls}>ملاحظات السند</label>
            <input id="col-notes" value={colNotes} onChange={(e) => setColNotes(e.target.value)} placeholder="مرجع الحوالة أو البيان" className={inputCls} />
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? 'جاري الترحيل…' : 'حفظ وإصدار الإيصال'}</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 3. Add Reservation (strict deposit required > 0, no hidden 50,000 fallback)
  if (activeModal === 'add_reservation') {
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const dep = Number(resDeposit);
      const selectedUnit = units.find((u) => u.id === resUnit);
      const errMsg = validateReservationInput({
        customerId: resCustomer,
        unitId: resUnit,
        depositAmount: dep,
        unitStatus: selectedUnit?.status,
      });
      if (errMsg) {
        setError(errMsg);
        return;
      }
      setSubmitting(true);
      try {
        const res = await addReservation({
          customerId: resCustomer,
          unitId: resUnit,
          depositAmount: dep,
          paymentMethod: resMethod,
          bankAccountId: resBank,
        });
        if (res) close();
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="إضافة حجز وحدة عقارية" subtitle="يرحّل العربون لحساب 2112 ويحوّل الوحدة إلى «محجوزة»" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">{error}</div>}
          <div>
            <label htmlFor="res-cust" className={labelCls}>العميل *</label>
            <select id="res-cust" value={resCustomer} onChange={(e) => setResCustomer(e.target.value)} className={inputCls}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="res-unit" className={labelCls}>الوحدة المتاحة *</label>
            <select id="res-unit" value={resUnit} onChange={(e) => setResUnit(e.target.value)} className={inputCls}>
              {availableUnits.length === 0 ? (
                <option value="">لا توجد وحدات متاحة حالياً</option>
              ) : (
                availableUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.projectName} ({u.type} · {formatCurrency(u.price)})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-dep" className={labelCls}>مبلغ العربون (ر.س) *</label>
              <input id="res-dep" required type="number" min="1" value={resDeposit} onChange={(e) => setResDeposit(e.target.value)} placeholder="أدخل قيمة العربون" className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="res-method" className={labelCls}>طريقة السداد</label>
              <select id="res-method" value={resMethod} onChange={(e) => setResMethod(e.target.value as Receipt['method'])} className={inputCls}>
                <option value="تحويل بنكي">تحويل بنكي</option>
                <option value="مدى / بطاقة">مدى / بطاقة</option>
                <option value="شيك">شيك</option>
                <option value="نقدي">نقدي</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="res-bank" className={labelCls}>الحساب البنكي لاستلام العربون</label>
            <select id="res-bank" value={resBank} onChange={(e) => setResBank(e.target.value)} className={inputCls}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName} — {b.accountName}</option>)}
            </select>
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting || availableUnits.length === 0}>
              {submitting ? 'جاري الحجز…' : 'تأكيد الحجز وترحيل العربون'}
            </PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 4. Create Contract (NEW full atomic flow)
  if (activeModal === 'add_contract') {
    const listNum = Number(ctListPrice) || 0;
    const discNum = Number(ctDiscount) || 0;
    const netValue = Math.max(0, listNum - discNum);
    const downNum = Number(ctDownPayment) || 0;
    const delivNum = Number(ctDelivery) || 0;
    const countNum = Math.max(1, parseInt(ctInstallments, 10) || 1);
    const financed = Math.max(0, netValue - downNum - delivNum);
    const perInst = Math.round(financed / countNum);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const errMsg = validateContractInput({
        customerId: ctCustomer,
        unitId: ctUnit,
        listPrice: listNum,
        discount: discNum,
        downPayment: downNum,
        installmentsCount: countNum,
      });
      if (errMsg) {
        setError(errMsg);
        return;
      }
      const created = createContract({
        customerId: ctCustomer,
        unitId: ctUnit,
        reservationId: modalContext?.reservationId,
        listPrice: listNum,
        discount: discNum,
        downPayment: downNum,
        installmentsCount: countNum,
        frequency: ctFrequency,
        firstDueDate: ctFirstDue || todayIso,
        deliveryPayment: delivNum,
        bankAccountId: ctBank,
      });
      if (created) close();
    };

    return (
      <ModalFrame
        title="إنشاء عقد بيع عقاري جديد"
        subtitle="يُولّد جدول الأقساط ويرحّل قيود الإيراد والتكلفة والعمولة ومقدم العقد ذرياً"
        onClose={close}
        wide
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ct-cust" className={labelCls}>العميل *</label>
              <select id="ct-cust" value={ctCustomer} onChange={(e) => setCtCustomer(e.target.value)} className={inputCls}>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ct-unit" className={labelCls}>الوحدة العقارية *</label>
              <select
                id="ct-unit"
                value={ctUnit}
                onChange={(e) => {
                  const id = e.target.value;
                  setCtUnit(id);
                  const u = units.find((x) => x.id === id);
                  if (u) {
                    setCtListPrice(String(u.price));
                    setCtDownPayment(String(Math.round(u.price * 0.2)));
                  }
                }}
                className={inputCls}
              >
                {contractEligibleUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.projectName} ({formatCurrency(u.price)})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ct-price" className={labelCls}>سعر القائمة (ر.س) *</label>
              <input id="ct-price" type="number" min="1" value={ctListPrice} onChange={(e) => setCtListPrice(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="ct-disc" className={labelCls}>الخصم (ر.س)</label>
              <input id="ct-disc" type="number" min="0" value={ctDiscount} onChange={(e) => setCtDiscount(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="ct-down" className={labelCls}>مقدم التعاقد (ر.س)</label>
              <input id="ct-down" type="number" min="0" value={ctDownPayment} onChange={(e) => setCtDownPayment(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="ct-count" className={labelCls}>عدد الأقساط</label>
              <input id="ct-count" type="number" min="1" max="120" value={ctInstallments} onChange={(e) => setCtInstallments(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="ct-freq" className={labelCls}>الدورية</label>
              <select id="ct-freq" value={ctFrequency} onChange={(e) => setCtFrequency(e.target.value as typeof ctFrequency)} className={inputCls}>
                <option value="شهري">شهري</option>
                <option value="ربع سنوي">ربع سنوي</option>
                <option value="نصف سنوي">نصف سنوي</option>
                <option value="سنوي">سنوي</option>
              </select>
            </div>
            <div>
              <label htmlFor="ct-first" className={labelCls}>تاريخ التوقيع/البدء</label>
              <input id="ct-first" type="date" value={ctFirstDue} onChange={(e) => setCtFirstDue(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label htmlFor="ct-del" className={labelCls}>دفعة استلام (اختياري)</label>
              <input id="ct-del" type="number" min="0" value={ctDelivery} onChange={(e) => setCtDelivery(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div>
            <label htmlFor="ct-bank" className={labelCls}>الحساب البنكي لإيداع المقدم</label>
            <select id="ct-bank" value={ctBank} onChange={(e) => setCtBank(e.target.value)} className={inputCls}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName} — {b.accountName}</option>)}
            </select>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[#6E6E73] dark:text-[#98989D]">صافي قيمة العقد</div>
              <div className="font-mono-num font-semibold text-sm mt-0.5">{formatCurrency(netValue)}</div>
            </div>
            <div>
              <div className="text-[#6E6E73] dark:text-[#98989D]">المبلغ المقسّط</div>
              <div className="font-mono-num font-semibold text-sm mt-0.5">{formatCurrency(financed)}</div>
            </div>
            <div>
              <div className="text-[#6E6E73] dark:text-[#98989D]">قيمة القسط التقديرية</div>
              <div className="font-mono-num font-semibold text-sm text-[#0071E3] mt-0.5">{formatCurrency(perInst)}</div>
            </div>
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">إصدار العقد وتوليد الجدول</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 5. Multi-Line Double-Entry Journal Modal
  if (activeModal === 'add_journal') {
    const totalDebit = jeLines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const totalCredit = jeLines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
    const diff = Math.round((totalDebit - totalCredit) * 100) / 100;
    const isBalanced = totalDebit > 0 && Math.abs(diff) < 0.01;

    const handleJeSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (jeDesc.trim().length < 3) {
        setError('يرجى كتابة بيان واضح للقيد المحاسبي.');
        return;
      }
      if (!isBalanced) {
        setError('يجب أن يتساوى إجمالي المدين مع إجمالي الدائن وأن يكون أكبر من صفر.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await addJournalEntry({
          description: jeDesc,
          date: jeDate,
          costCenter: jeCenter,
          lines: jeLines.map((l) => ({ ...l, costCenter: jeCenter })),
        });
        if (res) {
          setJeDesc('');
          setJeLines([
            { accountCode: '110201', debit: 0, credit: 0 },
            { accountCode: '1102', debit: 0, credit: 0 },
          ]);
          close();
        }
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="إنشاء قيد يومية مزدوج متعدد السطور" subtitle="يُفحص التوازن وفتح الفترة المحاسبية قبل الترحيل للأستاذ العام" onClose={close} wide>
        <form onSubmit={handleJeSubmit} className="space-y-4">
          {error && <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="je-desc" className={labelCls}>بيان القيد *</label>
              <input id="je-desc" required value={jeDesc} onChange={(e) => setJeDesc(e.target.value)} placeholder="مثال: إثبات مصروف استشارات هندسية" className={inputCls} />
            </div>
            <div>
              <label htmlFor="je-date" className={labelCls}>تاريخ القيد *</label>
              <input id="je-date" type="date" value={jeDate} onChange={(e) => setJeDate(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div>
            <label htmlFor="je-center" className={labelCls}>مركز التكلفة</label>
            <select id="je-center" value={jeCenter} onChange={(e) => setJeCenter(e.target.value)} className={inputCls}>
              <option value="الإدارة العامة">الإدارة العامة</option>
              <option value="التسويق والمبيعات">التسويق والمبيعات</option>
              <option value="الموارد البشرية">الموارد البشرية</option>
              {projects.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">سطور القيد المحاسبي</span>
              <button
                type="button"
                onClick={() => setJeLines((prev) => [...prev, { accountCode: postableAccounts[0]?.code || '5390', debit: 0, credit: 0 }])}
                className="text-xs font-medium text-[#0071E3] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة سطر
              </button>
            </div>
            {jeLines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={line.accountCode}
                  onChange={(e) =>
                    setJeLines((prev) => prev.map((l, i) => (i === idx ? { ...l, accountCode: e.target.value } : l)))
                  }
                  className={`${inputCls} col-span-6 text-xs`}
                >
                  {postableAccounts.map((a) => (
                    <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="مدين"
                  value={line.debit || ''}
                  onChange={(e) => {
                    const v = Number(e.target.value) || 0;
                    setJeLines((prev) => prev.map((l, i) => (i === idx ? { ...l, debit: v, credit: v > 0 ? 0 : l.credit } : l)));
                  }}
                  className={`${inputCls} col-span-2.5 font-mono-num text-xs`}
                />
                <input
                  type="number"
                  min="0"
                  placeholder="دائن"
                  value={line.credit || ''}
                  onChange={(e) => {
                    const v = Number(e.target.value) || 0;
                    setJeLines((prev) => prev.map((l, i) => (i === idx ? { ...l, credit: v, debit: v > 0 ? 0 : l.debit } : l)));
                  }}
                  className={`${inputCls} col-span-2.5 font-mono-num text-xs`}
                />
                <button
                  type="button"
                  disabled={jeLines.length <= 2}
                  onClick={() => setJeLines((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="حذف السطر"
                  className="col-span-1 p-2 text-[#86868B] hover:text-[#DC2626] disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <span>إجمالي المدين: <strong className="font-mono-num">{formatCurrency(totalDebit)}</strong></span>
              <span>إجمالي الدائن: <strong className="font-mono-num">{formatCurrency(totalCredit)}</strong></span>
            </div>
            <span className={`font-semibold ${isBalanced ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
              {isBalanced ? 'متوازن' : `فرق: ${formatCurrency(Math.abs(diff))}`}
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting || !isBalanced}>{submitting ? 'جاري الترحيل…' : 'ترحيل القيد'}</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 6. Add Followup
  if (activeModal === 'add_followup') {
    return (
      <ModalFrame title="جدولة متابعة عميل جديدة" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!fupNote.trim()) { setError('يرجى كتابة تفاصيل المتابعة'); return; }
            addFollowup({ customerId: fupCustomer, type: fupType, dueDate: fupDue, priority: fupPriority, note: fupNote });
            setFupNote('');
            close();
          }}
          className="space-y-4"
        >
          {error && <div className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs">{error}</div>}
          <div>
            <label className={labelCls}>العميل *</label>
            <select value={fupCustomer} onChange={(e) => setFupCustomer(e.target.value)} className={inputCls}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>نوع المتابعة</label>
              <select value={fupType} onChange={(e) => setFupType(e.target.value as Followup['type'])} className={inputCls}>
                <option value="اتصال هاتفي">اتصال هاتفي</option>
                <option value="واتساب">واتساب</option>
                <option value="زيارة موقع">زيارة موقع</option>
                <option value="اجتماع مكتب">اجتماع مكتب</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>تاريخ الاستحقاق</label>
              <input type="date" value={fupDue} onChange={(e) => setFupDue(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>الأولوية</label>
              <select value={fupPriority} onChange={(e) => setFupPriority(e.target.value as Followup['priority'])} className={inputCls}>
                <option value="عاجل">عاجل</option>
                <option value="مرتفع">مرتفع</option>
                <option value="عادي">عادي</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>ملاحظات المتابعة *</label>
            <input required value={fupNote} onChange={(e) => setFupNote(e.target.value)} placeholder="مثال: التأكد من جاهزية الدفعة الأولى" className={inputCls} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">حفظ المتابعة</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 7. Add Interaction
  if (activeModal === 'add_interaction') {
    return (
      <ModalFrame title="تسجيل تفاعل مع عميل" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!intSummary.trim()) { setError('يرجى إدخال ملخص التفاعل'); return; }
            addInteraction({ customerId: intCustomer, channel: intChannel, outcome: intOutcome, summary: intSummary });
            setIntSummary('');
            close();
          }}
          className="space-y-4"
        >
          {error && <div className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs">{error}</div>}
          <div>
            <label className={labelCls}>العميل *</label>
            <select value={intCustomer} onChange={(e) => setIntCustomer(e.target.value)} className={inputCls}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>قناة التواصل</label>
              <select value={intChannel} onChange={(e) => setIntChannel(e.target.value as Interaction['channel'])} className={inputCls}>
                <option value="مكالمة">مكالمة</option>
                <option value="معاينة ميدانية">معاينة ميدانية</option>
                <option value="واتساب">واتساب</option>
                <option value="لقاء مباشر">لقاء مباشر</option>
                <option value="بريد إلكتروني">بريد إلكتروني</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>نتيجة التفاعل</label>
              <select value={intOutcome} onChange={(e) => setIntOutcome(e.target.value as Interaction['outcome'])} className={inputCls}>
                <option value="إيجابي">إيجابي</option>
                <option value="قيد المتابعة">قيد المتابعة</option>
                <option value="مؤجل">مؤجل</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>ملخص التفاعل *</label>
            <input required value={intSummary} onChange={(e) => setIntSummary(e.target.value)} placeholder="ما الذي تم الاتفاق عليه؟" className={inputCls} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">حفظ التفاعل</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 8. Add Account to Chart of Accounts
  if (activeModal === 'add_account') {
    return (
      <ModalFrame title="إضافة حساب جديد لدليل الحسابات" subtitle="يمنع تكرار الأكواد ويُفعّل الترحيل المباشر عليه فوراً" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const ok = addAccountNode({ code: accCode, name: accName, category: accCategory, parentCode: accParent });
            if (ok) {
              setAccCode('');
              setAccName('');
              close();
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>كود الحساب (4-6 أرقام) *</label>
              <input required value={accCode} onChange={(e) => setAccCode(e.target.value)} placeholder="مثال: 5308" className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>التصنيف الرئيسي</label>
              <select value={accCategory} onChange={(e) => setAccCategory(e.target.value as AccountCategory)} className={inputCls}>
                <option value="الأصول">الأصول</option>
                <option value="الالتزامات">الالتزامات</option>
                <option value="حقوق الملكية">حقوق الملكية</option>
                <option value="الإيرادات">الإيرادات</option>
                <option value="المصروفات">المصروفات</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>اسم الحساب *</label>
            <input required value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="مثال: مصروفات التأمين الطبي للموظفين" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>الحساب الرئيسي الأب</label>
            <select value={accParent} onChange={(e) => setAccParent(e.target.value)} className={inputCls}>
              {parentGroups.map((g) => <option key={g.code} value={g.code}>{g.code} — {g.name}</option>)}
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">إضافة الحساب</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 9. Add Vendor
  if (activeModal === 'add_vendor') {
    return (
      <ModalFrame title="إضافة مورد أو مقاول جديد" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!vndName.trim()) return;
            addVendor({ name: vndName, specialty: vndSpec || 'مقاولات عامة', crNumber: vndCr || '1010000000', phone: vndPhone });
            setVndName(''); setVndSpec(''); setVndCr(''); setVndPhone('');
            close();
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>اسم الشركة / المقاول *</label>
            <input required value={vndName} onChange={(e) => setVndName(e.target.value)} placeholder="مثال: شركة الإعمار المتقدم" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>التخصص *</label>
              <input required value={vndSpec} onChange={(e) => setVndSpec(e.target.value)} placeholder="تشطيبات / MEP / خرسانة" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>السجل التجاري *</label>
              <input required value={vndCr} onChange={(e) => setVndCr(e.target.value)} placeholder="1010XXXXXX" className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div>
            <label className={labelCls}>رقم التواصل</label>
            <input value={vndPhone} onChange={(e) => setVndPhone(e.target.value)} placeholder="011XXXXXXX" className={`${inputCls} font-mono-num`} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">حفظ المورد</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 10. Add Vendor Invoice / Contractor Progress Claim
  if (activeModal === 'add_vendor_invoice') {
    return (
      <ModalFrame title="تسجيل فاتورة مورد / مستخلص مقاول" subtitle="يرحّل تلقائياً إلى تكلفة المشروع (1201) مع ضريبة المدخلات ومحجوز الضمان (2104)" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addVendorInvoice({
              vendorId: vinvVendor,
              projectId: vinvProject,
              costCategory: vinvCat,
              amount: Number(vinvAmount) || 0,
              retentionPct: Number(vinvRet) || 0,
              dueDate: vinvDue,
            });
            close();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>المورد / المقاول *</label>
              <select value={vinvVendor} onChange={(e) => setVinvVendor(e.target.value)} className={inputCls}>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>المشروع *</label>
              <select value={vinvProject} onChange={(e) => setVinvProject(e.target.value)} className={inputCls}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>بند التكلفة</label>
              <select value={vinvCat} onChange={(e) => setVinvCat(e.target.value as ProjectCostRecord['category'])} className={inputCls}>
                <option value="أعمال إنشائية">أعمال إنشائية</option>
                <option value="تشطيبات">تشطيبات</option>
                <option value="استشارات هندسية">استشارات هندسية</option>
                <option value="بنية تحتية">بنية تحتية</option>
                <option value="أراضي وتصاريح">أراضي وتصاريح</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>قيمة الأعمال (ر.س) *</label>
              <input required type="number" min="1" value={vinvAmount} onChange={(e) => setVinvAmount(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>محجوز الضمان (%)</label>
              <input type="number" min="0" max="20" value={vinvRet} onChange={(e) => setVinvRet(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div>
            <label className={labelCls}>تاريخ الاستحقاق</label>
            <input type="date" value={vinvDue} onChange={(e) => setVinvDue(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">اعتماد وترحيل المستخلص</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 11. Add Expense
  if (activeModal === 'add_expense') {
    const expenseAccounts = postableAccounts.filter((a) => a.code.startsWith('52') || a.code.startsWith('53'));
    return (
      <ModalFrame title="تسجيل مصروف تشغيلي أو تسويقي" subtitle="يرحّل القيد مباشرة (من حـ/ المصروف إلى حـ/ البنك) ويحدّث قائمة الدخل والـ CAC" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!expDesc.trim() || Number(expAmt) <= 0) return;
            addExpense({
              category: expCat,
              accountCode: expAcc,
              costCenter: expCenter,
              projectName: expProject,
              description: expDesc,
              amount: Number(expAmt),
              bankAccountId: expBank,
            });
            setExpDesc(''); setExpAmt('');
            close();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الحساب المحاسبي للمصروف *</label>
              <select
                value={expAcc}
                onChange={(e) => {
                  setExpAcc(e.target.value);
                  const found = expenseAccounts.find((a) => a.code === e.target.value);
                  if (found) setExpCat(found.name);
                }}
                className={inputCls}
              >
                {expenseAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>المبلغ (ر.س) *</label>
              <input required type="number" min="1" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>مركز التكلفة</label>
              <select value={expCenter} onChange={(e) => setExpCenter(e.target.value)} className={inputCls}>
                <option value="التسويق والمبيعات">التسويق والمبيعات</option>
                <option value="الإدارة العامة">الإدارة العامة</option>
                <option value="تقنية المعلومات">تقنية المعلومات</option>
                {projects.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>الحساب البنكي للدفع</label>
              <select value={expBank} onChange={(e) => setExpBank(e.target.value)} className={inputCls}>
                {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>البيان *</label>
            <input required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="مثال: حملة تسويق رقمية لمشروع ضفاف النخيل" className={inputCls} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">حفظ وترحيل المصروف</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 12. Add Employee Advance
  if (activeModal === 'add_advance') {
    return (
      <ModalFrame title="صرف سلفة موظف جديدة" subtitle="يرحّل إلى حـ/ 1103 سلف الموظفين ويُستقطع تلقائياً في مسيرات الرواتب" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addAdvance({
              employeeId: advEmp,
              totalAmount: Number(advAmt) || 0,
              monthlyDeduction: Number(advMonthly) || 1000,
              reason: advReason,
            });
            setAdvReason('');
            close();
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelCls}>الموظف *</label>
            <select value={advEmp} onChange={(e) => setAdvEmp(e.target.value)} className={inputCls}>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name} — {em.department}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>إجمالي السلفة (ر.س) *</label>
              <input required type="number" min="500" value={advAmt} onChange={(e) => setAdvAmt(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>الاستقطاع الشهري (ر.س) *</label>
              <input required type="number" min="500" value={advMonthly} onChange={(e) => setAdvMonthly(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div>
            <label className={labelCls}>سبب السلفة</label>
            <input value={advReason} onChange={(e) => setAdvReason(e.target.value)} placeholder="سلفة سكن / ظروف شخصية" className={inputCls} />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">صرف السلفة وترحيل القيد</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 13. Add Employee
  if (activeModal === 'add_employee') {
    const branches = businessSettings.editableLists?.branches || ['الرياض — المقر الرئيسي', 'جدة — أبحر', 'الخبر — الكورنيش'];
    return (
      <ModalFrame title="إضافة موظف جديد" onClose={close}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!empName.trim()) return;
            addEmployee({
              name: empName,
              roleId: empRole,
              department: empDept,
              branch: empBranch,
              email: empEmail || 'staff@vortx-re.sa',
              phone: empPhone || '0500000000',
              salary: Number(empSalary) || 10000,
              commissionRate: Number(empComm) || 0,
              targetSales: Number(empTarget) || undefined,
            });
            setEmpName(''); setEmpEmail(''); setEmpPhone('');
            close();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الاسم الكامل *</label>
              <input required value={empName} onChange={(e) => setEmpName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>الدور الوظيفي</label>
              <select value={empRole} onChange={(e) => setEmpRole(e.target.value as RoleId)} className={inputCls}>
                {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_DEFINITIONS[r].name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>القسم</label>
              <input value={empDept} onChange={(e) => setEmpDept(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>الفرع</label>
              <select value={empBranch} onChange={(e) => setEmpBranch(e.target.value)} className={inputCls}>
                {branches.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>الراتب الأساسي (ر.س)</label>
              <input type="number" min="0" value={empSalary} onChange={(e) => setEmpSalary(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>العمولة (%)</label>
              <input type="number" step="0.25" min="0" value={empComm} onChange={(e) => setEmpComm(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
            <div>
              <label className={labelCls}>الهدف البيعي (ر.س)</label>
              <input type="number" min="0" value={empTarget} onChange={(e) => setEmpTarget(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>البريد الإلكتروني</label>
              <input type="email" value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>الجوال</label>
              <input value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className={`${inputCls} font-mono-num`} />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit">حفظ الموظف</PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // 14. Internal Bank Transfer
  return (
    <ModalFrame title="تحويل بنكي داخلي بين الحسابات" subtitle="يُسجّل حركتي سحب وإيداع ويرحّل القيد المحاسبي دون التأثير على التدفق النقدي التشغيلي" onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const ok = transferBetweenBanks({ fromBankId: trfFrom, toBankId: trfTo, amount: Number(trfAmt) || 0, reference: trfRef });
          if (ok) {
            setTrfAmt(''); setTrfRef('');
            close();
          }
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>من الحساب البنكي *</label>
            <select value={trfFrom} onChange={(e) => setTrfFrom(e.target.value)} className={inputCls}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName} ({formatCurrency(b.balance)})</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>إلى الحساب البنكي *</label>
            <select value={trfTo} onChange={(e) => setTrfTo(e.target.value)} className={inputCls}>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.bankName}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>مبلغ التحويل (ر.س) *</label>
            <input required type="number" min="1" value={trfAmt} onChange={(e) => setTrfAmt(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label className={labelCls}>المرجع (اختياري)</label>
            <input value={trfRef} onChange={(e) => setTrfRef(e.target.value)} placeholder="TRF-2026-..." className={inputCls} />
          </div>
        </div>
        <div className="pt-2 flex justify-end gap-2">
          <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
          <PrimaryButton type="submit">تنفيذ التحويل الداخلي</PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}
