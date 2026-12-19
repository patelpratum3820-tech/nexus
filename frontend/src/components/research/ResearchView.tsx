import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Globe,
  KeyRound,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { FreeApiKeySlotStatus, FreeToolDefinition, ResearchRequestItem } from '../../types';

const PRESET_SOURCES: { label: string; url: string; mode: 'legal_research' | 'tech_research' }[] = [
  { label: 'India Code (Statutes)', url: 'https://www.indiacode.nic.in', mode: 'legal_research' },
  { label: 'Legislative Dept India', url: 'https://legislative.gov.in', mode: 'legal_research' },
  { label: 'Python Official Docs', url: 'https://docs.python.org/3/', mode: 'tech_research' },
  { label: 'FastAPI Docs', url: 'https://fastapi.tiangolo.com/', mode: 'tech_research' },
];

export const ResearchView: React.FC = () => {
  const [items, setItems] = useState<ResearchRequestItem[]>([]);
  const [mode, setMode] = useState<'legal_research' | 'tech_research'>('legal_research');
  const [topic, setTopic] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Free APIs Connector state
  const [freeTools, setFreeTools] = useState<FreeToolDefinition[]>([]);
  const [keySlots, setKeySlots] = useState<FreeApiKeySlotStatus[]>([]);
  const [selectedToolId, setSelectedToolId] = useState<string>('wikipedia');
  const [toolQuery, setToolQuery] = useState('');
  const [toolOutput, setToolOutput] = useState<{ title: string; summary: string; source_url: string } | null>(null);
  const [toolBusy, setToolBusy] = useState(false);
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});

  const loadHistory = async () => {
    try {
      const [list, freeCat] = await Promise.all([api.research.list(), api.freeTools.catalog()]);
      setItems(list);
      setFreeTools(freeCat.tools || []);
      setKeySlots(freeCat.key_slots || []);
    } catch {
      // Backend offline fallback: keep empty safe list without throwing unhandled rejection
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const handleStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !targetUrl.trim()) return;
    setError(null);
    try {
      await api.research.stageRequest(topic.trim(), targetUrl.trim(), mode);
      setTopic('');
      setTargetUrl('');
      await loadHistory();
    } catch (err: any) {
      setError(err.message || 'Could not stage permission request.');
    }
  };

  const handleApprove = async (id: string) => {
    setError(null);
    setBusyId(id);
    try {
      await api.research.approve(id, true);
      await loadHistory();
    } catch (err: any) {
      setError(err.message || 'Research fetch failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeny = async (id: string) => {
    await api.research.deny(id);
    await loadHistory();
  };

  const handleDelete = async (id: string) => {
    await api.research.delete(id);
    await loadHistory();
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl((c) => (c === url ? null : c)), 1500);
    } catch (_) {}
  };

  const handleRunFreeTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolQuery.trim() || toolBusy) return;
    setError(null);
    setToolBusy(true);
    try {
      const res = await api.freeTools.query(selectedToolId, toolQuery.trim());
      setToolOutput(res);
    } catch (err: any) {
      setError(err.message || 'Free tool query failed.');
    } finally {
      setToolBusy(false);
    }
  };

  const handleSaveFreeKey = async (slot: string) => {
    setError(null);
    try {
      await api.freeTools.saveKey(slot, keyDrafts[slot] || '');
      setKeyDrafts((prev) => ({ ...prev, [slot]: '' }));
      await loadHistory();
    } catch (err: any) {
      setError(err.message || 'Could not save key.');
    }
  };

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4 select-none">
      <div className="glass-card rounded-[24px] p-6 space-y-5">
        {/* Header */}
        <div
          style={{ '--stagger-i': 0 } as React.CSSProperties}
          className="content-cascade pb-4 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 text-ink">
              <Scale className="w-5 h-5 text-icy-deep" />
              <h2 className="text-lg font-semibold">Permissioned Legal &amp; Technical Research</h2>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              Zero silent network calls. Every HTTPS source must be staged and explicitly approved before fetching.
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            SSRF &amp; Permission Gate Active
          </span>
        </div>

        {/* Multiple Free Online APIs Connector */}
        <div
          style={{ '--stagger-i': 1 } as React.CSSProperties}
          className="content-cascade glint-card rounded-2xl bg-white/80 border border-white p-5 space-y-3.5"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Sparkles className="w-4 h-4 text-icy-deep" />
              <span>Free Online APIs Hub (Zero-Key + Optional Free Keys)</span>
            </div>
            <p className="text-[11px] text-ink-muted mt-0.5">
              Instant lookups via Wikipedia, DuckDuckGo, Open-Meteo, GitHub &amp; Hacker News, plus optional YouTube / GNews / Gemini / Groq free keys.
            </p>
          </div>

          <form onSubmit={handleRunFreeTool} className="flex flex-wrap items-center gap-2">
            <select
              value={selectedToolId}
              onChange={(e) => setSelectedToolId(e.target.value)}
              className="h-9 px-3 rounded-full bg-white border border-black/10 text-xs text-ink focus:outline-none focus:border-obsidian"
            >
              {(freeTools.length > 0
                ? freeTools
                : [
                    { id: 'wikipedia', name: 'Wikipedia Summary' },
                    { id: 'duckduckgo', name: 'DuckDuckGo Instant' },
                    { id: 'open_meteo', name: 'Open-Meteo Weather' },
                    { id: 'github_repos', name: 'GitHub Repo Search' },
                    { id: 'hackernews', name: 'Hacker News Search' },
                  ]
              ).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={toolQuery}
                onChange={(e) => setToolQuery(e.target.value)}
                placeholder="Query Wikipedia, Weather city, GitHub repos, HN..."
                className="w-full h-9 pl-9 pr-3.5 rounded-full bg-white border border-black/10 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-obsidian"
              />
            </div>
            <button
              type="submit"
              disabled={!toolQuery.trim() || toolBusy}
              className="h-9 px-4 rounded-full bg-obsidian hover:bg-obsidian/90 disabled:opacity-40 text-xs font-semibold text-white transition-colors"
            >
              {toolBusy ? 'Running...' : 'Run Free Tool'}
            </button>
          </form>

          {toolOutput && (
            <div className="rounded-2xl bg-white/90 border border-black/[0.08] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-ink">{toolOutput.title}</strong>
                <span className="text-[10.5px] font-mono text-icy-deep truncate max-w-xs">
                  {toolOutput.source_url}
                </span>
              </div>
              <p className="text-ink-muted whitespace-pre-wrap leading-relaxed">{toolOutput.summary}</p>
            </div>
          )}

          {keySlots.length > 0 && (
            <details className="pt-2 border-t border-black/[0.06]">
              <summary className="cursor-pointer text-[11px] font-medium text-ink-muted hover:text-ink flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-icy-deep" />
                <span>Optional Free API Keys (YouTube Data v3, GNews, Gemini, Groq)</span>
              </summary>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-2.5">
                {keySlots.map((slot) => (
                  <div
                    key={slot.slot}
                    className="rounded-xl bg-white/85 border border-black/[0.08] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-ink">{slot.label}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                          slot.configured
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-black/[0.05] text-ink-subtle'
                        }`}
                      >
                        {slot.configured ? slot.masked || 'Saved' : 'Unset'}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-ink-muted">{slot.hint}</p>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        value={keyDrafts[slot.slot] || ''}
                        onChange={(e) => setKeyDrafts((prev) => ({ ...prev, [slot.slot]: e.target.value }))}
                        placeholder={slot.configured ? 'Enter new key or leave blank to clear' : 'Paste free API key...'}
                        className="flex-1 h-7 px-2.5 rounded-lg bg-white border border-black/10 text-[11px] text-ink focus:outline-none focus:border-obsidian"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveFreeKey(slot.slot)}
                        className="h-7 px-3 rounded-lg bg-obsidian text-white hover:bg-obsidian/90 text-[11px] font-medium"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        {/* Stage Form */}
        <form
          onSubmit={handleStage}
          style={{ '--stagger-i': 2 } as React.CSSProperties}
          className="content-cascade glint-card rounded-2xl bg-white/80 border border-white p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-black/[0.05] p-1 rounded-full">
              <button
                type="button"
                onClick={() => setMode('legal_research')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  mode === 'legal_research'
                    ? 'bg-obsidian text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Scale className="w-3.5 h-3.5" /> Legal Research
              </button>
              <button
                type="button"
                onClick={() => setMode('tech_research')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  mode === 'tech_research'
                    ? 'bg-obsidian text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Tech Docs Research
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {PRESET_SOURCES.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => {
                    setMode(p.mode);
                    setTargetUrl(p.url);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white hover:bg-obsidian hover:text-white border border-black/10 text-ink-muted transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Research question / topic..."
              className="h-9 px-3.5 rounded-xl bg-white border border-black/10 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-obsidian"
            />
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://official-source.gov.in/..."
              className="h-9 px-3.5 rounded-xl bg-white border border-black/10 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-obsidian"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] text-ink-muted">
              Staging only validates URL safety — nothing is fetched until you click Approve.
            </span>
            <button
              type="submit"
              disabled={!topic.trim() || !targetUrl.trim()}
              className="h-8 px-4 rounded-full bg-obsidian hover:bg-obsidian/90 disabled:opacity-35 text-white font-semibold text-xs transition-colors"
            >
              Stage Permission Request
            </button>
          </div>
        </form>

        {error && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={() => setError(null)} className="hover:text-red-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Research Audit Log */}
        <div
          style={{ '--stagger-i': 3 } as React.CSSProperties}
          className="content-cascade space-y-3"
        >
          {items.length === 0 ? (
            <div className="glint-card rounded-2xl bg-white/75 border border-white p-10 text-center space-y-2">
              <Scale className="w-7 h-7 mx-auto text-ink-subtle" />
              <p className="text-xs text-ink-muted">No research requests staged yet.</p>
            </div>
          ) : (
            items.map((item) => {
              const isPending = item.permission_status === 'pending';
              const isFetching = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className={`glint-card rounded-2xl bg-white/80 border p-4 space-y-3 ${
                    isPending ? 'border-amber-300' : 'border-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-ink">{item.topic}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/[0.05] text-ink-muted">
                          {item.target_domain}
                        </span>
                        <span
                          className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border ${
                            item.permission_status === 'completed'
                              ? 'text-emerald-800 bg-emerald-100/80 border-emerald-200'
                              : item.permission_status === 'pending'
                              ? 'text-amber-800 bg-amber-100/80 border-amber-200'
                              : item.permission_status === 'denied'
                              ? 'text-ink-muted bg-black/[0.05] border-black/10'
                              : 'text-red-700 bg-red-100/80 border-red-200'
                          }`}
                        >
                          {item.permission_status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                        <span className="truncate font-mono">{item.target_url}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyUrl(item.target_url)}
                          className="text-ink-subtle hover:text-ink shrink-0"
                          title="Copy citation URL"
                        >
                          {copiedUrl === item.target_url ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="p-1.5 text-ink-subtle hover:text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                      title="Delete audit record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isPending && (
                    <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11.5px] text-amber-900">
                        Permission required to make a read-only HTTPS GET request to{' '}
                        <span className="font-mono font-semibold">{item.target_domain}</span>.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDeny(item.id)}
                          disabled={isFetching}
                          className="px-3 py-1.5 rounded-full border border-black/10 bg-white text-xs text-ink-muted hover:text-ink"
                        >
                          Deny
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleApprove(item.id)}
                          disabled={isFetching}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isFetching ? 'Fetching & Summarizing...' : 'Approve & Fetch'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {item.summary && (
                    <div className="rounded-xl bg-white/90 border border-black/[0.08] p-3 text-xs text-ink leading-relaxed whitespace-pre-wrap">
                      {item.summary}
                    </div>
                  )}

                  <div className="text-[10.5px] text-ink-subtle flex items-center justify-between gap-2 pt-1.5 border-t border-black/[0.06]">
                    <span>{item.disclaimer}</span>
                    {item.approved_at && <span className="font-mono shrink-0">Fetched {item.approved_at}</span>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
