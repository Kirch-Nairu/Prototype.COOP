import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  Menu,
  PiggyBank,
  RotateCcw,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { SIMULATED_ROLES } from '../../domain/seedData';
import type { SimulatedRoleId } from '../../domain/types';
import { useCoop } from '../../state/coopStore';
import { AppDialog } from '../ui/Dialog';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
    badgeCount?: number;
    badgeTone?: 'overdue' | 'pending';
  }>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, derived, dispatch } = useCoop();
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const location = useLocation();

  const navGroups: NavGroup[] = [
    {
      label: 'Operations',
      items: [
        { to: '/', label: 'Overview', icon: LayoutDashboard },
        { to: '/membership', label: 'Membership', icon: Users, badgeCount: state.members.length },
        { to: '/share-capital', label: 'Share Capital', icon: Building2 },
        { to: '/savings', label: 'Savings', icon: PiggyBank },
        {
          to: '/lending',
          label: 'Lending',
          icon: Briefcase,
          badgeCount: derived.pendingApprovalCount + derived.approvedAwaitingReleaseCount,
          badgeTone: derived.pendingApprovalCount > 0 ? 'pending' : undefined,
        },
        {
          to: '/collections',
          label: 'Collections',
          icon: CreditCard,
          badgeCount: derived.overdueLoanCount,
          badgeTone: derived.overdueLoanCount > 0 ? 'overdue' : undefined,
        },
      ],
    },
    {
      label: 'Finance & Accounting',
      items: [
        { to: '/accounting', label: 'Accounting', icon: BookOpen },
        { to: '/treasury', label: 'Treasury', icon: Landmark },
        { to: '/reports', label: 'Financial Reports', icon: FileSpreadsheet },
        { to: '/analytics', label: 'Portfolio Analytics', icon: BarChart3 },
      ],
    },
    {
      label: 'Governance & Controls',
      items: [
        {
          to: '/management',
          label: 'Management',
          icon: ClipboardCheck,
          badgeCount: derived.pendingApprovalCount,
          badgeTone: derived.pendingApprovalCount > 0 ? 'pending' : undefined,
        },
        { to: '/audit', label: 'Audit', icon: ShieldCheck },
        { to: '/administration', label: 'Administration', icon: Settings },
      ],
    },
  ];

  const activeRoleObj = SIMULATED_ROLES.find((r) => r.id === state.activeRole) ?? SIMULATED_ROLES[0]!;

  const renderNavGroups = (closeDrawer?: () => void) => (
    <div className="sidebar-nav">
      {navGroups.map((group) => (
        <div key={group.label}>
          <p className="nav-group-label">{group.label}</p>
          <ul className="nav-list">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className="nav-link"
                    onClick={closeDrawer}
                  >
                    <Icon size={17} aria-hidden />
                    <span className="truncate">{item.label}</span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
                      <span
                        className={`nav-badge ${item.badgeTone ? `nav-badge--${item.badgeTone}` : ''}`}
                      >
                        {item.badgeCount}
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div className="app-root">
      <a href="#main-content" className="skip-link">
        Skip to main workspace
      </a>

      {/* Persistent discreet demonstration disclosure marker */}
      <div className="demo-banner" role="region" aria-label="Demonstration environment notice">
        <div className="demo-banner-left">
          <span className="demo-pill">Concept Showcase</span>
          <span className="demo-banner-text">
            Fictional Philippine Cooperative Data ({state.settings.shortName}) · Simulated Accounting &amp; Lending — Not a Live Production System
          </span>
        </div>
        <div className="demo-banner-actions">
          <button
            type="button"
            className="demo-reset-btn"
            onClick={() => dispatch({ type: 'RESET_DEMO' })}
            title="Reset all simulated entries back to initial reconciled fixtures"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <RotateCcw size={12} aria-hidden="true" />
              Reset Demo
            </span>
          </button>
        </div>
      </div>

      <div className="app-shell">
        {/* Desktop Sidebar Rail */}
        <aside className="app-sidebar" aria-label="Cooperative workspace navigation">
          <div className="sidebar-brand">
            <div className="brand-mark">
              <span className="brand-emblem" aria-hidden="true">
                SI
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="brand-title truncate">{state.settings.shortName} Co-op ERP</div>
                <div className="brand-subtitle truncate">CDA Reg. {state.settings.cdaRegistrationNo}</div>
              </div>
            </div>
          </div>
          <nav aria-label="Primary">{renderNavGroups()}</nav>
          <div className="sidebar-footer">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              <Wallet size={14} aria-hidden="true" />
              <span>Ledger Status: {derived.trialBalance.isBalanced ? 'Balanced' : 'Variance'}</span>
            </div>
            <div style={{ marginTop: '2px' }}>
              Period: {state.settings.fiscalYearLabel} · As of {state.settings.reportingDate}
            </div>
          </div>
        </aside>

        {/* Mobile/Tablet Slide-Over Navigation Drawer */}
        <AppDialog
          open={navDrawerOpen}
          onClose={() => setNavDrawerOpen(false)}
          title={`${state.settings.shortName} Navigation`}
          subtitle={state.settings.cooperativeName}
          variant="drawer-left"
        >
          <nav aria-label="Mobile primary navigation" style={{ margin: 'calc(var(--space-4) * -1)' }}>
            {renderNavGroups(() => setNavDrawerOpen(false))}
          </nav>
        </AppDialog>

        <div className="app-body">
          <header className="app-topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="mobile-menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={navDrawerOpen}
                onClick={() => setNavDrawerOpen(true)}
              >
                <Menu size={20} aria-hidden="true" />
              </button>
              <div className="topbar-context">
                <div className="topbar-coop-name truncate">{state.settings.cooperativeName}</div>
                <div className="topbar-period">
                  {state.settings.fiscalYearLabel} · Reporting Date {state.settings.reportingDate} · Currency: PHP (₱)
                </div>
              </div>
            </div>

            <div className="topbar-right">
              <div className="role-selector">
                <label htmlFor="simulated-role-select" style={{ whiteSpace: 'nowrap' }}>
                  Simulated View:
                </label>
                <select
                  id="simulated-role-select"
                  value={state.activeRole}
                  onChange={(e) => dispatch({ type: 'SET_ROLE', role: e.target.value as SimulatedRoleId })}
                  aria-label="Simulated role view (non-authoritative demonstration switcher)"
                >
                  {SIMULATED_ROLES.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label} ({role.actorName.split(' ')[0]})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </header>

          <main id="main-content" className="app-main" tabIndex={-1} data-route={location.pathname}>
            <div
              className="sr-only"
              aria-live="polite"
            >
              Active simulated view: {activeRoleObj.label} — {activeRoleObj.actorName}
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
