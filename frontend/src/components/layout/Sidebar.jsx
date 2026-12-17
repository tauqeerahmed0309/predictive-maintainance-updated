import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  AlertTriangle,
  BarChart3,
  Radio,
  Server,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import { SentryLogoMark } from '../sentry/SentryElements';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Machine Monitoring', path: '/machines', icon: Cpu },
  { name: 'Alerts', path: '/alerts', icon: AlertTriangle, hasBadge: true },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'Live Simulation', path: '/simulation', icon: Radio },
  { name: 'System Status', path: '/system-status', icon: Server },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { activeAlerts } = useTimestamp();
  const navigate = useNavigate();
  const [mobileSearch, setMobileSearch] = useState('');

  const handleMobileJump = (e) => {
    e.preventDefault();
    const cleanId = mobileSearch.trim().replace(/^m(achine)?[-_\s]?/i, '');
    const num = parseInt(cleanId, 10);
    if (!isNaN(num) && num >= 1 && num <= 100) {
      navigate(`/machines/${num}`);
    } else {
      navigate(`/machines?search=${encodeURIComponent(mobileSearch.trim())}`);
    }
    setMobileSearch('');
    setMobileOpen(false);
  };

  const navContent = (isMobile = false) => (
    <>
      <div className="h-16 flex items-center px-4 border-b border-sn-hairline-violet justify-between shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <SentryLogoMark className="w-9 h-9 shrink-0" />
          {(!collapsed || isMobile) && (
            <div className="truncate">
              <span className="font-display text-sm font-bold tracking-tight text-sn-on-primary block leading-tight">
                Predictive Maint.
              </span>
              <span className="sn-micro-cap text-sn-dark-muted block">
                Telemetry Console
              </span>
            </div>
          )}
        </div>
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-sn-md bg-sn-dark-faint text-sn-on-primary min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isMobile && (
        <form onSubmit={handleMobileJump} className="px-3 pt-3">
          <div className="relative">
            <Search className="w-4 h-4 text-sn-accent-violet-mid absolute left-3 top-3.5 pointer-events-none" />
            <input
              type="text"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="Jump to M#1–100..."
              aria-label="Jump to machine ID"
              className="input-sn w-full pl-9 pr-3 text-sm"
            />
          </div>
        </form>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Sidebar navigation">
        {(!collapsed || isMobile) && (
          <div className="px-3 pb-1 sn-micro-cap text-sn-dark-muted">
            Console Sections
          </div>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const compact = collapsed && !isMobile;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => isMobile && setMobileOpen(false)}
              title={compact ? item.name : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-sn-xl transition-colors relative min-h-[44px] ${
                  compact ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5 gap-3'
                } ${
                  isActive
                    ? 'bg-sn-accent-violet-deep text-sn-on-primary font-semibold border border-sn-accent-violet'
                    : 'text-sn-dark-muted hover:text-sn-on-primary hover:bg-sn-dark-faint border border-transparent'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />

              {!compact && <span className="text-[14px] truncate flex-1">{item.name}</span>}

              {item.hasBadge && activeAlerts.length > 0 && (
                <span
                  className={
                    compact
                      ? 'absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-sn-accent-pink'
                      : 'pill-alert-pink-sn pill-nav-sn font-mono'
                  }
                >
                  {!compact && activeAlerts.length}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sn-hairline-violet bg-sn-canvas-dark shrink-0">
        {(!collapsed || isMobile) && (
          <div className="mb-3 px-3 py-2.5 rounded-sn-lg bg-sn-dark-faint border border-sn-hairline-violet">
            <div className="sn-micro-cap text-sn-dark-muted">Prediction Horizon</div>
            <div className="text-xs text-sn-on-primary font-mono mt-0.5 flex items-center justify-between">
              <span>Next 24 Hours</span>
              <span className="inline-block w-2 h-2 rounded-full bg-sn-accent-lime" />
            </div>
          </div>
        )}

        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="btn-sn-ghost-dark w-full min-h-[44px] border border-sn-hairline-violet"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        )}
      </div>
    </>
  );

  return (
    <>
      <aside
        className={`hidden sn-md:flex bg-sn-canvas-dark border-r border-sn-hairline-violet flex-col transition-all duration-300 z-30 select-none ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 sn-md:hidden flex">
          <div
            className="fixed inset-0 bg-sn-canvas-dark/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] bg-sn-canvas-dark border-r border-sn-hairline-violet flex flex-col h-full z-10">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
