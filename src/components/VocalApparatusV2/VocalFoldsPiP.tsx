import { useEffect, useRef } from 'react';
import { Maximize2 } from 'lucide-react';
import type { VocalApparatusState } from './types';

interface VocalFoldsPiPProps {
  state: VocalApparatusState;
  isAudioPlaying: boolean;
  onFocusTopView: () => void;
}

/**
 * Stroboscopic Picture-in-Picture widget ("Связки сверху — замедлено, как на стробоскопии").
 * Renders an animated top-down view of thyroid cartilage, arytenoids, ventricular folds,
 * and vibrating mucosal wave on the true vocal folds synced to tension, closure, thickness, and pressure.
 */
export function VocalFoldsPiP({
  state,
  isAudioPlaying,
  onFocusTopView,
}: VocalFoldsPiPProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const audioRef = useRef(isAudioPlaying);

  stateRef.current = state;
  audioRef.current = isAudioPlaying;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = 148;
    const cssH = 140;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    const start = performance.now();

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const t = (performance.now() - start) / 1000;
      const s = stateRef.current;

      ctx.clearRect(0, 0, cssW, cssH);

      const cx = cssW / 2;
      const topY = 18;
      const botY = 114;

      // Subglottic pressure & fold parameters
      const closure = s.foldClosure / 100; // 0..1
      const thickness = s.foldThickness / 100; // 0..1
      const pressure = (s.subglotticPressure - 2) / 22; // 0..1
      const pitchFactor = (s.foldTensionPitch - 98) / 425; // 0..1
      const falseCompress = s.falseFolds / 100;

      // Slowed-down stroboscopic mucosal wave frequency scales visually with tension
      const stroboFreq = 1.6 + pitchFactor * 3.8;
      const vibAmp =
        (0.06 + pressure * 0.18) * (audioRef.current ? 1.0 : 0.48) * (1.15 - closure * 0.45);
      const phase = t * Math.PI * 2 * stroboFreq;
      const waveOffset = Math.max(0, Math.sin(phase)) * vibAmp * 18;
      const mucosalRipple = Math.cos(phase) * (0.4 + thickness * 0.6);

      // Posterior gap (glottal chink) widens as closure drops
      const basePosteriorGap = (1 - closure) * 18 + 1.5;
      const activeGap = basePosteriorGap + waveOffset;

      // Stretch length vertically on higher tension/pitch
      const foldTop = topY + 12 - pitchFactor * 5;
      const foldBot = botY - 12 + pitchFactor * 4;

      // 1. Dark trachea lumen underneath vocal folds (tinted softly by airflow)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, (foldTop + foldBot) * 0.5, 22, 42, 0, 0, Math.PI * 2);
      const lumenGrad = ctx.createRadialGradient(cx, 66, 2, cx, 66, 38);
      lumenGrad.addColorStop(0, audioRef.current ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.95)');
      lumenGrad.addColorStop(1, 'rgba(6, 9, 17, 0.98)');
      ctx.fillStyle = lumenGrad;
      ctx.fill();
      ctx.restore();

      // 2. Outer Thyroid Cartilage horseshoe arch (anterior apex at top)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, topY - 6);
      ctx.bezierCurveTo(cx - 46, topY + 6, cx - 52, botY - 12, cx - 22, botY + 10);
      ctx.quadraticCurveTo(cx, botY + 20, cx + 22, botY + 10);
      ctx.bezierCurveTo(cx + 52, botY - 12, cx + 46, topY + 6, cx, topY - 6);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(244, 174, 184, 0.85)';
      ctx.stroke();
      ctx.restore();

      // 3. Ventricular / False vocal folds (outer pink cushions that move inward with falseFolds)
      const falseShift = falseCompress * 9;
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + side * 4, foldTop - 2);
        ctx.bezierCurveTo(
          cx + side * (36 - falseShift * 0.5),
          foldTop + 4,
          cx + side * (38 - falseShift * 0.7),
          foldBot - 16,
          cx + side * (22 - falseShift),
          foldBot - 6
        );
        ctx.bezierCurveTo(
          cx + side * (16 - falseShift),
          foldBot - 22,
          cx + side * (15 - falseShift),
          foldTop + 16,
          cx + side * 4,
          foldTop - 2
        );
        ctx.fillStyle = 'rgba(229, 146, 166, 0.72)';
        ctx.fill();
        ctx.restore();
      }

      // 4. True Vocal Folds (pearly ivory-pink vocal ligaments with mucosal wave edge)
      const foldWidth = 9 + thickness * 8;
      for (const side of [-1, 1] as const) {
        const innerPostX = cx + side * activeGap;
        const midX = cx + side * (activeGap * 0.42 + waveOffset * 0.35 + mucosalRipple * 1.4);
        const outerX = cx + side * (activeGap * 0.4 + foldWidth);

        const grad = ctx.createLinearGradient(cx, 0, cx + side * 26, 0);
        grad.addColorStop(0, '#fff7ed');
        grad.addColorStop(0.55, '#fde2d8');
        grad.addColorStop(1, '#eca3b4');

        ctx.save();
        ctx.beginPath();
        // Anterior commissure (joined at top)
        ctx.moveTo(cx + side * 1.2, foldTop + 4);
        // Free medial vibrating margin
        ctx.quadraticCurveTo(midX, (foldTop + foldBot) * 0.52, innerPostX, foldBot - 16);
        // Posterior attachment to vocal process of arytenoid
        ctx.lineTo(outerX + side * 3, foldBot - 10);
        // Lateral body
        ctx.quadraticCurveTo(
          outerX + side * 4,
          (foldTop + foldBot) * 0.48,
          cx + side * (foldWidth * 0.65),
          foldTop + 6
        );
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Highlight shimmer along mucosal wave crest
        ctx.strokeStyle =
          audioRef.current && waveOffset > 1
            ? 'rgba(253, 224, 71, 0.75)'
            : 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Posterior Cricoid plate + Paired Arytenoid cartilages (adduct inward as closure rises)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, botY + 3, 20, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.fill();

      for (const side of [-1, 1] as const) {
        const aryX = cx + side * (8 + (1 - closure) * 14);
        const aryY = botY - 6;

        // Vocal process extending anteriorly toward vocal fold
        ctx.beginPath();
        ctx.moveTo(aryX, aryY);
        ctx.lineTo(cx + side * (activeGap + 2), foldBot - 15);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(244, 174, 184, 0.92)';
        ctx.stroke();

        // Arytenoid pyramid dome
        ctx.beginPath();
        ctx.arc(aryX, aryY + 4, 10.5, 0, Math.PI * 2);
        const aryGrad = ctx.createRadialGradient(aryX - 2, aryY + 2, 1, aryX, aryY + 4, 11);
        aryGrad.addColorStop(0, '#fbcfe8');
        aryGrad.addColorStop(1, '#d4748c');
        ctx.fillStyle = aryGrad;
        ctx.fill();
      }
      ctx.restore();
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="group absolute bottom-3 left-3 z-20 w-[160px] overflow-hidden rounded-2xl border border-white/15 bg-[#121722]/92 p-1.5 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-tight text-white">
          Связки сверху
        </span>
        <button
          type="button"
          onClick={onFocusTopView}
          title="Показать вид сверху в 3D"
          className="rounded-md p-0.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Maximize2 className="h-3 w-3" />
        </button>
      </div>
      <div className="mt-0.5 flex justify-center">
        <canvas ref={canvasRef} className="h-[122px] w-[140px]" />
      </div>
      <div className="mt-0.5 text-center text-[9.5px] leading-tight text-zinc-400">
        замедлено, как на стробоскопии
      </div>
    </div>
  );
}
