import React, { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Gauge, Play, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import {
  AIModelCatalogItem,
  ModelBenchmarkEntry,
  ResourceMetrics,
  TaskAssignmentDefinition,
} from '../../types';

interface Props {
  metrics: ResourceMetrics;
}

export const AiBenchmarksAndRoutingCard: React.FC<Props> = ({ metrics }) => {
  const [models, setModels] = useState<AIModelCatalogItem[]>([]);
  const [benchmarks, setBenchmarks] = useState<Record<string, ModelBenchmarkEntry>>({});
  const [taskDefs, setTaskDefs] = useState<TaskAssignmentDefinition[]>([]);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [autoSnapshot, setAutoSnapshot] = useState<{
    assignments: Record<string, string>;
    reasons: Record<string, string>;
    hardware_tier_label?: string;
  }>({ assignments: {}, reasons: {} });
  const [runningModel, setRunningModel] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ text: string; isError: boolean } | null>(null);

  const loadData = async () => {
    try {
      const [bData, tData] = await Promise.all([api.ai.getBenchmarks(), api.ai.getTaskAssignments()]);
      setBenchmarks(bData.benchmarks || {});
      const list = (tData.models && tData.models.length > 0 ? tData.models : bData.models) || [];
      setModels(list);
      setTaskDefs(tData.task_definitions || bData.task_definitions || []);
      const savedMode = tData.saved?.mode || 'auto';
      setMode(savedMode);
      setAutoSnapshot(tData.recommended_auto || { assignments: {}, reasons: {} });
      if (savedMode === 'manual' && Object.keys(tData.saved?.assignments || {}).length > 0) {
        setAssignments(tData.saved.assignments);
        setReasons(tData.saved.reasons || {});
      } else {
        setAssignments(tData.recommended_auto?.assignments || tData.saved?.assignments || {});
        setReasons(tData.recommended_auto?.reasons || tData.saved?.reasons || {});
      }
    } catch (_) {}
  };

  useEffect(() => {
    void loadData();
  }, []);

  const installedChatModels = models.filter((m) => m.is_installed && m.is_chat_allowed);

  const handleRunBenchmarks = async (singleModel?: string) => {
    setStatusNotice(null);
    if (singleModel) setRunningModel(singleModel);
    else setRunningAll(true);
    try {
      const res = await api.ai.runBenchmarks(singleModel ? [singleModel] : undefined);
      setBenchmarks(res.saved_benchmarks || {});
      if (res.auto_assignments) {
        setAutoSnapshot(res.auto_assignments);
        if (mode === 'auto') {
          setAssignments(res.auto_assignments.assignments || {});
          setReasons(res.auto_assignments.reasons || {});
        }
      }
      const okCount = (res.results || []).filter((r: ModelBenchmarkEntry) => r.status === 'ok').length;
      setStatusNotice({
        text: singleModel
          ? `Benchmark finished for ${singleModel}.`
          : `Benchmarked ${okCount} installed model${okCount === 1 ? '' : 's'} on your PC.`,
        isError: false,
      });
    } catch (err: any) {
      setStatusNotice({ text: err?.message || 'Could not complete benchmark.', isError: true });
    } finally {
      setRunningModel(null);
      setRunningAll(false);
    }
  };

  const handleSaveModeOrAssignments = async (targetMode: 'auto' | 'manual') => {
    setSavingAssign(true);
    setStatusNotice(null);
    try {
      const res = await api.ai.saveTaskAssignments(targetMode, targetMode === 'manual' ? assignments : undefined);
      setMode(targetMode);
      setAutoSnapshot(res.recommended_auto || autoSnapshot);
      setAssignments(res.saved?.assignments || res.recommended_auto?.assignments || assignments);
      setReasons(res.saved?.reasons || res.recommended_auto?.reasons || {});
      setStatusNotice({
        text: targetMode === 'auto'
          ? 'Auto mode applied: models ranked by task specialty, PC tier & benchmark speed.'
          : 'Custom task-to-model assignments saved.',
        isError: false,
      });
    } catch (err: any) {
      setStatusNotice({ text: err?.message || 'Could not save task assignments.', isError: true });
    } finally {
      setSavingAssign(false);
    }
  };

  const tierLabel = metrics.hardware_tier_label || autoSnapshot.hardware_tier_label || 'Adaptive Hardware';

  return (
    <div className="space-y-4">
      {/* PC AI Speed Benchmarks */}
      <div className="glint-card rounded-2xl bg-white/80 border border-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Gauge className="w-4 h-4 text-icy-deep" />
              <span>Local AI Speed Benchmarks (On-Demand)</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Test how fast each downloaded model runs on your hardware ({tierLabel}). Runs only when you click.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRunBenchmarks()}
            disabled={runningAll || runningModel !== null || installedChatModels.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-obsidian hover:bg-obsidian/90 text-xs font-semibold text-white disabled:opacity-40 transition-colors"
          >
            {runningAll ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{runningAll ? 'Benchmarking PC...' : 'Run All Benchmarks on My PC'}</span>
          </button>
        </div>

        {statusNotice && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${
              statusNotice.isError
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{statusNotice.text}</span>
          </div>
        )}

        {installedChatModels.length === 0 ? (
          <div className="p-4 rounded-xl bg-white/75 border border-black/[0.08] text-xs text-ink-muted">
            No downloaded chat models detected yet. Start local backend or place `.gguf` files in `backend/models/` / install via Ollama.
          </div>
        ) : (
          <div className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.08] bg-white/75 overflow-hidden">
            {installedChatModels.map((m) => {
              const bm = benchmarks[m.name];
              const isBusy = runningAll || runningModel === m.name;
              return (
                <div key={m.name} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">{m.display_name}</span>
                      {m.size_gb != null && (
                        <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-full bg-black/[0.05] text-ink-muted">
                          {m.size_gb} GB
                        </span>
                      )}
                      {(m.capabilities || []).map((cap) => (
                        <span
                          key={cap}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100/80 border border-sky-200 text-sky-900"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-subtle font-mono truncate">{m.name}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {bm ? (
                      bm.status === 'ok' ? (
                        <div className="text-right">
                          <div className="flex items-center gap-1.5 justify-end">
                            <span className="font-mono font-semibold text-emerald-700">
                              {bm.tokens_per_second} tok/s
                            </span>
                            {bm.is_mock && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Mock
                              </span>
                            )}
                          </div>
                          <span className="text-[10.5px] text-ink-subtle font-mono">
                            {bm.elapsed_ms} ms · {bm.eval_count} tok
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-amber-700 max-w-[180px] truncate" title={bm.error}>
                          {bm.error || bm.status}
                        </span>
                      )
                    ) : (
                      <span className="text-[11px] text-ink-subtle">Not tested yet</span>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleRunBenchmarks(m.name)}
                      disabled={isBusy || runningModel !== null || runningAll}
                      className="px-3 py-1.5 rounded-full bg-white hover:bg-black/[0.04] border border-black/10 text-[11px] font-medium text-ink disabled:opacity-40"
                    >
                      {runningModel === m.name ? 'Testing...' : 'Benchmark'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Task-to-Model Assignment (Auto Criteria vs Manual) */}
      <div className="glint-card rounded-2xl bg-white/80 border border-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-icy-deep" />
              <span>AI Task Assignment</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Assign specific models for Coding, Reasoning, Quick Prompts, and General Chat — or let NEXUS choose strictly by specialty criteria &amp; benchmark speed.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-black/[0.05] p-1 rounded-full text-xs">
            <button
              type="button"
              onClick={() => void handleSaveModeOrAssignments('auto')}
              disabled={savingAssign}
              className={`px-3 py-1 rounded-full font-medium transition-colors ${
                mode === 'auto'
                  ? 'bg-obsidian text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Auto (By Results)
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              disabled={savingAssign}
              className={`px-3 py-1 rounded-full font-medium transition-colors ${
                mode === 'manual'
                  ? 'bg-obsidian text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Manual
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {taskDefs.map((tdef) => {
            const currentVal =
              mode === 'auto'
                ? autoSnapshot.assignments[tdef.task] || assignments[tdef.task] || ''
                : assignments[tdef.task] || autoSnapshot.assignments[tdef.task] || '';
            const rowReason =
              mode === 'auto'
                ? autoSnapshot.reasons[tdef.task] || reasons[tdef.task]
                : reasons[tdef.task];

            return (
              <div
                key={tdef.task}
                className="p-3.5 rounded-xl bg-white/75 border border-black/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-icy-deep shrink-0" />
                    <span>{tdef.label}</span>
                  </div>
                  <p className="text-[11px] text-ink-muted">{tdef.criteria}</p>
                  {rowReason && (
                    <p className="text-[10.5px] text-emerald-700 font-mono truncate" title={rowReason}>
                      {rowReason}
                    </p>
                  )}
                </div>

                <select
                  value={currentVal}
                  disabled={mode === 'auto' || savingAssign}
                  onChange={(e) => setAssignments((prev) => ({ ...prev, [tdef.task]: e.target.value }))}
                  className="bg-white border border-black/10 rounded-full px-3 py-1.5 text-xs text-ink disabled:opacity-70 min-w-[200px] focus:outline-none focus:border-obsidian"
                >
                  {installedChatModels.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.display_name} ({m.name})
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {mode === 'manual' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handleSaveModeOrAssignments('manual')}
              disabled={savingAssign}
              className="px-4 py-2 rounded-full bg-obsidian hover:bg-obsidian/90 text-white font-semibold text-xs transition-all disabled:opacity-40"
            >
              {savingAssign ? 'Saving...' : 'Save Task Assignments'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
