import { SN_TOKENS } from '../styles/tokens';

/**
 * Risk Utilities and Sentry DESIGN.md Palette Mappings
 */

const C = SN_TOKENS.colors;

export const COMPONENT_LABELS = {
  comp1: 'Component 1',
  comp2: 'Component 2',
  comp3: 'Component 3',
  comp4: 'Component 4',
};

// Strictly constrained to Sentry violet & accent-pink tokens (no teal/orange/yellow)
export const COMPONENT_COLORS = {
  comp1: C.accentViolet,     // #6d5ae6
  comp2: C.accentVioletDeep, // #422082
  comp3: C.accentPink,       // #ff161aff
  comp4: C.accentVioletMid,  // #79628c
};

// Risk level colors adhering to Sentry narrow palette (no teal/yellow/orange dilution)
export const RISK_COLORS = {
  Low: C.accentViolet,     // #6d5ae6
  Medium: C.accentVioletDeep, // #422082
  High: C.accentPink,      // #ff161aff
};

export const CHART_COLORS = {
  riskSeries: C.accentViolet,
  peakSeries: C.accentPink,
  baselineSeries: C.accentVioletMid,
  thresholdLine: C.accentPink,
};

/**
 * Format risk percentage safely
 */
export function formatRiskPercent(val) {
  if (val === null || val === undefined || isNaN(val)) return '0.0%';
  const num = typeof val === 'number' ? val : parseFloat(val);
  return `${num.toFixed(1)}%`;
}

/**
 * Format probability (0-1) to percentage string
 */
export function formatProbability(prob) {
  if (prob === null || prob === undefined || isNaN(prob)) return '0.0%';
  return `${(prob * 100).toFixed(1)}%`;
}

/**
 * Identify highest risk component from machine prediction record
 */
export function getHighestRiskComponent(machine) {
  if (!machine) {
    return { key: 'none', label: 'None', prob: 0, percent: '0.0%' };
  }

  const comps = [
    { key: 'comp1', label: 'Component 1', prob: machine.p_comp1 || 0 },
    { key: 'comp2', label: 'Component 2', prob: machine.p_comp2 || 0 },
    { key: 'comp3', label: 'Component 3', prob: machine.p_comp3 || 0 },
    { key: 'comp4', label: 'Component 4', prob: machine.p_comp4 || 0 },
  ];

  comps.sort((a, b) => b.prob - a.prob);
  const highest = comps[0];

  return {
    ...highest,
    percent: formatProbability(highest.prob),
  };
}

/**
 * Map risk level cleanly using Sentry palette (soft lavender, neutral night, accent-pink alert)
 */
export function getRiskBadgeClasses(riskLevel, isAlert = false, isDark = false) {
  const high = isAlert || riskLevel === 'High';
  const medium = !high && riskLevel === 'Medium';

  if (high) {
    return {
      statusLabel: 'High',
      pillClass: 'pill-alert-pink-sn',
      textClass: isDark ? 'text-sn-on-primary' : 'text-sn-ink-deep',
      barColor: C.accentPink,
    };
  }

  if (medium) {
    return {
      statusLabel: 'Medium',
      pillClass: isDark ? 'pill-neutral-dark-sn border border-sn-accent-violet' : 'pill-soft-lavender-sn',
      textClass: isDark ? 'text-sn-on-primary' : 'text-sn-accent-violet-deep',
      barColor: C.accentVioletDeep,
    };
  }

  return {
    statusLabel: 'Low',
    pillClass: isDark ? 'pill-neutral-dark-sn border border-sn-hairline-violet' : 'bg-sn-canvas-light text-sn-ink border border-sn-hairline-cool rounded-sn-xs px-2 py-1 text-[12px] font-medium whitespace-nowrap',
    textClass: isDark ? 'text-sn-dark-muted' : 'text-sn-accent-violet',
    barColor: C.accentViolet,
  };
}

/**
 * Format ISO datetime string cleanly without local timezone shifting naive backend timestamps
 */
export function formatTimestamp(isoString) {
  if (!isoString) return 'N/A';
  try {
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(isoString)
      ? isoString
      : `${isoString.replace(' ', 'T')}Z`;
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return isoString;
    return (
      d.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'UTC',
      }) + ' UTC'
    );
  } catch {
    return isoString;
  }
}

/**
 * Format short timestamp for charts
 */
export function formatShortTimestamp(isoString) {
  if (!isoString) return '';
  try {
    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(isoString)
      ? isoString
      : `${isoString.replace(' ', 'T')}Z`;
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return isoString.slice(5, 16);
    return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:00`;
  } catch {
    return isoString;
  }
}
