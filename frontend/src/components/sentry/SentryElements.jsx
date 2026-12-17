import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Cpu, Radio, Server } from 'lucide-react';
import { SN_TOKENS } from '../../styles/tokens';

/**
 * Geometric Sentry-inspired brand emblem (#422082 + #6d5ae6 + #ff161aff + #c2ef4e)
 */
export function SentryLogoMark({ className = 'w-9 h-9' }) {
  const { accentVioletDeep, accentViolet, onPrimary, accentPink, accentLime } = SN_TOKENS.colors;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill={accentVioletDeep} stroke={accentViolet} strokeWidth="1.5" />
      <path d="M20 7L31 27.5H25.2L20 17.8L14.8 27.5H9L20 7Z" fill={onPrimary} />
      <circle cx="20" cy="27.5" r="3" fill={accentPink} />
      <path d="M11 31.5H29" stroke={accentLime} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Sticker Mascot Layer:
 * Hand-drawn outlines + saturated accent-pink / accent-lime / accent-violet fills, tilted, NO container or shadow.
 * Scales 50-70% at mobile/tablet, hidden on small mobile (<576px).
 */
export function SentryMascotSticker({ className = '' }) {
  const { inkDeep, onPrimary, accentLime, accentPink, accentViolet } = SN_TOKENS.colors;

  return (
    <div
      className={`hidden sn-xs:block pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        width="108"
        height="108"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-16 h-16 sn-md:w-20 sn-md:h-20 sn-desktop:w-28 sn-desktop:h-28 -rotate-6"
      >
        <path
          d="M60 10C65 10 68 14 68 18V24C84 26 96 38 96 54V74C96 89 83 102 66 102H54C37 102 24 89 24 74V54C24 38 36 26 52 24V18C52 14 55 10 60 10Z"
          fill={onPrimary}
          stroke={inkDeep}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <line x1="60" y1="18" x2="60" y2="30" stroke={inkDeep} strokeWidth="4" strokeLinecap="round" />
        <circle cx="60" cy="14" r="6" fill={accentLime} stroke={inkDeep} strokeWidth="3.5" />
        <rect x="30" y="30" width="60" height="64" rx="18" fill={accentViolet} stroke={inkDeep} strokeWidth="4" />
        <rect x="39" y="42" width="42" height="24" rx="10" fill={inkDeep} />
        <circle cx="51" cy="54" r="4.5" fill={accentPink} />
        <circle cx="69" cy="54" r="4.5" fill={accentPink} />
        <path
          d="M44 79H52L56 73L63 85L67 79H76"
          stroke={accentLime}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M101 34L109 28L105 37L112 39L102 47L105 39L101 34Z"
          fill={accentPink}
          stroke={inkDeep}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Secondary Sticker Mascot (Illustrated Traffic-Beacon Alert Marker):
 * Placed at section junctions, no container, no drop shadow, hidden on small mobile (<576px).
 */
export function SentryBeaconSticker({ className = '' }) {
  const { inkDeep, onPrimary, accentLime, accentPink, accentVioletDeep } = SN_TOKENS.colors;

  return (
    <div
      className={`hidden sn-xs:block pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        width="92"
        height="92"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-14 h-14 sn-md:w-16 sn-md:h-16 sn-desktop:w-24 sn-desktop:h-24 rotate-6"
      >
        <path
          d="M44 16H56L69 72H31L44 16Z"
          fill={accentPink}
          stroke={inkDeep}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M40 34H60L62.5 45H37.5L40 34Z" fill={onPrimary} stroke={inkDeep} strokeWidth="3" />
        <path d="M35.5 54H64.5L67 64H33L35.5 54Z" fill={accentLime} stroke={inkDeep} strokeWidth="3" />
        <rect x="20" y="72" width="60" height="12" rx="5" fill={accentVioletDeep} stroke={inkDeep} strokeWidth="4.5" />
        <circle cx="46" cy="25" r="2.2" fill={inkDeep} />
        <circle cx="54" cy="25" r="2.2" fill={inkDeep} />
        <path d="M77 20L85 16M79 30L88 30M23 20L15 16" stroke={accentLime} strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/**
 * Tilted Window-Chrome UI Mockup framing live fleet score output inside rounded-xxl (18px) container
 */
export function WindowChromeUiMock({ topMachine, activeAlertCount, totalCount }) {
  return (
    <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-xxl p-5 text-sn-on-primary sn-md:rotate-1 transition-transform">
      <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-violet">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-pink" />
          <span className="w-2.5 h-2.5 rounded-full bg-sn-dark-muted" />
          <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-lime" />
        </div>
        <span className="font-mono text-[12px] text-sn-dark-muted">
          telemetry-console.log
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="sn-micro-cap text-sn-dark-muted">LIVE SCORE SNAPSHOT</span>
          <span className="pill-alert-pink-sn pill-nav-sn">{activeAlertCount} ALERTS</span>
        </div>

        <pre className="code-block-sn">
{`fleet_units   = ${totalCount}
peak_unit     = ${topMachine ? `M#${topMachine.machineID} (${topMachine.risk_percent}%)` : 'M#--'}
cutoff        = 33.3% (isotonic)
fleet_status  = ${activeAlertCount > 0 ? `ALERT (${activeAlertCount} flagged)` : 'NOMINAL'}`}
        </pre>
      </div>
    </div>
  );
}

/**
 * Hand-drawn Electric Lime Squiggle Divider (~3px non-scaling stroke above footer-light)
 */
export function SentrySquiggleDivider() {
  return (
    <div className="w-full overflow-hidden bg-sn-canvas-light leading-none" aria-hidden="true">
      <svg
        viewBox="0 0 1200 22"
        preserveAspectRatio="none"
        className="w-full h-5 block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 12 C 30 3, 60 21, 90 12 C 120 3, 150 21, 180 12 C 210 3, 240 21, 270 12 C 300 3, 330 21, 360 12 C 390 3, 420 21, 450 12 C 480 3, 510 21, 540 12 C 570 3, 600 21, 630 12 C 660 3, 690 21, 720 12 C 750 3, 780 21, 810 12 C 840 3, 870 21, 900 12 C 930 3, 960 21, 990 12 C 1020 3, 1050 21, 1080 12 C 1110 3, 1140 21, 1170 12 C 1185 7, 1194 12, 1200 12"
          stroke={SN_TOKENS.colors.accentLime}
          strokeWidth="3.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/**
 * Light-Canvas Footer topped by the Electric Lime Squiggle Divider (footer-light: 32px 24px padding)
 */
export function SentryFooter() {
  const quickIcons = [
    { to: '/', label: 'Dashboard Overview', Icon: LayoutDashboard },
    { to: '/machines', label: 'Machine Registry', Icon: Cpu },
    { to: '/simulation', label: 'Live Replay', Icon: Radio },
    { to: '/system-status', label: 'Pipeline Status', Icon: Server },
  ];

  return (
    <footer className="bg-sn-canvas-light text-sn-ink-deep mt-12">
      <SentrySquiggleDivider />
      <div className="max-w-[1152px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 sn-sm:grid-cols-2 sn-md:grid-cols-4 gap-8 pb-8 border-b border-sn-hairline-cloud">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <SentryLogoMark className="w-8 h-8" />
              <span className="font-display font-bold text-base text-sn-ink-deep">
                Predictive Maintenance AI
              </span>
            </div>
            <p className="sn-caption text-sn-ink-deep/75">
              24-hour failure risk console across 100 industrial machines.
            </p>
          </div>

          <div>
            <div className="sn-micro-cap text-sn-ink-deep/70 mb-3">Monitoring Views</div>
            <ul className="space-y-2 sn-caption">
              <li><Link to="/" className="link-on-light-sn">Dashboard Overview</Link></li>
              <li><Link to="/machines" className="link-on-light-sn">Machine Registry</Link></li>
              <li><Link to="/alerts" className="link-on-light-sn">Active Alerts</Link></li>
            </ul>
          </div>

          <div>
            <div className="sn-micro-cap text-sn-ink-deep/70 mb-3">Diagnostics & Stream</div>
            <ul className="space-y-2 sn-caption">
              <li><Link to="/analytics" className="link-on-light-sn">Fleet Analytics</Link></li>
              <li><Link to="/simulation" className="link-on-light-sn">Live Replay</Link></li>
              <li><Link to="/system-status" className="link-on-light-sn">Pipeline Status</Link></li>
            </ul>
          </div>

          <div>
            <div className="sn-micro-cap text-sn-ink-deep/70 mb-3">Ensemble Spec</div>
            <ul className="space-y-2 font-mono text-sm text-sn-ink-deep">
              <li>Horizon: 24 Hours</li>
              <li>Cutoff: &gt;= 33.3%</li>
              <li>Models: 5x LightGBM</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sn-sm:flex-row items-center justify-between gap-4 sn-caption text-sn-ink-deep/75">
          <span>AI-Based Predictive Maintenance System • Developer Reliability Console</span>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-sn-accent-violet-mid">
              100 Fleet Units • Isotonic Calibration
            </span>
            <div className="flex items-center gap-1.5">
              {quickIcons.map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  title={label}
                  aria-label={label}
                  className="min-w-[44px] min-h-[44px] sn-md:min-w-[36px] sn-md:min-h-[36px] rounded-sn-xs border border-sn-hairline-cloud bg-sn-card-light text-sn-ink-deep flex items-center justify-center hover:bg-sn-accent-violet-soft transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
