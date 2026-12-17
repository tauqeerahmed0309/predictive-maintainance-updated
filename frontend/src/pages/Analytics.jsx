import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  PieChart as PieIcon,
  Layers,
  Activity,
  Cpu,
} from 'lucide-react';
import { useTimestamp } from '../context/TimestampContext';
import {
  COMPONENT_LABELS,
  COMPONENT_COLORS,
  RISK_COLORS,
  CHART_COLORS,
  formatTimestamp,
} from '../utils/riskUtils';
import { SN_TOKENS } from '../styles/tokens';
import { SentryBeaconSticker } from '../components/sentry/SentryElements';

export default function Analytics() {
  const { predictionsData, selectedTime } = useTimestamp();
  const [topCount, setTopCount] = useState(20);

  const predictions = predictionsData?.predictions || [];
  const totalMachines = predictions.length || 1;

  const riskDistribution = useMemo(() => {
    const low = predictions.filter((m) => m.risk_level === 'Low' && !m.alert).length;
    const med = predictions.filter((m) => m.risk_level === 'Medium' && !m.alert).length;
    const high = predictions.filter((m) => m.risk_level === 'High' || m.alert === true).length;

    return [
      { name: 'Low Risk (<2%)', value: low, color: RISK_COLORS.Low, count: low },
      { name: 'Medium Risk (2%-33%)', value: med, color: RISK_COLORS.Medium, count: med },
      { name: 'High Risk (>=33.3%)', value: high, color: RISK_COLORS.High, count: high },
    ];
  }, [predictions]);

  const machineRiskRanking = useMemo(() => {
    const sorted = [...predictions].sort((a, b) => b.risk_percent - a.risk_percent);
    return sorted.slice(0, topCount).map((m) => ({
      name: `M#${m.machineID}`,
      id: m.machineID,
      risk: m.risk_percent,
      model: m.model,
      risk_level: m.risk_level,
    }));
  }, [predictions, topCount]);

  const componentFleetComparison = useMemo(() => {
    const comps = ['comp1', 'comp2', 'comp3', 'comp4'];
    return comps.map((c) => {
      let sumProb = 0;
      let countElevated = 0;
      let maxProb = 0;

      predictions.forEach((m) => {
        const p = m[`p_${c}`] || 0;
        sumProb += p;
        if (p > maxProb) maxProb = p;
        if (p >= 0.1) countElevated++;
      });

      const avgProb = predictions.length ? (sumProb / predictions.length) * 100 : 0;

      return {
        component: COMPONENT_LABELS[c],
        key: c,
        avgRiskPercent: Number(avgProb.toFixed(2)),
        maxRiskPercent: Number((maxProb * 100).toFixed(1)),
        elevatedCount: countElevated,
        color: COMPONENT_COLORS[c],
      };
    });
  }, [predictions]);

  const modelRiskProfile = useMemo(() => {
    const map = {};
    predictions.forEach((m) => {
      const model = m.model || 'Unknown';
      if (!map[model]) {
        map[model] = { count: 0, sumRisk: 0, highCount: 0 };
      }
      map[model].count++;
      map[model].sumRisk += m.risk_percent || 0;
      if (m.risk_level === 'High' || m.alert) {
        map[model].highCount++;
      }
    });

    return Object.keys(map)
      .sort()
      .map((model) => ({
        model,
        count: map[model].count,
        avgRisk: Number((map[model].sumRisk / map[model].count).toFixed(2)),
        highCount: map[model].highCount,
      }));
  }, [predictions]);

  return (
    <div className="space-y-6">
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 sn-md:p-8 flex flex-col sn-md:flex-row sn-md:items-center justify-between gap-4 text-sn-on-primary relative">
        <div className="space-y-2">
          <div className="sn-eyebrow text-sn-dark-muted">
            EMPIRICAL FLEET INTELLIGENCE
          </div>
          <h2 className="sn-display-large text-sn-on-primary">
            Predictive <span className="chip-lime-keyword">Analytics</span>
          </h2>
          <p className="sn-body-lg text-sn-dark-muted max-w-2xl">
            Statistical evaluation across 100 industrial units derived from actual LightGBM scoring at{' '}
            <span className="text-sn-on-primary font-mono text-sm">{formatTimestamp(selectedTime)}</span>.
          </p>
        </div>
        <SentryBeaconSticker className="self-end sn-desktop:self-auto sn-desktop:absolute sn-desktop:-bottom-7 sn-desktop:right-8 z-10" />
      </section>

      <div className="grid grid-cols-1 sn-laptop:grid-cols-3 gap-6">
        <div className="card-pricing-sn flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud mb-3">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-sn-accent-violet" />
              <h3 className="sn-heading-sm text-sn-ink-deep">Risk Stratification</h3>
            </div>
            <span className="text-xs font-mono text-sn-accent-violet-mid">{totalMachines} Units</span>
          </div>

          <div className="h-60 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution}
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={4}
                  dataKey="value"
                  stroke={SN_TOKENS.colors.surfaceCardLight}
                  strokeWidth={3}
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-2.5 text-xs font-mono text-sn-on-primary">
                          <div className="font-bold">{d.name}</div>
                          <div className="text-sn-dark-muted mt-1">Count: {d.value} units</div>
                          <div className="text-sn-dark-muted">Share: {((d.value / totalMachines) * 100).toFixed(1)}%</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display text-2xl font-bold text-sn-ink-deep">{totalMachines}</span>
              <span className="sn-micro-cap text-sn-accent-violet-mid">Fleet Units</span>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-sn-hairline-cloud text-xs font-mono">
            {riskDistribution.map((r) => (
              <div key={r.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  <span className="text-sn-ink-deep/80">{r.name}</span>
                </div>
                <span className="font-bold text-sn-ink-deep">{r.count} units</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sn-laptop:col-span-2 card-pricing-sn flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud mb-3 gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-sn-accent-violet" />
              <h3 className="sn-heading-sm text-sn-ink-deep">Machine-Wise Risk Comparison</h3>
            </div>
            <select
              value={topCount}
              onChange={(e) => setTopCount(Number(e.target.value))}
              className="select-sn-violet py-1.5 px-3 min-h-[44px] sn-md:min-h-[36px] text-xs font-mono"
            >
              <option value={15}>Top 15</option>
              <option value={20}>Top 20</option>
              <option value={30}>Top 30</option>
            </select>
          </div>

          <div className="h-60 relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={machineRiskRanking} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke={SN_TOKENS.colors.inkDeep} fontSize={10} tickLine={false} />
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
                        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-2.5 text-xs font-mono text-sn-on-primary">
                          <div className="font-bold">{d.name} ({d.model})</div>
                          <div className="text-sn-on-primary mt-1">24h Risk: {d.risk}%</div>
                          <div className="text-sn-dark-muted text-[10px]">Category: {d.risk_level}</div>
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
                    value: 'Alert (33.3%)',
                    fill: CHART_COLORS.thresholdLine,
                    fontSize: 10,
                    position: 'insideTopRight',
                  }}
                />
                <Bar dataKey="risk" radius={[4, 4, 0, 0]}>
                  {machineRiskRanking.map((entry, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={
                        entry.risk_level === 'High'
                          ? RISK_COLORS.High
                          : entry.risk_level === 'Medium'
                          ? RISK_COLORS.Medium
                          : RISK_COLORS.Low
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-sn-hairline-cloud text-xs font-mono text-sn-accent-violet-mid flex flex-wrap items-center justify-between gap-2">
            <span>Machine identifier axis (M#1 – M#100)</span>
            <span>Threshold line: 33.3% alert cut-off</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sn-laptop:grid-cols-2 gap-6">
        <div className="card-pricing-sn space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sn-hairline-cloud">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sn-accent-violet" />
              <h3 className="sn-heading-sm text-sn-ink-deep">Component Vulnerability Distribution</h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-sn-ink-deep">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-pink" />
                <span>Peak</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-violet" />
                <span>Mean</span>
              </span>
            </div>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={componentFleetComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="component" stroke={SN_TOKENS.colors.inkDeep} fontSize={11} tickLine={false} />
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
                        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-2.5 text-xs font-mono text-sn-on-primary">
                          <div className="font-bold">{d.component}</div>
                          <div className="text-sn-on-primary mt-1">Fleet Mean Risk: {d.avgRiskPercent}%</div>
                          <div className="text-sn-dark-muted">Fleet Max Risk: {d.maxRiskPercent}%</div>
                          <div className="text-sn-dark-muted text-[10px]">Elevated Units: {d.elevatedCount}</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="maxRiskPercent" name="Peak Single Unit Risk" fill={CHART_COLORS.peakSeries} radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgRiskPercent" name="Fleet Mean Risk" fill={CHART_COLORS.riskSeries} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sn-sm:grid-cols-4 gap-2 pt-2 border-t border-sn-hairline-cloud text-center font-mono text-xs">
            {componentFleetComparison.map((c) => (
              <div key={c.key} className="p-2.5 rounded-sn-md bg-sn-canvas-light border border-sn-hairline-cloud">
                <div className="sn-micro-cap text-sn-accent-violet-mid truncate">{c.component}</div>
                <div className="text-sm font-bold text-sn-ink-deep mt-0.5">{c.avgRiskPercent}%</div>
                <div className="text-[10px] text-sn-ink-deep/60">mean</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-pricing-sn space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sn-accent-violet" />
              <h3 className="sn-heading-sm text-sn-ink-deep">Hardware Model Risk Profile</h3>
            </div>
            <span className="sn-micro-cap text-sn-accent-violet-mid">4 Hardware Series</span>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelRiskProfile} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="model" stroke={SN_TOKENS.colors.inkDeep} fontSize={11} tickLine={false} />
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
                        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-2.5 text-xs font-mono text-sn-on-primary">
                          <div className="font-bold uppercase">{d.model}</div>
                          <div className="text-sn-on-primary mt-1">Mean 24h Risk: {d.avgRisk}%</div>
                          <div className="text-sn-dark-muted">Fleet Units: {d.count}</div>
                          <div className="text-sn-dark-muted text-[10px]">High-Risk Units: {d.highCount}</div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="avgRisk" name="Average Risk %" fill={SN_TOKENS.colors.accentVioletDeep} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sn-sm:grid-cols-4 gap-2 pt-2 border-t border-sn-hairline-cloud text-center font-mono text-xs">
            {modelRiskProfile.map((m) => (
              <div key={m.model} className="p-2.5 rounded-sn-md bg-sn-canvas-light border border-sn-hairline-cloud">
                <div className="sn-micro-cap text-sn-accent-violet-mid uppercase">{m.model}</div>
                <div className="text-sm font-bold text-sn-ink-deep mt-0.5">{m.count} units</div>
                <div className="text-[10px] text-sn-ink-deep/60">{m.avgRisk}% avg</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
