import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Clock,
  Server,
} from 'lucide-react';
import { useTimestamp } from '../context/TimestampContext';
import {
  API_BASE_URL,
  WS_BASE_URL,
  recordSimulationStep,
} from '../services/api';
import {
  formatTimestamp,
  formatRiskPercent,
  getHighestRiskComponent,
  getRiskBadgeClasses,
} from '../utils/riskUtils';
import { useNavigate } from 'react-router-dom';

export default function LiveSimulation() {
  const navigate = useNavigate();
  const {
    demoTimes,
    selectedTime,
    setSelectedTime,
    predictionsData,
    activeAlerts,
    apiStatus,
  } = useTimestamp();

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeedMs, setPlaybackSpeedMs] = useState(2000);
  const [wsStatus, setWsStatus] = useState('checking');
  const intervalRef = useRef(null);

  const wsUrl = WS_BASE_URL ? `${WS_BASE_URL}/ws/telemetry` : null;
  const restEndpoint = `${API_BASE_URL || ''}/api/v1/predictions`;

  useEffect(() => {
    if (import.meta.env.VITE_ENABLE_WS !== 'true' || !wsUrl) {
      setWsStatus('standby');
      return;
    }

    let ws = null;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsStatus('connected');
      ws.onerror = () => setWsStatus('disconnected');
      ws.onclose = () => setWsStatus('disconnected');
    } catch {
      setWsStatus('disconnected');
    }

    return () => {
      if (ws) ws.close();
    };
  }, [wsUrl]);

  useEffect(() => {
    if (!isPlaying) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setSelectedTime((currentTime) => {
        const currentIndex = demoTimes.indexOf(currentTime);
        if (currentIndex === -1 || currentIndex >= demoTimes.length - 1) {
          setIsPlaying(false);
          return demoTimes[0] || currentTime;
        }
        return demoTimes[currentIndex + 1];
      });
    }, playbackSpeedMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, demoTimes, playbackSpeedMs, setSelectedTime]);

  useEffect(() => {
    if (!isPlaying || !selectedTime || apiStatus !== 'online' || !predictionsData?.predictions) {
      return;
    }
    const preds = predictionsData.predictions;
    const maxRisk = preds.reduce((mx, m) => Math.max(mx, Number(m.risk_percent) || 0), 0);
    const stepIndex = demoTimes.indexOf(selectedTime);
    recordSimulationStep({
      as_of: selectedTime,
      alerts_count: Number(predictionsData.alerts ?? activeAlerts.length ?? 0),
      total_machines: preds.length,
      max_risk_percent: Number(maxRisk.toFixed(2)),
      mode: 'replay',
      step_index: stepIndex >= 0 ? stepIndex : null,
      playback_speed_ms: playbackSpeedMs,
    }).catch(() => {});
  }, [isPlaying, selectedTime, predictionsData, activeAlerts.length, demoTimes, playbackSpeedMs, apiStatus]);

  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);
  const handleReset = () => {
    setIsPlaying(false);
    if (demoTimes.length > 0) {
      setSelectedTime(demoTimes[0]);
    }
  };

  const predictions = predictionsData?.predictions || [];
  const currentStepIndex = demoTimes.indexOf(selectedTime);

  return (
    <div className="space-y-6">
      <section className="sentry-starfield border border-sn-hairline-violet rounded-sn-xxl p-6 sn-md:p-8 space-y-3 text-sn-on-primary">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="sn-eyebrow text-sn-dark-muted">
            SIMULATED LIVE TELEMETRY & HISTORICAL REPLAY
          </div>
          <span className="pill-neutral-dark-sn pill-nav-sn border border-sn-hairline-violet sn-micro-cap">
            SIMULATED REPLAY ENVIRONMENT
          </span>
        </div>

        <h2 className="sn-display-large text-sn-on-primary">
          Historical <span className="chip-lime-keyword">Replay</span>
        </h2>

        <p className="sn-body-lg text-sn-dark-muted max-w-3xl">
          Chronological replay of historical telemetry snapshots across 100 machines (configured target rate: <strong className="text-sn-on-primary">one historical hour per real second</strong>). This is a simulated dataset replay, not a live physical IoT stream.
        </p>
      </section>

      <div className="card-feature-dark-sn space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sn-hairline-violet">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-sn-accent-violet" />
            <h3 className="sn-heading-lg text-sn-on-primary">WebSocket Replay Endpoint Status</h3>
          </div>
          <span
            className={
              wsStatus === 'connected'
                ? 'pill-soft-lavender-sn pill-nav-sn sn-micro-cap'
                : 'pill-neutral-dark-sn pill-nav-sn border border-sn-hairline-violet sn-micro-cap'
            }
          >
            {wsStatus === 'connected' ? 'STREAM CONNECTED' : 'WEBSOCKET STANDBY'}
          </span>
        </div>

        <p className="sn-body-lg text-sn-dark-muted">
          Replay stream steps sequentially through verified historical timestamps with automatic REST fallback when WebSocket streaming is inactive.
        </p>

        <pre className="code-block-sn">
{`ws_endpoint   = "${wsUrl || '/ws/telemetry (disabled)'}"   # status: ${wsStatus}
rest_fallback = "${restEndpoint}"  # status: ${apiStatus}
replay_mode   = "${wsStatus === 'connected' ? 'live_ws_frames' : 'verified_snapshot_stepping'}"`}
        </pre>
      </div>

      <div className="card-pricing-sn space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sn-hairline-cloud">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-sn-accent-violet" />
            <h3 className="sn-heading-sm text-sn-ink-deep">Replay Controls</h3>
          </div>
          <div className="text-xs font-mono text-sn-accent-violet-mid">
            Step {currentStepIndex + 1} of {demoTimes.length} • Interval:{' '}
            <span className="text-sn-ink-deep font-bold">{playbackSpeedMs / 1000}s / step</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {!isPlaying ? (
              <button onClick={handlePlay} className="btn-sn-primary">
                <Play className="w-4 h-4 fill-current" />
                <span>Play Simulation</span>
              </button>
            ) : (
              <button onClick={handlePause} className="btn-sn-primary">
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause Replay</span>
              </button>
            )}

            <button
              onClick={handleReset}
              className="btn-sn-secondary-light"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <div className="px-4 py-2.5 rounded-sn-md bg-sn-canvas-light border border-sn-hairline-cloud font-mono text-xs flex items-center gap-2">
            <span className="text-sn-accent-violet-mid">Dataset Time:</span>
            <span className="text-sn-ink-deep font-bold">{formatTimestamp(selectedTime)}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-sn-accent-violet-mid">Speed:</span>
            <select
              value={playbackSpeedMs}
              onChange={(e) => setPlaybackSpeedMs(Number(e.target.value))}
              className="select-sn-violet py-2 px-3 text-xs font-mono"
            >
              <option value={1000}>1.0 sec (1h / 1s)</option>
              <option value={2000}>2.0 sec (Default)</option>
              <option value={3000}>3.0 sec (Detailed)</option>
            </select>
          </div>
        </div>

        <div className="w-full bg-sn-canvas-light rounded-full h-2.5 overflow-hidden border border-sn-hairline-cloud">
          <div
            className="bg-sn-accent-violet h-full transition-all duration-300"
            style={{
              width: `${((currentStepIndex + 1) / (demoTimes.length || 1)) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="sn-heading-sm text-sn-ink-deep">Fleet State at Current Replay Step</h3>
          <span className={activeAlerts.length > 0 ? 'pill-alert-pink-sn pill-nav-sn sn-micro-cap' : 'pill-soft-lavender-sn pill-nav-sn sn-micro-cap'}>
            {activeAlerts.length} Critical Alerts
          </span>
        </div>

        <div className="grid grid-cols-1 sn-sm:grid-cols-2 sn-laptop:grid-cols-3 sn-desktop:grid-cols-4 gap-3">
          {predictions.slice(0, 16).map((m) => {
            const isHigh = m.risk_level === 'High' || m.alert;
            const highestComp = getHighestRiskComponent(m);
            const badges = getRiskBadgeClasses(m.risk_level, m.alert);

            return (
              <div
                key={m.machineID}
                onClick={() => navigate(`/machines/${m.machineID}`)}
                className={`p-4 rounded-sn-xl border transition cursor-pointer font-mono text-xs flex flex-col justify-between shadow-sn-2 ${
                  isHigh
                    ? 'bg-sn-accent-violet-soft border-sn-accent-violet'
                    : 'bg-sn-card-light border-sn-hairline-cloud hover:border-sn-accent-violet'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sn-ink-deep">Machine #{m.machineID}</span>
                  <span className={`${badges.pillClass} sn-micro-cap`}>{m.risk_level}</span>
                </div>

                <div className="flex items-baseline justify-between my-1">
                  <span className="text-[11px] text-sn-accent-violet-mid">24h Risk:</span>
                  <span className={`font-bold text-base ${badges.textClass}`}>
                    {formatRiskPercent(m.risk_percent)}
                  </span>
                </div>

                <div className="text-[11px] text-sn-accent-violet-mid mt-2 pt-2 border-t border-sn-hairline-cloud flex items-center justify-between font-sans">
                  <span>Peak: {highestComp.label}</span>
                  <span className="link-on-light-sn text-xs font-semibold">Inspect →</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card-pricing-sn p-3 text-center text-xs text-sn-accent-violet-mid font-mono">
          Showing 16 sample machines from the 100-machine fleet. Open Machine Registry for full fleet filtering.
        </div>
      </div>
    </div>
  );
}
