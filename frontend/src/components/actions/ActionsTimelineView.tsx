import React, { useState } from 'react';
import { Activity, CheckCircle2, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import { ActionLogEntry, RoutineItem } from '../../types';
import { ActionLogView } from './ActionLogView';

interface ActionsTimelineViewProps {
  actions: ActionLogEntry[];
  onUndoAction: (id: string) => void;
  routines: RoutineItem[];
  onToggleRoutine: (id: string) => void;
  onRunRoutine: (id: string) => void;
}

export const ActionsTimelineView: React.FC<ActionsTimelineViewProps> = ({
  actions,
  onUndoAction,
  routines,
  onToggleRoutine,
  onRunRoutine,
}) => {
  const [ranBanner, setRanBanner] = useState<string | null>(null);

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4">
      <div className="glass-card rounded-[24px] p-6 space-y-6">
        <div
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="content-cascade flex items-center justify-between"
        >
          <div>
            <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Activity Timeline &amp; One-Click Routines
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Transparent audit trail of everything NEXUS executed, with instant Undo and routine controls.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 text-[11px] font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Permission Gate Active
          </span>
        </div>

        {ranBanner && (
          <div className="rounded-2xl bg-obsidian text-white px-4 py-2.5 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{ranBanner}</span>
          </div>
        )}

        {/* One-Click Routines */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            One-Click Routines
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {routines.map((rtn, idx) => (
              <div
                key={rtn.id}
                style={{ '--stagger-i': idx + 1 } as React.CSSProperties}
                className="content-cascade glint-card rounded-2xl bg-white/80 border border-white p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{rtn.title}</span>
                    <span className="text-[10px] font-mono text-ink-subtle">{rtn.trigger}</span>
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">{rtn.stepsSummary}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      onRunRoutine(rtn.id);
                      setRanBanner(`Executed routine: ${rtn.title}`);
                      setTimeout(() => setRanBanner(null), 3000);
                    }}
                    className="px-3 py-1.5 rounded-full bg-obsidian text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Run
                  </button>
                  <button
                    onClick={() => onToggleRoutine(rtn.id)}
                    className="px-3 py-1.5 rounded-full bg-black/5 hover:bg-black/10 text-ink text-[11px] font-medium"
                  >
                    {rtn.approved ? 'Approved' : 'Approve Routine'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unified Activity Timeline */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Unified Activity Timeline
          </h3>
          <div className="space-y-2">
            {actions.map((entry, idx) => (
              <div
                key={entry.id}
                style={{ '--stagger-i': idx + 3 } as React.CSSProperties}
                className="content-cascade glint-card rounded-2xl bg-white/80 border border-white px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-[11px] font-mono text-ink-subtle shrink-0">{entry.time}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink truncate">
                      {entry.action} — <span className="font-normal text-ink-muted">{entry.target}</span>
                    </div>
                    <div className="text-[11px] text-ink-subtle truncate">{entry.result}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                      entry.status === 'undoable'
                        ? 'bg-sky-100 text-sky-800'
                        : entry.status === 'undone'
                        ? 'bg-black/5 text-ink-subtle'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {entry.status === 'undoable'
                      ? 'Undoable'
                      : entry.status === 'undone'
                      ? 'Undone'
                      : "Can't undo"}
                  </span>
                  {entry.status === 'undoable' && (
                    <button
                      onClick={() => onUndoAction(entry.id)}
                      className="px-2.5 py-1 rounded-full bg-white border border-black/10 hover:bg-obsidian hover:text-white text-[11px] font-medium flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Undo
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Backend Level 2 Action Log & Allowlist */}
        <div className="pt-2 border-t border-black/[0.06]">
          <ActionLogView embedded />
        </div>
      </div>
    </div>
  );
};
