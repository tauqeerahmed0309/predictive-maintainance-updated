import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import { RISK_COLORS, CHART_COLORS } from '../../utils/riskUtils';
import { SN_TOKENS } from '../../styles/tokens';

export default function MachineRiskChart() {
  const navigate = useNavigate();
  const { predictionsData, loadingPredictions } = useTimestamp();
  const [viewCount, setViewCount] = useState(15);

  const predictions = predictionsData?.predictions || [];
  const threshold = (predictionsData?.threshold || 0.3333) * 100;

  const sorted = [...predictions].sort((a, b) => b.risk_percent - a.risk_percent);
  const chartData = sorted.slice(0, viewCount).map((m) => ({
    machineID: `M${m.machineID}`,
    rawId: m.machineID,
    risk_percent: m.risk_percent,
    risk_level: m.risk_level,
    alert: m.alert,
    model: m.model,
    age: m.age,
  }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-3 text-xs font-mono text-sn-on-primary shadow-sn-2">
          <div className="text-sm font-bold text-sn-on-primary flex items-center justify-between gap-3 mb-1">
            <span>Machine #{data.rawId}</span>
            <span
              className="sn-micro-cap px-1.5 py-0.5 rounded-sn-xs text-sn-on-primary"
              style={{
                backgroundColor:
                  data.risk_level === 'High'
                    ? RISK_COLORS.High
                    : data.risk_level === 'Medium'
                    ? RISK_COLORS.Medium
                    : RISK_COLORS.Low,
              }}
            >
              {data.risk_level}
            </span>
          </div>
          <div className="text-sn-dark-muted">
            Predicted Risk: <span className="font-bold text-sn-on-primary">{data.risk_percent}%</span>
          </div>
          <div className="text-sn-dark-muted text-[11px] mt-0.5">
            Model: {data.model} • Age: {data.age} yrs
          </div>
          <div className="text-[11px] text-sn-on-primary underline underline-offset-4 mt-2">
            Click bar to inspect telemetry →
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="card-pricing-sn flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-sn-accent-violet" />
          <h2 className="sn-heading-sm text-sn-ink-deep">
            Machine Risk Overview (24h Window)
          </h2>
        </div>
        <select
          value={viewCount}
          onChange={(e) => setViewCount(Number(e.target.value))}
          className="select-sn-violet py-1.5 px-3 min-h-[44px] sn-md:min-h-[36px] text-xs font-mono"
          aria-label="Number of machines to display"
        >
          <option value={10}>Top 10</option>
          <option value={15}>Top 15</option>
          <option value={25}>Top 25</option>
        </select>
      </div>

      <div className="h-56 relative my-3">
        {loadingPredictions && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-sn-card-light/80">
            <span className="text-xs font-mono text-sn-ink-deep animate-pulse">Sorting risk rankings...</span>
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            onClick={(state) => {
              if (state && state.activePayload && state.activePayload[0]) {
                navigate(`/machines/${state.activePayload[0].payload.rawId}`);
              }
            }}
          >
            <XAxis
              dataKey="machineID"
              stroke={SN_TOKENS.colors.inkDeep}
              fontSize={10}
              tickLine={false}
              interval={0}
            />
            <YAxis
              stroke={SN_TOKENS.colors.inkDeep}
              fontSize={10}
              tickLine={false}
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={threshold}
              stroke={CHART_COLORS.thresholdLine}
              strokeDasharray="3 3"
              label={{
                value: `Alert (${threshold.toFixed(0)}%)`,
                fill: CHART_COLORS.thresholdLine,
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />
            <Bar dataKey="risk_percent" radius={[4, 4, 0, 0]} cursor="pointer">
              {chartData.map((entry, index) => {
                const color =
                  entry.risk_level === 'High'
                    ? RISK_COLORS.High
                    : entry.risk_level === 'Medium'
                    ? RISK_COLORS.Medium
                    : RISK_COLORS.Low;
                return <Cell key={`bar-${index}`} fill={color} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-sn-hairline-cloud text-xs text-sn-accent-violet-mid font-mono">
        <span>Click any bar for machine diagnostics</span>
        <div className="flex items-center gap-4 text-sn-ink-deep">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-pink" />
            <span>High</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-violet-deep" />
            <span>Medium</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sn-accent-violet" />
            <span>Low</span>
          </span>
        </div>
      </div>
    </div>
  );
}
