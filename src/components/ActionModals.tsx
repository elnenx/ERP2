import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { CustomerStage, Receipt } from '../types/erp';
import { formatCurrency, validateCustomerInput, validateReceiptInput } from '../utils/erpLogic';
import { PrimaryButton, SecondaryButton } from './ui/ApplePrimitives';

function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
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
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.12] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4">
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
        <div className="p-6">{children}</div>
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
    projects,
    customers,
    units,
    banks,
    installments,
    accounts,
    addCustomer,
    recordCollection,
    addReservation,
    addJournalEntry,
  } = useErp();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Customer form state
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custStage, setCustStage] = useState<CustomerStage>('lead');
  const [custSource, setCustSource] = useState('إعلانات رقمية');
  const [custProject, setCustProject] = useState('prj-06');
  const [custBudget, setCustBudget] = useState('1500000');

  // Record Collection form state
  const [colCustomer, setColCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [colUnit, setColUnit] = useState('unt-I-303');
  const [colAmount, setColAmount] = useState('115000');
  const [colMethod, setColMethod] = useState<Receipt['method']>('تحويل بنكي');
  const [colBank, setColBank] = useState(banks[0]?.accountName || '');
  const [colInstallment, setColInstallment] = useState('');
  const [colNotes, setColNotes] = useState('');

  // Add Reservation form state
  const availableUnits = units.filter((u) => u.status === 'available');
  const [resCustomer, setResCustomer] = useState(customers[0]?.id || 'cus-0225');
  const [resUnit, setResUnit] = useState(availableUnits[0]?.id || 'unt-I-102');
  const [resDeposit, setResDeposit] = useState('50000');

  // Journal Entry form state
  const leafAccounts = accounts.filter((a) => a.parentCode);
  const [jeDesc, setJeDesc] = useState('');
  const [jeDebit, setJeDebit] = useState(leafAccounts[0] ? `${leafAccounts[0].code} ${leafAccounts[0].name}` : '');
  const [jeCredit, setJeCredit] = useState(leafAccounts[1] ? `${leafAccounts[1].code} ${leafAccounts[1].name}` : '');
  const [jeAmount, setJeAmount] = useState('');
  const [jeCenter, setJeCenter] = useState('أبراج ضفاف الخليج');

  useEffect(() => {
    setError(null);
    if (modalContext?.unitId) {
      setResUnit(modalContext.unitId);
      setColUnit(modalContext.unitId);
    } else if (availableUnits[0]) {
      setResUnit(availableUnits[0].id);
    }
    if (modalContext?.customerId) {
      setResCustomer(modalContext.customerId);
      setColCustomer(modalContext.customerId);
    }
  }, [activeModal, modalContext]);

  if (!activeModal) return null;

  const close = () => {
    setError(null);
    setActiveModal(null);
  };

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
        await addCustomer({
          name: custName,
          phone: custPhone,
          email: custEmail,
          stage: custStage,
          source: custSource,
          projectId: custProject,
          budget: budgetNum,
        });
        setCustName('');
        setCustPhone('');
        setCustEmail('');
        close();
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="إضافة عميل جديد" subtitle="يُنشئ ملفاً موحداً برقم cus-XXXX ويُربط بسجل المتابعات" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] dark:text-[#FF453A] text-xs font-medium">
              {error}
            </div>
          )}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cust-project" className={labelCls}>المشروع المستهدف</label>
              <select id="cust-project" value={custProject} onChange={(e) => setCustProject(e.target.value)} className={inputCls}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cust-stage" className={labelCls}>المرحلة</label>
              <select id="cust-stage" value={custStage} onChange={(e) => setCustStage(e.target.value as CustomerStage)} className={inputCls}>
                <option value="lead">محتمل</option>
                <option value="qualified">مؤهل</option>
                <option value="reserved">حاجز</option>
                <option value="contracted">متعاقد</option>
              </select>
            </div>
            <div>
              <label htmlFor="cust-source" className={labelCls}>المصدر</label>
              <select id="cust-source" value={custSource} onChange={(e) => setCustSource(e.target.value)} className={inputCls}>
                <option value="إعلانات رقمية">إعلانات رقمية</option>
                <option value="معرض ريستاتكس">معرض ريستاتكس</option>
                <option value="توصية عميل">توصية عميل</option>
                <option value="الموقع الإلكتروني">الموقع الإلكتروني</option>
                <option value="زيارة مكتب المبيعات">زيارة مكتب المبيعات</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'جاري الحفظ…' : 'حفظ العميل'}
            </PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === 'record_collection') {
    const unpaidInstallments = installments.filter((i) => i.status !== 'paid');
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
        await recordCollection({
          customerId: colCustomer,
          unitId: colUnit,
          amount: amt,
          method: colMethod,
          bankAccount: colBank,
          installmentId: colInstallment || undefined,
          notes: colNotes,
        });
        setColNotes('');
        close();
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="تسجيل تحصيل وإصدار إيصال قبض" subtitle="يُصدر سند قبض برقم REC-2026-XXXXX ويُحدّث رصيد البنك والأقساط" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] dark:text-[#FF453A] text-xs font-medium">
              {error}
            </div>
          )}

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
                  setColAmount(String(found.amount - found.paidAmount));
                }
              }}
              className={inputCls}
            >
              <option value="">دفعة عامة / بدون ربط قسط محدد</option>
              {unpaidInstallments.map((ins) => (
                <option key={ins.id} value={ins.id}>
                  {ins.customerName} — {ins.label} ({formatCurrency(ins.amount - ins.paidAmount)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="col-cust" className={labelCls}>العميل *</label>
              <select id="col-cust" value={colCustomer} onChange={(e) => setColCustomer(e.target.value)} className={inputCls}>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="col-unit" className={labelCls}>الوحدة</label>
              <select id="col-unit" value={colUnit} onChange={(e) => setColUnit(e.target.value)} className={inputCls}>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.code} — {u.projectName}</option>
                ))}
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
                <option value="شيك">شيك</option>
                <option value="مدى / بطاقة">مدى / بطاقة</option>
                <option value="نقدي">نقدي</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="col-bank" className={labelCls}>الحساب البنكي المودَع به *</label>
            <select id="col-bank" value={colBank} onChange={(e) => setColBank(e.target.value)} className={inputCls}>
              {banks.map((b) => (
                <option key={b.id} value={b.accountName}>{b.accountName}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="col-notes" className={labelCls}>ملاحظات السند</label>
            <input id="col-notes" value={colNotes} onChange={(e) => setColNotes(e.target.value)} placeholder="مرجع الحوالة أو البيان" className={inputCls} />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'جاري الترحيل…' : 'اعتماد وإصدار الإيصال'}
            </PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === 'add_reservation') {
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!resCustomer || !resUnit) {
        setError('يرجى اختيار العميل والوحدة المتاحة.');
        return;
      }
      setSubmitting(true);
      try {
        await addReservation({
          customerId: resCustomer,
          unitId: resUnit,
          depositAmount: Number(resDeposit) || 50_000,
        });
        close();
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <ModalFrame title="إضافة حجز وحدة عقارية" subtitle="يُحوّل حالة الوحدة تلقائياً إلى «محجوزة» في مخطط الوحدات" onClose={close}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="res-cust" className={labelCls}>العميل *</label>
            <select id="res-cust" value={resCustomer} onChange={(e) => setResCustomer(e.target.value)} className={inputCls}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
              ))}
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
          <div>
            <label htmlFor="res-dep" className={labelCls}>مبلغ العربون (ر.س) *</label>
            <input id="res-dep" required type="number" min="1000" value={resDeposit} onChange={(e) => setResDeposit(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting || availableUnits.length === 0}>
              {submitting ? 'جاري الحجز…' : 'تأكيد الحجز'}
            </PrimaryButton>
          </div>
        </form>
      </ModalFrame>
    );
  }

  // Add Journal Entry modal
  const handleJeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(jeAmount);
    if (jeDesc.trim().length < 3) {
      setError('يرجى كتابة بيان واضح للقيد المحاسبي.');
      return;
    }
    if (jeDebit === jeCredit) {
      setError('يجب أن يختلف الحساب المدين عن الحساب الدائن.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    setSubmitting(true);
    try {
      await addJournalEntry({
        description: jeDesc,
        debitAccount: jeDebit,
        creditAccount: jeCredit,
        amount: amt,
        costCenter: jeCenter,
      });
      setJeDesc('');
      setJeAmount('');
      close();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalFrame title="إنشاء قيد يومية مزدوج" subtitle="قيد متوازن تلقائياً (المدين = الدائن) يُرحّل إلى الأستاذ العام" onClose={close}>
      <form onSubmit={handleJeSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-xl bg-[#DC2626]/10 text-[#DC2626] text-xs font-medium">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="je-desc" className={labelCls}>بيان القيد *</label>
          <input id="je-desc" required value={jeDesc} onChange={(e) => setJeDesc(e.target.value)} placeholder="مثال: إثبات سداد دفعة استشاري هندسي" className={inputCls} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="je-debit" className={labelCls}>الحساب المدين (من حـ/)</label>
            <select id="je-debit" value={jeDebit} onChange={(e) => setJeDebit(e.target.value)} className={inputCls}>
              {leafAccounts.map((a) => (
                <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} — {a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="je-credit" className={labelCls}>الحساب الدائن (إلى حـ/)</label>
            <select id="je-credit" value={jeCredit} onChange={(e) => setJeCredit(e.target.value)} className={inputCls}>
              {leafAccounts.map((a) => (
                <option key={a.code} value={`${a.code} ${a.name}`}>{a.code} — {a.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="je-amt" className={labelCls}>المبلغ المتوازن (ر.س) *</label>
            <input id="je-amt" required type="number" min="1" value={jeAmount} onChange={(e) => setJeAmount(e.target.value)} className={`${inputCls} font-mono-num`} />
          </div>
          <div>
            <label htmlFor="je-center" className={labelCls}>مركز التكلفة</label>
            <select id="je-center" value={jeCenter} onChange={(e) => setJeCenter(e.target.value)} className={inputCls}>
              <option value="الإدارة العامة">الإدارة العامة</option>
              {projects.map((p) => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="pt-2 flex items-center justify-end gap-2">
          <SecondaryButton onClick={close}>إلغاء</SecondaryButton>
          <PrimaryButton type="submit" disabled={submitting}>
            {submitting ? 'جاري الترحيل…' : 'ترحيل القيد'}
          </PrimaryButton>
        </div>
      </form>
    </ModalFrame>
  );
}
