import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ErpProvider, useErp } from './context/ErpContext';
import { Shell } from './components/Shell';
import { SpotlightModal } from './components/SpotlightModal';
import { ActionModals } from './components/ActionModals';
import { DashboardView } from './views/DashboardView';
import {
  AcquisitionCostView,
  ContractsAndSalesView,
  CustomerDetailView,
  CustomersListView,
  FollowupsView,
  InteractionsView,
  MatchingView,
  OpportunitiesView,
  ReservationsView,
} from './views/CrmAndSalesViews';
import {
  BuildingsView,
  ProjectDetailView,
  ProjectsListView,
  UnitDetailView,
  UnitMapView,
  UnitsListView,
} from './views/ProjectsAndUnitsViews';
import {
  BanksView,
  InstallmentsView,
  ReceiptDetailView,
  ReceiptsAndCollectionsView,
} from './views/CollectionsAndBanksViews';
import { AccountingRouterView } from './views/AccountingViews';
import {
  ActivityLogView,
  CostingViews,
  EmployeesView,
  OperationsViews,
  ReportsView,
  RolesMatrixView,
  SettingsView,
} from './views/CostingOperationsAdminViews';
import { canRoleAccessPath } from './utils/erpLogic';
import { EmptyState } from './components/ui/ApplePrimitives';

function RouteOutlet() {
  const { pathname, role, navigate, businessSettings } = useErp();

  if (!canRoleAccessPath(role, pathname)) {
    return (
      <div className="bg-white dark:bg-[#1C1C1E] rounded-2xl border border-black/[0.06] dark:border-white/[0.08] p-8">
        <EmptyState
          title="الصفحة غير متاحة لدورك الوظيفي الحالي"
          description={`تم إخفاء هذا المسار وفق مصفوفة صلاحيات الأدوار السبعة لنظام ${businessSettings.companyTradeName}. يمكنك العودة إلى الرئيسية أو التبديل إلى دور آخر من القائمة العليا.`}
          actionLabel="العودة إلى الرئيسية"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  // Detail patterns (4 patterns per sitemap)
  if (pathname.startsWith('/customers/')) {
    return <CustomerDetailView customerId={pathname.split('/')[2]} />;
  }
  if (pathname.startsWith('/projects/')) {
    return <ProjectDetailView projectId={pathname.split('/')[2]} />;
  }
  if (pathname.startsWith('/units/')) {
    return <UnitDetailView unitId={pathname.split('/')[2]} />;
  }
  if (pathname.startsWith('/receipts/')) {
    return <ReceiptDetailView receiptId={pathname.split('/')[2]} />;
  }

  // Exact routes across all 59 sitemap paths
  if (pathname === '/') return <DashboardView />;

  // CRM
  if (pathname === '/customers') return <CustomersListView mode="all" />;
  if (pathname === '/leads') return <CustomersListView mode="leads" />;
  if (pathname === '/clients') return <CustomersListView mode="clients" />;
  if (pathname === '/followups') return <FollowupsView />;
  if (pathname === '/interactions') return <InteractionsView />;
  if (pathname === '/matching') return <MatchingView />;
  if (pathname === '/acquisition-cost') return <AcquisitionCostView />;

  // Sales
  if (pathname === '/opportunities') return <OpportunitiesView />;
  if (pathname === '/reservations') return <ReservationsView />;
  if (pathname === '/contracts') return <ContractsAndSalesView mode="contracts" />;
  if (pathname === '/sales') return <ContractsAndSalesView mode="sales" />;

  // Projects & Units
  if (pathname === '/projects') return <ProjectsListView />;
  if (pathname === '/buildings') return <BuildingsView />;
  if (pathname === '/units') return <UnitsListView />;
  if (pathname === '/unit-map') return <UnitMapView />;

  // Collections
  if (pathname === '/installments') return <InstallmentsView filterMode="all" />;
  if (pathname === '/collection/today') return <InstallmentsView filterMode="today" />;
  if (pathname === '/collection/overdue') return <InstallmentsView filterMode="overdue" />;
  if (pathname === '/collections') return <ReceiptsAndCollectionsView mode="collections" />;
  if (pathname === '/receipts') return <ReceiptsAndCollectionsView mode="receipts" />;

  // Banks
  if (pathname === '/banks') return <BanksView mode="accounts" />;
  if (pathname === '/banks/transactions') return <BanksView mode="transactions" />;
  if (pathname === '/banks/deposits') return <BanksView mode="deposits" />;
  if (pathname === '/banks/withdrawals') return <BanksView mode="withdrawals" />;
  if (pathname === '/banks/reconciliation') return <BanksView mode="reconciliation" />;

  // Accounting (16 routes)
  if (pathname === '/accounting' || pathname.startsWith('/accounting/')) {
    return <AccountingRouterView subpath={pathname} />;
  }

  // Costing (4 routes)
  if (pathname.startsWith('/costing/')) {
    return <CostingViews subpath={pathname} />;
  }

  // Operations (8 routes)
  if (pathname.startsWith('/operations/')) {
    return <OperationsViews subpath={pathname} />;
  }

  // Reports & Admin
  if (pathname === '/reports') return <ReportsView />;
  if (pathname === '/employees') return <EmployeesView />;
  if (pathname === '/roles') return <RolesMatrixView />;
  if (pathname === '/activity') return <ActivityLogView />;
  if (pathname === '/settings') return <SettingsView />;

  return <DashboardView />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ErpProvider>
        <Shell>
          <RouteOutlet />
        </Shell>
        <SpotlightModal />
        <ActionModals />
      </ErpProvider>
    </ErrorBoundary>
  );
}
