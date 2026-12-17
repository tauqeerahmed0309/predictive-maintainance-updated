import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  Search,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import { useTimestamp } from '../context/TimestampContext';
import {
  getHighestRiskComponent,
  formatRiskPercent,
  formatProbability,
  formatTimestamp,
} from '../utils/riskUtils';

export default function Alerts() {
  const navigate = useNavigate();
  const { predictionsData, selectedTime, activeAlerts } = useTimestamp();

  const [search, setSearch] = useState('');
  const [componentFilter, setComponentFilter] = useState('All');

  const threshold = predictionsData?.threshold ? (predictionsData.threshold * 100).toFixed(1) : '33.3';

  const filteredAlerts = useMemo(() => {
    let list = [...activeAlerts];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.machineID.toString().includes(q) ||
          m.model?.toLowerCase().includes(q)
      );
    }

    if (componentFilter !== 'All') {
      list = list.filter((m) => {
        const highest = getHighestRiskComponent(m);
        return highest.key === componentFilter;
      });
    }

    return list;
  }, [activeAlerts, search, componentFilter]);

  const getProtocol = (compKey) => {
    switch (compKey) {
      case 'comp1':
        return 'Verify electrical voltage stability, inspect power wiring and contactors within 12h.';
      case 'comp2':
        return 'Perform rotational bearing vibration assessment, lubricate shaft bearings.';
      case 'comp3':
        return 'Inspect hydraulic pressure seals and regulator valves for pressure drift.';
      case 'comp4':
        return 'Check mechanical mount dampeners and structural bolt torque integrity.';
      default:
        return 'Conduct immediate multi-point sensory inspection.';
    }
  };

  return (
    <div className="space-y-6">
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 flex flex-col sn-md:flex-row sn-md:items-center justify-between gap-4 text-sn-on-primary">
        <div className="space-y-2">
          <div className="sn-eyebrow text-sn-dark-muted">
            THRESHOLD &gt;= {threshold}% CALIBRATED PROBABILITY
          </div>
          <h2 className="sn-display-large text-sn-on-primary">
            Active <span className="chip-lime-keyword font-bold">Alerts</span>
          </h2>
          <p className="sn-body-lg text-sn-dark-muted max-w-2xl">
            Machines exceeding operational tolerance within the next 24-hour prediction window.
          </p>
        </div>

        <div className="pill-neutral-dark-sn border border-sn-hairline-violet font-mono self-start sn-md:self-auto">
          <Clock className="w-4 h-4 text-sn-accent-violet" />
          <span>{formatTimestamp(selectedTime)}</span>
        </div>
      </section>

      <div className="card-pricing-sn p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-sn-violet-mid absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alert by Machine ID or Model..."
              className="input-sn w-full pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <select
            value={componentFilter}
            onChange={(e) => setComponentFilter(e.target.value)}
            className="select-sn-violet py-2 px-3 text-xs font-mono"
          >
            <option value="All">All Components</option>
            <option value="comp1">Component 1</option>
            <option value="comp2">Component 2</option>
            <option value="comp3">Component 3</option>
            <option value="comp4">Component 4</option>
          </select>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-sn-ink-deep/75">Total Flagged:</span>
          <span className={activeAlerts.length > 0 ? 'pill-alert-pink-sn font-bold' : 'pill-soft-lavender-sn font-bold'}>
            {activeAlerts.length} Units
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="card-pricing-sn bg-sn-violet-soft border-sn-accent-violet p-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-sn-accent-violet mx-auto" />
            <h3 className="font-display text-xl font-bold text-sn-ink-deep">
              No Operational Alerts Detected
            </h3>
            <p className="text-xs text-sn-ink-deep/80 max-w-md mx-auto font-mono">
              All monitored machines operate safely below the {threshold}% failure probability threshold for this timestamp.
            </p>
          </div>
        ) : (
          filteredAlerts.map((machine, idx) => {
            const highestComp = getHighestRiskComponent(machine);

            return (
              <div
                key={machine.machineID}
                className="card-pricing-sn border-sn-accent-pink p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sn-hairline-cloud">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-sn-md bg-sn-night text-sn-on-primary font-mono font-bold text-sm flex items-center justify-center">
                      #{machine.machineID}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-bold text-sn-ink-deep">
                          Machine {machine.machineID}
                        </span>
                        <span className="text-xs text-sn-violet-mid font-mono">
                          ({machine.model} • {machine.age} yrs)
                        </span>
                        <span className="pill-alert-pink-sn sn-micro-cap">
                          CRITICAL ALERT
                        </span>
                      </div>
                      <div className="text-xs text-sn-violet-mid font-mono mt-0.5">
                        Timestamp: {formatTimestamp(selectedTime)} • Horizon: Next 24 Hours
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right font-mono">
                      <div className="sn-micro-cap text-sn-violet-mid">24h Failure Risk</div>
                      <div className="font-display text-2xl font-bold text-sn-ink-deep">
                        {formatRiskPercent(machine.risk_percent)}
                      </div>
                    </div>
                    <button
                      onClick={() => navigate(`/machines/${machine.machineID}`)}
                      className={idx === 0 ? 'btn-sn-primary' : 'btn-sn-violet-token'}
                    >
                      <span>Diagnose</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                  {[
                    { key: 'comp1', label: 'Component 1', prob: machine.p_comp1 },
                    { key: 'comp2', label: 'Component 2', prob: machine.p_comp2 },
                    { key: 'comp3', label: 'Component 3', prob: machine.p_comp3 },
                    { key: 'comp4', label: 'Component 4', prob: machine.p_comp4 },
                  ].map((c) => {
                    const isPeak = c.key === highestComp.key;
                    return (
                      <div
                        key={c.key}
                        className={`p-3 rounded-sn-md border ${
                          isPeak
                            ? 'bg-sn-night border-sn-hairline-violet text-sn-on-primary'
                            : 'bg-sn-canvas-light border-sn-hairline-cloud text-sn-ink-deep'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={isPeak ? 'text-sn-dark-muted' : 'text-sn-violet-mid'}>
                            {c.label}
                          </span>
                          {isPeak && (
                            <span className="pill-alert-pink-sn sn-micro-cap py-0 px-1.5">
                              PEAK
                            </span>
                          )}
                        </div>
                        <div className="text-base font-bold mt-1">
                          {formatProbability(c.prob)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 bg-sn-violet-soft border border-sn-accent-violet/40 rounded-sn-md flex items-start gap-2.5 text-xs">
                  <Wrench className="w-4 h-4 text-sn-accent-violet-deep shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-sn-ink-deep">
                      Operator Advisory ({highestComp.label}):
                    </span>{' '}
                    <span className="text-sn-ink-deep/80 font-mono">
                      {getProtocol(highestComp.key)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
