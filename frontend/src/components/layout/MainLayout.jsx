import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { SentryFooter } from '../sentry/SentryElements';
import { useTimestamp } from '../../context/TimestampContext';
import { API_BASE_URL } from '../../services/api';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function MainLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { apiStatus, predictionError, checkHealth, refreshPredictions } = useTimestamp();

  return (
    <div className="flex h-screen bg-sn-canvas-light text-sn-ink overflow-hidden font-sans">
      {/* Deep Violet Sentry Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Cloud White Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-sn-canvas-light">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />

        {apiStatus === 'offline' && (
          <div className="bg-sn-canvas-dark text-sn-on-primary border-b border-sn-hairline-violet px-4 sn-md:px-6 py-3 flex flex-col sn-sm:flex-row sn-sm:items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-sn-accent-pink shrink-0" />
              <span>
                <strong className="uppercase tracking-[0.2px]">Backend Disconnected:</strong>{' '}
                Cannot reach FastAPI server
                {API_BASE_URL ? ` at ${API_BASE_URL}` : ' (VITE_API_URL is not configured)'}. Verify
                the backend service is online and accessible.
              </span>
            </div>
            <button
              onClick={() => {
                checkHealth();
                refreshPredictions();
              }}
              className="btn-sn-inverted btn-sn-compact self-start sn-sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {predictionError && apiStatus !== 'offline' && (
          <div className="bg-sn-accent-violet-soft border-b border-sn-accent-violet px-4 sn-md:px-6 py-3 flex flex-col sn-sm:flex-row sn-sm:items-center justify-between gap-2 text-xs text-sn-ink-deep shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-sn-accent-violet-deep shrink-0" />
              <span>
                <strong className="uppercase tracking-[0.2px]">Scoring Notice:</strong> {predictionError}
              </span>
            </div>
            <button
              onClick={refreshPredictions}
              className="btn-sn-primary btn-sn-compact self-start sn-sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* 1152px centered container */}
        <main className="flex-1 overflow-y-auto bg-sn-canvas-light">
          <div className="max-w-[1152px] mx-auto px-4 sn-md:px-6 pt-6 space-y-6">
            {children}
          </div>
          <SentryFooter />
        </main>
      </div>
    </div>
  );
}
