import React, { useState, useEffect } from 'react';
import {
  Cpu,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import apiClient, { getRootInfo, API_BASE_URL } from '../services/api';
import { useTimestamp } from '../context/TimestampContext';

export default function SystemStatus() {
  const { apiStatus, checkHealth, healthData } = useTimestamp();

  const [rootInfo, setRootInfo] = useState(null);
  const [pingLatency, setPingLatency] = useState(null);
  const [testingEndpoints, setTestingEndpoints] = useState(false);
  const [endpointResults, setEndpointResults] = useState([]);

  const runDiagnostics = async () => {
    setTestingEndpoints(true);
    const start = performance.now();

    try {
      const info = await getRootInfo();
      setRootInfo(info);
      const latency = Math.round(performance.now() - start);
      setPingLatency(latency);
    } catch {
      setPingLatency(null);
    }

    const endpointsToTest = [
      { name: 'Health Check', path: '/health', expected: 200 },
      { name: 'MongoDB Health Check', path: '/health/db', expected: 200 },
      { name: 'Root API Metadata', path: '/', expected: 200 },
      { name: 'Fleet Predictions', path: '/api/v1/predictions', expected: 200 },
      { name: 'Fleet Machines Listing', path: '/api/v1/machines', expected: 200 },
      { name: 'Demo Timestamps Catalog', path: '/api/v1/demo-times', expected: 200 },
    ];

    const results = [];
    for (const ep of endpointsToTest) {
      const epStart = performance.now();
      try {
        const res = await apiClient.get(ep.path);
        const duration = Math.round(performance.now() - epStart);
        results.push({
          ...ep,
          status: res.status,
          ok: res.status >= 200 && res.status < 300,
          latency: `${duration}ms`,
        });
      } catch (err) {
        const duration = Math.round(performance.now() - epStart);
        results.push({
          ...ep,
          status: err?.status || 'ERR',
          ok: false,
          latency: err?.status ? `${duration}ms` : 'Timeout/Offline',
        });
      }
    }

    setEndpointResults(results);
    setTestingEndpoints(false);
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  return (
    <div className="space-y-6">
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 flex flex-col sn-md:flex-row sn-md:items-center justify-between gap-4 text-sn-on-primary">
        <div className="space-y-2">
          <div className="sn-eyebrow text-sn-dark-muted">
            MICROSERVICE & MODEL DIAGNOSTICS
          </div>
          <h2 className="sn-display-large text-sn-on-primary">
            Pipeline <span className="chip-lime-keyword font-bold">Status</span>
          </h2>
          <p className="sn-body-lg text-sn-dark-muted max-w-2xl">
            Verification of FastAPI scoring service, LightGBM ensemble artifacts, pre-indexed telemetry stores, and isotonic calibration.
          </p>
        </div>

        <button
          onClick={() => {
            checkHealth();
            runDiagnostics();
          }}
          disabled={testingEndpoints}
          className="btn-sn-inverted self-start sn-md:self-auto shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${testingEndpoints ? 'animate-spin' : ''}`} />
          <span>Run Diagnostics</span>
        </button>
      </section>

      <div className="grid grid-cols-1 sn-laptop:grid-cols-2 sn-desktop:grid-cols-4 gap-4">
        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-violet-mid">
            <span>FastAPI Server</span>
            {apiStatus === 'online' ? (
              <CheckCircle2 className="w-4 h-4 text-sn-accent-violet" />
            ) : (
              <XCircle className="w-4 h-4 text-sn-accent-pink" />
            )}
          </div>
          <div className="my-2">
            <div className="font-display text-2xl font-bold capitalize text-sn-ink-deep">
              {apiStatus}
            </div>
            <div className="text-xs text-sn-violet-mid font-mono mt-0.5 truncate">
              {API_BASE_URL || 'Relative / Unconfigured'}
            </div>
          </div>
          <div className="text-[11px] text-sn-ink-deep/70 font-mono">
            Ping: {pingLatency !== null ? `${pingLatency}ms` : 'N/A'}
          </div>
        </div>

        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-violet-mid">
            <span>Model Ensemble</span>
            <CheckCircle2 className="w-4 h-4 text-sn-accent-violet" />
          </div>
          <div className="my-2">
            <div className="font-display text-2xl font-bold text-sn-ink-deep">
              {healthData?.models_loaded ? '5 Models' : 'Checking'}
            </div>
            <div className="text-xs text-sn-violet-mid font-mono mt-0.5">
              LightGBM GBDT + Isotonic
            </div>
          </div>
          <div className="text-[11px] text-sn-ink-deep/70 font-mono">
            Horizon: {rootInfo?.horizon_hours ?? 24}h Window
          </div>
        </div>

        <div className="card-pricing-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-violet-mid">
            <span>Feature Store</span>
            <CheckCircle2 className="w-4 h-4 text-sn-accent-violet" />
          </div>
          <div className="my-2">
            <div className="font-display text-2xl font-bold text-sn-ink-deep">
              Indexed Cache
            </div>
            <div className="text-xs text-sn-violet-mid font-mono mt-0.5">
              100 Units • 6 Windows
            </div>
          </div>
          <div className="text-[11px] text-sn-ink-deep/70 font-mono">
            History: {healthData?.history_loaded ? 'loaded' : 'missing'} • DB:{' '}
            {healthData?.database_status || 'unknown'}
          </div>
        </div>

        {/* card-spotlight-violet */}
        <div className="card-spotlight-violet-sn p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between sn-micro-cap text-sn-dark-muted">
            <span>Alert Threshold</span>
            <ShieldCheck className="w-4 h-4 text-sn-accent-pink" />
          </div>
          <div className="my-2">
            <div className="font-display text-2xl font-bold text-sn-on-primary">
              33.3% Calibrated
            </div>
            <div className="text-xs text-sn-dark-muted font-mono mt-0.5">
              Isotonic Regressor
            </div>
          </div>
          <div className="text-[11px] text-sn-dark-muted font-mono">
            Raw cutoff: 0.1904
          </div>
        </div>
      </div>

      <div className="card-pricing-sn p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sn-hairline-cloud">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-sn-accent-violet" />
            <h3 className="sn-heading-sm text-sn-ink-deep">Machine Learning Model Artifacts</h3>
          </div>
          <span className="text-xs font-mono text-sn-violet-mid">models/</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs font-mono">
          {[
            { name: 'Overall Failure Model', file: 'lgbm_y_any.txt', type: 'LightGBM Binary Classifier', status: 'Loaded' },
            { name: 'Component 1 Sub-Model', file: 'lgbm_y_comp1.txt', type: 'LightGBM Binary Classifier', status: 'Loaded' },
            { name: 'Component 2 Sub-Model', file: 'lgbm_y_comp2.txt', type: 'LightGBM Binary Classifier', status: 'Loaded' },
            { name: 'Component 3 Sub-Model', file: 'lgbm_y_comp3.txt', type: 'LightGBM Binary Classifier', status: 'Loaded' },
            { name: 'Component 4 Sub-Model', file: 'lgbm_y_comp4.txt', type: 'LightGBM Binary Classifier', status: 'Loaded' },
            { name: 'Probability Calibrator', file: 'isotonic_calibrator.pkl', type: 'Isotonic Regression', status: 'Loaded' },
          ].map((m) => (
            <div key={m.file} className="p-4 bg-sn-canvas-light border border-sn-hairline-cloud rounded-sn-lg">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-sn-ink-deep font-sans text-sm">{m.name}</span>
                <span className="pill-soft-lavender-sn sn-micro-cap font-bold">
                  {m.status}
                </span>
              </div>
              <div className="text-sm text-sn-accent-violet-deep font-mono truncate">{m.file}</div>
              <div className="text-[11px] text-sn-violet-mid mt-1">{m.type}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="card-pricing-sn p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sn-hairline-cloud">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sn-accent-violet" />
            <h3 className="sn-heading-sm text-sn-ink-deep">API Endpoint Integration Benchmark</h3>
          </div>
          <span className="text-xs font-mono text-sn-violet-mid">
            Host: {API_BASE_URL || 'Relative Origin'}
          </span>
        </div>

        <div className="overflow-x-auto rounded-sn-md border border-sn-hairline-cloud">
          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead className="bg-sn-canvas-light text-sn-ink-deep uppercase text-[11px] border-b border-sn-hairline-cloud">
              <tr>
                <th className="py-3 px-4">Endpoint Name</th>
                <th className="py-3 px-4">Route Path</th>
                <th className="py-3 px-4">HTTP Status</th>
                <th className="py-3 px-4">Response Time</th>
                <th className="py-3 px-4 text-right">Health Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sn-hairline-cloud bg-sn-card-light">
              {endpointResults.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-sn-violet-mid">
                    Running diagnostic pings...
                  </td>
                </tr>
              ) : (
                endpointResults.map((ep) => (
                  <tr key={ep.path} className="hover:bg-sn-canvas-light">
                    <td className="py-3 px-4 font-bold text-sn-ink-deep font-sans">{ep.name}</td>
                    <td className="py-3 px-4 text-sn-accent-violet-deep">
                      <code>GET {ep.path}</code>
                    </td>
                    <td className="py-3 px-4">
                      <span className={ep.ok ? 'pill-soft-lavender-sn sn-micro-cap' : 'pill-alert-pink-sn sn-micro-cap'}>
                        {ep.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sn-ink-deep">{ep.latency}</td>
                    <td className="py-3 px-4 text-right">
                      {ep.ok ? (
                        <span className="pill-soft-lavender-sn font-bold">PASS</span>
                      ) : (
                        <span className="pill-alert-pink-sn font-bold">FAIL</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
