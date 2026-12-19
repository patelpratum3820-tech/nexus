import React, { useEffect, useRef } from 'react';

interface LiquidAcousticRibbonProps {
  active?: boolean;
  useLiveMic?: boolean;
  externalLevel?: number;
  size?: 'compact' | 'studio';
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Lightweight 2D Spatial Glass Acoustic Wave Ribbon.
 * Pauses requestAnimationFrame completely when inactive or window hidden.
 */
export const LiquidAcousticRibbon: React.FC<LiquidAcousticRibbonProps> = ({
  active = false,
  useLiveMic = false,
  externalLevel,
  size = 'compact',
  variant = 'dark',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const externalLevelRef = useRef(externalLevel);
  externalLevelRef.current = externalLevel;

  const dimensions = size === 'studio' ? { width: 420, height: 84 } : { width: 148, height: 34 };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = dimensions.width * dpr;
    canvas.height = dimensions.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let cancelled = false;
    let phase = 0;
    let speechClock = 0;
    let currentAmp = active ? 0.25 : 0.04;

    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;
    let micStream: MediaStream | null = null;
    let micReady = false;

    if (
      active &&
      useLiveMic &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia
    ) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          micStream = stream;
          const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioCtor) return;
          audioCtx = new AudioCtor();
          const source = audioCtx.createMediaStreamSource(stream);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          micReady = true;
        })
        .catch(() => {
          micReady = false;
        });
    }

    const getTargetAmplitude = (): number => {
      if (!active) return 0.04;
      if (typeof externalLevelRef.current === 'number') {
        return Math.max(0.05, Math.min(1, externalLevelRef.current));
      }
      if (micReady && analyser && dataArray) {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const centered = (dataArray[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        return Math.max(0.05, Math.min(1, Math.max(0, rms - 0.015) * 4.8));
      }
      speechClock += 0.045;
      const gate = Math.sin(speechClock * 0.65) > -0.2 ? 1 : 0.15;
      const syllable = 0.22 + 0.38 * Math.abs(Math.sin(speechClock * 1.9)) * Math.abs(Math.cos(speechClock * 0.85));
      return Math.max(0.06, syllable * gate);
    };

    const drawRibbon = () => {
      if (cancelled) return;
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      const w = dimensions.width;
      const h = dimensions.height;
      const midY = h / 2;

      const targetAmp = hidden ? 0.04 : getTargetAmplitude();
      currentAmp += (targetAmp - currentAmp) * (targetAmp > currentAmp ? 0.24 : 0.1);
      phase += active && !hidden ? 0.055 + currentAmp * 0.05 : 0.01;

      ctx.clearRect(0, 0, w, h);

      const strands =
        variant === 'light'
          ? [
              { freq: 2.1, speed: 1.0, ampScale: 1.0, alpha: active ? 0.92 : 0.42, width: size === 'studio' ? 2.2 : 1.5, color: '#0071A4' },
              { freq: 3.0, speed: -0.75, ampScale: 0.72, alpha: active ? 0.78 : 0.25, width: size === 'studio' ? 1.6 : 1.15, color: '#0EA5E9' },
            ]
          : [
              { freq: 2.1, speed: 1.0, ampScale: 1.0, alpha: active ? 0.92 : 0.45, width: size === 'studio' ? 2.0 : 1.5, color: '#7DD3FC' },
              { freq: 3.0, speed: -0.75, ampScale: 0.72, alpha: active ? 0.72 : 0.22, width: size === 'studio' ? 1.5 : 1.15, color: '#38BDF8' },
            ];

      strands.forEach((strand, idx) => {
        ctx.save();
        ctx.beginPath();
        const maxAmp = h * 0.36 * currentAmp * strand.ampScale;
        for (let x = 0; x <= w; x += 2) {
          const normX = x / w;
          const envelope = Math.pow(Math.sin(normX * Math.PI), 1.45);
          const wave1 = Math.sin(normX * Math.PI * 2 * strand.freq + phase * strand.speed + idx * 0.9);
          const wave2 = Math.cos(normX * Math.PI * 3.1 - phase * 0.75 + idx);
          const y = midY + (wave1 * 0.72 + wave2 * 0.28) * maxAmp * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(0, 113, 164, 0)');
        grad.addColorStop(0.5, strand.color);
        grad.addColorStop(1, 'rgba(0, 113, 164, 0)');
        ctx.strokeStyle = grad;
        ctx.globalAlpha = strand.alpha;
        ctx.lineWidth = strand.width;
        ctx.stroke();
        ctx.restore();
      });

      if (active && !hidden) {
        rafId = requestAnimationFrame(drawRibbon);
      }
    };

    drawRibbon();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      micStream?.getTracks().forEach((t) => t.stop());
      audioCtx?.close().catch(() => {});
    };
  }, [active, useLiveMic, size, variant, dimensions.width, dimensions.height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: dimensions.width, height: dimensions.height, maxWidth: '100%' }}
      className={`pointer-events-none select-none ${className}`}
    />
  );
};
