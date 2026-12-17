import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  LayoutGrid,
  List,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useTimestamp } from '../context/TimestampContext';
import {
  getHighestRiskComponent,
  getRiskBadgeClasses,
  formatRiskPercent,
  formatProbability,
  COMPONENT_COLORS,
} from '../utils/riskUtils';

export default function MachineMonitoring() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { predictionsData } = useTimestamp();

  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [riskFilter, setRiskFilter] = useState('All');
  const [modelFilter, setModelFilter] = useState('All');
  const [sortField, setSortField] = useState('risk_percent');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const rawPredictions = predictionsData?.predictions || [];

  const filteredMachines = useMemo(() => {
    let list = [...rawPredictions];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.machineID.toString().includes(q) ||
          m.model?.toLowerCase().includes(q)
      );
    }

    if (riskFilter === 'Alerts') {
      list = list.filter((m) => m.alert === true);
    } else if (riskFilter !== 'All') {
      list = list.filter((m) => m.risk_level === riskFilter);
    }

    if (modelFilter !== 'All') {
      list = list.filter((m) => m.model === modelFilter);
    }

    list.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [rawPredictions, search, riskFilter, modelFilter, sortField, sortOrder]);

  const totalPages = Math.ceil(filteredMachines.length / pageSize) || 1;
  const paginatedMachines = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMachines.slice(start, start + pageSize);
  }, [filteredMachines, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* Dark Starfield Hero Band (capped at display-large on sub-pages) */}
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 sn-md:p-8 space-y-5 text-sn-on-primary">
        <div className="flex flex-col sn-md:flex-row sn-md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="sn-eyebrow text-sn-dark-muted">
              100-UNIT ASSET INVENTORY
            </div>
            <h2 className="sn-display-large text-sn-on-primary">
              Machine <span className="chip-lime-keyword">Telemetry</span>
            </h2>
            <p className="sn-body-lg text-sn-dark-muted">
              Calibrated 24-hour failure probabilities and per-component diagnostics across the fleet.
            </p>
          </div>

          <div className="bg-sn-dark-faint border border-sn-hairline-violet rounded-sn-xl p-1 flex items-center gap-1 self-start sn-md:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-sn-md transition min-w-[44px] min-h-[44px] sn-md:min-w-[40px] sn-md:min-h-[40px] flex items-center justify-center ${
                viewMode === 'grid'
                  ? 'bg-sn-on-primary text-sn-ink-deep'
                  : 'text-sn-dark-muted hover:text-sn-on-primary'
              }`}
              title="Grid Card View"
              aria-label="Grid Card View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-sn-md transition min-w-[44px] min-h-[44px] sn-md:min-w-[40px] sn-md:min-h-[40px] flex items-center justify-center ${
                viewMode === 'table'
                  ? 'bg-sn-on-primary text-sn-ink-deep'
                  : 'text-sn-dark-muted hover:text-sn-on-primary'
              }`}
              title="Table View"
              aria-label="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-sn-hairline-violet text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-sn-accent-violet-mid absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Filter by Machine ID (e.g. 19) or Model..."
              className="input-sn w-full pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <select
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="select-sn-violet py-2 px-3 text-xs font-mono"
          >
            <option value="All">All Categories</option>
            <option value="Alerts">Active Alerts Only</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>

          <select
            value={modelFilter}
            onChange={(e) => {
              setModelFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="select-sn-violet py-2 px-3 text-xs font-mono"
          >
            <option value="All">All Hardware Models</option>
            <option value="model1">Model 1</option>
            <option value="model2">Model 2</option>
            <option value="model3">Model 3</option>
            <option value="model4">Model 4</option>
          </select>

          <select
            value={`${sortField}_${sortOrder}`}
            onChange={(e) => {
              const [f, o] = e.target.value.split('_');
              setSortField(f);
              setSortOrder(o);
              setCurrentPage(1);
            }}
            className="select-sn-violet py-2 px-3 text-xs font-mono"
          >
            <option value="risk_percent_desc">Risk (Highest First)</option>
            <option value="risk_percent_asc">Risk (Lowest First)</option>
            <option value="machineID_asc">Machine ID (1 → 100)</option>
            <option value="machineID_desc">Machine ID (100 → 1)</option>
            <option value="age_desc">Age (Oldest First)</option>
            <option value="age_asc">Age (Newest First)</option>
          </select>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="select-sn-violet py-2 px-3 text-xs font-mono"
          >
            <option value={12}>12 cards</option>
            <option value={24}>24 cards</option>
            <option value={48}>48 cards</option>
            <option value={100}>All 100</option>
          </select>
        </div>
      </section>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 sn-sm:grid-cols-2 sn-laptop:grid-cols-3 sn-desktop:grid-cols-4 gap-4">
          {paginatedMachines.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sn-accent-violet-mid font-mono text-sm card-pricing-sn">
              No machines match the filter criteria.
            </div>
          ) : (
            paginatedMachines.map((m) => {
              const highestComp = getHighestRiskComponent(m);
              const isHigh = m.risk_level === 'High' || m.alert === true;
              const badges = getRiskBadgeClasses(m.risk_level, m.alert);

              return (
                <div
                  key={m.machineID}
                  onClick={() => navigate(`/machines/${m.machineID}`)}
                  className={`${
                    isHigh
                      ? 'bg-sn-accent-violet-soft border-sn-accent-violet hover:bg-sn-hairline-cloud'
                      : 'bg-sn-card-light border-sn-hairline-cloud hover:border-sn-accent-violet'
                  } border rounded-sn-xl p-5 flex flex-col justify-between transition cursor-pointer shadow-sn-2`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-9 h-9 rounded-sn-sm font-mono font-bold text-xs flex items-center justify-center ${
                            isHigh
                              ? 'bg-sn-night text-sn-on-primary'
                              : 'bg-sn-canvas-light border border-sn-hairline-cool text-sn-ink-deep'
                          }`}
                        >
                          #{m.machineID}
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-sn-ink-deep">
                            Machine {m.machineID}
                          </div>
                          <div className="text-[11px] text-sn-accent-violet-mid font-mono">
                            {m.model} • {m.age} yrs
                          </div>
                        </div>
                      </div>

                      <span className={`${badges.pillClass} sn-micro-cap`}>
                        {m.risk_level}
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-sn-ink-deep/75 text-[11px]">24h Failure Risk:</span>
                        <span className={`font-bold ${badges.textClass}`}>
                          {formatRiskPercent(m.risk_percent)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-sn-canvas-light rounded-full overflow-hidden border border-sn-hairline-cloud">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(m.risk_percent || 0, 100)}%`,
                            backgroundColor: badges.barColor,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 space-y-1.5 pt-3 border-t border-sn-hairline-cloud font-mono text-[11px]">
                      {[
                        { label: 'Comp 1', prob: m.p_comp1, color: COMPONENT_COLORS.comp1 },
                        { label: 'Comp 2', prob: m.p_comp2, color: COMPONENT_COLORS.comp2 },
                        { label: 'Comp 3', prob: m.p_comp3, color: COMPONENT_COLORS.comp3 },
                        { label: 'Comp 4', prob: m.p_comp4, color: COMPONENT_COLORS.comp4 },
                      ].map((c) => (
                        <div key={c.label} className="flex items-center justify-between">
                          <span className="text-sn-ink-deep/70">{c.label}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-14 h-1.5 bg-sn-canvas-light rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.min((c.prob || 0) * 100, 100)}%`,
                                  backgroundColor: c.color,
                                }}
                              />
                            </div>
                            <span className="text-sn-ink-deep font-semibold w-10 text-right">
                              {formatProbability(c.prob)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-sn-hairline-cloud flex items-center justify-between text-xs">
                    <div className="text-sn-ink-deep/75 truncate max-w-[140px]">
                      Peak: <span className="text-sn-ink-deep font-semibold">{highestComp.label}</span>
                    </div>
                    <span className="link-on-light-sn text-xs inline-flex items-center gap-1 font-semibold">
                      <span>Inspect</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto rounded-sn-xl border border-sn-hairline-cloud bg-sn-card-light text-sn-ink-deep shadow-sn-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-sn-canvas-light text-sn-ink-deep font-mono uppercase tracking-[0.2px] text-[11px] border-b border-sn-hairline-cloud">
              <tr>
                <th className="py-3 px-4">Machine ID</th>
                <th className="py-3 px-4">Model & Age</th>
                <th className="py-3 px-4">Overall Risk</th>
                <th className="py-3 px-4">Comp 1</th>
                <th className="py-3 px-4">Comp 2</th>
                <th className="py-3 px-4">Comp 3</th>
                <th className="py-3 px-4">Comp 4</th>
                <th className="py-3 px-4">Risk Level</th>
                <th className="py-3 px-4">Alert</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sn-hairline-cloud bg-sn-card-light font-mono">
              {paginatedMachines.map((m) => {
                const badges = getRiskBadgeClasses(m.risk_level, m.alert);

                return (
                  <tr
                    key={m.machineID}
                    onClick={() => navigate(`/machines/${m.machineID}`)}
                    className={`cursor-pointer transition ${
                      m.alert ? 'bg-sn-accent-violet-soft hover:bg-sn-hairline-cloud' : 'hover:bg-sn-canvas-light'
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-sn-ink-deep">Machine #{m.machineID}</td>
                    <td className="py-3 px-4 text-sn-ink-deep">{m.model} ({m.age}y)</td>
                    <td className={`py-3 px-4 font-bold ${badges.textClass}`}>{formatRiskPercent(m.risk_percent)}</td>
                    <td className="py-3 px-4 text-sn-ink-deep">{formatProbability(m.p_comp1)}</td>
                    <td className="py-3 px-4 text-sn-ink-deep">{formatProbability(m.p_comp2)}</td>
                    <td className="py-3 px-4 text-sn-ink-deep">{formatProbability(m.p_comp3)}</td>
                    <td className="py-3 px-4 text-sn-ink-deep">{formatProbability(m.p_comp4)}</td>
                    <td className="py-3 px-4">
                      <span className={`${badges.pillClass} sn-micro-cap`}>{m.risk_level}</span>
                    </td>
                    <td className="py-3 px-4">
                      {m.alert ? (
                        <span className="pill-alert-pink-sn sn-micro-cap">ALERT</span>
                      ) : (
                        <span className="pill-soft-lavender-sn sn-micro-cap">Normal</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/machines/${m.machineID}`);
                        }}
                        className="btn-sn-primary btn-sn-compact text-xs"
                      >
                        Details →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      <div className="card-pricing-sn p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-sn-ink-deep/75 font-mono">
        <div>
          Showing {paginatedMachines.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
          {Math.min(currentPage * pageSize, filteredMachines.length)} of {filteredMachines.length} units
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-sn-sm bg-sn-card-light border border-sn-hairline-cool text-sn-ink-deep hover:bg-sn-accent-violet-soft disabled:bg-sn-hairline-cloud disabled:text-sn-dark-muted disabled:cursor-not-allowed transition min-w-[44px] min-h-[44px] sn-md:min-w-[36px] sn-md:min-h-[36px] flex items-center justify-center"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="px-3 py-1.5 bg-sn-canvas-light border border-sn-hairline-cloud rounded-sn-sm text-sn-ink-deep font-semibold">
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-2 rounded-sn-sm bg-sn-card-light border border-sn-hairline-cool text-sn-ink-deep hover:bg-sn-accent-violet-soft disabled:bg-sn-hairline-cloud disabled:text-sn-dark-muted disabled:cursor-not-allowed transition min-w-[44px] min-h-[44px] sn-md:min-w-[36px] sn-md:min-h-[36px] flex items-center justify-center"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
