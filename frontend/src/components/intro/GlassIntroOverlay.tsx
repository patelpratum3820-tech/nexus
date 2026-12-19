import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { NexusLogo } from '../common/NexusLogo';

interface GlassIntroOverlayProps {
  onRevealStart?: () => void;
  onComplete: () => void;
}

/**
 * Lightweight Spatial Glass Startup Intro for NexusBlob.
 * Honors prefers-reduced-motion (skips immediately) and click-to-skip cleanly.
 */
export const GlassIntroOverlay: React.FC<GlassIntroOverlayProps> = ({
  onRevealStart,
  onComplete,
}) => {
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [phase, setPhase] = useState<'card' | 'expand' | 'done'>(
    reducedMotion ? 'done' : 'card'
  );
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (reducedMotion) {
      onRevealStartRef.current?.();
      onCompleteRef.current();
      return;
    }

    const tExpand = setTimeout(() => {
      setPhase('expand');
      onRevealStartRef.current?.();
    }, 900);

    const tDone = setTimeout(() => {
      setPhase('done');
      onCompleteRef.current();
    }, 1280);

    return () => {
      clearTimeout(tExpand);
      clearTimeout(tDone);
    };
  }, [reducedMotion]);

  if (phase === 'done') return null;

  return (
    <div
      onClick={() => {
        onRevealStartRef.current?.();
        setPhase('done');
        onCompleteRef.current();
      }}
      title="Click anywhere to skip"
      className={`fixed inset-0 z-50 flex items-center justify-center cursor-pointer transition-opacity duration-300 ease-out vision-backdrop ${
        phase === 'expand' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`rounded-[28px] w-[380px] max-w-[90vw] vision-pill px-7 py-6 flex flex-col items-center justify-center gap-3 text-center transition-transform duration-300 ease-out ${
          phase === 'expand' ? 'scale-110 opacity-0' : 'intro-card-bloom'
        }`}
      >
        <NexusLogo size={46} variant="crystal" />
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141518] text-white text-[11px] font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-sky-300" />
          <span>NexusBlob Workspace</span>
        </div>
        <div className="text-sm font-semibold text-spatial-ink tracking-tight">
          Local-First Personal AI Ready
        </div>
        <div className="text-[11px] text-spatial-muted font-mono">
          127.0.0.1 · Hardware-Admitted · Privacy First
        </div>
      </div>
    </div>
  );
};
