import React, { useEffect, useState } from 'react';
import { FolderOpen, Globe, Plus, RefreshCw, ShieldCheck, Terminal, Trash2, Zap } from 'lucide-react';
import { api } from '../../services/api';
import { CustomAllowlistApp, Level2ActionLog } from '../../types';

interface ActionLogViewProps {
  embedded?: boolean;
}

export const ActionLogView: React.FC<ActionLogViewProps> = ({ embedded = false }) => {
  const [logs, setLogs] = useState<Level2ActionLog[]>([]);
  const [allowlist, setAllowlist] = useState<{
    apps: { id: string; display: string }[];
    custom_apps?: CustomAllowlistApp[];
    folders: string[];
    trusted_hosts?: { session: string[]; always: string[] };
  }>({
    apps: [],
    custom_apps: [],
    folders: [],
    trusted_hosts: { session: [], always: [] },
  });
  const [loading, setLoading] = useState(false);
  const [customNotice, setCustomNotice] = useState<string | null>(null);

  const refreshAll = async () => {
    setLoading(true);
    try {
      const [l, a] = await Promise.all([api.actions.logs(100), api.actions.allowlist()]);
      setLogs(l);
      setAllowlist(a);
    } catch {
      // Backend offline fallback: keep empty state without unhandled rejection
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomApp = async () => {
    setCustomNotice(null);
    if (!window.nexusAPI?.system?.pickExecutable) {
      setCustomNotice('Native .exe picker requires NEXUS desktop shell.');
      return;
    }
    const picked = await window.nexusAPI.system.pickExecutable();
    if (!picked) return;
    if (picked.error || !picked.executablePath) {
      setCustomNotice(picked.error || 'Could not select executable.');
      return;
    }
    try {
      const saved = await api.actions.addCustomApp(picked.displayName || 'Custom App', picked.executablePath);
      setCustomNotice(`Added "${saved.display_name}" to allowlist.`);
      await refreshAll();
    } catch (err: any) {
      setCustomNotice(err.message || 'Could not add custom application.');
    }
  };

  const handleDeleteCustomApp = async (id: string) => {
    try {
      await api.actions.removeCustomApp(id);
      await refreshAll();
    } catch (_) {}
  };

  const handleRevokeHost = async (host: string) => {
    try {
      await api.actions.revokeTrustedHost(host);
      await refreshAll();
    } catch (_) {}
  };

  useEffect(() => {
    void refreshAll();
  }, []);

  const body = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-ink">
            <Zap className="w-4 h-4 text-icy-deep" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Level 2 Action Log &amp; Allowlist (Live Backend)
            </h3>
          </div>
          <p className="text-[11px] text-ink-subtle mt-0.5">
            Allowlisted apps, folders, and audited actions synced from your local FastAPI security gate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-black/[0.04] border border-black/10 text-xs font-medium text-ink transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Allowlist Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="glint-card rounded-2xl bg-white/80 border border-white p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Terminal className="w-3.5 h-3.5 text-emerald-700" />
              <span>Allowed Apps (Built-in &amp; Custom)</span>
            </div>
            <button
              type="button"
              onClick={() => void handleAddCustomApp()}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100/80 hover:bg-emerald-200/80 border border-emerald-200 text-[10.5px] font-semibold text-emerald-800"
            >
              <Plus className="w-3 h-3" />
              <span>Add .exe</span>
            </button>
          </div>
          {customNotice && <p className="text-[11px] text-icy-deep font-medium">{customNotice}</p>}
          <div className="flex flex-wrap gap-1.5">
            {allowlist.apps.length === 0 && (allowlist.custom_apps || []).length === 0 && (
              <span className="text-[11px] text-ink-subtle">Connect local backend to load app allowlist.</span>
            )}
            {allowlist.apps.map((app) => (
              <span
                key={app.id}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-black/10 text-ink-muted"
              >
                {app.display}
              </span>
            ))}
            {(allowlist.custom_apps || []).map((capp) => (
              <span
                key={capp.id}
                className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-sky-100/80 border border-sky-200 text-sky-900"
                title={capp.executable_path}
              >
                <span>{capp.display_name}</span>
                <button
                  type="button"
                  onClick={() => void handleDeleteCustomApp(capp.id)}
                  className="text-sky-700 hover:text-red-600"
                  title="Remove custom app"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="glint-card rounded-2xl bg-white/80 border border-white p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <FolderOpen className="w-3.5 h-3.5 text-icy-deep" />
            <span>Allowed Folders &amp; Web Rule</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allowlist.folders.map((folder) => (
              <span
                key={folder}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-black/10 text-ink-muted"
              >
                {folder}
              </span>
            ))}
            <span className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-800 font-medium">
              <Globe className="w-3 h-3" /> HTTPS Approval Plans
            </span>
            {(allowlist.trusted_hosts?.session || []).map((host) => (
              <span
                key={`sess_${host}`}
                className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-sky-100/80 border border-sky-200 text-sky-900"
                title="Trusted for current session"
              >
                <span>{host} (session)</span>
                <button
                  type="button"
                  onClick={() => void handleRevokeHost(host)}
                  className="text-sky-700 hover:text-red-600"
                  title="Revoke trusted host"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
            {(allowlist.trusted_hosts?.always || []).map((host) => (
              <span
                key={`always_${host}`}
                className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full bg-indigo-100/80 border border-indigo-200 text-indigo-900"
                title="Always trusted HTTPS host"
              >
                <span>{host} (always)</span>
                <button
                  type="button"
                  onClick={() => void handleRevokeHost(host)}
                  className="text-indigo-700 hover:text-red-600"
                  title="Revoke trusted host"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bounded Action Audit Table */}
      <div className="glint-card rounded-2xl bg-white/80 border border-white overflow-hidden">
        <div className="px-4 py-2.5 border-b border-black/[0.06] flex items-center justify-between text-xs text-ink-muted">
          <span className="font-semibold text-ink">Recent Action Events ({logs.length})</span>
          <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5" /> Prompt-Injection Guarded
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="p-6 text-center text-xs text-ink-subtle">
            No Level 2 actions recorded yet. Try typing &ldquo;open chrome&rdquo; or &ldquo;open downloads folder&rdquo; in Chat.
          </div>
        ) : (
          <div className="divide-y divide-black/[0.06] max-h-80 overflow-y-auto">
            {logs.map((row) => (
              <div key={row.id} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                      row.action === 'rejected'
                        ? 'bg-red-100 text-red-700 border-red-200'
                        : 'bg-sky-100 text-sky-800 border-sky-200'
                    }`}
                  >
                    {row.action}
                  </span>
                  <span className="font-mono text-ink truncate">{row.target}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-[11px]">
                  <span
                    className={`font-medium ${
                      row.result === 'success'
                        ? 'text-emerald-700'
                        : row.action === 'rejected'
                        ? 'text-amber-700'
                        : 'text-red-600'
                    }`}
                  >
                    {row.result}
                  </span>
                  <span className="font-mono text-ink-subtle">{row.created_at}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) return body;

  return (
    <div className="h-full overflow-y-auto pr-1 select-none">
      <div className="glass-card rounded-[24px] p-6">{body}</div>
    </div>
  );
};
