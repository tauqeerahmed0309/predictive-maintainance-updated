import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle, ArrowRight, Clock } from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import {
  getHighestRiskComponent,
  formatRiskPercent,
  formatTimestamp,
  COMPONENT_COLORS,
} from '../../utils/riskUtils';

export default function AlertsPanel() {
  const navigate = useNavigate();
  const { activeAlerts, selectedTime, predictionsData } = useTimestamp();

  const threshold = predictionsData?.threshold ? (predictionsData.threshold * 100).toFixed(1) : '33.3';

  return (
    <div className="card-pricing-sn flex flex-col justify-between">
      <div className="flex flex-col sn-sm:flex-row sn-sm:items-center justify-between gap-2 pb-4 border-b border-sn-hairline-cloud mb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-sn-accent-pink" />
          <h2 className="sn-heading-sm text-sn-ink-deep">
            Active Failure Alerts (&gt;={threshold}%)
          </h2>
        </div>
        <span className={activeAlerts.length > 0 ? 'pill-alert-pink-sn pill-nav-sn sn-micro-cap self-start sn-sm:self-auto' : 'pill-soft-lavender-sn pill-nav-sn sn-micro-cap self-start sn-sm:self-auto'}>
          {activeAlerts.length} Units Flagged
        </span>
      </div>

      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {activeAlerts.length === 0 ? (
          <div className="py-8 px-4 rounded-sn-lg bg-sn-accent-violet-soft border border-sn-accent-violet/40 flex flex-col items-center justify-center text-center">
            <CheckCircle className="w-10 h-10 text-sn-accent-violet mb-2" />
            <h3 className="sn-heading-sm text-sn-ink-deep">
              Fleet Operational Stability Normal
            </h3>
            <p className="text-xs text-sn-ink-deep/80 max-w-md mt-1 font-mono">
              All 100 machines currently operate below the {threshold}% failure probability threshold for the next 24 hours.
            </p>
          </div>
        ) : (
          activeAlerts.map((machine) => {
            const highestComp = getHighestRiskComponent(machine);

            return (
              <div
                key={machine.machineID}
                onClick={() => navigate(`/machines/${machine.machineID}`)}
                className="p-3.5 rounded-sn-lg bg-sn-accent-violet-soft border border-sn-accent-violet/40 hover:border-sn-accent-violet transition cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-sn-md bg-sn-night text-sn-on-primary flex items-center justify-center shrink-0">
                    <span className="font-mono font-bold text-xs">
                      M{machine.machineID}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-sn-ink-deep">
                        Machine #{machine.machineID}
                      </span>
                      <span className="pill-alert-pink-sn sn-micro-cap font-mono">
                        RISK {formatRiskPercent(machine.risk_percent)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-sn-ink-deep/75">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: COMPONENT_COLORS[highestComp.key] }}
                        />
                        <span>{highestComp.label}</span>
                        <span className="font-mono font-semibold text-sn-ink-deep">
                          ({highestComp.percent})
                        </span>
                      </span>
                      <span>•</span>
                      <span className="font-mono text-[11px]">Model: {machine.model}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sn-sm:block">
                    <div className="text-[11px] text-sn-ink-deep/75 font-mono flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      <span>Next 24h Window</span>
                    </div>
                    <div className="sn-micro-cap text-sn-ink-deep font-bold mt-0.5">
                      Critical Alert
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-sn-ink-deep group-hover:translate-x-0.5 transition" />
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="pt-4 border-t border-sn-hairline-cloud flex flex-wrap items-center justify-between gap-3 text-xs font-mono mt-4">
        <span className="text-sn-ink-deep/75">Evaluated at: {formatTimestamp(selectedTime)}</span>
        <button
          onClick={() => navigate('/alerts')}
          className="btn-sn-primary"
        >
          Open Alerts Console →
        </button>
      </div>
    </div>
  );
}
