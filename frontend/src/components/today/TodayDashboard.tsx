import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Check,
  Clock,
  Cpu,
  Mail,
  MessageSquare,
  Mic,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  AIProviderStatus,
  ConversationSummary,
  EmailNotificationItem,
  NavigationTab,
  NoteItem,
  ResourceMetrics,
  SavedRoutineItem,
} from '../../types';
import { LiquidAcousticRibbon } from '../voice/LiquidAcousticRibbon';

interface TodayDashboardProps {
  metrics: ResourceMetrics;
  selectedModel: string;
  providerStatus: AIProviderStatus | null;
  conversations: ConversationSummary[];
  onSelectConversation: (conversationId: string) => void;
  onOpenChat: (initialPrompt?: string) => void;
  onOpenTab: (tab: NavigationTab) => void;
}

function getTimeGreeting(): { heading: string; title: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { heading: 'Good morning', title: 'Morning Workspace Overview' };
  if (hour < 17) return { heading: 'Good afternoon', title: 'Afternoon Workspace Overview' };
  return { heading: 'Good evening', title: 'Evening Workspace Overview' };
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  metrics,
  selectedModel,
  providerStatus,
  conversations,
  onSelectConversation,
  onOpenChat,
  onOpenTab,
}) => {
  const greeting = getTimeGreeting();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [routines, setRoutines] = useState<SavedRoutineItem[]>([]);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState<EmailNotificationItem[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(false);

  const loadRealDashboardData = async () => {
    setLoading(true);
    try {
      const [notesList, routineData, emailStatus] = await Promise.all([
        api.notes.list(undefined, false).catch(() => []),
        api.actions.routines().catch(() => ({ routines: [], suggestions: [] })),
        api.email.status().catch(() => null),
      ]);
      setNotes(notesList || []);
      setRoutines((routineData?.routines || []).filter((r: SavedRoutineItem) => r.status === 'approved'));
      if (emailStatus) {
        setEmailEnabled(Boolean(emailStatus.enabled));
        setEmailAlerts(emailStatus.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRealDashboardData();
  }, []);

  const handleToggleNote = async (item: NoteItem) => {
    try {
      await api.notes.update(item.id, { is_done: !item.is_done });
      setNotes((prev) => prev.filter((n) => n.id !== item.id));
    } catch {}
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean) return;
    try {
      const created = await api.notes.create({ kind: 'todo', title: clean });
      setNotes((prev) => [created, ...prev]);
      setNewTaskText('');
      setAddingTask(false);
    } catch {}
  };

  const handleBottomChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    setChatInput('');
    onOpenChat(text || undefined);
  };

  return (
    <div className="h-full flex flex-col justify-between gap-3.5 p-5 overflow-hidden">
      <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 pb-1">
        {/* Luminous Live Status Banner */}
        <div className="warm-briefing-card rounded-[22px] px-5 py-3.5 nx-reveal">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="space-y-0.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-spatial-teal">
                {greeting.title}
              </div>
              <h2 className="text-lg font-semibold text-spatial-ink">{greeting.heading}</h2>
              <p className="text-xs text-spatial-muted">
                Active engine:{' '}
                <span className="font-mono text-spatial-ink">
                  {providerStatus?.active_display_name || 'Local'} ({selectedModel})
                </span>{' '}
                · {notes.length} open tasks · {routines.length} approved routines
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill-light text-[11px] font-medium text-spatial-ink">
                <Cpu className="w-3 h-3 text-spatial-teal" />
                <span>
                  CPU {Math.round(metrics.cpu_percent)}% · {metrics.ram_available_gb.toFixed(1)} GB free
                </span>
              </span>
              <button
                type="button"
                onClick={() => void loadRealDashboardData()}
                title="Refresh real workspace data"
                className="p-2 rounded-full glass-pill-light text-spatial-muted hover:text-spatial-ink"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Column Bento Grid backed strictly by real local APIs */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
          {/* Column 1: Notes & Reminders (Real SQLite `notes_items`) */}
          <section className="md:col-span-4 glass-card rounded-[22px] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-spatial-ink inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-spatial-teal" />
                  <span>Tasks &amp; Reminders</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setAddingTask((v) => !v)}
                  className="p-1 rounded-full hover:bg-[var(--spatial-soft)] text-spatial-muted hover:text-spatial-ink"
                  title="Add local task"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {addingTask && (
                <form onSubmit={handleAddNote} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    placeholder="Add task or reminder..."
                    className="flex-1 min-w-0 rounded-full vision-field px-3 py-1.5 text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-full bg-spatial-ink text-spatial-inv text-xs font-medium"
                  >
                    Add
                  </button>
                </form>
              )}

              {notes.length === 0 ? (
                <div className="text-xs text-spatial-muted py-4 text-center">
                  No open tasks or reminders saved locally yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {notes.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void handleToggleNote(n)}
                      className="w-full text-left px-3 py-2 rounded-xl vision-field hover:bg-[var(--spatial-soft-hover)] flex items-center gap-2 text-xs"
                    >
                      <Check className="w-3.5 h-3.5 text-spatial-teal shrink-0" />
                      <span className="truncate text-spatial-ink font-medium">{n.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenTab('memory')}
              className="text-[11px] font-medium text-spatial-teal hover:underline text-left"
            >
              Manage Memory &amp; Context &rarr;
            </button>
          </section>

          {/* Column 2: Obsidian Featured Workspace & Voice Ribbon */}
          <section className="md:col-span-4 obsidian-card rounded-[22px] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-sky-300 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>NexusBlob Privacy Core</span>
              </div>
              <h3 className="text-sm font-semibold text-white">Local Voice &amp; Quick Assist</h3>
              <p className="text-xs text-white/70">
                All chats, captures, routines, and voice run strictly on this PC unless you approve an action.
              </p>
            </div>

            <div className="flex flex-col items-center py-2">
              <LiquidAcousticRibbon size="compact" variant="dark" active={false} />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenTab('voice')}
                className="flex-1 py-2 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5 text-sky-300" />
                <span>Open Voice Studio</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenChat()}
                className="py-2 px-3.5 rounded-full bg-white text-[#141518] hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
              </button>
            </div>
          </section>

          {/* Column 3: Real Approved Routines + Read-Only Email Alerts */}
          <section className="md:col-span-4 glass-card rounded-[22px] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-spatial-ink inline-flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-spatial-teal" />
                  <span>Approved Routines</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenTab('actions')}
                  className="text-[11px] font-medium text-spatial-teal hover:underline"
                >
                  Timeline
                </button>
              </div>

              {routines.length === 0 ? (
                <div className="text-xs text-spatial-muted">
                  No approved routines yet. Visit Actions to review timeline suggestions.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {routines.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="px-3 py-1.5 rounded-xl vision-field flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium text-spatial-ink">{r.name}</span>
                      <button
                        type="button"
                        onClick={() => void api.actions.runRoutine(r.id).catch(() => {})}
                        className="px-2 py-0.5 rounded-full bg-spatial-ink text-spatial-inv text-[11px] inline-flex items-center gap-1 shrink-0"
                      >
                        <Play className="w-2.5 h-2.5" />
                        <span>Run</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-[var(--spatial-border)] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-spatial-ink">
                    <Mail className="w-3.5 h-3.5 text-spatial-teal" />
                    <span>Email Notifier</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenTab('settings')}
                    className="text-[11px] text-spatial-teal hover:underline"
                  >
                    {emailEnabled ? 'Configured' : 'Set up'}
                  </button>
                </div>
                {!emailEnabled ? (
                  <p className="text-[11px] text-spatial-muted">
                    Email Notifier is OFF. Metadata-only checks require explicit setup in Settings.
                  </p>
                ) : emailAlerts.length === 0 ? (
                  <p className="text-[11px] text-spatial-muted">No new alerts synced yet.</p>
                ) : (
                  <div className="space-y-1">
                    {emailAlerts.slice(0, 2).map((a) => (
                      <div key={a.id} className="text-[11px] truncate text-spatial-ink">
                        <span className="font-semibold">{a.sender}:</span> {a.subject}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {conversations.length > 0 && (
              <div className="pt-2 border-t border-[var(--spatial-border)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-spatial-muted truncate">
                  Recent: {conversations[0].title}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectConversation(conversations[0].id)}
                  className="text-[11px] font-medium text-spatial-teal hover:underline shrink-0"
                >
                  Resume &rarr;
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Smoked Composer Launchpad */}
      <form
        onSubmit={handleBottomChatSubmit}
        className="max-w-3xl w-full mx-auto smoked-composer rounded-full px-4 py-2 flex items-center gap-2.5 shrink-0"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Ask NexusBlob anything or jump into full Chat..."
          className="flex-1 bg-transparent text-sm text-code-ink placeholder:text-code-muted focus:outline-none py-1"
        />
        <button
          type="submit"
          className="w-8 h-8 rounded-full bg-white text-[#141518] flex items-center justify-center hover:opacity-90 shrink-0"
          title="Open Chat with prompt"
        >
          <ArrowUp className="w-4 h-4 stroke-[2.4]" />
        </button>
      </form>
    </div>
  );
};
