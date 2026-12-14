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
import {
  SEED_ACCOUNTS,
  SEED_ACTIVITIES,
  SEED_BANK_TXNS,
  SEED_BANKS,
  SEED_BUILDINGS,
  SEED_CONTRACTS,
  SEED_CUSTOMERS,
  SEED_EMPLOYEES,
  SEED_EXPENSES,
  SEED_FOLLOWUPS,
  SEED_INSTALLMENTS,
  SEED_INTERACTIONS,
  SEED_JOURNALS,
  SEED_OPPORTUNITIES,
  SEED_PROJECTS,
  SEED_RECEIPTS,
  SEED_RESERVATIONS,
  SEED_UNITS,
  SEED_VENDOR_INVOICES,
  SEED_VENDORS,
} from '../data/seedData';
import { ROLE_DEFINITIONS } from '../data/sitemap';
import {
  AccountNode,
  ActivityLog,
  BankAccount,
  BankTransaction,
  Building,
  Contract,
  Customer,
  CustomerStage,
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
  RoleId,
  Unit,
  Vendor,
  VendorInvoice,
} from '../types/erp';
import {
  canRoleAccessPath,
  generateCustomerId,
  generateJournalId,
  generateReceiptIds,
  generateReservationId,
  resolveRouteFromLocation,
  shouldUseHashRouting,
} from '../utils/erpLogic';

export type ActiveModalType = null | 'add_customer' | 'record_collection' | 'add_reservation' | 'add_journal';

interface ErpContextValue {
  // Navigation
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;

  // Role & Theme
  role: RoleId;
  setRole: (role: RoleId) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Auth & Cloud sync
  user: User | null;
  authReady: boolean;
  cloudSynced: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  // Modals & Spotlight
  activeModal: ActiveModalType;
  setActiveModal: (modal: ActiveModalType) => void;
  modalContext: { unitId?: string; customerId?: string } | null;
  openModalWithContext: (modal: ActiveModalType, ctx?: { unitId?: string; customerId?: string }) => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Data collections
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
  journals: JournalEntry[];
  vendors: Vendor[];
  vendorInvoices: VendorInvoice[];
  expenses: ExpenseRecord[];
  employees: Employee[];
  activities: ActivityLog[];

  // Dynamic sidebar badge counts
  badges: {
    followups: number;
    dueToday: number;
    overdue: number;
    reconciliation: number;
  };

  // End-to-end mutations
  addCustomer: (input: {
    name: string;
    phone: string;
    email?: string;
    stage: CustomerStage;
    source: string;
    projectId: string;
    budget: number;
    city?: string;
  }) => Promise<Customer>;
  recordCollection: (input: {
    customerId: string;
    unitId: string;
    amount: number;
    method: Receipt['method'];
    bankAccount: string;
    installmentId?: string;
    notes?: string;
  }) => Promise<Receipt>;
  addReservation: (input: {
    customerId: string;
    unitId: string;
    depositAmount: number;
  }) => Promise<Reservation>;
  addJournalEntry: (input: {
    description: string;
    debitAccount: string;
    creditAccount: string;
    amount: number;
    costCenter: string;
  }) => Promise<JournalEntry>;
  reconcileBankTransaction: (txnId: string) => void;
  completeFollowup: (followupId: string) => void;
  advanceOpportunityStage: (oppId: string, nextStage: Opportunity['stage']) => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

const STORAGE_KEY_PREFIX = 'difaf_erp_v1_';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T) {
  try {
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
  const [modalContext, setModalContext] = useState<{ unitId?: string; customerId?: string } | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Core state collections (seeded deterministically, persisted locally + synced to Firestore when authenticated)
  const [projects] = useState<Project[]>(SEED_PROJECTS);
  const [buildings] = useState<Building[]>(SEED_BUILDINGS);
  const [units, setUnits] = useState<Unit[]>(() => loadLocal('units', SEED_UNITS));
  const [customers, setCustomers] = useState<Customer[]>(() => loadLocal('customers', SEED_CUSTOMERS));
  const [followups, setFollowups] = useState<Followup[]>(() => loadLocal('followups', SEED_FOLLOWUPS));
  const [interactions] = useState<Interaction[]>(SEED_INTERACTIONS);
  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => loadLocal('opportunities', SEED_OPPORTUNITIES));
  const [reservations, setReservations] = useState<Reservation[]>(() => loadLocal('reservations', SEED_RESERVATIONS));
  const [contracts] = useState<Contract[]>(SEED_CONTRACTS);
  const [installments, setInstallments] = useState<Installment[]>(() => loadLocal('installments', SEED_INSTALLMENTS));
  const [receipts, setReceipts] = useState<Receipt[]>(() => loadLocal('receipts', SEED_RECEIPTS));
  const [banks, setBanks] = useState<BankAccount[]>(() => loadLocal('banks', SEED_BANKS));
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>(() => loadLocal('bankTxns', SEED_BANK_TXNS));
  const [accounts] = useState<AccountNode[]>(SEED_ACCOUNTS);
  const [journals, setJournals] = useState<JournalEntry[]>(() => loadLocal('journals', SEED_JOURNALS));
  const [vendors] = useState<Vendor[]>(SEED_VENDORS);
  const [vendorInvoices] = useState<VendorInvoice[]>(SEED_VENDOR_INVOICES);
  const [expenses] = useState<ExpenseRecord[]>(SEED_EXPENSES);
  const [employees] = useState<Employee[]>(SEED_EMPLOYEES);
  const [activities, setActivities] = useState<ActivityLog[]>(() => loadLocal('activities', SEED_ACTIVITIES));

  // Track badge adjustments relative to live sitemap baselines (45, 2, 202, 140)
  const [badgeDeltas, setBadgeDeltas] = useState(() =>
    loadLocal('badgeDeltas', { followups: 0, dueToday: 0, overdue: 0, reconciliation: 0 })
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Apply Tailwind dark class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveLocal('theme', theme);
  }, [theme]);

  // Browser history & hash routing sync (supports both standard paths and GitHub Pages subpaths)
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

  // Keyboard shortcut Cmd/Ctrl + K for Spotlight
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

  // Firebase startup connection check + auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          // Load user's saved cloud records (bounded by limit(50) & ownerId)
          const [custSnap, recSnap, resSnap, jeSnap] = await Promise.all([
            getDocs(query(collection(db, 'customers'), where('ownerId', '==', firebaseUser.uid), limit(50))),
            getDocs(query(collection(db, 'receipts'), where('ownerId', '==', firebaseUser.uid), limit(50))),
            getDocs(query(collection(db, 'reservations'), where('ownerId', '==', firebaseUser.uid), limit(50))),
            getDocs(query(collection(db, 'journalEntries'), where('ownerId', '==', firebaseUser.uid), limit(50))),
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
                lastContact: new Date().toISOString().slice(0, 10),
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

          if (!resSnap.empty) {
            const cloudRes = resSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id),
                customerId: String(data.customerId),
                customerName: String(data.customerName),
                unitId: String(data.unitId),
                projectId: String(data.projectId),
                depositAmount: Number(data.depositAmount),
                date: new Date().toISOString().slice(0, 10),
                expiryDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
                status: data.status as Reservation['status'],
                rep: firebaseUser.displayName || 'المستخدم السحابي',
              } satisfies Reservation;
            });
            setReservations((prev) => {
              const map = new Map(prev.map((r) => [r.id, r]));
              cloudRes.forEach((r) => map.set(r.id, r));
              return Array.from(map.values());
            });
          }

          if (!jeSnap.empty) {
            const cloudJe = jeSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id),
                reference: String(data.reference),
                date: String(data.date),
                description: String(data.description),
                debitAccount: String(data.debitAccount),
                creditAccount: String(data.creditAccount),
                amount: Number(data.amount),
                status: data.status as JournalEntry['status'],
                costCenter: 'الإدارة العامة',
                createdBy: firebaseUser.displayName || 'المستخدم السحابي',
              } satisfies JournalEntry;
            });
            setJournals((prev) => {
              const map = new Map(prev.map((j) => [j.id, j]));
              cloudJe.forEach((j) => map.set(j.id, j));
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
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawPath, rawSearch] = to.split('?');
    const cleanPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const fullUrl = rawSearch ? `${cleanPath}?${rawSearch}` : cleanPath;
    if (shouldUseHashRouting(window.location.hostname, window.location.protocol, window.location.hash)) {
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
    (modal: ActiveModalType, ctx?: { unitId?: string; customerId?: string }) => {
      setModalContext(ctx || null);
      setActiveModal(modal);
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    const result = await signInWithGoogle();
    const u = result.user;
    if (u && u.emailVerified) {
      try {
        await setDoc(
          doc(db, 'users', u.uid),
          {
            uid: u.uid,
            displayName: (u.displayName || 'مستخدم ضفاف الخليج').slice(0, 120),
            preferredRole: role,
            theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: false }
        );
      } catch {
        // profile may already exist; ignore duplicate create error
      }
      showToast('تم ربط الحساب السحابي عبر Firebase بنجاح');
    }
  }, [role, showToast, theme]);

  const logout = useCallback(async () => {
    await signOutUser();
    setCloudSynced(false);
    showToast('تم تسجيل الخروج من الحساب السحابي');
  }, [showToast]);

  const appendActivity = useCallback(
    async (action: string, entityRef: string, category: ActivityLog['category']) => {
      const roleDef = ROLE_DEFINITIONS[role];
      const actId = `act-${String(Date.now()).slice(-6)}`;
      const entry: ActivityLog = {
        id: actId,
        actor: user?.displayName || roleDef.userName,
        role: roleDef.name,
        action,
        entityRef,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
        category,
      };
      setActivities((prev) => {
        const next = [entry, ...prev];
        saveLocal('activities', next);
        return next;
      });
      if (user && user.emailVerified) {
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
    [role, user]
  );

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
    }): Promise<Customer> => {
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
        lastContact: new Date().toISOString().slice(0, 10),
      };

      setCustomers((prev) => {
        const next = [newCustomer, ...prev];
        saveLocal('customers', next);
        return next;
      });

      if (user && user.emailVerified) {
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
    [appendActivity, customers, role, showToast, user]
  );

  const recordCollection = useCallback(
    async (input: {
      customerId: string;
      unitId: string;
      amount: number;
      method: Receipt['method'];
      bankAccount: string;
      installmentId?: string;
      notes?: string;
    }): Promise<Receipt> => {
      const { id, receiptNumber } = generateReceiptIds(receipts.map((r) => r.id));
      const cust = customers.find((c) => c.id === input.customerId);
      const roleDef = ROLE_DEFINITIONS[role];
      const dateStr = new Date().toISOString().slice(0, 10);

      const newReceipt: Receipt = {
        id,
        receiptNumber,
        customerId: input.customerId,
        customerName: cust?.name || 'عميل مسجل',
        unitId: input.unitId || 'unt-I-303',
        amount: Number(input.amount),
        method: input.method,
        bankAccount: input.bankAccount,
        status: 'posted',
        date: dateStr,
        collector: roleDef.userName,
        notes: input.notes,
      };

      setReceipts((prev) => {
        const next = [newReceipt, ...prev];
        saveLocal('receipts', next);
        return next;
      });

      // Update bank balance & insert transaction
      setBanks((prev) => {
        const next = prev.map((b) =>
          b.accountName === input.bankAccount ? { ...b, balance: b.balance + newReceipt.amount } : b
        );
        saveLocal('banks', next);
        return next;
      });

      setBankTransactions((prev) => {
        const matchedBank = banks.find((b) => b.accountName === input.bankAccount) || banks[0];
        const nextTxn: BankTransaction = {
          id: `btx-${Date.now().toString().slice(-4)}`,
          bankId: matchedBank.id,
          bankName: matchedBank.bankName,
          date: dateStr,
          type: 'deposit',
          description: `تحصيل عميل — ${newReceipt.customerName} (${newReceipt.unitId})`,
          reference: receiptNumber,
          amount: newReceipt.amount,
          reconciled: true,
          matchedReceipt: receiptNumber,
        };
        const next = [nextTxn, ...prev];
        saveLocal('bankTxns', next);
        return next;
      });

      // If linked to an installment, mark it paid and adjust badge delta
      if (input.installmentId) {
        setInstallments((prev) => {
          const target = prev.find((i) => i.id === input.installmentId);
          if (target) {
            setBadgeDeltas((d) => {
              const updated = {
                ...d,
                dueToday: target.status === 'due_today' ? d.dueToday - 1 : d.dueToday,
                overdue: target.status === 'overdue' ? d.overdue - 1 : d.overdue,
              };
              saveLocal('badgeDeltas', updated);
              return updated;
            });
          }
          const next = prev.map((ins) =>
            ins.id === input.installmentId
              ? { ...ins, paidAmount: ins.amount, status: 'paid' as const, daysOverdue: 0 }
              : ins
          );
          saveLocal('installments', next);
          return next;
        });
      }

      if (user && user.emailVerified) {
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

      await appendActivity(`إصدار إيصال قبض ${receiptNumber} بمبلغ ${newReceipt.amount.toLocaleString('en-US')} ر.س`, id, 'تحصيل');
      showToast(`تم تسجيل التحصيل وإصدار الإيصال ${receiptNumber}`);
      return newReceipt;
    },
    [appendActivity, banks, customers, receipts, role, showToast, user]
  );

  const addReservation = useCallback(
    async (input: {
      customerId: string;
      unitId: string;
      depositAmount: number;
    }): Promise<Reservation> => {
      const id = generateReservationId(reservations.map((r) => r.id));
      const cust = customers.find((c) => c.id === input.customerId);
      const unit = units.find((u) => u.id === input.unitId);
      const roleDef = ROLE_DEFINITIONS[role];
      const today = new Date().toISOString().slice(0, 10);
      const expiry = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

      const newRes: Reservation = {
        id,
        customerId: input.customerId,
        customerName: cust?.name || 'عميل مسجل',
        unitId: input.unitId,
        projectId: unit?.projectId || 'prj-06',
        depositAmount: Number(input.depositAmount) || 50_000,
        date: today,
        expiryDate: expiry,
        status: 'confirmed',
        rep: roleDef.userName,
      };

      setReservations((prev) => {
        const next = [newRes, ...prev];
        saveLocal('reservations', next);
        return next;
      });

      setUnits((prev) => {
        const next = prev.map((u) =>
          u.id === input.unitId ? { ...u, status: 'reserved' as const, customerId: input.customerId } : u
        );
        saveLocal('units', next);
        return next;
      });

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'reservations', id), {
            id,
            ownerId: user.uid,
            customerId: newRes.customerId,
            customerName: newRes.customerName.slice(0, 120),
            unitId: newRes.unitId,
            projectId: newRes.projectId,
            depositAmount: newRes.depositAmount,
            status: newRes.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `reservations/${id}`);
        }
      }

      await appendActivity(`حجز الوحدة ${newRes.unitId} لصالح ${newRes.customerName}`, id, 'مبيعات');
      showToast(`تم تأكيد حجز الوحدة ${newRes.unitId} (${id})`);
      return newRes;
    },
    [appendActivity, customers, reservations, role, showToast, units, user]
  );

  const addJournalEntry = useCallback(
    async (input: {
      description: string;
      debitAccount: string;
      creditAccount: string;
      amount: number;
      costCenter: string;
    }): Promise<JournalEntry> => {
      const id = generateJournalId(journals.map((j) => j.id));
      const numPart = id.replace('je-', '');
      const reference = `JV-2026-${numPart}`;
      const dateStr = new Date().toISOString().slice(0, 10);
      const roleDef = ROLE_DEFINITIONS[role];

      const newJe: JournalEntry = {
        id,
        reference,
        date: dateStr,
        description: input.description.trim().slice(0, 200),
        debitAccount: input.debitAccount,
        creditAccount: input.creditAccount,
        amount: Number(input.amount),
        status: 'posted',
        costCenter: input.costCenter || 'الإدارة العامة',
        createdBy: roleDef.userName,
      };

      setJournals((prev) => {
        const next = [newJe, ...prev];
        saveLocal('journals', next);
        return next;
      });

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'journalEntries', id), {
            id,
            ownerId: user.uid,
            reference: newJe.reference,
            description: newJe.description,
            debitAccount: newJe.debitAccount,
            creditAccount: newJe.creditAccount,
            amount: newJe.amount,
            date: newJe.date,
            status: newJe.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `journalEntries/${id}`);
        }
      }

      await appendActivity(`ترحيل قيد يومية ${reference}`, id, 'محاسبة');
      showToast(`تم ترحيل القيد المحاسبي ${reference}`);
      return newJe;
    },
    [appendActivity, journals, role, showToast, user]
  );

  const reconcileBankTransaction = useCallback(
    (txnId: string) => {
      setBankTransactions((prev) => {
        const next = prev.map((t) =>
          t.id === txnId ? { ...t, reconciled: true, matchedReceipt: t.matchedReceipt || 'مطابقة يدوية' } : t
        );
        saveLocal('bankTxns', next);
        return next;
      });
      setBadgeDeltas((d) => {
        const updated = { ...d, reconciliation: d.reconciliation - 1 };
        saveLocal('badgeDeltas', updated);
        return updated;
      });
      showToast('تمت مطابقة الحركة البنكية بنجاح');
    },
    [showToast]
  );

  const completeFollowup = useCallback(
    (followupId: string) => {
      setFollowups((prev) => {
        const next = prev.map((f) => (f.id === followupId ? { ...f, status: 'مكتمل' as const } : f));
        saveLocal('followups', next);
        return next;
      });
      setBadgeDeltas((d) => {
        const updated = { ...d, followups: d.followups - 1 };
        saveLocal('badgeDeltas', updated);
        return updated;
      });
      showToast('تم إغلاق المتابعة وتحديث السجل');
    },
    [showToast]
  );

  const advanceOpportunityStage = useCallback(
    (oppId: string, nextStage: Opportunity['stage']) => {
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
    [showToast]
  );

  const badges = useMemo(
    () => ({
      followups: Math.max(0, 45 + badgeDeltas.followups),
      dueToday: Math.max(0, 2 + badgeDeltas.dueToday),
      overdue: Math.max(0, 202 + badgeDeltas.overdue),
      reconciliation: Math.max(0, 140 + badgeDeltas.reconciliation),
    }),
    [badgeDeltas]
  );

  const searchParams = useMemo(() => new URLSearchParams(urlState.search), [urlState.search]);

  const value: ErpContextValue = {
    pathname: urlState.pathname,
    searchParams,
    navigate,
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
    journals,
    vendors,
    vendorInvoices,
    expenses,
    employees,
    activities,
    badges,
    addCustomer,
    recordCollection,
    addReservation,
    addJournalEntry,
    reconcileBankTransaction,
    completeFollowup,
    advanceOpportunityStage,
  };

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
