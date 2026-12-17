import React from 'react';
import { Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTimestamp } from '../../context/TimestampContext';
import {
  COMPONENT_LABELS,
  COMPONENT_COLORS,
} from '../../utils/riskUtils';

export default function ComponentFailureAnalysis() {
  const navigate = useNavigate();
  const { predictionsData } = useTimestamp();
  const predictions = predictionsData?.predictions || [];

  const comps = ['comp1', 'comp2', 'comp3', 'comp4'];

  const stats = comps.map((compKey) => {
    const key = `p_${compKey}`;
    let maxProb = 0;
    let maxMachine = null;
    let sumProb = 0;
    let elevatedCount = 0;

    for (const m of predictions) {
      const prob = m[key] || 0;
      sumProb += prob;
      if (prob > maxProb) {
        maxProb = prob;
        maxMachine = m;
      }
      if (prob >= 0.1) {
        elevatedCount++;
      }
    }

    const avgProb = predictions.length ? sumProb / predictions.length : 0;

    return {
      key: compKey,
      label: COMPONENT_LABELS[compKey],
      color: COMPONENT_COLORS[compKey],
      avgProb,
      maxProb,
      maxMachine,
      elevatedCount,
    };
  });

  return (
    <div className="card-pricing-sn">
      <div className="flex flex-col sn-sm:flex-row sn-sm:items-center justify-between gap-2 pb-4 border-b border-sn-hairline-cloud mb-5">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-sn-accent-violet" />
          <h2 className="sn-heading-sm text-sn-ink-deep">
            Component Failure Analysis (Next 24h)
          </h2>
        </div>
        <span className="pill-soft-lavender-sn pill-nav-sn sn-micro-cap self-start sn-sm:self-auto">
          LightGBM Sub-Models
        </span>
      </div>

      <div className="grid grid-cols-1 sn-laptop:grid-cols-2 sn-desktop:grid-cols-4 gap-4">
        {stats.map((s) => {
          const maxPercent = (s.maxProb * 100).toFixed(1);
          const avgPercent = (s.avgProb * 100).toFixed(2);
          const isHighAlert = s.maxProb >= 0.33;

          return (
            <div
              key={s.key}
              className="bg-sn-canvas-light border border-sn-hairline-cool rounded-sn-xl p-4 flex flex-col justify-between hover:bg-sn-accent-violet-soft transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-sm font-semibold text-sn-ink-deep">
                      {s.label}
                    </span>
                  </div>
                  <span className={isHighAlert ? 'pill-alert-pink-sn sn-micro-cap' : 'pill-soft-lavender-sn sn-micro-cap'}>
                    {s.elevatedCount} elevated
                  </span>
                </div>

                <div className="mt-3">
                  <div className="text-xs text-sn-ink-deep/75 flex items-center justify-between">
                    <span>Fleet Peak Risk:</span>
                    <span className="font-bold font-mono text-sn-ink-deep text-sm">
                      {maxPercent}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-sn-card-light rounded-full mt-2 overflow-hidden border border-sn-hairline-cloud">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(s.maxProb * 100, 100)}%`,
                        backgroundColor: s.color,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-mono text-sn-ink-deep/75">
                  <span>Fleet Mean:</span>
                  <span className="text-sn-ink-deep font-semibold">{avgPercent}%</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-sn-hairline-cloud flex items-center justify-between text-xs">
                {s.maxMachine ? (
                  <>
                    <div className="text-sn-ink-deep/75">
                      Peak: <span className="text-sn-ink-deep font-mono font-bold">M#{s.maxMachine.machineID}</span>
                    </div>
                    <button
                      onClick={() => navigate(`/machines/${s.maxMachine.machineID}`)}
                      className="link-on-light-sn text-xs font-semibold"
                    >
                      Diagnose →
                    </button>
                  </>
                ) : (
                  <span className="text-sn-accent-violet-mid text-xs">No data</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
