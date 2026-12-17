import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import { RISK_COLORS } from '../../utils/riskUtils';
import { SN_TOKENS } from '../../styles/tokens';

export default function RiskDistributionChart() {
  const { predictionsData, loadingPredictions } = useTimestamp();

  const predictions = predictionsData?.predictions || [];
  const total = predictions.length || 1;

  const lowCount = predictions.filter((m) => m.risk_level === 'Low' && !m.alert).length;
  const mediumCount = predictions.filter((m) => m.risk_level === 'Medium' && !m.alert).length;
  const highCount = predictions.filter((m) => m.risk_level === 'High' || m.alert === true).length;

  const data = [
    { name: 'Low Risk', value: lowCount, color: RISK_COLORS.Low, tileClass: 'bg-sn-canvas-light border-sn-hairline-cloud text-sn-ink-deep' },
    { name: 'Medium Risk', value: mediumCount, color: RISK_COLORS.Medium, tileClass: 'bg-sn-accent-violet-soft border-sn-accent-violet text-sn-accent-violet-deep' },
    { name: 'High Risk', value: highCount, color: RISK_COLORS.High, tileClass: 'bg-sn-night border-sn-hairline-violet text-sn-on-primary' },
  ];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const percentage = ((item.value / total) * 100).toFixed(1);
      return (
        <div className="bg-sn-night border border-sn-hairline-violet rounded-sn-md p-3 text-xs text-sn-on-primary shadow-sn-2">
          <div className="flex items-center gap-2 font-semibold text-sn-on-primary">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.name}</span>
          </div>
          <div className="mt-1.5 text-sn-dark-muted font-mono">
            Count: <span className="text-sn-on-primary font-bold">{item.value}</span> units
          </div>
          <div className="text-sn-dark-muted font-mono">
            Share: <span className="text-sn-on-primary font-bold">{percentage}%</span> of fleet
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="card-pricing-sn flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-3 border-b border-sn-hairline-cloud">
        <div className="flex items-center gap-2">
          <PieIcon className="w-4 h-4 text-sn-accent-violet" />
          <h2 className="sn-heading-sm text-sn-ink-deep">Risk Distribution</h2>
        </div>
        <span className="pill-soft-lavender-sn pill-nav-sn font-mono">{total} Units</span>
      </div>

      <div className="h-56 relative my-3">
        {loadingPredictions && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-sn-card-light/80">
            <span className="text-xs font-mono text-sn-ink-deep animate-pulse">Calculating fleet risks...</span>
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={56}
              outerRadius={82}
              paddingAngle={4}
              dataKey="value"
              stroke={SN_TOKENS.colors.surfaceCardLight}
              strokeWidth={3}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-display text-2xl font-bold text-sn-ink-deep">{total}</span>
          <span className="sn-micro-cap text-sn-accent-violet-mid">Units</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-sn-hairline-cloud text-center">
        {data.map((d) => (
          <div key={d.name} className={`px-2 py-2 rounded-sn-md border ${d.tileClass}`}>
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="sn-micro-cap">{d.name.split(' ')[0]}</span>
            </div>
            <div className="text-base font-bold font-mono">{d.value}</div>
            <div className="text-[11px] font-mono opacity-80">
              {((d.value / total) * 100).toFixed(0)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
