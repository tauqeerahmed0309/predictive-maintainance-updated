import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock } from 'lucide-react';
import KPICards from '../components/dashboard/KPICards';
import RiskDistributionChart from '../components/dashboard/RiskDistributionChart';
import MachineRiskChart from '../components/dashboard/MachineRiskChart';
import ComponentFailureAnalysis from '../components/dashboard/ComponentFailureAnalysis';
import MachineTable from '../components/dashboard/MachineTable';
import AlertsPanel from '../components/dashboard/AlertsPanel';
import {
  SentryMascotSticker,
  WindowChromeUiMock,
} from '../components/sentry/SentryElements';
import { useTimestamp } from '../context/TimestampContext';
import { formatTimestamp } from '../utils/riskUtils';

export default function Dashboard() {
  const navigate = useNavigate();
  const { selectedTime, predictionsData, activeAlerts } = useTimestamp();
  const predictions = predictionsData?.predictions || [];
  const topMachine = [...predictions].sort((a, b) => b.risk_percent - a.risk_percent)[0];

  return (
    <div className="space-y-6">
      {/* Dark Canvas Starfield Hero Band (#24163b) */}
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 sn-md:p-10 relative text-sn-on-primary">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="sn-eyebrow text-sn-dark-muted">
              PREDICTIVE MAINTENANCE • 24H HORIZON
            </div>

            <h2 className="sn-display-hero text-sn-on-primary">
              Fleet{' '}
              <span className="chip-lime-keyword font-bold">Forecasting</span>
            </h2>

            <p className="sn-body-lg text-sn-dark-muted max-w-2xl">
              Calibrated LightGBM failure probability scoring across 100 industrial machines, isolating component risk before downtime hits production.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => navigate('/machines')}
                className="btn-sn-inverted shadow-sn-3"
              >
                Inspect 100 Units
              </button>
              <button
                onClick={() => navigate('/simulation')}
                className="btn-sn-ghost-dark"
              >
                Simulated Replay
              </button>
              <div className="pill-neutral-dark-sn border border-sn-hairline-violet font-mono">
                <Clock className="w-3.5 h-3.5 text-sn-accent-violet" />
                <span>{formatTimestamp(selectedTime)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <WindowChromeUiMock
              topMachine={topMachine}
              activeAlertCount={activeAlerts.length}
              totalCount={predictions.length || 100}
            />
          </div>
        </div>

        {/* Floating Mascot Sticker overlapping section boundary into light canvas */}
        <SentryMascotSticker className="absolute -bottom-8 right-6 z-10" />
      </section>

      {/* 4-Tier KPI Cards (one dark inverted featured tier) */}
      <KPICards />

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <RiskDistributionChart />
        </div>
        <div className="lg:col-span-2">
          <MachineRiskChart />
        </div>
      </div>

      {/* Component Failure Breakdown */}
      <ComponentFailureAnalysis />

      {/* Active Alerts */}
      <AlertsPanel />

      {/* 100-Machine Dense Fleet Reference Table */}
      <MachineTable />
    </div>
  );
}
