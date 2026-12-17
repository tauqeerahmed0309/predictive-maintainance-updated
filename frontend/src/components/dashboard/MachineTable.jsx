import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { useTimestamp } from '../../context/TimestampContext';
import {
  getHighestRiskComponent,
  getRiskBadgeClasses,
  formatRiskPercent,
  COMPONENT_COLORS,
} from '../../utils/riskUtils';
import { SN_TOKENS } from '../../styles/tokens';

export default function MachineTable() {
  const navigate = useNavigate();
  const { predictionsData, loadingPredictions } = useTimestamp();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('All');
  const [modelFilter, setModelFilter] = useState('All');
  const [sortField, setSortField] = useState('risk_percent');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const rawPredictions = predictionsData?.predictions || [];
  const thresholdPct = predictionsData?.threshold ? (predictionsData.threshold * 100).toFixed(0) : '33';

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

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <section className="card-pricing-sn space-y-4">
      <div className="flex flex-col sn-laptop:flex-row sn-laptop:items-center justify-between gap-4 pb-4 border-b border-sn-hairline-cloud">
        <div>
          <div className="sn-micro-cap text-sn-accent-violet">
            Dense Fleet Reference
          </div>
          <h2 className="sn-heading-md text-sn-ink-deep">
            Fleet Risk Registry & Scoring
          </h2>
          <p className="sn-caption text-sn-ink-deep/75 font-mono mt-0.5">
            Showing {filteredMachines.length} of {rawPredictions.length} machines • 24h calibrated inference
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-sn-accent-violet-mid absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search ID or model..."
              className="input-sn pl-9 pr-3 py-2 text-xs w-44 sn-sm:w-48"
            />
          </div>

          <select
            value={riskFilter}
            onChange={(e) => {
              setRiskFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="select-sn-violet py-2 px-3 min-h-[44px] sn-md:min-h-[38px] text-xs font-mono"
          >
            <option value="All">All Risk Levels</option>
            <option value="Alerts">Alerts Only (≥{thresholdPct}%)</option>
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
            className="input-sn px-3 py-2 text-xs font-mono cursor-pointer"
          >
            <option value="All">All Models</option>
            <option value="model1">Model 1</option>
            <option value="model2">Model 2</option>
            <option value="model3">Model 3</option>
            <option value="model4">Model 4</option>
          </select>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="input-sn px-3 py-2 text-xs font-mono cursor-pointer"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 (All)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-sn-md border border-sn-hairline-cloud">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-sn-canvas-light text-sn-ink-deep font-mono uppercase tracking-[0.2px] text-[11px] border-b border-sn-hairline-cloud">
            <tr>
              <th
                onClick={() => handleSort('machineID')}
                className="py-3 px-4 cursor-pointer hover:bg-sn-accent-violet-soft transition select-none"
              >
                <div className="flex items-center gap-1">
                  <span>Machine ID</span>
                  <ArrowUpDown className="w-3 h-3 text-sn-accent-violet-mid" />
                </div>
              </th>
              <th
                onClick={() => handleSort('model')}
                className="py-3 px-4 cursor-pointer hover:bg-sn-accent-violet-soft transition select-none"
              >
                <div className="flex items-center gap-1">
                  <span>Model / Age</span>
                  <ArrowUpDown className="w-3 h-3 text-sn-accent-violet-mid" />
                </div>
              </th>
              <th
                onClick={() => handleSort('risk_percent')}
                className="py-3 px-4 cursor-pointer hover:bg-sn-accent-violet-soft transition select-none"
              >
                <div className="flex items-center gap-1">
                  <span>24h Failure Risk</span>
                  <ArrowUpDown className="w-3 h-3 text-sn-accent-violet-mid" />
                </div>
              </th>
              <th className="py-3 px-4">Peak Component</th>
              <th className="py-3 px-4">Risk Category</th>
              <th className="py-3 px-4">Alert Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sn-hairline-cloud bg-sn-card-light font-mono text-xs">
            {paginatedMachines.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sn-accent-violet-mid text-sm">
                  {loadingPredictions ? 'Fetching model scores...' : 'No machines match criteria.'}
                </td>
              </tr>
            ) : (
              paginatedMachines.map((m) => {
                const highestComp = getHighestRiskComponent(m);
                const isHighRisk = m.risk_level === 'High' || m.alert === true;
                const badges = getRiskBadgeClasses(m.risk_level, m.alert);

                return (
                  <tr
                    key={m.machineID}
                    onClick={() => navigate(`/machines/${m.machineID}`)}
                    className={`cursor-pointer transition ${
                      isHighRisk
                        ? 'bg-sn-accent-violet-soft hover:bg-sn-hairline-cloud border-l-4 border-l-sn-accent-pink'
                        : 'hover:bg-sn-canvas-light border-l-4 border-l-transparent'
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-sn-ink-deep">
                      <div className="flex items-center gap-2">
                        {isHighRisk && (
                          <AlertTriangle className="w-3.5 h-3.5 text-sn-accent-pink shrink-0" />
                        )}
                        <span>Machine #{m.machineID}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-sn-ink-deep">
                      <span className="font-semibold">{m.model || 'model3'}</span>
                      <span className="text-sn-accent-violet-mid text-[11px] ml-1.5">({m.age ?? '—'} yrs)</span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${badges.textClass} w-12`}>
                          {formatRiskPercent(m.risk_percent)}
                        </span>
                        <div className="w-20 sn-sm:w-28 h-2 bg-sn-canvas-light rounded-full overflow-hidden shrink-0 border border-sn-hairline-cloud">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(m.risk_percent || 0, 100)}%`,
                              backgroundColor: badges.barColor,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: COMPONENT_COLORS[highestComp.key] || SN_TOKENS.colors.accentVioletMid }}
                        />
                        <span className="text-sn-ink-deep font-sans font-medium text-xs">
                          {highestComp.label}
                        </span>
                        <span className="text-sn-accent-violet-mid font-mono text-[11px]">
                          ({highestComp.percent})
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`${badges.pillClass} sn-micro-cap`}>
                        {m.risk_level}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {m.alert ? (
                        <span className="pill-alert-pink-sn sn-micro-cap">
                          CRITICAL ALERT
                        </span>
                      ) : (
                        <span className="pill-soft-lavender-sn sn-micro-cap">
                          NORMAL
                        </span>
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
                        <span>Details</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-sn-ink-deep/75 font-mono pt-1">
        <div>
          Showing {paginatedMachines.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
          {Math.min(currentPage * pageSize, filteredMachines.length)} of {filteredMachines.length} entries
        </div>

        <div className="flex items-center gap-1.5">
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
    </section>
  );
}
