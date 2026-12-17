import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Bell,
  Clock,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  UserCheck,
  Menu,
} from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import { formatTimestamp } from '../../utils/riskUtils';

export default function Topbar({ onOpenMobileNav }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    apiStatus,
    demoTimes,
    selectedTime,
    setSelectedTime,
    loadingPredictions,
    activeAlerts,
    refreshPredictions,
  } = useTimestamp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!showNotifications) return;

    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifications]);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Fleet Operations Dashboard';
    if (path.startsWith('/machines/')) return 'Machine Diagnostics';
    if (path === '/machines') return 'Fleet Machine Registry';
    if (path === '/alerts') return 'Active Risk Alerts';
    if (path === '/analytics') return 'Predictive Fleet Analytics';
    if (path === '/simulation') return 'Simulated Live Telemetry';
    if (path === '/system-status') return 'System Health & Pipeline';
    return 'Predictive Maintenance';
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleanId = searchQuery.trim().replace(/^m(achine)?[-_\s]?/i, '');
    const num = parseInt(cleanId, 10);
    if (!isNaN(num) && num >= 1 && num <= 100) {
      navigate(`/machines/${num}`);
      setSearchQuery('');
    } else {
      navigate(`/machines?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <header className="min-h-[64px] bg-sn-canvas-light border-b border-sn-hairline-cloud px-4 sn-md:px-6 py-4 flex items-center justify-between sticky top-0 z-20 shrink-0 gap-3 text-sn-ink-deep">
      {/* Left: Mobile Nav Trigger (<768px) + Title (Rubik heading-sm) */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileNav}
          className="sn-md:hidden btn-sn-primary p-2 min-w-[44px]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="font-sans text-lg sn-md:text-[20px] leading-[1.25] font-semibold text-sn-ink-deep truncate">
          {getPageTitle()}
        </h1>

        <span className="hidden sn-laptop:inline-flex pill-soft-lavender-sn pill-nav-sn font-mono text-[11px] shrink-0">
          24H HORIZON
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 sn-md:gap-3 shrink-0">
        {/* select-violet Timestamp Dropdown */}
        <div className="select-sn-violet flex items-center gap-2 py-1.5 px-3 min-h-[44px] sn-md:min-h-[40px]">
          <Clock className="w-4 h-4 text-sn-on-primary shrink-0 hidden sn-sm:block" />
          <select
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="bg-transparent text-sn-on-primary text-xs font-mono font-medium focus:outline-none cursor-pointer pr-1 max-w-[140px] sn-sm:max-w-none"
            aria-label="Select Historical Telemetry Timestamp"
          >
            {demoTimes.map((t) => (
              <option key={t} value={t} className="bg-sn-canvas-dark text-sn-on-primary">
                {formatTimestamp(t)}
              </option>
            ))}
          </select>
          <button
            onClick={refreshPredictions}
            disabled={loadingPredictions}
            className="p-1.5 text-sn-on-primary hover:bg-sn-dark-faint rounded-sn-xs transition disabled:opacity-50"
            title="Refresh prediction data"
            aria-label="Refresh prediction data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPredictions ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Light Surface text-input Quick Jump */}
        <form onSubmit={handleSearchSubmit} className="relative hidden sn-laptop:block">
          <Search className="w-4 h-4 text-sn-accent-violet-mid absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Jump to M#1–100..."
            aria-label="Jump to machine ID"
            className="input-sn w-44 sn-desktop:w-52 pl-9 pr-3 text-xs"
          />
        </form>

        {/* Backend Status Pill */}
        <div
          className={
            apiStatus === 'online'
              ? 'pill-soft-lavender-sn pill-nav-sn font-mono'
              : apiStatus === 'degraded'
              ? 'pill-neutral-dark-sn pill-nav-sn font-mono'
              : 'pill-alert-pink-sn pill-nav-sn font-mono'
          }
          title={`Backend status: ${apiStatus}`}
        >
          {apiStatus === 'online' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-sn-accent-violet" />
          ) : apiStatus === 'degraded' ? (
            <AlertCircle className="w-3.5 h-3.5" />
          ) : (
            <XCircle className="w-3.5 h-3.5 text-sn-accent-pink" />
          )}
          <span className="uppercase">{apiStatus}</span>
        </div>

        {/* Alerts Trigger & Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-sn-md bg-sn-card-light hover:bg-sn-accent-violet-soft border border-sn-hairline-cool text-sn-ink-deep min-w-[44px] min-h-[44px] sn-md:min-w-[40px] sn-md:min-h-[40px] flex items-center justify-center transition"
            title="Active Failure Risk Alerts"
            aria-label={`Active alerts (${activeAlerts.length})`}
            aria-expanded={showNotifications}
          >
            <Bell className="w-4 h-4" />
            {activeAlerts.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sn-accent-pink text-sn-on-primary text-[10px] font-bold flex items-center justify-center">
                {activeAlerts.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sn-sm:w-96 bg-sn-card-light border border-sn-hairline-cloud rounded-sn-xl p-4 z-50 shadow-sn-2 text-sn-ink-deep">
              <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud">
                <div className="flex items-center gap-2">
                  <span className="sn-micro-cap text-sn-ink-deep">High Risk Machine Alerts</span>
                  <span className="pill-alert-pink-sn font-mono">{activeAlerts.length}</span>
                </div>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-sn-ink-deep/60 hover:text-sn-ink-deep px-2 py-1 rounded-sn-xs"
                  aria-label="Close alerts popover"
                >
                  ✕
                </button>
              </div>

              <div className="py-2 max-h-72 overflow-y-auto space-y-2">
                {activeAlerts.length === 0 ? (
                  <p className="sn-caption text-sn-ink-deep/70 py-4 text-center">
                    No active failure alerts for selected timestamp.
                  </p>
                ) : (
                  activeAlerts.slice(0, 5).map((machine) => (
                    <div
                      key={machine.machineID}
                      onClick={() => {
                        setShowNotifications(false);
                        navigate(`/machines/${machine.machineID}`);
                      }}
                      className="p-2.5 rounded-sn-md bg-sn-accent-violet-soft hover:bg-sn-hairline-cloud border border-sn-accent-violet/40 cursor-pointer transition flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-sn-ink-deep">
                          Machine #{machine.machineID}
                        </div>
                        <div className="text-[11px] font-mono text-sn-accent-violet-deep">
                          Risk: {machine.risk_percent}% • Alert Triggered
                        </div>
                      </div>
                      <span className="pill-neutral-dark-sn font-mono text-[10px]">Inspect</span>
                    </div>
                  ))
                )}
              </div>

              {activeAlerts.length > 0 && (
                <div className="pt-2 border-t border-sn-hairline-cloud text-center">
                  <button
                    onClick={() => {
                      setShowNotifications(false);
                      navigate('/alerts');
                    }}
                    className="link-on-light-sn text-xs"
                  >
                    View all {activeAlerts.length} alerts →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Station Pill */}
        <div className="hidden sn-sm:flex items-center gap-2 pl-2 border-l border-sn-hairline-cloud">
          <div className="w-8 h-8 rounded-full bg-sn-canvas-dark border border-sn-accent-violet flex items-center justify-center text-sn-on-primary">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="hidden sn-desktop:block text-left">
            <span className="text-xs font-semibold text-sn-ink-deep block leading-tight">
              Operator Console
            </span>
            <span className="text-[10px] font-mono text-sn-accent-violet-mid block leading-tight">
              Reliability Station
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
