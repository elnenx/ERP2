import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from '../lib/firebase';
import { BRANDING, getTodayIso, migrateLegacyStorageKey } from '../config/branding';
import {
  SEED_ACTIVITY_LOGS,
  SEED_ADVANCES,
  SEED_BANK_TXNS,
  SEED_BANKS,
  SEED_BUDGETS,
  SEED_BUILDINGS,
  SEED_BUSINESS_SETTINGS,
  SEED_COMMISSIONS,
  SEED_CONTRACTS,
  SEED_CUSTOMERS,
  SEED_EMPLOYEES,
  SEED_EXPENSES,
  SEED_FIXED_ASSETS,
  SEED_FOLLOWUPS,
  SEED_INSTALLMENTS,
  SEED_INTERACTIONS,
  SEED_JOURNALS,
  SEED_OPPORTUNITIES,
  SEED_PAYROLL_RUNS,
  SEED_PERIODS,
  SEED_PROJECT_COSTS,
  SEED_PROJECTS,
  SEED_RECEIPTS,
  SEED_RESERVATIONS,
  SEED_TAX_CODES,
  SEED_UNITS,
  SEED_VENDOR_INVOICES,
  SEED_VENDORS,
} from '../data/seedData';
import { ROLE_DEFINITIONS } from '../data/sitemap';
import {
  AccountCategory,
  AccountNode,
  AccountingPeriod,
  ActivityLog,
  BankAccount,
  BankTransaction,
  BudgetAllocation,
  Building,
  CommissionRecord,
  Contract,
  CostAllocationBasis,
  Customer,
  CustomerStage,
  Employee,
  EmployeeAdvance,
  ErpBusinessSettings,
  ExpenseRecord,
  FixedAsset,
  Followup,
  Installment,
  Interaction,
  JournalEntry,
  JournalLine,
  Opportunity,
  PayrollRun,
  Project,
  ProjectCostRecord,
  Receipt,
  Reservation,
  RoleId,
  TaxCodeItem,
  Unit,
  Vendor,
  VendorInvoice,
} from '../types/erp';
import {
  AccountTemplate,
  buildReversalLines,
  CHART_OF_ACCOUNTS_TEMPLATE,
  computeAccountBalancesFromJournals,
  normalizeAccountCode,
  postJournal,
} from '../utils/accountingEngine';
import {
  addDaysIso,
  buildInstallmentSchedule,
  canCloseAccountingPeriod,
  canRoleAccessPath,
  generateContractNumber,
  generateCustomerId,
  generateJournalId,
  generateReceiptIds,
  generateReservationId,
  hasPermission,
  resolveRouteFromLocation,
  shouldUseHashRouting,
  validateContractInput,
  validateReservationInput,
} from '../utils/erpLogic';
import {
  selectBankCalculatedBalances,
  selectComputedInstallments,
  selectDynamicBadges,
} from '../utils/selectors';

export type ActiveModalType =
  | null
  | 'add_customer'
  | 'record_collection'
  | 'add_reservation'
  | 'add_contract'
  | 'add_journal'
  | 'add_followup'
  | 'add_interaction'
  | 'add_account'
  | 'add_vendor'
  | 'add_vendor_invoice'
  | 'add_expense'
  | 'add_advance'
  | 'add_employee'
  | 'bank_transfer';

interface ErpContextValue {
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;

  todayIso: string;

  role: RoleId;
  setRole: (role: RoleId) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  user: User | null;
  authReady: boolean;
  cloudSynced: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  activeModal: ActiveModalType;
  setActiveModal: (modal: ActiveModalType) => void;
  modalContext: { unitId?: string; customerId?: string; reservationId?: string } | null;
  openModalWithContext: (
    modal: ActiveModalType,
    ctx?: { unitId?: string; customerId?: string; reservationId?: string }
  ) => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Data collections (accounts, installments, banks derived cleanly)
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
  bankTransactions: BankTransaction[];
  accounts: AccountNode[];
  accountCatalog: AccountTemplate[];
  journals: JournalEntry[];
  accountingPeriods: AccountingPeriod[];
  commissions: CommissionRecord[];
  businessSettings: ErpBusinessSettings;
  projectAllocationBasis: Record<string, CostAllocationBasis>;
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
  activities: ActivityLog[];

  badges: {
    followups: number;
    dueToday: number;
    overdue: number;
    reconciliation: number;
  };

  // CRM & Sales mutations
  addCustomer: (input: {
    name: string;
    phone: string;
    email?: string;
    stage: CustomerStage;
    source: string;
    projectId: string;
    budget: number;
    city?: string;
    interestRating?: number;
  }) => Promise<Customer | null>;
  updateCustomerStage: (customerId: string, nextStage: CustomerStage) => void;
  deleteCustomer: (customerId: string) => void;
  addFollowup: (input: {
    customerId: string;
    type: Followup['type'];
    dueDate: string;
    priority: Followup['priority'];
    note: string;
  }) => void;
  completeFollowup: (followupId: string) => void;
  addInteraction: (input: {
    customerId: string;
    channel: Interaction['channel'];
    summary: string;
    outcome: Interaction['outcome'];
  }) => void;
  advanceOpportunityStage: (oppId: string, nextStage: Opportunity['stage']) => void;

  addReservation: (input: {
    customerId: string;
    unitId: string;
    depositAmount: number;
    paymentMethod?: Reservation['paymentMethod'];
    bankAccountId?: string;
  }) => Promise<Reservation | null>;
  approveReservation: (reservationId: string) => void;
  extendReservation: (reservationId: string, extraDays?: number) => void;
  cancelReservation: (reservationId: string, reason?: string) => void;

  createContract: (input: {
    customerId: string;
    unitId: string;
    reservationId?: string;
    listPrice: number;
    discount: number;
    downPayment: number;
    installmentsCount: number;
    frequency: 'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي';
    firstDueDate: string;
    deliveryPayment?: number;
    bankAccountId?: string;
  }) => Contract | null;
  convertReservationToContract: (reservationId: string, discount?: number) => void;
  cancelContract: (contractId: string, reason?: string) => void;
  toggleBlockUnit: (unitId: string, reason?: string) => void;

  // Collections & Banks
  recordCollection: (input: {
    customerId: string;
    unitId: string;
    amount: number;
    method: Receipt['method'];
    bankAccount: string;
    installmentId?: string;
    notes?: string;
  }) => Promise<Receipt | null>;
  approveReceipt: (receiptId: string) => void;
  bounceOrCancelReceipt: (receiptId: string, mode: 'bounced' | 'reversed', reason?: string) => void;
  reconcileBankTransaction: (txnId: string, matchedReceipt?: string) => void;
  routeBankTxnToSuspense: (txnId: string) => void;
  transferBetweenBanks: (input: {
    fromBankId: string;
    toBankId: string;
    amount: number;
    reference?: string;
  }) => boolean;

  // Accounting
  addJournalEntry: (input: {
    description: string;
    debitAccount?: string;
    creditAccount?: string;
    amount?: number;
    lines?: JournalLine[];
    costCenter: string;
    date?: string;
  }) => Promise<JournalEntry | null>;
  approveJournalEntry: (journalId: string) => void;
  reverseJournalEntry: (journalId: string) => void;
  addAccountNode: (input: {
    code: string;
    name: string;
    category: AccountCategory;
    parentCode: string;
  }) => boolean;
  closeAccountingPeriod: (periodId: string) => void;
  reopenAccountingPeriod: (periodId: string) => void;
  setProjectAllocationBasis: (projectId: string, basis: CostAllocationBasis) => void;

  // Operations & HR
  approveCommission: (commissionId: string) => void;
  payCommission: (commissionId: string) => void;
  addVendor: (input: { name: string; specialty: string; crNumber: string; phone?: string }) => void;
  addVendorInvoice: (input: {
    vendorId: string;
    projectId: string;
    costCategory: ProjectCostRecord['category'];
    amount: number;
    retentionPct: number;
    dueDate: string;
  }) => void;
  payVendorInvoice: (invoiceId: string, bankAccountId?: string) => void;
  addExpense: (input: {
    category: string;
    accountCode: string;
    costCenter: string;
    projectName: string;
    description: string;
    amount: number;
    bankAccountId: string;
  }) => void;
  createPayrollRun: (month: string, label: string) => void;
  advancePayrollRun: (runId: string) => void;
  addAdvance: (input: { employeeId: string; totalAmount: number; monthlyDeduction: number; reason: string }) => void;
  runMonthlyDepreciation: () => void;
  updateTaxCode: (taxId: string, patch: Partial<TaxCodeItem>) => void;
  addEmployee: (input: {
    name: string;
    roleId: RoleId;
    department: string;
    branch: string;
    email: string;
    phone: string;
    salary: number;
    commissionRate: number;
    targetSales?: number;
  }) => void;

  // Settings & Backup
  updateBusinessSettings: (patch: Partial<ErpBusinessSettings>) => void;
  exportJsonBackup: () => void;
  importJsonBackup: (jsonText: string) => boolean;
  resetDemoData: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

const STORAGE_KEY_PREFIX = BRANDING.storagePrefix;
const SCHEMA_VERSION_KEY = 'schema_version';
const CURRENT_SCHEMA_VERSION = 'v2_vortx_ledger';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const version = window.localStorage.getItem(STORAGE_KEY_PREFIX + SCHEMA_VERSION_KEY);
    if (version !== CURRENT_SCHEMA_VERSION && key !== 'role' && key !== 'theme') {
      return fallback;
    }
    const raw = migrateLegacyStorageKey(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(STORAGE_KEY_PREFIX + SCHEMA_VERSION_KEY, CURRENT_SCHEMA_VERSION);
    window.localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [urlState, setUrlState] = useState(() =>
    resolveRouteFromLocation({
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
      hostname: window.location.hostname,
      protocol: window.location.protocol,
    })
  );

  const [role, setRoleState] = useState<RoleId>(() => loadLocal<RoleId>('role', 'owner'));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadLocal<'light' | 'dark'>('theme', 'light'));

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [modalContext, setModalContext] = useState<{
    unitId?: string;
    customerId?: string;
    reservationId?: string;
  } | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [businessSettings, setBusinessSettings] = useState<ErpBusinessSettings>(() =>
    loadLocal('businessSettings', SEED_BUSINESS_SETTINGS)
  );
  const todayIso = useMemo(() => getTodayIso(businessSettings), [businessSettings]);

  const [projectsRaw] = useState<Project[]>(SEED_PROJECTS);
  const [buildingsRaw] = useState<Building[]>(SEED_BUILDINGS);
  const [units, setUnits] = useState<Unit[]>(() => loadLocal('units', SEED_UNITS));
  const [customers, setCustomers] = useState<Customer[]>(() => loadLocal('customers', SEED_CUSTOMERS));
  const [followups, setFollowups] = useState<Followup[]>(() => loadLocal('followups', SEED_FOLLOWUPS));
  const [interactions, setInteractions] = useState<Interaction[]>(() => loadLocal('interactions', SEED_INTERACTIONS));
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() =>
    loadLocal('opportunities', SEED_OPPORTUNITIES)
  );
  const [reservations, setReservations] = useState<Reservation[]>(() => loadLocal('reservations', SEED_RESERVATIONS));
  const [contracts, setContracts] = useState<Contract[]>(() => loadLocal('contracts', SEED_CONTRACTS));
  const [rawInstallments, setInstallments] = useState<Installment[]>(() =>
    loadLocal('installments', SEED_INSTALLMENTS)
  );
  const [receipts, setReceipts] = useState<Receipt[]>(() => loadLocal('receipts', SEED_RECEIPTS));
  const [rawBanks, setBanks] = useState<BankAccount[]>(() => loadLocal('banks', SEED_BANKS));
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>(() =>
    loadLocal('bankTxns', SEED_BANK_TXNS)
  );
  const [accountCatalog, setAccountCatalog] = useState<AccountTemplate[]>(() =>
    loadLocal('accountCatalog', CHART_OF_ACCOUNTS_TEMPLATE)
  );
  const [journals, setJournals] = useState<JournalEntry[]>(() => loadLocal('journals', SEED_JOURNALS));
  const [accountingPeriods, setAccountingPeriods] = useState<AccountingPeriod[]>(() =>
    loadLocal('accountingPeriods', SEED_PERIODS)
  );
  const [commissions, setCommissions] = useState<CommissionRecord[]>(() =>
    loadLocal('commissions', SEED_COMMISSIONS)
  );
  const [projectAllocationBasis, setProjectAllocationBasisState] = useState<Record<string, CostAllocationBasis>>(() =>
    loadLocal('allocationBasis', {})
  );
  const [vendors, setVendors] = useState<Vendor[]>(() => loadLocal('vendors', SEED_VENDORS));
  const [vendorInvoices, setVendorInvoices] = useState<VendorInvoice[]>(() =>
    loadLocal('vendorInvoices', SEED_VENDOR_INVOICES)
  );
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => loadLocal('expenses', SEED_EXPENSES));
  const [employees, setEmployees] = useState<Employee[]>(() => loadLocal('employees', SEED_EMPLOYEES));
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>(() => loadLocal('payrollRuns', SEED_PAYROLL_RUNS));
  const [advances, setAdvances] = useState<EmployeeAdvance[]>(() => loadLocal('advances', SEED_ADVANCES));
  const [fixedAssets, setFixedAssets] = useState<FixedAsset[]>(() => loadLocal('fixedAssets', SEED_FIXED_ASSETS));
  const [taxCodes, setTaxCodes] = useState<TaxCodeItem[]>(() => loadLocal('taxCodes', SEED_TAX_CODES));
  const [projectCosts, setProjectCosts] = useState<ProjectCostRecord[]>(() =>
    loadLocal('projectCosts', SEED_PROJECT_COSTS)
  );
  const [budgets] = useState<BudgetAllocation[]>(SEED_BUDGETS);
  const [activities, setActivities] = useState<ActivityLog[]>(() => loadLocal('activities', SEED_ACTIVITY_LOGS));

  // Derived Single-Source-of-Truth collections
  const accounts = useMemo(
    () => computeAccountBalancesFromJournals(accountCatalog, journals),
    [accountCatalog, journals]
  );

  const installments = useMemo(
    () => selectComputedInstallments(rawInstallments, todayIso, businessSettings.graceDays || 0),
    [rawInstallments, todayIso, businessSettings.graceDays]
  );

  const banks = useMemo(
    () => selectBankCalculatedBalances(rawBanks, bankTransactions),
    [rawBanks, bankTransactions]
  );

  // Live project & building counts derived directly from units + installments
  const projects = useMemo(
    () =>
      projectsRaw.map((p) => {
        const pUnits = units.filter((u) => u.projectId === p.id);
        const collected = installments
          .filter((i) => i.projectId === p.id && i.status !== 'cancelled')
          .reduce((s, i) => s + i.paidAmount, 0);
        const capCosts = projectCosts
          .filter((pc) => pc.projectId === p.id)
          .reduce((s, pc) => s + pc.amount, 0);
        return {
          ...p,
          totalUnits: pUnits.length || p.totalUnits,
          soldUnits: pUnits.filter((u) => u.status === 'sold').length,
          reservedUnits: pUnits.filter((u) => u.status === 'reserved').length,
          availableUnits: pUnits.filter((u) => u.status === 'available').length,
          projectedRevenue: pUnits.reduce((s, u) => s + u.price, 0),
          collectedRevenue: collected,
          spentCost: Math.max(p.spentCost, capCosts),
        };
      }),
    [installments, projectCosts, projectsRaw, units]
  );

  const buildings = useMemo(
    () =>
      buildingsRaw.map((b) => {
        const bUnits = units.filter((u) => u.projectId === b.projectId && u.buildingCode === b.code);
        return {
          ...b,
          unitsCount: bUnits.length || b.unitsCount,
          soldCount: bUnits.filter((u) => u.status === 'sold').length,
        };
      }),
    [buildingsRaw, units]
  );

  // Live period entry counts
  const livePeriods = useMemo(
    () =>
      accountingPeriods.map((p) => ({
        ...p,
        entriesCount: journals.filter((j) => j.date.startsWith(p.id) && j.sourceType !== 'opening').length,
      })),
    [accountingPeriods, journals]
  );

  // 100% live badges — zero hardcoded baselines
  const badges = useMemo(
    () => selectDynamicBadges(followups, installments, bankTransactions),
    [followups, installments, bankTransactions]
  );

  // Auto-expire active reservations past expiryDate
  useEffect(() => {
    const expiredIds = reservations
      .filter(
        (r) =>
          (r.status === 'active' || r.status === 'confirmed' || r.status === 'pending') &&
          r.expiryDate < todayIso
      )
      .map((r) => r.id);

    if (expiredIds.length === 0) return;
    const expiredSet = new Set(expiredIds);
    const releasedUnitIds = new Set(
      reservations.filter((r) => expiredSet.has(r.id)).map((r) => r.unitId)
    );

    setReservations((prev) => {
      const next = prev.map((r) => (expiredSet.has(r.id) ? { ...r, status: 'expired' as const } : r));
      saveLocal('reservations', next);
      return next;
    });
    setUnits((prev) => {
      const next = prev.map((u) =>
        releasedUnitIds.has(u.id) && u.status === 'reserved'
          ? {
              ...u,
              status: 'available' as const,
              customerId: undefined,
              statusHistory: [
                ...(u.statusHistory || []),
                {
                  date: todayIso,
                  fromStatus: 'reserved' as const,
                  toStatus: 'available' as const,
                  reason: 'تحرير تلقائي لانتهاء صلاحية الحجز',
                },
              ],
            }
          : u
      );
      saveLocal('units', next);
      return next;
    });
  }, [reservations, todayIso]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Apply dark mode & custom brand accent CSS var cleanly
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (businessSettings.brandAccent) {
      root.style.setProperty('--apple-accent', businessSettings.brandAccent);
    }
    saveLocal('theme', theme);
  }, [theme, businessSettings.brandAccent]);

  // Browser history & hash routing sync
  useEffect(() => {
    const syncFromLocation = () => {
      setUrlState(
        resolveRouteFromLocation({
          pathname: window.location.pathname,
          search: window.location.search,
          hash: window.location.hash,
          hostname: window.location.hostname,
          protocol: window.location.protocol,
        })
      );
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  // Cmd/Ctrl + K Spotlight
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Firebase auth listener (gracefully stays offline unless user signs in)
  useEffect(() => {
    if (!auth || !db) {
      setAuthReady(true);
      return;
    }
    const firestore = db;
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const online = await testConnection();
          if (!online) {
            setCloudSynced(false);
            return;
          }
          const [custSnap, recSnap] = await Promise.all([
            getDocs(query(collection(firestore, 'customers'), where('ownerId', '==', firebaseUser.uid), limit(50))),
            getDocs(query(collection(firestore, 'receipts'), where('ownerId', '==', firebaseUser.uid), limit(50))),
          ]);

          if (!custSnap.empty) {
            const cloudCustomers = custSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id),
                name: String(data.name),
                phone: String(data.phone),
                email: String(data.email || ''),
                stage: data.stage as CustomerStage,
                source: String(data.source),
                assignedRep: String(data.assignedRep),
                projectId: String(data.projectId || 'prj-06'),
                budget: Number(data.budget || 0),
                city: 'الرياض',
                lastContact: todayIso,
              } satisfies Customer;
            });
            setCustomers((prev) => {
              const map = new Map(prev.map((c) => [c.id, c]));
              cloudCustomers.forEach((c) => map.set(c.id, c));
              return Array.from(map.values());
            });
          }

          if (!recSnap.empty) {
            const cloudReceipts = recSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id),
                receiptNumber: String(data.receiptNumber),
                customerId: String(data.customerId),
                customerName: String(data.customerName),
                unitId: String(data.unitId),
                amount: Number(data.amount),
                method: data.method as Receipt['method'],
                bankAccount: String(data.bankAccount),
                status: data.status as Receipt['status'],
                date: String(data.date),
                collector: firebaseUser.displayName || 'المستخدم السحابي',
              } satisfies Receipt;
            });
            setReceipts((prev) => {
              const map = new Map(prev.map((r) => [r.id, r]));
              cloudReceipts.forEach((r) => map.set(r.id, r));
              return Array.from(map.values());
            });
          }

          setCloudSynced(true);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'customers');
        }
      } else {
        setCloudSynced(false);
      }
    });
    return () => unsub();
  }, [todayIso]);

  const navigate = useCallback((to: string) => {
    const [rawPath, rawSearch] = to.split('?');
    const cleanPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const fullUrl = rawSearch ? `${cleanPath}?${rawSearch}` : cleanPath;
    if (
      shouldUseHashRouting(
        window.location.hostname,
        window.location.protocol,
        window.location.hash,
        window.location.pathname
      )
    ) {
      const targetHash = `#${fullUrl}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    } else if (window.location.pathname + window.location.search !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setUrlState({ pathname: cleanPath, search: rawSearch ? `?${rawSearch}` : '' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const setRole = useCallback(
    (nextRole: RoleId) => {
      setRoleState(nextRole);
      saveLocal('role', nextRole);
      if (!canRoleAccessPath(nextRole, urlState.pathname)) {
        navigate('/');
      }
      showToast(`تم التبديل إلى دور: ${ROLE_DEFINITIONS[nextRole].name}`);
    },
    [navigate, showToast, urlState.pathname]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const openModalWithContext = useCallback(
    (modal: ActiveModalType, ctx?: { unitId?: string; customerId?: string; reservationId?: string }) => {
      setModalContext(ctx || null);
      setActiveModal(modal);
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const result = await signInWithGoogle();
    const u = result.user;
    if (u && u.emailVerified && db) {
      try {
        await setDoc(
          doc(db, 'users', u.uid),
          {
            uid: u.uid,
            displayName: (u.displayName || BRANDING.tradeName).slice(0, 120),
            preferredRole: role,
            theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      } catch {
        // profile already exists
      }
      showToast('تم ربط الحساب السحابي بنجاح');
    }
  }, [role, showToast, theme]);

  const logout = useCallback(async () => {
    await signOutUser();
    setCloudSynced(false);
    showToast('تم تسجيل الخروج من الحساب السحابي');
  }, [showToast]);

  const appendActivity = useCallback(
    async (
      action: string,
      entityRef: string,
      category: ActivityLog['category'],
      operationType: ActivityLog['operationType'] = 'إضافة'
    ) => {
      const roleDef = ROLE_DEFINITIONS[role];
      const actId = `act-${String(Date.now()).slice(-6)}`;
      const entry: ActivityLog = {
        id: actId,
        actor: user?.displayName || roleDef.userName,
        role: roleDef.name,
        action,
        entityRef,
        timestamp: `${todayIso} ${new Date().toTimeString().slice(0, 5)}`,
        category,
        ipAddress: '10.24.18.100',
        operationType,
      };
      setActivities((prev) => {
        const next = [entry, ...prev];
        saveLocal('activities', next);
        return next;
      });
      if (user && user.emailVerified && db) {
        try {
          await setDoc(doc(db, 'activityLogs', actId), {
            id: actId,
            ownerId: user.uid,
            actor: entry.actor.slice(0, 80),
            role: entry.role.slice(0, 40),
            action: entry.action.slice(0, 160),
            entityRef: entry.entityRef.slice(0, 60),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `activityLogs/${actId}`);
        }
      }
    },
    [role, todayIso, user]
  );

  // Unified Posting Engine Wrapper
  const postJournalInternal = useCallback(
    (
      params: Omit<Parameters<typeof postJournal>[0], 'id' | 'reference' | 'createdBy'> & {
        reference?: string;
        createdBy?: string;
      }
    ): { ok: true; entry: JournalEntry } | { ok: false; error: string } => {
      const jeId = generateJournalId(journals.map((j) => j.id));
      const numPart = jeId.replace('je-', '');
      const year = params.date.slice(0, 4) || todayIso.slice(0, 4);
      const reference = params.reference || `JV-${year}-${numPart}`;
      const roleDef = ROLE_DEFINITIONS[role];
      const res = postJournal(
        {
          ...params,
          id: jeId,
          reference,
          createdBy: params.createdBy || roleDef.userName,
        },
        accountCatalog,
        accountingPeriods
      );
      if (!res.ok) {
        showToast(res.error);
        return res;
      }
      setJournals((prev) => {
        const next = [res.entry, ...prev];
        saveLocal('journals', next);
        return next;
      });
      return res;
    },
    [accountCatalog, accountingPeriods, journals, role, showToast, todayIso]
  );

  // Helper to resolve bank by name or id
  const resolveBank = useCallback(
    (bankKey?: string) => {
      if (!bankKey) return banks[0];
      return (
        banks.find(
          (b) => b.id === bankKey || b.bankName === bankKey || b.accountName === bankKey
        ) || banks[0]
      );
    },
    [banks]
  );

  // ===================== CRM MUTATIONS =====================
  const addCustomer = useCallback(
    async (input: {
      name: string;
      phone: string;
      email?: string;
      stage: CustomerStage;
      source: string;
      projectId: string;
      budget: number;
      city?: string;
      interestRating?: number;
    }): Promise<Customer | null> => {
      if (!hasPermission(role, 'customers', 'create')) {
        showToast('لا تملك صلاحية إضافة عملاء جدد');
        return null;
      }
      const id = generateCustomerId(customers.map((c) => c.id));
      const roleDef = ROLE_DEFINITIONS[role];
      const newCustomer: Customer = {
        id,
        name: input.name.trim().slice(0, 120),
        phone: input.phone.trim().slice(0, 32),
        email: (input.email || '').trim().slice(0, 120),
        stage: input.stage,
        source: input.source.trim().slice(0, 60),
        assignedRep: roleDef.userName.slice(0, 80),
        projectId: input.projectId || 'prj-06',
        budget: Number(input.budget) || 0,
        city: input.city?.trim() || 'الرياض',
        lastContact: todayIso,
        createdAt: todayIso,
        interestRating: input.interestRating || 4,
      };

      setCustomers((prev) => {
        const next = [newCustomer, ...prev];
        saveLocal('customers', next);
        return next;
      });

      if (user && user.emailVerified && db) {
        try {
          await setDoc(doc(db, 'customers', id), {
            id,
            ownerId: user.uid,
            name: newCustomer.name,
            phone: newCustomer.phone,
            email: newCustomer.email,
            stage: newCustomer.stage,
            source: newCustomer.source,
            assignedRep: newCustomer.assignedRep,
            projectId: newCustomer.projectId,
            budget: newCustomer.budget,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `customers/${id}`);
        }
      }

      await appendActivity(`إضافة عميل جديد: ${newCustomer.name}`, id, 'عملاء');
      showToast(`تم تسجيل العميل ${newCustomer.name} (${id})`);
      return newCustomer;
    },
    [appendActivity, customers, role, showToast, todayIso, user]
  );

  const updateCustomerStage = useCallback(
    (customerId: string, nextStage: CustomerStage) => {
      if (!hasPermission(role, 'customers', 'edit')) {
        showToast('لا تملك صلاحية تعديل مرحلة العميل');
        return;
      }
      const target = customers.find((c) => c.id === customerId);
      if (!target || target.stage === nextStage) return;
      const stageLabels: Record<CustomerStage, string> = {
        lead: 'عميل محتمل',
        qualified: 'مؤهل',
        reserved: 'محجوز',
        contracted: 'متعاقد',
      };
      setCustomers((prev) => {
        const next = prev.map((c) =>
          c.id === customerId ? { ...c, stage: nextStage, lastContact: todayIso } : c
        );
        saveLocal('customers', next);
        return next;
      });
      setInteractions((prev) => {
        const autoInt: Interaction = {
          id: `int-${Date.now().toString().slice(-5)}`,
          customerId,
          customerName: target.name,
          channel: 'النظام',
          rep: ROLE_DEFINITIONS[role].userName,
          date: todayIso,
          summary: `تم تحديث مرحلة العميل تلقائياً إلى: ${stageLabels[nextStage]}`,
          outcome: 'إيجابي',
          isAuto: true,
        };
        const next = [autoInt, ...prev];
        saveLocal('interactions', next);
        return next;
      });
      appendActivity(`تغيير مرحلة ${target.name} إلى ${stageLabels[nextStage]}`, customerId, 'عملاء', 'تغيير حالة');
      showToast(`تم نقل ${target.name} إلى مرحلة: ${stageLabels[nextStage]}`);
    },
    [appendActivity, customers, role, showToast, todayIso]
  );

  const deleteCustomer = useCallback(
    (customerId: string) => {
      if (!hasPermission(role, 'customers', 'delete')) {
        showToast('صلاحية حذف العملاء محصورة بمالك الشركة فقط');
        return;
      }
      const target = customers.find((c) => c.id === customerId);
      setCustomers((prev) => {
        const next = prev.filter((c) => c.id !== customerId);
        saveLocal('customers', next);
        return next;
      });
      if (target) {
        appendActivity(`حذف سجل العميل: ${target.name}`, customerId, 'عملاء', 'تغيير حالة');
      }
      showToast(`تم حذف سجل العميل (${customerId})`);
    },
    [appendActivity, customers, role, showToast]
  );

  const addFollowup = useCallback(
    (input: {
      customerId: string;
      type: Followup['type'];
      dueDate: string;
      priority: Followup['priority'];
      note: string;
    }) => {
      if (!hasPermission(role, 'leads', 'create') && !hasPermission(role, 'customers', 'edit')) {
        showToast('لا تملك صلاحية جدولة متابعات جديدة');
        return;
      }
      const cust = customers.find((c) => c.id === input.customerId);
      if (!cust) return;
      const fup: Followup = {
        id: `fup-${Date.now().toString().slice(-5)}`,
        customerId: cust.id,
        customerName: cust.name,
        rep: ROLE_DEFINITIONS[role].userName,
        type: input.type,
        dueDate: input.dueDate || todayIso,
        status: (input.dueDate || todayIso) < todayIso ? 'متأخر' : 'مجدول',
        priority: input.priority || 'عادي',
        note: input.note.trim(),
      };
      setFollowups((prev) => {
        const next = [fup, ...prev];
        saveLocal('followups', next);
        return next;
      });
      appendActivity(`جدولة متابعة (${fup.type}) للعميل ${cust.name}`, fup.id, 'عملاء', 'إضافة');
      showToast(`تمت جدولة المتابعة للعميل ${cust.name}`);
    },
    [appendActivity, customers, role, showToast, todayIso]
  );

  const completeFollowup = useCallback(
    (followupId: string) => {
      if (ROLE_DEFINITIONS[role].isReadOnly) {
        showToast('وضع المراجعة للقراءة فقط');
        return;
      }
      setFollowups((prev) => {
        const next = prev.map((f) => (f.id === followupId ? { ...f, status: 'مكتمل' as const } : f));
        saveLocal('followups', next);
        return next;
      });
      showToast('تم إغلاق المتابعة وتحديث السجل');
    },
    [role, showToast]
  );

  const addInteraction = useCallback(
    (input: {
      customerId: string;
      channel: Interaction['channel'];
      summary: string;
      outcome: Interaction['outcome'];
    }) => {
      if (ROLE_DEFINITIONS[role].isReadOnly) {
        showToast('وضع المراجعة للقراءة فقط');
        return;
      }
      const cust = customers.find((c) => c.id === input.customerId);
      if (!cust) return;
      const item: Interaction = {
        id: `int-${Date.now().toString().slice(-5)}`,
        customerId: cust.id,
        customerName: cust.name,
        channel: input.channel,
        rep: ROLE_DEFINITIONS[role].userName,
        date: todayIso,
        summary: input.summary.trim(),
        outcome: input.outcome,
        isAuto: false,
      };
      setInteractions((prev) => {
        const next = [item, ...prev];
        saveLocal('interactions', next);
        return next;
      });
      setCustomers((prev) => {
        const next = prev.map((c) => (c.id === cust.id ? { ...c, lastContact: todayIso } : c));
        saveLocal('customers', next);
        return next;
      });
      appendActivity(`تسجيل تفاعل (${item.channel}) مع ${cust.name}`, item.id, 'عملاء', 'إضافة');
      showToast(`تم تسجيل التفاعل في ملف ${cust.name}`);
    },
    [appendActivity, customers, role, showToast, todayIso]
  );

  const advanceOpportunityStage = useCallback(
    (oppId: string, nextStage: Opportunity['stage']) => {
      if (!hasPermission(role, 'leads', 'edit')) {
        showToast('لا تملك صلاحية تحديث مراحل فرص البيع');
        return;
      }
      const probMap: Record<Opportunity['stage'], number> = {
        'جديد': 20,
        'تأهيل': 40,
        'معاينة': 55,
        'عرض سعر': 75,
        'تفاوض': 85,
        'مغلق - ربح': 100,
      };
      setOpportunities((prev) => {
        const next = prev.map((o) =>
          o.id === oppId ? { ...o, stage: nextStage, probability: probMap[nextStage] } : o
        );
        saveLocal('opportunities', next);
        return next;
      });
      showToast(`تم نقل الفرصة إلى مرحلة: ${nextStage}`);
    },
    [role, showToast]
  );

  // ===================== RESERVATIONS, CONTRACTS & UNITS =====================
  const addReservation = useCallback(
    async (input: {
      customerId: string;
      unitId: string;
      depositAmount: number;
      paymentMethod?: Reservation['paymentMethod'];
      bankAccountId?: string;
    }): Promise<Reservation | null> => {
      if (!hasPermission(role, 'reservations', 'create')) {
        showToast('لا تملك صلاحية إنشاء حجز وحدة');
        return null;
      }
      const unit = units.find((u) => u.id === input.unitId);
      const err = validateReservationInput({
        customerId: input.customerId,
        unitId: input.unitId,
        depositAmount: Number(input.depositAmount),
        unitStatus: unit?.status,
      });
      if (err) {
        showToast(err);
        return null;
      }
      if (!unit) {
        showToast('الوحدة المختارة غير موجودة');
        return null;
      }

      const id = generateReservationId(reservations.map((r) => r.id));
      const cust = customers.find((c) => c.id === input.customerId);
      const roleDef = ROLE_DEFINITIONS[role];
      const validDays = Math.max(1, businessSettings.reservationDays || 7);
      const expiry = addDaysIso(todayIso, validDays);
      const bank = resolveBank(input.bankAccountId);

      // Post deposit journal Dr Bank / Cr 2112 Customer Deposits
      const postRes = postJournalInternal({
        date: todayIso,
        description: `عربون حجز وحدة ${unit.code} — ${cust?.name || input.customerId} (${id})`,
        sourceType: 'reservation',
        sourceId: id,
        costCenter: unit.projectName,
        status: 'posted',
        lines: [
          { accountCode: bank.glCode, debit: Number(input.depositAmount), credit: 0, projectId: unit.projectId, costCenter: unit.projectName },
          { accountCode: '2112', debit: 0, credit: Number(input.depositAmount), projectId: unit.projectId, costCenter: unit.projectName },
        ],
      });
      if (!postRes.ok) return null;

      const newRes: Reservation = {
        id,
        customerId: input.customerId,
        customerName: cust?.name || 'عميل مسجل',
        unitId: input.unitId,
        projectId: unit.projectId,
        depositAmount: Number(input.depositAmount),
        date: todayIso,
        expiryDate: expiry,
        status: 'active',
        rep: roleDef.userName,
        paymentMethod: input.paymentMethod || 'تحويل بنكي',
        bankAccountId: bank.id,
      };

      setReservations((prev) => {
        const next = [newRes, ...prev];
        saveLocal('reservations', next);
        return next;
      });

      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === input.unitId
            ? {
                ...u,
                status: 'reserved' as const,
                customerId: input.customerId,
                statusHistory: [
                  ...(u.statusHistory || []),
                  {
                    date: todayIso,
                    fromStatus: u.status,
                    toStatus: 'reserved' as const,
                    reason: `حجز وحدة لصالح ${newRes.customerName}`,
                    ref: id,
                  },
                ],
              }
            : u
        );
        saveLocal('units', next);
        return next;
      });

      setCustomers((prev) => {
        const next = prev.map((c) =>
          c.id === input.customerId && c.stage !== 'contracted'
            ? { ...c, stage: 'reserved' as const, lastContact: todayIso }
            : c
        );
        saveLocal('customers', next);
        return next;
      });

      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'deposit',
          category: 'عربون حجز',
          description: `عربون حجز ${id} — ${newRes.customerName}`,
          reference: `DEP-${id}`,
          amount: newRes.depositAmount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });

      setInteractions((prev) => {
        const autoInt: Interaction = {
          id: `int-${Date.now().toString().slice(-5)}`,
          customerId: newRes.customerId,
          customerName: newRes.customerName,
          channel: 'النظام',
          rep: roleDef.userName,
          date: todayIso,
          summary: `إنشاء حجز وحدة ${unit.code} (${id}) بعربون ${newRes.depositAmount.toLocaleString('en-US')} ر.س لمدة ${validDays} يوماً`,
          outcome: 'إيجابي',
          isAuto: true,
        };
        const next = [autoInt, ...prev];
        saveLocal('interactions', next);
        return next;
      });

      await appendActivity(
        `حجز الوحدة ${unit.code} لصالح ${newRes.customerName} بعربون ${newRes.depositAmount.toLocaleString('en-US')} ر.س`,
        id,
        'مبيعات',
        'إضافة'
      );
      showToast(`تم تسجيل حجز الوحدة ${unit.code} لمدة ${validDays} يوماً (${id})`);
      return newRes;
    },
    [appendActivity, businessSettings.reservationDays, customers, postJournalInternal, reservations, resolveBank, role, showToast, todayIso, units]
  );

  const approveReservation = useCallback(
    (reservationId: string) => {
      if (!hasPermission(role, 'reservations', 'approve')) {
        showToast('لا تملك صلاحية اعتماد الحجوزات');
        return;
      }
      setReservations((prev) => {
        const next = prev.map((r) => (r.id === reservationId ? { ...r, status: 'active' as const } : r));
        saveLocal('reservations', next);
        return next;
      });
      appendActivity(`اعتماد الحجز ${reservationId}`, reservationId, 'مبيعات', 'اعتماد');
      showToast(`تم اعتماد الحجز ${reservationId}`);
    },
    [appendActivity, role, showToast]
  );

  const extendReservation = useCallback(
    (reservationId: string, extraDays = 5) => {
      if (!hasPermission(role, 'reservations', 'edit')) {
        showToast('لا تملك صلاحية تمديد الحجوزات');
        return;
      }
      setReservations((prev) => {
        const next = prev.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                status: 'active' as const,
                expiryDate: addDaysIso(r.expiryDate > todayIso ? r.expiryDate : todayIso, extraDays),
              }
            : r
        );
        saveLocal('reservations', next);
        return next;
      });
      appendActivity(`تمديد صلاحية الحجز ${reservationId} لمدة ${extraDays} أيام إضافية`, reservationId, 'مبيعات', 'تغيير حالة');
      showToast(`تم تمديد الحجز ${reservationId} لمدة ${extraDays} أيام`);
    },
    [appendActivity, role, showToast, todayIso]
  );

  const cancelReservation = useCallback(
    (reservationId: string, reason = 'إلغاء بناءً على طلب العميل') => {
      if (!hasPermission(role, 'reservations', 'edit')) {
        showToast('لا تملك صلاحية إلغاء الحجوزات');
        return;
      }
      const res = reservations.find((r) => r.id === reservationId);
      if (!res || res.status === 'converted' || res.status === 'cancelled') return;

      const bank = resolveBank(res.bankAccountId);
      // Reverse customer deposit Dr 2112 / Cr Bank
      const postRes = postJournalInternal({
        date: todayIso,
        description: `رد عربون وإلغاء حجز ${reservationId} — ${res.customerName}`,
        sourceType: 'reversal',
        sourceId: reservationId,
        costCenter: res.projectId,
        lines: [
          { accountCode: '2112', debit: res.depositAmount, credit: 0, projectId: res.projectId },
          { accountCode: bank.glCode, debit: 0, credit: res.depositAmount, projectId: res.projectId },
        ],
      });
      if (!postRes.ok) return;

      setReservations((prev) => {
        const next = prev.map((r) =>
          r.id === reservationId ? { ...r, status: 'cancelled' as const, cancelReason: reason } : r
        );
        saveLocal('reservations', next);
        return next;
      });
      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === res.unitId
            ? {
                ...u,
                status: 'available' as const,
                customerId: undefined,
                statusHistory: [
                  ...(u.statusHistory || []),
                  { date: todayIso, fromStatus: 'reserved' as const, toStatus: 'available' as const, reason, ref: reservationId },
                ],
              }
            : u
        );
        saveLocal('units', next);
        return next;
      });
      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'عربون حجز',
          description: `رد عربون حجز ملغي ${reservationId} — ${res.customerName}`,
          reference: `REF-${reservationId}`,
          amount: res.depositAmount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`إلغاء الحجز ${reservationId} وتحرير الوحدة ${res.unitId}`, reservationId, 'مبيعات', 'تغيير حالة');
      showToast(`تم إلغاء الحجز ${reservationId} وإعادة الوحدة للمتاح`);
    },
    [appendActivity, postJournalInternal, reservations, resolveBank, role, showToast, todayIso]
  );

  const createContract = useCallback(
    (input: {
      customerId: string;
      unitId: string;
      reservationId?: string;
      listPrice: number;
      discount: number;
      downPayment: number;
      installmentsCount: number;
      frequency: 'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي';
      firstDueDate: string;
      deliveryPayment?: number;
      bankAccountId?: string;
    }): Contract | null => {
      if (!hasPermission(role, 'contracts', 'create')) {
        showToast('لا تملك صلاحية إنشاء العقود');
        return null;
      }
      const valErr = validateContractInput(input);
      if (valErr) {
        showToast(valErr);
        return null;
      }

      const cust = customers.find((c) => c.id === input.customerId);
      const unit = units.find((u) => u.id === input.unitId);
      if (!cust || !unit) {
        showToast('تعذر العثور على العميل أو الوحدة المختارة');
        return null;
      }
      if (unit.status === 'sold' || unit.status === 'blocked') {
        showToast('الوحدة مباعة أو محجوبة ولا يمكن التعاقد عليها');
        return null;
      }

      const linkedRes = input.reservationId
        ? reservations.find((r) => r.id === input.reservationId)
        : reservations.find((r) => r.unitId === unit.id && (r.status === 'active' || r.status === 'confirmed'));
      const priorDeposit = linkedRes ? linkedRes.depositAmount : 0;

      const project = projects.find((p) => p.id === unit.projectId);
      const totalValue = Math.round(input.listPrice - input.discount);
      const contractNumber = generateContractNumber(contracts.map((c) => c.contractNumber), parseInt(todayIso.slice(0, 4), 10) || 2026);
      const roleDef = ROLE_DEFINITIONS[role];
      const bank = resolveBank(input.bankAccountId || linkedRes?.bankAccountId);

      // Accounting lines:
      // 1) Revenue Recognition: Dr 1102 totalValue / Cr 4101|4102 totalValue
      // 2) COGS & Completion Provision: Dr 5101 unit.cost / Cr 1201 spentPortion + Cr 2111 provision
      // 3) Commission accrual: Dr 5202 comm / Cr 2108 comm
      // 4) Down payment settlement:
      //    - If linked reservation deposit exists: Dr 2112 priorDeposit / Cr 1102 priorDeposit
      //    - Remaining cash down payment (downPayment - priorDeposit > 0): Dr Bank / Cr 1102
      const revAccount = unit.type === 'فيلا مستقلة' || unit.type === 'مكتب تنفيذي' ? '4102' : '4101';
      const completionRatio = (project?.completionRate ?? 80) / 100;
      const spentPortion = Math.round(unit.cost * completionRatio);
      const provisionPortion = Math.max(0, unit.cost - spentPortion);
      const commAmount = Math.round(totalValue * 0.015);
      const depositUsed = Math.min(priorDeposit, input.downPayment);
      const cashDownPayment = Math.max(0, input.downPayment - depositUsed);

      const lines: JournalLine[] = [
        { accountCode: '1102', debit: totalValue, credit: 0, projectId: unit.projectId, costCenter: unit.projectName, memo: `استحقاق عقد ${contractNumber}` },
        { accountCode: revAccount, debit: 0, credit: totalValue, projectId: unit.projectId, costCenter: unit.projectName, memo: `إيراد بيع وحدة ${unit.code}` },
        { accountCode: '5101', debit: unit.cost, credit: 0, projectId: unit.projectId, costCenter: unit.projectName, memo: `تكلفة الوحدة المباعة ${unit.code}` },
        { accountCode: '1201', debit: 0, credit: spentPortion, projectId: unit.projectId, costCenter: unit.projectName },
        ...(provisionPortion > 0
          ? [{ accountCode: '2111', debit: 0, credit: provisionPortion, projectId: unit.projectId, costCenter: unit.projectName }]
          : []),
        { accountCode: '5202', debit: commAmount, credit: 0, projectId: unit.projectId, costCenter: unit.projectName },
        { accountCode: '2108', debit: 0, credit: commAmount, projectId: unit.projectId, costCenter: unit.projectName },
      ];

      if (depositUsed > 0) {
        lines.push(
          { accountCode: '2112', debit: depositUsed, credit: 0, projectId: unit.projectId, costCenter: unit.projectName, memo: `تسوية عربون ${linkedRes?.id}` },
          { accountCode: '1102', debit: 0, credit: depositUsed, projectId: unit.projectId, costCenter: unit.projectName, memo: `تخفيض ذمة العميل بالعربون` }
        );
      }
      if (cashDownPayment > 0) {
        lines.push(
          { accountCode: bank.glCode, debit: cashDownPayment, credit: 0, projectId: unit.projectId, costCenter: unit.projectName, memo: `مقدم عقد ${contractNumber}` },
          { accountCode: '1102', debit: 0, credit: cashDownPayment, projectId: unit.projectId, costCenter: unit.projectName, memo: `سداد مقدم العقد` }
        );
      }

      const postRes = postJournalInternal({
        date: todayIso,
        description: `إثبات عقد بيع ${contractNumber} — ${cust.name} (${unit.code})`,
        sourceType: 'contract',
        sourceId: contractNumber,
        costCenter: unit.projectName,
        status: 'posted',
        lines,
      });
      if (!postRes.ok) return null;

      const newContract: Contract = {
        id: `cnt-${contractNumber.toLowerCase()}`,
        contractNumber,
        customerId: cust.id,
        customerName: cust.name,
        unitId: unit.id,
        projectId: unit.projectId,
        listPrice: input.listPrice,
        discount: input.discount,
        totalValue,
        paidAmount: input.downPayment,
        downPayment: input.downPayment,
        installmentsCount: input.installmentsCount,
        frequency: input.frequency,
        signedDate: todayIso,
        status: input.downPayment >= totalValue ? 'completed' : 'active',
        rep: linkedRes?.rep || cust.assignedRep || roleDef.userName,
      };

      setContracts((prev) => {
        const next = [newContract, ...prev];
        saveLocal('contracts', next);
        return next;
      });

      if (linkedRes) {
        setReservations((prev) => {
          const next = prev.map((r) => (r.id === linkedRes.id ? { ...r, status: 'converted' as const } : r));
          saveLocal('reservations', next);
          return next;
        });
      }

      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === unit.id
            ? {
                ...u,
                status: 'sold' as const,
                customerId: cust.id,
                statusHistory: [
                  ...(u.statusHistory || []),
                  { date: todayIso, fromStatus: u.status, toStatus: 'sold' as const, reason: `توقيع عقد بيع ${contractNumber}`, ref: contractNumber },
                ],
              }
            : u
        );
        saveLocal('units', next);
        return next;
      });

      setCustomers((prev) => {
        const next = prev.map((c) =>
          c.id === cust.id ? { ...c, stage: 'contracted' as const, lastContact: todayIso } : c
        );
        saveLocal('customers', next);
        return next;
      });

      const generatedSchedule = buildInstallmentSchedule({
        contractNumber,
        customerId: cust.id,
        customerName: cust.name,
        unitId: unit.id,
        projectId: unit.projectId,
        totalValue,
        downPayment: input.downPayment,
        installmentsCount: input.installmentsCount,
        startDate: input.firstDueDate || todayIso,
        frequency: input.frequency,
        deliveryPayment: input.deliveryPayment,
      });

      setInstallments((prev) => {
        const next = [...generatedSchedule, ...prev];
        saveLocal('installments', next);
        return next;
      });

      if (cashDownPayment > 0) {
        const { id: recId, receiptNumber } = generateReceiptIds(receipts.map((r) => r.id));
        const downRec: Receipt = {
          id: recId,
          receiptNumber,
          customerId: cust.id,
          customerName: cust.name,
          unitId: unit.id,
          amount: cashDownPayment,
          method: 'تحويل بنكي',
          bankAccount: bank.bankName,
          bankAccountId: bank.id,
          status: 'posted',
          date: todayIso,
          collector: roleDef.userName,
          notes: `مقدم التعاقد للعقد ${contractNumber}`,
          journalId: postRes.entry.id,
        };
        setReceipts((prev) => {
          const next = [downRec, ...prev];
          saveLocal('receipts', next);
          return next;
        });
        setBankTransactions((prev) => {
          const txn: BankTransaction = {
            id: `btx-${Date.now().toString().slice(-4)}`,
            bankId: bank.id,
            bankName: bank.bankName,
            date: todayIso,
            type: 'deposit',
            category: 'تحصيل أقساط',
            description: `مقدم عقد ${contractNumber} — ${cust.name}`,
            reference: receiptNumber,
            amount: cashDownPayment,
            reconciled: true,
            matchStatus: 'matched',
            matchedReceipt: receiptNumber,
          };
          const next = [txn, ...prev];
          saveLocal('bankTxns', next);
          return next;
        });
      }

      const newComm: CommissionRecord = {
        id: `com-${Date.now().toString().slice(-4)}`,
        contractNumber,
        unitId: unit.id,
        beneficiary: newContract.rep,
        roleLabel: 'مندوب مبيعات',
        contractValue: totalValue,
        rate: 1.5,
        amount: commAmount,
        status: 'due',
        createdAt: todayIso,
      };
      setCommissions((prev) => {
        const next = [newComm, ...prev];
        saveLocal('commissions', next);
        return next;
      });

      appendActivity(
        `إصدار عقد بيع ${contractNumber} (${unit.code}) لصالح ${cust.name} بقيمة ${totalValue.toLocaleString('en-US')} ر.س`,
        contractNumber,
        'مبيعات',
        'إضافة'
      );
      showToast(`تم إصدار العقد ${contractNumber} وتوليد الأقساط والقيود تلقائياً`);
      return newContract;
    },
    [appendActivity, contracts, customers, postJournalInternal, projects, receipts, reservations, resolveBank, role, showToast, todayIso, units]
  );

  const convertReservationToContract = useCallback(
    (reservationId: string, discount = 0) => {
      const res = reservations.find((r) => r.id === reservationId);
      if (!res || res.status === 'converted' || res.status === 'cancelled') return;
      const unit = units.find((u) => u.id === res.unitId);
      const listPrice = unit?.price || 1_500_000;
      createContract({
        customerId: res.customerId,
        unitId: res.unitId,
        reservationId: res.id,
        listPrice,
        discount,
        downPayment: res.depositAmount,
        installmentsCount: 6,
        frequency: businessSettings.paymentFrequency || 'شهري',
        firstDueDate: todayIso,
        bankAccountId: res.bankAccountId,
      });
    },
    [businessSettings.paymentFrequency, createContract, reservations, todayIso, units]
  );

  const cancelContract = useCallback(
    (contractId: string, reason = 'فسخ عقد بالتراضي') => {
      if (!hasPermission(role, 'contracts', 'edit')) {
        showToast('لا تملك صلاحية إلغاء العقود');
        return;
      }
      const ct = contracts.find((c) => c.id === contractId);
      if (!ct || ct.status === 'cancelled') return;

      // Reverse the contract's remaining receivables & revenue cleanly
      const contractIns = rawInstallments.filter((i) => i.contractNumber === ct.contractNumber && i.status !== 'cancelled');
      const unpaidRemaining = contractIns.reduce((s, i) => s + Math.max(0, i.amount - i.paidAmount), 0);
      const unit = units.find((u) => u.id === ct.unitId);
      const revAccount = unit && (unit.type === 'فيلا مستقلة' || unit.type === 'مكتب تنفيذي') ? '4102' : '4101';

      if (unpaidRemaining > 0) {
        const revRes = postJournalInternal({
          date: todayIso,
          description: `إلغاء عقد ${ct.contractNumber} وعكس الذمم المتبقية — ${reason}`,
          sourceType: 'reversal',
          sourceId: ct.contractNumber,
          costCenter: unit?.projectName || ct.projectId,
          lines: [
            { accountCode: revAccount, debit: unpaidRemaining, credit: 0, projectId: ct.projectId },
            { accountCode: '1102', debit: 0, credit: unpaidRemaining, projectId: ct.projectId },
          ],
        });
        if (!revRes.ok) return;
      }

      setContracts((prev) => {
        const next = prev.map((c) =>
          c.id === contractId ? { ...c, status: 'cancelled' as const, cancelReason: reason } : c
        );
        saveLocal('contracts', next);
        return next;
      });

      setInstallments((prev) => {
        const next = prev.map((i) =>
          i.contractNumber === ct.contractNumber && i.paidAmount < i.amount
            ? { ...i, status: 'cancelled' as const }
            : i
        );
        saveLocal('installments', next);
        return next;
      });

      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === ct.unitId
            ? {
                ...u,
                status: 'available' as const,
                customerId: undefined,
                statusHistory: [
                  ...(u.statusHistory || []),
                  { date: todayIso, fromStatus: 'sold' as const, toStatus: 'available' as const, reason, ref: ct.contractNumber },
                ],
              }
            : u
        );
        saveLocal('units', next);
        return next;
      });

      appendActivity(`إلغاء العقد ${ct.contractNumber} وتحرير الوحدة ${ct.unitId}`, ct.contractNumber, 'مبيعات', 'تغيير حالة');
      showToast(`تم إلغاء العقد ${ct.contractNumber} وعكس الذمم المتبقية`);
    },
    [appendActivity, contracts, postJournalInternal, rawInstallments, role, showToast, todayIso, units]
  );

  const toggleBlockUnit = useCallback(
    (unitId: string, reason = 'حجب إداري مؤقت') => {
      if (!hasPermission(role, 'units', 'edit')) {
        showToast('لا تملك صلاحية تعديل حالة الوحدات');
        return;
      }
      const target = units.find((u) => u.id === unitId);
      if (!target || target.status === 'sold' || target.status === 'reserved') {
        showToast('يمكن حجب أو إتاحة الوحدات المتاحة أو المحجوبة فقط');
        return;
      }
      const nextStatus = target.status === 'blocked' ? 'available' : 'blocked';
      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === unitId
            ? {
                ...u,
                status: nextStatus as Unit['status'],
                blockReason: nextStatus === 'blocked' ? reason : undefined,
                statusHistory: [
                  ...(u.statusHistory || []),
                  {
                    date: todayIso,
                    fromStatus: u.status,
                    toStatus: nextStatus as Unit['status'],
                    reason: nextStatus === 'blocked' ? reason : 'إعادة إتاحة الوحدة للبيع',
                  },
                ],
              }
            : u
        );
        saveLocal('units', next);
        return next;
      });
      appendActivity(
        `${nextStatus === 'blocked' ? 'حجب' : 'إتاحة'} الوحدة ${target.code}`,
        unitId,
        'مبيعات',
        'تغيير حالة'
      );
      showToast(nextStatus === 'blocked' ? `تم حجب الوحدة ${target.code}` : `تمت إعادة إتاحة الوحدة ${target.code}`);
    },
    [appendActivity, role, showToast, todayIso, units]
  );

  // ===================== COLLECTIONS & BANKS =====================
  const recordCollection = useCallback(
    async (input: {
      customerId: string;
      unitId: string;
      amount: number;
      method: Receipt['method'];
      bankAccount: string;
      installmentId?: string;
      notes?: string;
    }): Promise<Receipt | null> => {
      if (!hasPermission(role, 'collections', 'create')) {
        showToast('لا تملك صلاحية تسجيل التحصيلات');
        return null;
      }
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast('يرجى إدخال مبلغ تحصيل أكبر من صفر');
        return null;
      }

      const { id, receiptNumber } = generateReceiptIds(receipts.map((r) => r.id));
      const cust = customers.find((c) => c.id === input.customerId);
      const bank = resolveBank(input.bankAccount);
      const roleDef = ROLE_DEFINITIONS[role];
      const canAutoApprove = hasPermission(role, 'collections', 'approve');

      // Find linked installment or earliest unpaid installment for this customer
      const targetIns = input.installmentId
        ? rawInstallments.find((i) => i.id === input.installmentId)
        : rawInstallments
            .filter((i) => i.customerId === input.customerId && i.status !== 'cancelled' && i.paidAmount < i.amount)
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

      const projectId = targetIns?.projectId || cust?.projectId || 'prj-06';
      const proj = projects.find((p) => p.id === projectId);

      // Post double-entry Dr Bank / Cr 1102
      const postRes = postJournalInternal({
        date: todayIso,
        description: `تحصيل قسط من العميل ${cust?.name || input.customerId} (${receiptNumber})`,
        sourceType: 'collection',
        sourceId: id,
        costCenter: proj?.name || bank.bankName,
        status: canAutoApprove ? 'posted' : 'draft',
        lines: [
          { accountCode: bank.glCode, debit: amount, credit: 0, projectId, costCenter: proj?.name || bank.bankName, memo: receiptNumber },
          { accountCode: '1102', debit: 0, credit: amount, projectId, costCenter: proj?.name || bank.bankName, memo: cust?.name },
        ],
      });
      if (!postRes.ok) return null;

      const newReceipt: Receipt = {
        id,
        receiptNumber,
        customerId: input.customerId,
        customerName: cust?.name || 'عميل مسجل',
        unitId: targetIns?.unitId || input.unitId || 'unt-I-303',
        installmentId: targetIns?.id,
        amount,
        method: input.method,
        bankAccount: bank.bankName,
        bankAccountId: bank.id,
        status: canAutoApprove ? 'posted' : 'pending',
        date: todayIso,
        collector: roleDef.userName,
        notes: input.notes,
        journalId: postRes.entry.id,
      };

      setReceipts((prev) => {
        const next = [newReceipt, ...prev];
        saveLocal('receipts', next);
        return next;
      });

      setBankTransactions((prev) => {
        const nextTxn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'deposit',
          category: 'تحصيل أقساط',
          description: `تحصيل عميل — ${newReceipt.customerName} (${newReceipt.unitId})`,
          reference: receiptNumber,
          amount: newReceipt.amount,
          reconciled: true,
          matchStatus: 'matched',
          matchedReceipt: receiptNumber,
        };
        const next = [nextTxn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });

      // Allocate collection across customer's installments (starting with targetIns)
      if (targetIns) {
        setInstallments((prev) => {
          let left = amount;
          const orderedIds = [
            targetIns.id,
            ...prev
              .filter(
                (i) =>
                  i.id !== targetIns.id &&
                  i.customerId === input.customerId &&
                  i.status !== 'cancelled' &&
                  i.paidAmount < i.amount
              )
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
              .map((i) => i.id),
          ];
          const allocMap = new Map<string, number>();
          for (const iid of orderedIds) {
            if (left <= 0) break;
            const item = prev.find((i) => i.id === iid);
            if (!item) continue;
            const rem = Math.max(0, item.amount - item.paidAmount);
            const applied = Math.min(rem, left);
            if (applied > 0) {
              allocMap.set(iid, applied);
              left -= applied;
            }
          }
          const next = prev.map((ins) => {
            const add = allocMap.get(ins.id);
            if (!add) return ins;
            const newPaid = Math.min(ins.amount, ins.paidAmount + add);
            return {
              ...ins,
              paidAmount: newPaid,
              status: (newPaid >= ins.amount ? 'paid' : 'partial') as Installment['status'],
            };
          });
          saveLocal('installments', next);
          return next;
        });

        setContracts((prev) => {
          const next = prev.map((c) =>
            c.contractNumber === targetIns.contractNumber
              ? {
                  ...c,
                  paidAmount: Math.min(c.totalValue, c.paidAmount + amount),
                  status: c.paidAmount + amount >= c.totalValue ? ('completed' as const) : c.status,
                }
              : c
          );
          saveLocal('contracts', next);
          return next;
        });
      }

      setInteractions((prev) => {
        const autoInt: Interaction = {
          id: `int-${Date.now().toString().slice(-5)}`,
          customerId: newReceipt.customerId,
          customerName: newReceipt.customerName,
          channel: 'النظام',
          rep: roleDef.userName,
          date: todayIso,
          summary: `تسجيل دفعة تلقائي — إيصال ${receiptNumber} بمبلغ ${newReceipt.amount.toLocaleString('en-US')} ر.س`,
          outcome: 'إيجابي',
          isAuto: true,
        };
        const next = [autoInt, ...prev];
        saveLocal('interactions', next);
        return next;
      });

      if (user && user.emailVerified && db) {
        try {
          await setDoc(doc(db, 'receipts', id), {
            id,
            ownerId: user.uid,
            receiptNumber,
            customerId: newReceipt.customerId,
            customerName: newReceipt.customerName.slice(0, 120),
            unitId: newReceipt.unitId.slice(0, 40),
            amount: newReceipt.amount,
            method: newReceipt.method,
            bankAccount: newReceipt.bankAccount.slice(0, 100),
            status: newReceipt.status,
            date: newReceipt.date,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `receipts/${id}`);
        }
      }

      await appendActivity(`إصدار إيصال قبض ${receiptNumber} بمبلغ ${amount.toLocaleString('en-US')} ر.س`, id, 'تحصيل', 'إضافة');
      showToast(`تم تسجيل التحصيل وإصدار الإيصال ${receiptNumber} وترحيل القيد`);
      return newReceipt;
    },
    [appendActivity, customers, postJournalInternal, projects, rawInstallments, receipts, resolveBank, role, showToast, todayIso, user]
  );

  const approveReceipt = useCallback(
    (receiptId: string) => {
      if (!hasPermission(role, 'collections', 'approve')) {
        showToast('اعتماد التحصيلات متاح للمحاسب والإدارة العليا فقط');
        return;
      }
      const target = receipts.find((r) => r.id === receiptId);
      setReceipts((prev) => {
        const next = prev.map((r) => (r.id === receiptId ? { ...r, status: 'posted' as const } : r));
        saveLocal('receipts', next);
        return next;
      });
      if (target?.journalId) {
        setJournals((prev) => {
          const next = prev.map((j) => (j.id === target.journalId ? { ...j, status: 'posted' as const } : j));
          saveLocal('journals', next);
          return next;
        });
      }
      appendActivity(`اعتماد إيصال القبض ${receiptId}`, receiptId, 'تحصيل', 'اعتماد');
      showToast(`تم اعتماد إيصال القبض (${receiptId}) وترحيله`);
    },
    [appendActivity, receipts, role, showToast]
  );

  const bounceOrCancelReceipt = useCallback(
    (receiptId: string, mode: 'bounced' | 'reversed', reason = 'شيك مرتد / إلغاء إيصال') => {
      if (!hasPermission(role, 'collections', 'approve')) {
        showToast('لا تملك صلاحية ارتداد أو عكس الإيصالات');
        return;
      }
      const rec = receipts.find((r) => r.id === receiptId);
      if (!rec || rec.status === 'bounced' || rec.status === 'reversed') return;

      const bank = resolveBank(rec.bankAccountId || rec.bankAccount);
      const revRes = postJournalInternal({
        date: todayIso,
        description: `${mode === 'bounced' ? 'ارتداد شيك' : 'عكس إيصال'} ${rec.receiptNumber} — ${rec.customerName} (${reason})`,
        sourceType: 'reversal',
        sourceId: rec.id,
        costCenter: bank.bankName,
        lines: [
          { accountCode: '1102', debit: rec.amount, credit: 0, costCenter: bank.bankName },
          { accountCode: bank.glCode, debit: 0, credit: rec.amount, costCenter: bank.bankName },
        ],
      });
      if (!revRes.ok) return;

      setReceipts((prev) => {
        const next = prev.map((r) => (r.id === receiptId ? { ...r, status: mode, notes: reason } : r));
        saveLocal('receipts', next);
        return next;
      });

      if (rec.installmentId) {
        setInstallments((prev) => {
          const next = prev.map((i) =>
            i.id === rec.installmentId ? { ...i, paidAmount: Math.max(0, i.paidAmount - rec.amount) } : i
          );
          saveLocal('installments', next);
          return next;
        });
      }

      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'تحصيل أقساط',
          description: `${mode === 'bounced' ? 'ارتداد شيك' : 'عكس تحصيل'} — ${rec.receiptNumber}`,
          reference: `REV-${rec.receiptNumber}`,
          amount: rec.amount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });

      appendActivity(`${mode === 'bounced' ? 'تسجيل ارتداد شيك' : 'عكس إيصال'} ${rec.receiptNumber}`, rec.id, 'تحصيل', 'تغيير حالة');
      showToast(`تم ${mode === 'bounced' ? 'تسجيل ارتداد الشيك' : 'عكس الإيصال'} ${rec.receiptNumber} وإعادة فتح القسط`);
    },
    [appendActivity, postJournalInternal, receipts, resolveBank, role, showToast, todayIso]
  );

  const reconcileBankTransaction = useCallback(
    (txnId: string, matchedReceipt?: string) => {
      if (!hasPermission(role, 'bank_accounts', 'approve')) {
        showToast('المطابقة البنكية متاحة للمحاسب والإدارة العليا فقط');
        return;
      }
      setBankTransactions((prev) => {
        const next = prev.map((t) =>
          t.id === txnId
            ? {
                ...t,
                reconciled: true,
                matchStatus: 'matched' as const,
                matchedReceipt: matchedReceipt || t.matchedReceipt || 'مطابقة يدوية',
              }
            : t
        );
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`مطابقة الحركة البنكية ${txnId} (${matchedReceipt || 'يدوياً'})`, txnId, 'محاسبة', 'اعتماد');
      showToast(`تمت مطابقة الحركة البنكية بنجاح${matchedReceipt ? ` مع ${matchedReceipt}` : ''}`);
    },
    [appendActivity, role, showToast]
  );

  const routeBankTxnToSuspense = useCallback(
    (txnId: string) => {
      if (!hasPermission(role, 'bank_accounts', 'approve')) {
        showToast('لا تملك صلاحية توجيه الحركات البنكية');
        return;
      }
      const target = bankTransactions.find((t) => t.id === txnId);
      if (!target) return;
      const bank = resolveBank(target.bankId);
      const postRes = postJournalInternal({
        date: todayIso,
        description: `توجيه تحويل وارد مجهول إلى الحساب الوسيط 2190 — ${target.reference}`,
        sourceType: 'suspense',
        sourceId: txnId,
        costCenter: bank.bankName,
        lines: [
          { accountCode: bank.glCode, debit: target.amount, credit: 0, costCenter: bank.bankName },
          { accountCode: '2190', debit: 0, credit: target.amount, costCenter: bank.bankName },
        ],
      });
      if (!postRes.ok) return;

      setBankTransactions((prev) => {
        const next = prev.map((t) =>
          t.id === txnId
            ? {
                ...t,
                reconciled: true,
                matchStatus: 'review' as const,
                suspenseRouted: true,
                matchedReceipt: 'حساب وسيط 2190',
              }
            : t
        );
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`توجيه حركة بنكية ${txnId} إلى الحساب الوسيط 2190`, txnId, 'محاسبة', 'تغيير حالة');
      showToast('تم ترحيل الحركة غير المحددة إلى الحساب الوسيط 2190');
    },
    [appendActivity, bankTransactions, postJournalInternal, resolveBank, role, showToast, todayIso]
  );

  const transferBetweenBanks = useCallback(
    (input: { fromBankId: string; toBankId: string; amount: number; reference?: string }): boolean => {
      if (!hasPermission(role, 'bank_accounts', 'edit') && !hasPermission(role, 'bank_accounts', 'approve')) {
        showToast('لا تملك صلاحية تنفيذ تحويلات بنكية داخلية');
        return false;
      }
      if (input.fromBankId === input.toBankId) {
        showToast('يرجى اختيار حسابين بنكيين مختلفين');
        return false;
      }
      const amount = Number(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast('مبلغ التحويل يجب أن يكون أكبر من صفر');
        return false;
      }
      const fromBank = resolveBank(input.fromBankId);
      const toBank = resolveBank(input.toBankId);
      const ref = input.reference?.trim() || `TRF-${Date.now().toString().slice(-5)}`;

      const postRes = postJournalInternal({
        date: todayIso,
        description: `تحويل بنكي داخلي من ${fromBank.bankName} إلى ${toBank.bankName} (${ref})`,
        sourceType: 'transfer',
        sourceId: ref,
        costCenter: 'الخزينة والبنوك',
        lines: [
          { accountCode: toBank.glCode, debit: amount, credit: 0, costCenter: 'الخزينة والبنوك' },
          { accountCode: fromBank.glCode, debit: 0, credit: amount, costCenter: 'الخزينة والبنوك' },
        ],
      });
      if (!postRes.ok) return false;

      setBankTransactions((prev) => {
        const outTxn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}a`,
          bankId: fromBank.id,
          bankName: fromBank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'تحويل داخلي',
          description: `تحويل داخلي صادر إلى ${toBank.bankName}`,
          reference: ref,
          amount,
          reconciled: true,
          matchStatus: 'matched',
          isInternalTransfer: true,
        };
        const inTxn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}b`,
          bankId: toBank.id,
          bankName: toBank.bankName,
          date: todayIso,
          type: 'deposit',
          category: 'تحويل داخلي',
          description: `تحويل داخلي وارد من ${fromBank.bankName}`,
          reference: ref,
          amount,
          reconciled: true,
          matchStatus: 'matched',
          isInternalTransfer: true,
        };
        const next = [inTxn, outTxn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });

      appendActivity(`تحويل داخلي بمبلغ ${amount.toLocaleString('en-US')} ر.س من ${fromBank.bankName} إلى ${toBank.bankName}`, ref, 'محاسبة', 'إضافة');
      showToast(`تم تنفيذ التحويل الداخلي (${ref}) وترحيل القيد`);
      return true;
    },
    [appendActivity, postJournalInternal, resolveBank, role, showToast, todayIso]
  );

  // ===================== ACCOUNTING MUTATIONS =====================
  const addJournalEntry = useCallback(
    async (input: {
      description: string;
      debitAccount?: string;
      creditAccount?: string;
      amount?: number;
      lines?: JournalLine[];
      costCenter: string;
      date?: string;
    }): Promise<JournalEntry | null> => {
      if (!hasPermission(role, 'journal_entries', 'create')) {
        showToast('لا تملك صلاحية إنشاء قيود يومية');
        return null;
      }
      const lines: JournalLine[] =
        input.lines && input.lines.length >= 2
          ? input.lines
          : [
              { accountCode: normalizeAccountCode(input.debitAccount || ''), debit: Number(input.amount) || 0, credit: 0, costCenter: input.costCenter },
              { accountCode: normalizeAccountCode(input.creditAccount || ''), debit: 0, credit: Number(input.amount) || 0, costCenter: input.costCenter },
            ];

      const canApprove = hasPermission(role, 'journal_entries', 'approve');
      const res = postJournalInternal({
        date: input.date || todayIso,
        description: input.description,
        sourceType: 'manual',
        costCenter: input.costCenter || 'الإدارة العامة',
        status: canApprove ? 'posted' : 'draft',
        lines,
      });
      if (!res.ok) return null;

      await appendActivity(`إنشاء قيد يومية ${res.entry.reference}`, res.entry.id, 'محاسبة', 'إضافة');
      showToast(
        canApprove
          ? `تم ترحيل القيد المحاسبي ${res.entry.reference}`
          : `تم حفظ القيد ${res.entry.reference} كمسودة بانتظار الاعتماد`
      );
      return res.entry;
    },
    [appendActivity, postJournalInternal, role, showToast, todayIso]
  );

  const approveJournalEntry = useCallback(
    (journalId: string) => {
      if (!hasPermission(role, 'journal_entries', 'approve')) {
        showToast('اعتماد وترحيل القيود محصور بالمالك والمدير العام');
        return;
      }
      setJournals((prev) => {
        const next = prev.map((j) => (j.id === journalId ? { ...j, status: 'posted' as const } : j));
        saveLocal('journals', next);
        return next;
      });
      appendActivity(`اعتماد وترحيل القيد ${journalId}`, journalId, 'محاسبة', 'اعتماد');
      showToast(`تم اعتماد وترحيل القيد (${journalId})`);
    },
    [appendActivity, role, showToast]
  );

  const reverseJournalEntry = useCallback(
    (journalId: string) => {
      if (!hasPermission(role, 'journal_entries', 'create')) {
        showToast('لا تملك صلاحية إنشاء قيود عكسية');
        return;
      }
      const orig = journals.find((j) => j.id === journalId);
      if (!orig) return;
      if (orig.reversedBy) {
        showToast('تم عكس هذا القيد مسبقاً');
        return;
      }
      const revLines = buildReversalLines(orig);
      const res = postJournalInternal({
        date: todayIso,
        description: `قيد عكسي للقيد ${orig.reference}: ${orig.description}`,
        sourceType: 'reversal',
        sourceId: orig.id,
        costCenter: orig.costCenter,
        status: 'posted',
        reversedRef: orig.reference,
        lines: revLines,
      });
      if (!res.ok) return;

      setJournals((prev) => {
        const next = prev.map((j) => (j.id === orig.id ? { ...j, reversedBy: res.entry.reference } : j));
        saveLocal('journals', next);
        return next;
      });
      appendActivity(`إنشاء قيد عكسي للقيد ${orig.reference}`, res.entry.id, 'محاسبة', 'إضافة');
      showToast(`تم إنشاء القيد العكسي ${res.entry.reference} دون تعديل القيد الأصلي`);
    },
    [appendActivity, journals, postJournalInternal, role, showToast, todayIso]
  );

  const addAccountNode = useCallback(
    (input: { code: string; name: string; category: AccountCategory; parentCode: string }): boolean => {
      if (!hasPermission(role, 'journal_entries', 'create')) {
        showToast('لا تملك صلاحية تعديل دليل الحسابات');
        return false;
      }
      const code = input.code.trim();
      const name = input.name.trim();
      if (!/^\d{4,6}$/.test(code)) {
        showToast('كود الحساب يجب أن يتكون من 4 إلى 6 أرقام');
        return false;
      }
      if (name.length < 2) {
        showToast('يرجى إدخال اسم واضح للحساب');
        return false;
      }
      if (accountCatalog.some((a) => a.code === code)) {
        showToast(`كود الحساب (${code}) مستخدم بالفعل في دليل الحسابات`);
        return false;
      }
      const normalSide: 'debit' | 'credit' =
        input.category === 'الأصول' || input.category === 'المصروفات' ? 'debit' : 'credit';

      const nextNode: AccountTemplate = {
        code,
        name,
        category: input.category,
        parentCode: input.parentCode,
        isPostable: true,
        normalSide,
      };
      setAccountCatalog((prev) => {
        const next = [...prev, nextNode].sort((a, b) => a.code.localeCompare(b.code));
        saveLocal('accountCatalog', next);
        return next;
      });
      appendActivity(`إضافة حساب جديد إلى دليل الحسابات: ${code} — ${name}`, code, 'محاسبة', 'إضافة');
      showToast(`تمت إضافة الحساب ${code} — ${name}`);
      return true;
    },
    [accountCatalog, appendActivity, role, showToast]
  );

  const closeAccountingPeriod = useCallback(
    (periodId: string) => {
      if (!hasPermission(role, 'journal_entries', 'approve')) {
        showToast('إقفال الفترات المحاسبية محصور بالإدارة العليا');
        return;
      }
      const check = canCloseAccountingPeriod(accountingPeriods, periodId);
      if (!check.allowed) {
        showToast(check.reason || 'لا يمكن إقفال هذه الفترة حالياً');
        return;
      }
      setAccountingPeriods((prev) => {
        const next = prev.map((p) =>
          p.id === periodId ? { ...p, status: 'closed' as const, closedDate: todayIso } : p
        );
        saveLocal('accountingPeriods', next);
        return next;
      });
      appendActivity(`إقفال الفترة المحاسبية ${periodId}`, periodId, 'محاسبة', 'اعتماد');
      showToast(`تم إقفال الفترة المحاسبية ${periodId} بنجاح`);
    },
    [accountingPeriods, appendActivity, role, showToast, todayIso]
  );

  const reopenAccountingPeriod = useCallback(
    (periodId: string) => {
      if (role !== 'owner') {
        showToast('إعادة فتح فترة مقفلة محصورة بمالك الشركة فقط');
        return;
      }
      setAccountingPeriods((prev) => {
        const next = prev.map((p) =>
          p.id === periodId ? { ...p, status: 'open' as const, closedDate: undefined } : p
        );
        saveLocal('accountingPeriods', next);
        return next;
      });
      appendActivity(`إعادة فتح الفترة المحاسبية ${periodId}`, periodId, 'محاسبة', 'تغيير حالة');
      showToast(`تمت إعادة فتح الفترة المحاسبية ${periodId}`);
    },
    [appendActivity, role, showToast]
  );

  const setProjectAllocationBasis = useCallback(
    (projectId: string, basis: CostAllocationBasis) => {
      if (!hasPermission(role, 'project_costs', 'edit')) {
        showToast('تعديل أساس توزيع التكاليف متاح للمحاسب والإدارة العليا');
        return;
      }
      setProjectAllocationBasisState((prev) => {
        const next = { ...prev, [projectId]: basis };
        saveLocal('allocationBasis', next);
        return next;
      });
      showToast('تم تحديث أساس توزيع تكلفة المشروع');
    },
    [role, showToast]
  );

  // ===================== OPERATIONS & HR MUTATIONS =====================
  const approveCommission = useCallback(
    (commissionId: string) => {
      if (!hasPermission(role, 'payroll_commissions', 'approve')) {
        showToast('لا تملك صلاحية اعتماد العمولات');
        return;
      }
      setCommissions((prev) => {
        const next = prev.map((c) =>
          c.id === commissionId ? { ...c, status: 'approved' as const, approvedAt: todayIso } : c
        );
        saveLocal('commissions', next);
        return next;
      });
      appendActivity(`اعتماد صرف العمولة ${commissionId}`, commissionId, 'محاسبة', 'اعتماد');
      showToast(`تم اعتماد العمولة ${commissionId}`);
    },
    [appendActivity, role, showToast, todayIso]
  );

  const payCommission = useCallback(
    (commissionId: string) => {
      if (!hasPermission(role, 'payroll_commissions', 'approve') && !hasPermission(role, 'payroll_commissions', 'edit')) {
        showToast('لا تملك صلاحية صرف العمولات');
        return;
      }
      const target = commissions.find((c) => c.id === commissionId);
      if (!target || target.status === 'paid') return;
      const bank = banks[2] || banks[0];
      const postRes = postJournalInternal({
        date: todayIso,
        description: `صرف عمولة مبيعات ${target.contractNumber} — ${target.beneficiary}`,
        sourceType: 'commission',
        sourceId: commissionId,
        costCenter: 'إدارة المبيعات',
        lines: [
          { accountCode: '2108', debit: target.amount, credit: 0, costCenter: 'إدارة المبيعات' },
          { accountCode: bank.glCode, debit: 0, credit: target.amount, costCenter: 'إدارة المبيعات' },
        ],
      });
      if (!postRes.ok) return;

      setCommissions((prev) => {
        const next = prev.map((c) =>
          c.id === commissionId ? { ...c, status: 'paid' as const, paidAt: todayIso } : c
        );
        saveLocal('commissions', next);
        return next;
      });
      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'رواتب وعمولات',
          description: `صرف عمولة ${target.beneficiary} (${target.contractNumber})`,
          reference: `COMM-${target.contractNumber}`,
          amount: target.amount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`صرف العمولة ${commissionId} بمبلغ ${target.amount.toLocaleString('en-US')} ر.س`, commissionId, 'محاسبة', 'اعتماد');
      showToast(`تم صرف العمولة ${commissionId} وترحيل القيد البنكي`);
    },
    [appendActivity, banks, commissions, postJournalInternal, role, showToast, todayIso]
  );

  const addVendor = useCallback(
    (input: { name: string; specialty: string; crNumber: string; phone?: string }) => {
      if (!hasPermission(role, 'vendors_invoices', 'create')) {
        showToast('لا تملك صلاحية إضافة موردين');
        return;
      }
      const v: Vendor = {
        id: `vnd-${Date.now().toString().slice(-4)}`,
        name: input.name.trim(),
        specialty: input.specialty.trim(),
        crNumber: input.crNumber.trim(),
        phone: input.phone?.trim(),
        activeContracts: 1,
        totalBilled: 0,
        balanceDue: 0,
        rating: 4.8,
      };
      setVendors((prev) => {
        const next = [v, ...prev];
        saveLocal('vendors', next);
        return next;
      });
      appendActivity(`إضافة مورد / مقاول جديد: ${v.name}`, v.id, 'محاسبة', 'إضافة');
      showToast(`تمت إضافة المورد ${v.name}`);
    },
    [appendActivity, role, showToast]
  );

  const addVendorInvoice = useCallback(
    (input: {
      vendorId: string;
      projectId: string;
      costCategory: ProjectCostRecord['category'];
      amount: number;
      retentionPct: number;
      dueDate: string;
    }) => {
      if (!hasPermission(role, 'vendors_invoices', 'create')) {
        showToast('لا تملك صلاحية تسجيل مستخلصات وفواتير الموردين');
        return;
      }
      const vendor = vendors.find((v) => v.id === input.vendorId);
      const proj = projects.find((p) => p.id === input.projectId);
      if (!vendor || !proj || input.amount <= 0) return;

      const retention = Math.round((input.amount * Math.max(0, Math.min(20, input.retentionPct))) / 100);
      const vatInput = Math.round(input.amount * 0.15);
      const payable = input.amount - retention + vatInput;
      const invNo = `INV-V-2026-${String(410 + vendorInvoices.length).padStart(4, '0')}`;

      const postRes = postJournalInternal({
        date: todayIso,
        description: `مستخلص مقاول ${invNo} — ${vendor.name} (${proj.name})`,
        sourceType: 'vendor_invoice',
        sourceId: invNo,
        costCenter: proj.name,
        lines: [
          { accountCode: '1201', debit: input.amount, credit: 0, projectId: proj.id, costCenter: proj.name },
          { accountCode: '1105', debit: vatInput, credit: 0, projectId: proj.id, costCenter: proj.name },
          { accountCode: '2101', debit: 0, credit: payable, projectId: proj.id, costCenter: proj.name },
          ...(retention > 0
            ? [{ accountCode: '2104', debit: 0, credit: retention, projectId: proj.id, costCenter: proj.name }]
            : []),
        ],
      });
      if (!postRes.ok) return;

      const inv: VendorInvoice = {
        id: `vinv-${Date.now().toString().slice(-5)}`,
        invoiceNo: invNo,
        vendorId: vendor.id,
        vendorName: vendor.name,
        projectId: proj.id,
        projectName: proj.name,
        costCategory: input.costCategory,
        issueDate: todayIso,
        dueDate: input.dueDate || addDaysIso(todayIso, 30),
        amount: payable,
        retention,
        paidAmount: 0,
        status: 'مستحقة',
      };
      setVendorInvoices((prev) => {
        const next = [inv, ...prev];
        saveLocal('vendorInvoices', next);
        return next;
      });
      setVendors((prev) => {
        const next = prev.map((v) =>
          v.id === vendor.id
            ? { ...v, totalBilled: v.totalBilled + payable, balanceDue: v.balanceDue + payable }
            : v
        );
        saveLocal('vendors', next);
        return next;
      });
      setProjectCosts((prev) => {
        const pc: ProjectCostRecord = {
          id: `PC-2026-${String(prev.length + 1).padStart(3, '0')}`,
          date: todayIso,
          projectId: proj.id,
          projectName: proj.name,
          category: input.costCategory,
          vendorName: vendor.name,
          reference: invNo,
          amount: input.amount,
          status: 'مرحل',
        };
        const next = [pc, ...prev];
        saveLocal('projectCosts', next);
        return next;
      });

      appendActivity(`تسجيل مستخلص ${invNo} للمقاول ${vendor.name}`, invNo, 'محاسبة', 'إضافة');
      showToast(`تم تسجيل المستخلص ${invNo} وترحيله على تكلفة المشروع`);
    },
    [appendActivity, postJournalInternal, projects, role, showToast, todayIso, vendorInvoices.length, vendors]
  );

  const payVendorInvoice = useCallback(
    (invoiceId: string, bankAccountId?: string) => {
      if (!hasPermission(role, 'vendors_invoices', 'approve') && !hasPermission(role, 'vendors_invoices', 'edit')) {
        showToast('لا تملك صلاحية سداد فواتير الموردين');
        return;
      }
      const inv = vendorInvoices.find((v) => v.id === invoiceId);
      if (!inv || inv.status === 'مسددة') return;
      const bank = resolveBank(bankAccountId || banks[1]?.id);
      const remaining = Math.max(0, inv.amount - (inv.paidAmount || 0));
      if (remaining <= 0) return;

      const postRes = postJournalInternal({
        date: todayIso,
        description: `سداد مستخلص ${inv.invoiceNo} — ${inv.vendorName}`,
        sourceType: 'vendor_payment',
        sourceId: inv.invoiceNo,
        costCenter: inv.projectName,
        lines: [
          { accountCode: '2101', debit: remaining, credit: 0, projectId: inv.projectId, costCenter: inv.projectName },
          { accountCode: bank.glCode, debit: 0, credit: remaining, projectId: inv.projectId, costCenter: inv.projectName },
        ],
      });
      if (!postRes.ok) return;

      setVendorInvoices((prev) => {
        const next = prev.map((v) =>
          v.id === invoiceId ? { ...v, paidAmount: v.amount, status: 'مسددة' as const } : v
        );
        saveLocal('vendorInvoices', next);
        return next;
      });
      setVendors((prev) => {
        const next = prev.map((v) =>
          v.id === inv.vendorId || v.name === inv.vendorName
            ? { ...v, balanceDue: Math.max(0, v.balanceDue - remaining) }
            : v
        );
        saveLocal('vendors', next);
        return next;
      });
      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'سداد مورد',
          description: `سداد مستخلص ${inv.invoiceNo} — ${inv.vendorName}`,
          reference: `PAY-${inv.invoiceNo}`,
          amount: remaining,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`سداد فاتورة المورد ${inv.invoiceNo} بمبلغ ${remaining.toLocaleString('en-US')} ر.س`, inv.invoiceNo, 'محاسبة', 'اعتماد');
      showToast(`تم سداد المستخلص ${inv.invoiceNo} وترحيل القيد البنكي`);
    },
    [appendActivity, banks, postJournalInternal, resolveBank, role, showToast, todayIso, vendorInvoices]
  );

  const addExpense = useCallback(
    (input: {
      category: string;
      accountCode: string;
      costCenter: string;
      projectName: string;
      description: string;
      amount: number;
      bankAccountId: string;
    }) => {
      if (!hasPermission(role, 'vendors_invoices', 'create')) {
        showToast('لا تملك صلاحية تسجيل المصروفات');
        return;
      }
      if (input.amount <= 0) return;
      const bank = resolveBank(input.bankAccountId || banks[2]?.id);
      const expId = `exp-${Date.now().toString().slice(-4)}`;
      const postRes = postJournalInternal({
        date: todayIso,
        description: `مصروف (${input.category}): ${input.description}`,
        sourceType: 'expense',
        sourceId: expId,
        costCenter: input.costCenter || 'الإدارة العامة',
        lines: [
          { accountCode: normalizeAccountCode(input.accountCode || '5390'), debit: input.amount, credit: 0, costCenter: input.costCenter },
          { accountCode: bank.glCode, debit: 0, credit: input.amount, costCenter: input.costCenter },
        ],
      });
      if (!postRes.ok) return;

      const rec: ExpenseRecord = {
        id: expId,
        date: todayIso,
        category: input.category,
        accountCode: normalizeAccountCode(input.accountCode || '5390'),
        projectName: input.projectName || 'المقر الرئيسي',
        costCenter: input.costCenter || 'الإدارة العامة',
        description: input.description.trim(),
        amount: input.amount,
        bankAccountId: bank.id,
        approvedBy: ROLE_DEFINITIONS[role].userName,
        status: 'معتمد',
      };
      setExpenses((prev) => {
        const next = [rec, ...prev];
        saveLocal('expenses', next);
        return next;
      });
      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'مصروفات تشغيل',
          description: rec.description,
          reference: `EXP-${expId.toUpperCase()}`,
          amount: rec.amount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`تسجيل مصروف ${rec.category} بمبلغ ${rec.amount.toLocaleString('en-US')} ر.س`, expId, 'محاسبة', 'إضافة');
      showToast(`تم تسجيل المصروف وترحيل القيد المحاسبي`);
    },
    [appendActivity, banks, postJournalInternal, resolveBank, role, showToast, todayIso]
  );

  const createPayrollRun = useCallback(
    (month: string, label: string) => {
      if (!hasPermission(role, 'payroll_commissions', 'create')) {
        showToast('لا تملك صلاحية إنشاء مسير رواتب');
        return;
      }
      if (payrollRuns.some((r) => r.month === month)) {
        showToast(`يوجد مسير رواتب مسجل بالفعل لشهر ${month}`);
        return;
      }
      const activeEmps = employees.filter((e) => e.status === 'نشط');
      const grossTotal = activeEmps.reduce((s, e) => s + e.salary, 0);
      const advanceDeductions = advances
        .filter((a) => a.status === 'نشط')
        .reduce((s, a) => s + Math.min(a.monthlyDeduction, a.remainingAmount), 0);
      const run: PayrollRun = {
        id: `pr-${month}`,
        month,
        label: label || `مسير رواتب ${month}`,
        employeesCount: activeEmps.length,
        grossTotal,
        advanceDeductions,
        netTotal: grossTotal - advanceDeductions,
        status: 'مسودة',
        createdAt: todayIso,
      };
      setPayrollRuns((prev) => {
        const next = [run, ...prev];
        saveLocal('payrollRuns', next);
        return next;
      });
      appendActivity(`إنشاء مسودة ${run.label}`, run.id, 'محاسبة', 'إضافة');
      showToast(`تم إنشاء مسودة ${run.label} مع استقطاع السلف تلقائياً`);
    },
    [advances, appendActivity, employees, payrollRuns, role, showToast, todayIso]
  );

  const advancePayrollRun = useCallback(
    (runId: string) => {
      if (!hasPermission(role, 'payroll_commissions', 'approve')) {
        showToast('لا تملك صلاحية اعتماد أو صرف مسير الرواتب');
        return;
      }
      const run = payrollRuns.find((r) => r.id === runId);
      if (!run || run.status === 'مصروف') return;
      const bank = banks[2] || banks[0];

      if (run.status === 'مسودة') {
        // Accrual: Dr 5301 gross / Cr 1103 advanceDeductions + Cr 2107 netTotal
        const postRes = postJournalInternal({
          date: todayIso,
          description: `اعتماد استحقاق ${run.label}`,
          sourceType: 'payroll',
          sourceId: run.id,
          costCenter: 'الموارد البشرية',
          lines: [
            { accountCode: '5301', debit: run.grossTotal, credit: 0, costCenter: 'الموارد البشرية' },
            ...(run.advanceDeductions > 0
              ? [{ accountCode: '1103', debit: 0, credit: run.advanceDeductions, costCenter: 'الموارد البشرية' }]
              : []),
            { accountCode: '2107', debit: 0, credit: run.netTotal, costCenter: 'الموارد البشرية' },
          ],
        });
        if (!postRes.ok) return;

        setPayrollRuns((prev) => {
          const next = prev.map((r) => (r.id === runId ? { ...r, status: 'معتمد' as const } : r));
          saveLocal('payrollRuns', next);
          return next;
        });
        // Reduce active employee advances
        setAdvances((prev) => {
          const next = prev.map((a) => {
            if (a.status !== 'نشط') return a;
            const ded = Math.min(a.monthlyDeduction, a.remainingAmount);
            const rem = a.remainingAmount - ded;
            return { ...a, remainingAmount: rem, status: (rem <= 0 ? 'مسدد' : 'نشط') as EmployeeAdvance['status'] };
          });
          saveLocal('advances', next);
          return next;
        });
        appendActivity(`اعتماد استحقاق ${run.label}`, run.id, 'محاسبة', 'اعتماد');
        showToast(`تم اعتماد ${run.label} وترحيل قيد الاستحقاق واستقطاع السلف`);
      } else if (run.status === 'معتمد') {
        // Payout: Dr 2107 netTotal / Cr Bank
        const postRes = postJournalInternal({
          date: todayIso,
          description: `صرف بنكي ${run.label} (WPS)`,
          sourceType: 'payroll',
          sourceId: run.id,
          costCenter: 'الموارد البشرية',
          lines: [
            { accountCode: '2107', debit: run.netTotal, credit: 0, costCenter: 'الموارد البشرية' },
            { accountCode: bank.glCode, debit: 0, credit: run.netTotal, costCenter: 'الموارد البشرية' },
          ],
        });
        if (!postRes.ok) return;

        setPayrollRuns((prev) => {
          const next = prev.map((r) =>
            r.id === runId ? { ...r, status: 'مصروف' as const, paidAt: todayIso } : r
          );
          saveLocal('payrollRuns', next);
          return next;
        });
        setBankTransactions((prev) => {
          const txn: BankTransaction = {
            id: `btx-${Date.now().toString().slice(-4)}`,
            bankId: bank.id,
            bankName: bank.bankName,
            date: todayIso,
            type: 'withdrawal',
            category: 'رواتب وعمولات',
            description: `صرف ${run.label} (WPS)`,
            reference: `WPS-${run.month}`,
            amount: run.netTotal,
            reconciled: true,
            matchStatus: 'matched',
          };
          const next = [txn, ...prev];
          saveLocal('bankTxns', next);
          return next;
        });
        appendActivity(`صرف ${run.label} بمبلغ صافي ${run.netTotal.toLocaleString('en-US')} ر.س`, run.id, 'محاسبة', 'اعتماد');
        showToast(`تم صرف ${run.label} عبر البنك بنجاح`);
      }
    },
    [appendActivity, banks, payrollRuns, postJournalInternal, role, showToast, todayIso]
  );

  const addAdvance = useCallback(
    (input: { employeeId: string; totalAmount: number; monthlyDeduction: number; reason: string }) => {
      if (!hasPermission(role, 'payroll_commissions', 'create')) {
        showToast('لا تملك صلاحية صرف سلف موظفين');
        return;
      }
      const emp = employees.find((e) => e.id === input.employeeId);
      if (!emp || input.totalAmount <= 0) return;
      const bank = banks[2] || banks[0];
      const advId = `adv-${Date.now().toString().slice(-4)}`;

      const postRes = postJournalInternal({
        date: todayIso,
        description: `صرف سلفة موظف — ${emp.name}`,
        sourceType: 'advance',
        sourceId: advId,
        costCenter: 'الموارد البشرية',
        lines: [
          { accountCode: '1103', debit: input.totalAmount, credit: 0, costCenter: 'الموارد البشرية' },
          { accountCode: bank.glCode, debit: 0, credit: input.totalAmount, costCenter: 'الموارد البشرية' },
        ],
      });
      if (!postRes.ok) return;

      const adv: EmployeeAdvance = {
        id: advId,
        employeeId: emp.id,
        employeeName: emp.name,
        date: todayIso,
        totalAmount: input.totalAmount,
        monthlyDeduction: Math.max(500, Math.min(input.totalAmount, input.monthlyDeduction)),
        remainingAmount: input.totalAmount,
        reason: input.reason.trim() || 'سلفة موظف',
        status: 'نشط',
      };
      setAdvances((prev) => {
        const next = [adv, ...prev];
        saveLocal('advances', next);
        return next;
      });
      setBankTransactions((prev) => {
        const txn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: bank.id,
          bankName: bank.bankName,
          date: todayIso,
          type: 'withdrawal',
          category: 'رواتب وعمولات',
          description: `صرف سلفة للموظف ${emp.name}`,
          reference: `ADV-${advId.toUpperCase()}`,
          amount: input.totalAmount,
          reconciled: true,
          matchStatus: 'matched',
        };
        const next = [txn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });
      appendActivity(`صرف سلفة بمبلغ ${input.totalAmount.toLocaleString('en-US')} ر.س للموظف ${emp.name}`, advId, 'محاسبة', 'إضافة');
      showToast(`تم صرف السلفة للموظف ${emp.name} وترحيل القيد`);
    },
    [appendActivity, banks, employees, postJournalInternal, role, showToast, todayIso]
  );

  const runMonthlyDepreciation = useCallback(() => {
    if (!hasPermission(role, 'fixed_assets', 'edit')) {
      showToast('لا تملك صلاحية تشغيل الإهلاك الشهري');
      return;
    }
    const currentYm = todayIso.slice(0, 7);
    const eligible = fixedAssets.filter(
      (a) => a.status === 'نشط' && a.lastDepreciationMonth !== currentYm && a.accumulatedDepreciation < a.cost
    );
    if (eligible.length === 0) {
      showToast(`تم تشغيل إهلاك شهر ${currentYm} لجميع الأصول مسبقاً`);
      return;
    }
    let totalDep = 0;
    const updatedMap = new Map<string, number>();
    for (const asset of eligible) {
      const monthly = Math.round(asset.cost / asset.usefulLifeMonths);
      const remaining = Math.max(0, asset.cost - asset.accumulatedDepreciation);
      const charge = Math.min(monthly, remaining);
      if (charge > 0) {
        totalDep += charge;
        updatedMap.set(asset.id, charge);
      }
    }
    if (totalDep <= 0) return;

    const postRes = postJournalInternal({
      date: todayIso,
      description: `قيد إهلاك الأصول الثابتة الشهري — ${currentYm}`,
      sourceType: 'depreciation',
      sourceId: `dep-${currentYm}`,
      costCenter: 'الإدارة العامة',
      lines: [
        { accountCode: '5307', debit: totalDep, credit: 0, costCenter: 'الإدارة العامة' },
        { accountCode: '1390', debit: 0, credit: totalDep, costCenter: 'الإدارة العامة' },
      ],
    });
    if (!postRes.ok) return;

    setFixedAssets((prev) => {
      const next = prev.map((a) => {
        const charge = updatedMap.get(a.id);
        if (!charge) return a;
        const newAccum = a.accumulatedDepreciation + charge;
        return {
          ...a,
          accumulatedDepreciation: newAccum,
          lastDepreciationMonth: currentYm,
          status: (newAccum >= a.cost ? 'مهلك بالكامل' : 'نشط') as FixedAsset['status'],
        };
      });
      saveLocal('fixedAssets', next);
      return next;
    });
    appendActivity(`تشغيل إهلاك الأصول الثابتة لشهر ${currentYm} بمبلغ ${totalDep.toLocaleString('en-US')} ر.س`, `dep-${currentYm}`, 'محاسبة', 'اعتماد');
    showToast(`تم ترحيل إهلاك شهر ${currentYm} بمبلغ ${totalDep.toLocaleString('en-US')} ر.س`);
  }, [appendActivity, fixedAssets, postJournalInternal, role, showToast, todayIso]);

  const updateTaxCode = useCallback(
    (taxId: string, patch: Partial<TaxCodeItem>) => {
      if (!hasPermission(role, 'settings', 'edit') && !hasPermission(role, 'journal_entries', 'approve')) {
        showToast('لا تملك صلاحية تعديل إعدادات الضرائب');
        return;
      }
      setTaxCodes((prev) => {
        const next = prev.map((t) => (t.id === taxId ? { ...t, ...patch } : t));
        saveLocal('taxCodes', next);
        return next;
      });
      showToast('تم تحديث إعداد كود الضريبة');
    },
    [role, showToast]
  );

  const addEmployee = useCallback(
    (input: {
      name: string;
      roleId: RoleId;
      department: string;
      branch: string;
      email: string;
      phone: string;
      salary: number;
      commissionRate: number;
      targetSales?: number;
    }) => {
      if (!hasPermission(role, 'employees', 'create')) {
        showToast('لا تملك صلاحية إضافة موظفين');
        return;
      }
      const emp: Employee = {
        id: `emp-${String(employees.length + 1).padStart(2, '0')}`,
        name: input.name.trim(),
        roleId: input.roleId,
        department: input.department.trim(),
        branch: input.branch.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        salary: Number(input.salary) || 0,
        commissionRate: Number(input.commissionRate) || 0,
        targetSales: input.targetSales ? Number(input.targetSales) : undefined,
        salesAchieved: 0,
        dealsClosed: 0,
        status: 'نشط',
      };
      setEmployees((prev) => {
        const next = [emp, ...prev];
        saveLocal('employees', next);
        return next;
      });
      appendActivity(`إضافة موظف جديد: ${emp.name}`, emp.id, 'نظام', 'إضافة');
      showToast(`تمت إضافة الموظف ${emp.name}`);
    },
    [appendActivity, employees.length, role, showToast]
  );

  // ===================== SETTINGS & BACKUP =====================
  const updateBusinessSettings = useCallback(
    (patch: Partial<ErpBusinessSettings>) => {
      if (!hasPermission(role, 'settings', 'edit')) {
        showToast('تعديل الإعدادات محصور بمالك الشركة فقط');
        return;
      }
      setBusinessSettings((prev) => {
        const next = { ...prev, ...patch };
        saveLocal('businessSettings', next);
        return next;
      });
      appendActivity('تحديث إعدادات النظام وقواعد العمل', 'settings', 'نظام', 'تغيير حالة');
      showToast('تم حفظ إعدادات النظام بنجاح');
    },
    [appendActivity, role, showToast]
  );

  const exportJsonBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: CURRENT_SCHEMA_VERSION,
      brand: BRANDING.tradeName,
      businessSettings,
      units,
      customers,
      followups,
      interactions,
      opportunities,
      reservations,
      contracts,
      installments: rawInstallments,
      receipts,
      banks: rawBanks,
      bankTransactions,
      accountCatalog,
      journals,
      accountingPeriods,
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
      activities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vortx-erp-backup-${todayIso}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    appendActivity('تصدير نسخة احتياطية كاملة للنظام (JSON)', 'backup', 'نظام', 'تصدير');
    showToast('تم تصدير النسخة الاحتياطية بنجاح');
  }, [
    accountCatalog,
    accountingPeriods,
    activities,
    advances,
    appendActivity,
    bankTransactions,
    businessSettings,
    commissions,
    contracts,
    customers,
    employees,
    expenses,
    fixedAssets,
    followups,
    interactions,
    journals,
    opportunities,
    payrollRuns,
    projectCosts,
    rawBanks,
    rawInstallments,
    receipts,
    reservations,
    showToast,
    taxCodes,
    todayIso,
    units,
    vendorInvoices,
    vendors,
  ]);

  const importJsonBackup = useCallback(
    (jsonText: string): boolean => {
      if (!hasPermission(role, 'settings', 'edit')) {
        showToast('استعادة النسخ الاحتياطية محصورة بمالك الشركة فقط');
        return false;
      }
      try {
        const data = JSON.parse(jsonText);
        if (!data || !Array.isArray(data.journals) || !Array.isArray(data.customers)) {
          showToast('ملف النسخة الاحتياطية غير صالح');
          return false;
        }
        if (data.businessSettings) { setBusinessSettings(data.businessSettings); saveLocal('businessSettings', data.businessSettings); }
        if (Array.isArray(data.units)) { setUnits(data.units); saveLocal('units', data.units); }
        if (Array.isArray(data.customers)) { setCustomers(data.customers); saveLocal('customers', data.customers); }
        if (Array.isArray(data.followups)) { setFollowups(data.followups); saveLocal('followups', data.followups); }
        if (Array.isArray(data.interactions)) { setInteractions(data.interactions); saveLocal('interactions', data.interactions); }
        if (Array.isArray(data.opportunities)) { setOpportunities(data.opportunities); saveLocal('opportunities', data.opportunities); }
        if (Array.isArray(data.reservations)) { setReservations(data.reservations); saveLocal('reservations', data.reservations); }
        if (Array.isArray(data.contracts)) { setContracts(data.contracts); saveLocal('contracts', data.contracts); }
        if (Array.isArray(data.installments)) { setInstallments(data.installments); saveLocal('installments', data.installments); }
        if (Array.isArray(data.receipts)) { setReceipts(data.receipts); saveLocal('receipts', data.receipts); }
        if (Array.isArray(data.banks)) { setBanks(data.banks); saveLocal('banks', data.banks); }
        if (Array.isArray(data.bankTransactions)) { setBankTransactions(data.bankTransactions); saveLocal('bankTxns', data.bankTransactions); }
        if (Array.isArray(data.accountCatalog)) { setAccountCatalog(data.accountCatalog); saveLocal('accountCatalog', data.accountCatalog); }
        if (Array.isArray(data.journals)) { setJournals(data.journals); saveLocal('journals', data.journals); }
        if (Array.isArray(data.accountingPeriods)) { setAccountingPeriods(data.accountingPeriods); saveLocal('accountingPeriods', data.accountingPeriods); }
        if (Array.isArray(data.commissions)) { setCommissions(data.commissions); saveLocal('commissions', data.commissions); }
        if (Array.isArray(data.vendors)) { setVendors(data.vendors); saveLocal('vendors', data.vendors); }
        if (Array.isArray(data.vendorInvoices)) { setVendorInvoices(data.vendorInvoices); saveLocal('vendorInvoices', data.vendorInvoices); }
        if (Array.isArray(data.expenses)) { setExpenses(data.expenses); saveLocal('expenses', data.expenses); }
        if (Array.isArray(data.employees)) { setEmployees(data.employees); saveLocal('employees', data.employees); }
        if (Array.isArray(data.payrollRuns)) { setPayrollRuns(data.payrollRuns); saveLocal('payrollRuns', data.payrollRuns); }
        if (Array.isArray(data.advances)) { setAdvances(data.advances); saveLocal('advances', data.advances); }
        if (Array.isArray(data.fixedAssets)) { setFixedAssets(data.fixedAssets); saveLocal('fixedAssets', data.fixedAssets); }
        if (Array.isArray(data.taxCodes)) { setTaxCodes(data.taxCodes); saveLocal('taxCodes', data.taxCodes); }
        if (Array.isArray(data.projectCosts)) { setProjectCosts(data.projectCosts); saveLocal('projectCosts', data.projectCosts); }
        showToast('تمت استعادة النسخة الاحتياطية بنجاح');
        return true;
      } catch {
        showToast('تعذر قراءة ملف النسخة الاحتياطية');
        return false;
      }
    },
    [role, showToast]
  );

  const resetDemoData = useCallback(() => {
    const keys = [
      'units', 'customers', 'followups', 'interactions', 'opportunities', 'reservations',
      'contracts', 'installments', 'receipts', 'banks', 'bankTxns', 'accountCatalog',
      'journals', 'accountingPeriods', 'commissions', 'businessSettings', 'allocationBasis',
      'vendors', 'vendorInvoices', 'expenses', 'employees', 'payrollRuns', 'advances',
      'fixedAssets', 'taxCodes', 'projectCosts', 'activities',
    ];
    keys.forEach((k) => {
      try {
        window.localStorage.removeItem(STORAGE_KEY_PREFIX + k);
        window.localStorage.removeItem(BRANDING.legacyStoragePrefix + k);
      } catch {
        // ignore
      }
    });
    setUnits(SEED_UNITS);
    setCustomers(SEED_CUSTOMERS);
    setFollowups(SEED_FOLLOWUPS);
    setInteractions(SEED_INTERACTIONS);
    setOpportunities(SEED_OPPORTUNITIES);
    setReservations(SEED_RESERVATIONS);
    setContracts(SEED_CONTRACTS);
    setInstallments(SEED_INSTALLMENTS);
    setReceipts(SEED_RECEIPTS);
    setBanks(SEED_BANKS);
    setBankTransactions(SEED_BANK_TXNS);
    setAccountCatalog(CHART_OF_ACCOUNTS_TEMPLATE);
    setJournals(SEED_JOURNALS);
    setAccountingPeriods(SEED_PERIODS);
    setCommissions(SEED_COMMISSIONS);
    setBusinessSettings(SEED_BUSINESS_SETTINGS);
    setProjectAllocationBasisState({});
    setVendors(SEED_VENDORS);
    setVendorInvoices(SEED_VENDOR_INVOICES);
    setExpenses(SEED_EXPENSES);
    setEmployees(SEED_EMPLOYEES);
    setPayrollRuns(SEED_PAYROLL_RUNS);
    setAdvances(SEED_ADVANCES);
    setFixedAssets(SEED_FIXED_ASSETS);
    setTaxCodes(SEED_TAX_CODES);
    setProjectCosts(SEED_PROJECT_COSTS);
    setActivities(SEED_ACTIVITY_LOGS);
    showToast('تمت إعادة تعيين جميع البيانات التجريبية والأرصدة المحاسبية');
  }, [showToast]);

  const searchParams = useMemo(() => new URLSearchParams(urlState.search), [urlState.search]);

  const value = useMemo<ErpContextValue>(
    () => ({
      pathname: urlState.pathname,
      searchParams,
      navigate,
      todayIso,
      role,
      setRole,
      theme,
      toggleTheme,
      user,
      authReady,
      cloudSynced,
      loginWithGoogle,
      logout,
      activeModal,
      setActiveModal,
      modalContext,
      openModalWithContext,
      spotlightOpen,
      setSpotlightOpen,
      toastMessage,
      showToast,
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
      bankTransactions,
      accounts,
      accountCatalog,
      journals,
      accountingPeriods: livePeriods,
      commissions,
      businessSettings,
      projectAllocationBasis,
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
      activities,
      badges,
      addCustomer,
      updateCustomerStage,
      deleteCustomer,
      addFollowup,
      completeFollowup,
      addInteraction,
      advanceOpportunityStage,
      addReservation,
      approveReservation,
      extendReservation,
      cancelReservation,
      createContract,
      convertReservationToContract,
      cancelContract,
      toggleBlockUnit,
      recordCollection,
      approveReceipt,
      bounceOrCancelReceipt,
      reconcileBankTransaction,
      routeBankTxnToSuspense,
      transferBetweenBanks,
      addJournalEntry,
      approveJournalEntry,
      reverseJournalEntry,
      addAccountNode,
      closeAccountingPeriod,
      reopenAccountingPeriod,
      setProjectAllocationBasis,
      approveCommission,
      payCommission,
      addVendor,
      addVendorInvoice,
      payVendorInvoice,
      addExpense,
      createPayrollRun,
      advancePayrollRun,
      addAdvance,
      runMonthlyDepreciation,
      updateTaxCode,
      addEmployee,
      updateBusinessSettings,
      exportJsonBackup,
      importJsonBackup,
      resetDemoData,
    }),
    [
      urlState.pathname, searchParams, navigate, todayIso, role, setRole, theme, toggleTheme,
      user, authReady, cloudSynced, loginWithGoogle, logout, activeModal, modalContext,
      openModalWithContext, spotlightOpen, toastMessage, showToast, projects, buildings, units,
      customers, followups, interactions, opportunities, reservations, contracts, installments,
      receipts, banks, bankTransactions, accounts, accountCatalog, journals, livePeriods,
      commissions, businessSettings, projectAllocationBasis, vendors, vendorInvoices, expenses,
      employees, payrollRuns, advances, fixedAssets, taxCodes, projectCosts, budgets, activities,
      badges, addCustomer, updateCustomerStage, deleteCustomer, addFollowup, completeFollowup,
      addInteraction, advanceOpportunityStage, addReservation, approveReservation, extendReservation,
      cancelReservation, createContract, convertReservationToContract, cancelContract, toggleBlockUnit,
      recordCollection, approveReceipt, bounceOrCancelReceipt, reconcileBankTransaction,
      routeBankTxnToSuspense, transferBetweenBanks, addJournalEntry, approveJournalEntry,
      reverseJournalEntry, addAccountNode, closeAccountingPeriod, reopenAccountingPeriod,
      setProjectAllocationBasis, approveCommission, payCommission, addVendor, addVendorInvoice,
      payVendorInvoice, addExpense, createPayrollRun, advancePayrollRun, addAdvance,
      runMonthlyDepreciation, updateTaxCode, addEmployee, updateBusinessSettings, exportJsonBackup,
      importJsonBackup, resetDemoData,
    ]
  );

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used within ErpProvider');
  return ctx;
}
