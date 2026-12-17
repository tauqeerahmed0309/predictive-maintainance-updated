import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  AlertTriangle,
  Clock,
  Layers,
  TrendingUp,
  Info,
  Activity,
  AlertOctagon,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { getMachinePrediction, getMachineTimeline } from '../services/api';
import { useTimestamp } from '../context/TimestampContext';
import {
  COMPONENT_COLORS,
  CHART_COLORS,
  formatRiskPercent,
  formatProbability,
  getHighestRiskComponent,
  getRiskBadgeClasses,
  formatTimestamp,
  formatShortTimestamp,
} from '../utils/riskUtils';
import { SN_TOKENS } from '../styles/tokens';

export default function MachineDetails() {
  const { machineId } = useParams();
  const navigate = useNavigate();
  const { selectedTime } = useTimestamp();

  const [machineData, setMachineData] = useState(null);
  const [timelineData, setTimelineData] = useState(null);
  const [loadingMachine, setLoadingMachine] = useState(true);
  const [loadingTimeline, setLoadingTimeline] = useState(true);
  const [error, setError] = useState(null);
  const [timelineRange, setTimelineRange] = useState('all');

  const idNum = parseInt(machineId, 10);
  const isInvalidId = isNaN(idNum) || idNum < 1 || idNum > 100;

  useEffect(() => {
    if (isInvalidId) {
      setError(`Machine ID #${machineId} is not registered in the 100-machine fleet registry.`);
      setLoadingMachine(false);
      return;
    }

    setLoadingMachine(true);
    setError(null);

    getMachinePrediction(idNum, selectedTime || undefined)
      .then((data) => {
        setMachineData(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || `Unable to retrieve telemetry score for Machine #${idNum}.`);
      })
      .finally(() => {
        setLoadingMachine(false);
      });
  }, [idNum, selectedTime, isInvalidId, machineId]);

  useEffect(() => {
    if (isInvalidId) return;

    setLoadingTimeline(true);
    getMachineTimeline(idNum)
      .then((data) => {
        setTimelineData(data);
      })
      .catch((err) => {
        console.warn('Timeline retrieval notice:', err);
      })
      .finally(() => {
        setLoadingTimeline(false);
      });
  }, [idNum, isInvalidId]);

  const chartPoints = useMemo(() => {
    if (!timelineData?.points) return [];
    let pts = [...timelineData.points];

    if (timelineRange === '14d') {
      pts = pts.slice(-336);
    } else if (timelineRange === '30d') {
      pts = pts.slice(-720);
    }

    return pts.map((p) => ({
      ...p,
      risk_percent: Number(((p.risk || 0) * 100).toFixed(1)),
      raw_percent: Number(((p.raw_risk || 0) * 100).toFixed(1)),
      shortDate: formatShortTimestamp(p.datetime),
    }));
  }, [timelineData, timelineRange]);

  const actualFailures = timelineData?.failures || [];

  if (isInvalidId || (error && !machineData && !loadingMachine)) {
    return (
      <div className="card-pricing-sn text-center space-y-4 max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-full bg-sn-accent-violet-soft border border-sn-accent-violet text-sn-ink-deep flex items-center justify-center mx-auto">
          <AlertOctagon className="w-6 h-6 text-sn-accent-pink" />
        </div>
        <h2 className="sn-heading-sm text-sn-ink-deep">
          Machine Registry Diagnostic Error
        </h2>
        <p className="text-xs text-sn-accent-violet-mid font-mono">
          {error || `Invalid Machine ID: ${machineId}. Please specify an ID between 1 and 100.`}
        </p>
        <button
          onClick={() => navigate('/machines')}
          className="btn-sn-primary"
        >
          ← Return to Fleet Registry
        </button>
      </div>
    );
  }

  const highestComp = getHighestRiskComponent(machineData);
  const badges = getRiskBadgeClasses(machineData?.risk_level, machineData?.alert);
  const darkBadges = getRiskBadgeClasses(machineData?.risk_level, machineData?.alert, true);

  return (
    <div className="space-y-6">
      {/* Dark Starfield Hero */}
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 sn-md:p-8 flex flex-col sn-md:flex-row sn-md:items-center justify-between gap-4 text-sn-on-primary">
        <div className="flex items-start gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-sn-ghost-dark p-2.5 min-w-[44px] mt-1"
            title="Go back"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="sn-eyebrow text-sn-dark-muted">ASSET TELEMETRY REPORT</span>
              <span className={`${darkBadges.pillClass} pill-nav-sn sn-micro-cap`}>
                {machineData?.risk_level || 'Evaluating'}
              </span>
              {machineData?.alert && (
                <span className="pill-alert-pink-sn pill-nav-sn sn-micro-cap">
                  CRITICAL ALERT
                </span>
              )}
            </div>
            <h2 className="sn-display-large text-sn-on-primary">
              Machine <span className="chip-lime-keyword">#{idNum}</span>
            </h2>
            <p className="text-xs text-sn-dark-muted font-mono">
              Hardware: <span className="text-sn-on-primary">{machineData?.model || 'model3'}</span> • Age:{' '}
              <span className="text-sn-on-primary">{machineData?.age ?? '—'} yrs</span> • Time:{' '}
              <span className="text-sn-on-primary">{formatTimestamp(selectedTime)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button onClick={() => navigate('/machines')} className="btn-sn-ghost-dark">
            Fleet Registry
          </button>
          <button onClick={() => navigate('/')} className="btn-sn-inverted">
            ← Dashboard
          </button>
        </div>
      </section>

      {/* 4-Tier Overview Cards */}
      <div className="grid grid-cols-1 sn-laptop:grid-cols-2 sn-desktop:grid-cols-4 gap-4">
        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-accent-violet-mid">
            <span>24h Calibrated Risk</span>
            <Activity className="w-4 h-4 text-sn-accent-violet" />
          </div>
          <div className="my-2">
            <div className={`font-display text-3xl font-bold ${badges.textClass}`}>
              {loadingMachine ? '...' : formatRiskPercent(machineData?.risk_percent)}
            </div>
            <div className="w-full h-2 bg-sn-canvas-light rounded-full mt-2 overflow-hidden border border-sn-hairline-cloud">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(machineData?.risk_percent || 0, 100)}%`,
                  backgroundColor: badges.barColor,
                }}
              />
            </div>
          </div>
          <div className="text-[11px] text-sn-accent-violet-mid font-mono">
            Raw Score: {machineData?.raw_risk ? machineData.raw_risk.toFixed(4) : '0.0000'}
          </div>
        </div>

        {/* Spotlight Violet Card (card-spotlight-violet) */}
        <div className="card-spotlight-violet-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-dark-muted">
            <span>Primary Vulnerability</span>
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: COMPONENT_COLORS[highestComp.key] || SN_TOKENS.colors.accentPink }}
            />
          </div>
          <div className="my-2">
            <div className="sn-heading-sm text-sn-on-primary">
              {highestComp.label}
            </div>
            <div className="text-sm font-bold font-mono text-sn-on-primary mt-0.5">
              {highestComp.percent} failure risk
            </div>
          </div>
          <div className="text-[11px] text-sn-dark-muted font-mono">
            Highest sub-model estimate
          </div>
        </div>

        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-accent-violet-mid">
            <span>Alert Status</span>
            <AlertTriangle className={`w-4 h-4 ${machineData?.alert ? 'text-sn-accent-pink' : 'text-sn-accent-violet'}`} />
          </div>
          <div className="my-2">
            <div>
              {machineData?.alert ? (
                <span className="pill-alert-pink-sn">TRIGGERED</span>
              ) : (
                <span className="pill-soft-lavender-sn">CLEAR</span>
              )}
            </div>
            <div className="text-xs text-sn-accent-violet-mid mt-2 font-mono">
              Threshold: &gt;= 33.3% calibrated
            </div>
          </div>
          <div className="text-[11px] text-sn-ink-deep/70 font-mono">
            Status: {machineData?.alert ? 'Inspection Required' : 'Nominal Operation'}
          </div>
        </div>

        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-accent-violet-mid">
            <span>Horizon Window</span>
            <Clock className="w-4 h-4 text-sn-accent-violet" />
          </div>
          <div className="my-2">
            <div className="sn-heading-sm text-sn-ink-deep">
              Next 24 Hours
            </div>
            <div className="text-xs text-sn-accent-violet-mid mt-0.5 font-mono">
              Valid until T + 24h
            </div>
          </div>
          <div className="text-[11px] text-sn-ink-deep/70 font-mono">
            Model: LightGBM GBDT Ensemble
          </div>
        </div>
      </div>

      {/* Component Risk Breakdown */}
      <div className="card-pricing-sn space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sn-hairline-cloud">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-sn-accent-violet" />
            <h2 className="sn-heading-sm text-sn-ink-deep">
              Component-Level Failure Probabilities (Machine #{idNum})
            </h2>
          </div>
          <span className="sn-micro-cap text-sn-accent-violet-mid">Next 24h Window Breakdown</span>
        </div>

        <div className="grid grid-cols-1 sn-laptop:grid-cols-2 sn-desktop:grid-cols-4 gap-4">
          {[
            { key: 'comp1', label: 'Component 1', prob: machineData?.p_comp1 },
            { key: 'comp2', label: 'Component 2', prob: machineData?.p_comp2 },
            { key: 'comp3', label: 'Component 3', prob: machineData?.p_comp3 },
            { key: 'comp4', label: 'Component 4', prob: machineData?.p_comp4 },
          ].map((c) => {
            const isPeak = c.key === highestComp.key;
            const probPercent = ((c.prob || 0) * 100).toFixed(2);
            const color = COMPONENT_COLORS[c.key];

            return (
              <div
                key={c.key}
                className={`border rounded-sn-xl p-4 relative overflow-hidden ${
                  isPeak
                    ? 'bg-sn-night border-sn-hairline-violet text-sn-on-primary'
                    : 'bg-sn-canvas-light border-sn-hairline-cool text-sn-ink-deep'
                }`}
              >
                {isPeak && (
                  <span className="absolute top-3 right-3 pill-alert-pink-sn sn-micro-cap">
                    HIGHEST
                  </span>
                )}

                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-sm font-semibold">{c.label}</span>
                </div>

                <div className="my-2">
                  <div className="font-display text-2xl font-bold">{probPercent}%</div>
                  <div
                    className={`w-full h-2 rounded-full mt-2 overflow-hidden border ${
                      isPeak ? 'bg-sn-dark-faint border-sn-hairline-violet' : 'bg-sn-card-light border-sn-hairline-cloud'
                    }`}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min((c.prob || 0) * 100, 100)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>

                <div className={`text-[11px] font-mono mt-2 ${isPeak ? 'text-sn-dark-muted' : 'text-sn-accent-violet-mid'}`}>
                  Raw probability: {c.prob ? c.prob.toFixed(5) : '0.00000'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historical Risk Timeline */}
      <div className="card-pricing-sn space-y-4">
        <div className="flex flex-col sn-sm:flex-row sn-sm:items-center justify-between gap-3 pb-3 border-b border-sn-hairline-cloud">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sn-accent-violet" />
              <h2 className="sn-heading-sm text-sn-ink-deep">
                Historical Failure Risk Timeline
              </h2>
            </div>
            <p className="text-xs text-sn-accent-violet-mid font-mono mt-0.5">
              Telemetry feature store progression ({chartPoints.length} points logged)
            </p>
          </div>

          <div className="flex items-center gap-1 bg-sn-canvas-light border border-sn-hairline-cloud rounded-sn-md p-1 text-xs font-mono">
            {[
              { id: '14d', label: '14 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'Full History' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setTimelineRange(opt.id)}
                className={`px-3 py-1.5 min-h-[44px] sn-md:min-h-[34px] rounded-sn-sm transition uppercase tracking-[0.2px] ${
                  timelineRange === opt.id
                    ? 'bg-sn-night text-sn-on-primary font-bold'
                    : 'text-sn-ink-deep/75 hover:bg-sn-accent-violet-soft'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 sn-sm:h-72 relative">
          {loadingTimeline && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-sn-card-light/80">
              <span className="text-xs text-sn-accent-violet-mid font-mono animate-pulse">Loading telemetry history...</span>
            </div>
          )}

          {chartPoints.length === 0 && !loadingTimeline ? (
            <div className="h-full flex items-center justify-center text-xs text-sn-accent-violet-mid font-mono">
              No historical points found in risk history dataset.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="sentryRiskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.riskSeries} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={CHART_COLORS.riskSeries} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="shortDate"
                  stroke={SN_TOKENS.colors.inkDeep}
                  fontSize={10}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  stroke={SN_TOKENS.colors.inkDeep}
                  fontSize={10}
                  tickLine={false}
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-3 text-xs font-mono text-sn-on-primary shadow-sn-2">
                          <div className="text-sn-dark-muted mb-1">{formatTimestamp(d.datetime)}</div>
                          <div className="text-sn-on-primary font-bold">
                            Calibrated Risk: {d.risk_percent}%
                          </div>
                          <div className="text-sn-dark-muted text-[11px]">
                            Raw GBDT Score: {d.raw_percent}%
                          </div>
                          <div className="mt-1.5">
                            {d.alert ? (
                              <span className="pill-alert-pink-sn sn-micro-cap">
                                ALERT THRESHOLD EXCEEDED
                              </span>
                            ) : (
                              <span className="pill-neutral-dark-sn border border-sn-hairline-violet sn-micro-cap">
                                Normal Risk Range
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={33.33}
                  stroke={CHART_COLORS.thresholdLine}
                  strokeDasharray="3 3"
                  label={{
                    value: 'Alert Threshold (33.3%)',
                    fill: CHART_COLORS.thresholdLine,
                    fontSize: 10,
                    position: 'insideTopRight',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="risk_percent"
                  stroke={CHART_COLORS.riskSeries}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#sentryRiskGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {actualFailures.length > 0 && (
          <div className="p-4 bg-sn-accent-violet-soft border border-sn-accent-violet rounded-sn-lg space-y-2.5">
            <div className="text-xs font-semibold text-sn-ink-deep flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-sn-accent-pink" />
              <span>Verified Historical Failure Records (from failures.csv dataset):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {actualFailures.map((f, i) => (
                <div key={i} className="pill-alert-pink-sn font-mono text-xs">
                  Failed: {f.component} • {formatTimestamp(f.datetime)}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Model Output Interpretation & Locked 16px Monaco Code Block (card-feature-dark) */}
      <div className="card-feature-dark-sn space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-sn-hairline-violet">
          <Info className="w-4 h-4 text-sn-accent-lime" />
          <h2 className="sn-heading-lg text-sn-on-primary">
            Model Output Interpretation & Context
          </h2>
        </div>

        <p className="sn-body-lg text-sn-dark-muted">
          Predictions are generated by gradient-boosted decision trees (LightGBM) trained on rolling 3h, 6h, 12h, 24h, 48h, and 168h statistics of sensor telemetry (voltage, rotation, pressure, vibration), error frequencies, and maintenance logs. Component probabilities represent statistical risk estimates over the next 24 hours.
        </p>

        <pre className="code-block-sn">
{`// Machine #${idNum} Calibrated Component Snapshot (Next 24h)
p_comp1 = ${formatProbability(machineData?.p_comp1)}  |  p_comp2 = ${formatProbability(machineData?.p_comp2)}
p_comp3 = ${formatProbability(machineData?.p_comp3)}  |  p_comp4 = ${formatProbability(machineData?.p_comp4)}
overall_risk = ${formatRiskPercent(machineData?.risk_percent)}  |  alert_triggered = ${Boolean(machineData?.alert)}`}
        </pre>
      </div>
    </div>
  );
}
