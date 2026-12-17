import React from 'react';
import {
  Cpu,
  AlertTriangle,
  Activity,
  Bell,
} from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';

export default function KPICards() {
  const { predictionsData, loadingPredictions, apiStatus } = useTimestamp();

  const predictions = predictionsData?.predictions || [];
  const totalMachines = predictions.length;
  const highRisk = predictions.filter((m) => m.risk_level === 'High' || m.alert === true).length;
  const mediumRisk = predictions.filter((m) => m.risk_level === 'Medium' && !m.alert).length;
  const activeAlerts = predictionsData?.alerts ?? highRisk;
  const threshold = predictionsData?.threshold ? (predictionsData.threshold * 100).toFixed(1) : '33.3';

  const cards = [
    {
      title: 'Total Fleet Units',
      value: totalMachines || 100,
      subtext: apiStatus === 'online' ? 'Active Telemetry Stream' : 'API Disconnected',
      icon: Cpu,
      featured: false,
      badge: apiStatus === 'online' ? 'ONLINE' : 'OFFLINE',
      badgeClass: apiStatus === 'online' ? 'pill-soft-lavender-sn' : 'pill-alert-pink-sn',
    },
    {
      title: 'High-Risk Units',
      value: highRisk,
      subtext: `${totalMachines ? ((highRisk / totalMachines) * 100).toFixed(1) : '0.0'}% of monitored fleet`,
      icon: AlertTriangle,
      featured: true, // Sentry card-pricing-featured dark inversion (#24163b surface-night)
      badge: highRisk > 0 ? 'CRITICAL' : 'NOMINAL',
      badgeClass: highRisk > 0 ? 'pill-alert-pink-sn' : 'pill-neutral-dark-sn border border-sn-hairline-violet',
    },
    {
      title: 'Medium Watchlist',
      value: mediumRisk,
      subtext: `${totalMachines ? ((mediumRisk / totalMachines) * 100).toFixed(1) : '0.0'}% degradation band`,
      icon: Activity,
      featured: false,
      badge: 'MONITOR',
      badgeClass: 'pill-soft-lavender-sn',
    },
    {
      title: 'Active Alerts',
      value: activeAlerts,
      subtext: `Calibrated >= ${threshold}%`,
      icon: Bell,
      featured: false,
      badge: activeAlerts > 0 ? 'TRIGGERED' : 'CLEAR',
      badgeClass: activeAlerts > 0 ? 'pill-alert-pink-sn' : 'pill-neutral-dark-sn',
    },
  ];

  return (
    <div className="grid grid-cols-1 sn-laptop:grid-cols-2 sn-desktop:grid-cols-4 gap-5">
      {cards.map((c, idx) => {
        const Icon = c.icon;
        return (
          <div
            key={idx}
            className={`${
              c.featured ? 'card-pricing-featured-sn' : 'card-pricing-sn'
            } p-6 flex flex-col justify-between relative overflow-hidden`}
          >
            {loadingPredictions && (
              <div
                className={`absolute inset-0 animate-pulse pointer-events-none ${
                  c.featured ? 'bg-sn-night/70' : 'bg-sn-card-light/70'
                }`}
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <span
                className={`sn-micro-cap ${
                  c.featured ? 'text-sn-dark-muted' : 'text-sn-accent-violet-mid'
                }`}
              >
                {c.title}
              </span>
              <div
                className={`p-2 rounded-sn-sm border ${
                  c.featured
                    ? 'bg-sn-dark-faint border-sn-hairline-violet text-sn-accent-pink'
                    : 'bg-sn-accent-violet-soft border-sn-hairline-cloud text-sn-ink-deep'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="my-4 flex items-baseline justify-between gap-2">
              <span
                className={`font-display text-4xl sn-desktop:text-[44px] leading-none font-medium tracking-tight ${
                  c.featured ? 'text-sn-on-primary' : 'text-sn-ink-deep'
                }`}
              >
                {c.value}
              </span>
              <span className={`sn-micro-cap ${c.badgeClass}`}>
                {c.badge}
              </span>
            </div>

            <div
              className={`font-mono text-xs pt-3 border-t truncate ${
                c.featured
                  ? 'text-sn-dark-muted border-sn-hairline-violet'
                  : 'text-sn-ink-deep/70 border-sn-hairline-cloud'
              }`}
            >
              {c.subtext}
            </div>
          </div>
        );
      })}
    </div>
  );
}
