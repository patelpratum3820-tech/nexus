import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Cpu, Power, Settings, ShieldCheck, Sliders } from 'lucide-react';
import { api } from '../../services/api';
import { ResourceLimits, ResourceMetrics } from '../../types';
import { AiBenchmarksAndRoutingCard } from './AiBenchmarksAndRoutingCard';

interface SettingsViewProps {
  metrics: ResourceMetrics;
  onExitApp: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ metrics, onExitApp }) => {
  const [limits, setLimits] = useState<ResourceLimits>({
    max_cpu_percent: 80,
    min_ram_gb: 2.0,
    max_concurrent_tasks: 2,
    active_workers: [],
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    api.resources
      .getLimits()
      .then((res) => {
        setLimits({
          ...res,
          max_cpu_percent: Math.min(80, Math.max(40, res.max_cpu_percent)),
          min_ram_gb: Math.max(2.0, Math.min(8.0, res.min_ram_gb)),
        });
      })
      .catch(() => {});
  }, []);

  const handleSaveLimits = async () => {
    setSaveError(null);
    setSavedSuccess(false);
    try {
      const updated = await api.resources.updateLimits(limits);
      setLimits(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2600);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save limits — verify local backend is running.');
    }
  };

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4">
      <div className="glass-card rounded-[24px] p-6 space-y-6">
        <div
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="content-cascade flex items-center justify-between flex-wrap gap-3"
        >
          <div>
            <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
              <Settings className="w-5 h-5" />
              System &amp; Safety Settings
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Hardware boundaries, local AI runtime settings, and clean exit controls.
            </p>
          </div>
          <button
            onClick={onExitApp}
            className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Power className="w-3.5 h-3.5" />
            Exit NEXUS Fully
          </button>
        </div>

        {/* Hardware Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'CPU Utilization', value: `${metrics.cpu_percent}%` },
            { label: 'Available RAM', value: `${metrics.ram_available_gb} GB` },
            { label: 'Total RAM', value: `${metrics.ram_total_gb} GB` },
            { label: 'Active Workers', value: `${metrics.active_tasks_count}` },
          ].map((tile, idx) => (
            <div
              key={tile.label}
              style={{ '--stagger-i': idx + 1 } as React.CSSProperties}
              className="content-cascade glint-card rounded-2xl bg-white/80 border border-white p-3.5"
            >
              <span className="text-[11px] text-ink-muted block">{tile.label}</span>
              <span className="text-base font-mono font-semibold text-ink mt-0.5 block">
                {tile.value}
              </span>
            </div>
          ))}
        </div>

        {/* Safety Limits */}
        <div
          style={{ '--stagger-i': 5 } as React.CSSProperties}
          className="content-cascade glint-card rounded-2xl bg-white/80 border border-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Sliders className="w-4 h-4" />
              Configurable Safety Limits
            </h3>
            {savedSuccess && (
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <div className="flex justify-between text-xs">
                <span className="text-ink-muted">Max CPU Threshold (Hard Cap: 80%)</span>
                <span className="font-mono font-semibold text-ink">{limits.max_cpu_percent}%</span>
              </div>
              <input
                type="range"
                min={40}
                max={80}
                value={limits.max_cpu_percent}
                onChange={(e) =>
                  setLimits((prev) => ({ ...prev, max_cpu_percent: Number(e.target.value) }))
                }
                className="w-full accent-[#141518]"
              />
            </label>

            <label className="space-y-1.5 block">
              <div className="flex justify-between text-xs">
                <span className="text-ink-muted">Minimum Free RAM (Hard Floor: 2.0 GB)</span>
                <span className="font-mono font-semibold text-ink">{limits.min_ram_gb} GB</span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                step={0.5}
                value={limits.min_ram_gb}
                onChange={(e) =>
                  setLimits((prev) => ({ ...prev, min_ram_gb: Number(e.target.value) }))
                }
                className="w-full accent-[#141518]"
              />
            </label>
          </div>

          {saveError && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <button
            onClick={handleSaveLimits}
            className="px-4 py-2 rounded-full bg-obsidian text-white text-xs font-semibold"
          >
            Save Resource Boundaries
          </button>
        </div>

        {/* AI Speed Benchmarks & Task Routing */}
        <div style={{ '--stagger-i': 6 } as React.CSSProperties} className="content-cascade">
          <AiBenchmarksAndRoutingCard metrics={metrics} />
        </div>

        {/* Architectural Safety Verification */}
        <div
          style={{ '--stagger-i': 7 } as React.CSSProperties}
          className="content-cascade glint-card rounded-2xl bg-white/75 border border-white p-5 space-y-2.5"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Architectural Safety Verification
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink-muted">
            {[
              'Single Chat Model Residence Enforced',
              'Local-First SQLite + Ollama Inference',
              'Permissioned Screen & Input Control HUD',
              'Zero Orphaned Processes on Exit',
            ].map((rule) => (
              <div key={rule} className="flex items-center gap-2 bg-white/70 rounded-xl px-3 py-2 border border-white">
                <Cpu className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
