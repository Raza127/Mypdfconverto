import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Layers, Lock, Minimize2, PenTool, Sparkles } from 'lucide-react';
import { ToolId } from '../types/pdf';

interface HeroPdfAnimationProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
}

type SceneId = 'merge' | 'compress' | 'sign' | 'protect' | 'pdf-to-images';

interface SceneSpec {
  id: SceneId;
  label: string;
  tagline: string;
}

const SCENES: SceneSpec[] = [
  { id: 'merge', label: 'Merge', tagline: 'Multiple PDFs → 1 Bound Master PDF' },
  { id: 'compress', label: 'Compress', tagline: '4.8 MB Raw → 620 KB (-87%)' },
  { id: 'sign', label: 'Sign', tagline: 'Live Vector Signature Stamp' },
  { id: 'protect', label: 'Encrypt', tagline: 'AES-256 Password & Permissions' },
  { id: 'pdf-to-images', label: 'Convert', tagline: 'PDF ⇄ PNG · JPG · TXT · ZIP' },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

interface SheetDrawOpts {
  badge: string;
  badgeColor: string;
  angle?: number;
  scale?: number;
  alpha?: number;
  titleBarColor?: string;
  variant?: 'doc' | 'chart' | 'image' | 'cipher' | 'contract';
  cipherAmount?: number;
  dogEar?: boolean;
  borderGlow?: string;
}

function drawCrispPdfSheet(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  opts: SheetDrawOpts
) {
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.translate(cx, cy);
  if (opts.angle) ctx.rotate(opts.angle);
  const sc = opts.scale ?? 1;
  ctx.scale(sc, sc);

  const x = -w / 2;
  const y = -h / 2;
  const fold = opts.dogEar !== false ? Math.min(16, w * 0.16) : 0;

  // Ambient shadow
  ctx.shadowColor = opts.borderGlow ?? 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = opts.borderGlow ? 24 : 18;
  ctx.shadowOffsetY = 8;

  // Main paper silhouette with folded top-right dog ear
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + w - fold, y);
  if (fold > 0) {
    ctx.lineTo(x + w, y + fold);
  } else {
    ctx.lineTo(x + w, y + 8);
  }
  ctx.lineTo(x + w, y + h - 8);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 8, y + h);
  ctx.lineTo(x + 8, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 8);
  ctx.lineTo(x, y + 8);
  ctx.quadraticCurveTo(x, y, x + 8, y);
  ctx.closePath();

  const paperGrad = ctx.createLinearGradient(x, y, x, y + h);
  paperGrad.addColorStop(0, '#FFFFFF');
  paperGrad.addColorStop(1, '#F1F5F9');
  ctx.fillStyle = paperGrad;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = opts.borderGlow ?? '#CBD5E1';
  ctx.stroke();

  // Dog-ear fold triangle
  if (fold > 0) {
    ctx.beginPath();
    ctx.moveTo(x + w - fold, y);
    ctx.lineTo(x + w - fold, y + fold);
    ctx.lineTo(x + w, y + fold);
    ctx.closePath();
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
  }

  // Left accent strip or top badge
  const padX = 11;
  const topY = y + 12;

  drawRoundedRect(ctx, x + padX, topY, Math.min(44, w * 0.42), 16, 4);
  ctx.fillStyle = opts.badgeColor;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 8.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.badge, x + padX + Math.min(44, w * 0.42) / 2, topY + 8.5);

  // Content layout lines inside the document
  const contentTop = topY + 26;
  const innerW = w - padX * 2;
  const variant = opts.variant ?? 'doc';

  if (variant === 'chart') {
    ctx.fillStyle = '#0F172A';
    drawRoundedRect(ctx, x + padX, contentTop, innerW * 0.65, 5, 2);
    ctx.fill();

    // Mini bar chart
    const bars = [0.55, 0.85, 0.68, 0.95, 0.72];
    const barW = (innerW - 16) / bars.length;
    const chartBottom = y + h - 22;
    bars.forEach((b, idx) => {
      const bh = b * (h * 0.28);
      drawRoundedRect(
        ctx,
        x + padX + idx * (barW + 4),
        chartBottom - bh,
        barW,
        bh,
        2
      );
      ctx.fillStyle = idx === 3 ? '#C81E3A' : '#CBD5E1';
      ctx.fill();
    });
  } else if (variant === 'image') {
    // Photo frame preview inside document
    drawRoundedRect(ctx, x + padX, contentTop, innerW, h * 0.42, 4);
    const imgGrad = ctx.createLinearGradient(x + padX, contentTop, x + padX + innerW, contentTop + h * 0.42);
    imgGrad.addColorStop(0, '#0F172A');
    imgGrad.addColorStop(1, '#334155');
    ctx.fillStyle = imgGrad;
    ctx.fill();

    // Mountain / sun graphic inside mini photo
    ctx.fillStyle = '#C81E3A';
    ctx.beginPath();
    ctx.arc(x + padX + innerW * 0.76, contentTop + 13, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(x + padX + 4, contentTop + h * 0.42);
    ctx.lineTo(x + padX + innerW * 0.38, contentTop + 14);
    ctx.lineTo(x + padX + innerW * 0.68, contentTop + h * 0.42);
    ctx.closePath();
    ctx.fill();

    for (let row = 0; row < 2; row++) {
      drawRoundedRect(ctx, x + padX, contentTop + h * 0.49 + row * 9, innerW * (row === 0 ? 0.9 : 0.6), 4.5, 2);
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
    }
  } else if (variant === 'cipher') {
    const cipherAmt = opts.cipherAmount ?? 1;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const ry = contentTop + r * 12;
      const threshold = r / rows;
      if (cipherAmt > threshold) {
        // Encrypted blocks
        ctx.fillStyle = '#0F172A';
        for (let b = 0; b < 4; b++) {
          drawRoundedRect(ctx, x + padX + b * ((innerW - 9) / 4 + 3), ry, (innerW - 12) / 4, 5, 2);
          ctx.fill();
        }
      } else {
        drawRoundedRect(ctx, x + padX, ry, innerW * (r % 2 === 0 ? 0.92 : 0.7), 5, 2);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
      }
    }
  } else {
    // Classic clean document lines
    drawRoundedRect(ctx, x + padX, contentTop, innerW * 0.72, 6, 2);
    ctx.fillStyle = opts.titleBarColor ?? '#0F172A';
    ctx.fill();

    const lineWidths = [0.95, 0.88, 0.92, 0.64, 0.85, 0.52];
    const maxLines = Math.min(lineWidths.length, Math.floor((h - 62) / 10));
    for (let i = 0; i < maxLines; i++) {
      drawRoundedRect(
        ctx,
        x + padX,
        contentTop + 13 + i * 9.5,
        innerW * lineWidths[i],
        4,
        2
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawSignatureStrokeAndPen(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  width: number,
  progress: number
) {
  // Parametric smooth calligraphic curve points
  const pts: { x: number; y: number }[] = [];
  const totalSamples = 80;
  for (let i = 0; i <= totalSamples; i++) {
    const u = i / totalSamples;
    const px = startX + u * width;
    const wave1 = Math.sin(u * Math.PI * 5.2) * (12 * (1 - u * 0.35));
    const wave2 = Math.cos(u * Math.PI * 11.5) * 4.5;
    const rise = -u * 6;
    const py = startY + wave1 + wave2 + rise;
    pts.push({ x: px, y: py });
  }

  const drawCount = Math.max(1, Math.floor(progress * pts.length));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < drawCount; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  // Draw sleek stylus pen tracking the active tip while writing
  if (progress > 0.02 && progress < 0.98) {
    const tip = pts[Math.min(drawCount - 1, pts.length - 1)];
    ctx.save();
    ctx.translate(tip.x, tip.y);

    // Subtle ink spark at nib
    ctx.fillStyle = 'rgba(200, 30, 58, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-0.55);
    // Nib triangle
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5, -14);
    ctx.lineTo(5, -14);
    ctx.closePath();
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();

    // Pen barrel
    drawRoundedRect(ctx, -5, -52, 10, 38, 3);
    ctx.fillStyle = '#C81E3A';
    ctx.fill();

    drawRoundedRect(ctx, -5, -58, 10, 8, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export const HeroPdfAnimation: React.FC<HeroPdfAnimationProps> = ({
  activeTool,
  onSelectTool,
}) => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const rippleRef = useRef<{ x: number; y: number; start: number } | null>(null);
  const sceneStartRef = useRef<number>(performance.now());
  const sceneIdxRef = useRef<number>(sceneIdx);
  const pausedRef = useRef<boolean>(paused);

  sceneIdxRef.current = sceneIdx;
  pausedRef.current = paused;

  useEffect(() => {
    const matched = SCENES.findIndex((s) => s.id === activeTool);
    if (matched >= 0) {
      setSceneIdx(matched);
      sceneStartRef.current = performance.now();
    }
  }, [activeTool]);

  // Auto-advance every 4.2 seconds
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => {
        const next = (prev + 1) % SCENES.length;
        sceneStartRef.current = performance.now();
        return next;
      });
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, sceneIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks = Array.from({ length: 34 }, (_, i) => ({
      offset: i / 34,
      lane: (i % 5) - 2,
      speed: 0.22 + (i % 4) * 0.06,
      size: 1.5 + (i % 3) * 0.9,
      red: i % 2 === 0,
    }));

    const render = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) {
        if (!prefersReduced) rafId = window.requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      const cycleDuration = 4200;
      const elapsed = prefersReduced ? 2200 : now - sceneStartRef.current;
      const t = clamp01((elapsed % cycleDuration) / cycleDuration);
      const act = SCENES[sceneIdxRef.current].id;

      // Subtle mouse parallax offset
      const mx = mouseRef.current.active ? (mouseRef.current.x - 0.5) * 18 : Math.sin(now * 0.001) * 4;
      const my = mouseRef.current.active ? (mouseRef.current.y - 0.5) * 12 : Math.cos(now * 0.0012) * 3;

      const centerX = w * 0.5 + mx * 0.25;
      const centerY = h * 0.5 + my * 0.25;

      // 1. Soft vermilion ambient radial glow behind central core
      const coreGlow = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, Math.min(w, h) * 0.48);
      coreGlow.addColorStop(0, 'rgba(200, 30, 58, 0.22)');
      coreGlow.addColorStop(0.55, 'rgba(200, 30, 58, 0.05)');
      coreGlow.addColorStop(1, 'rgba(11, 15, 23, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, w, h);

      // 2. Curved Bezier particle flow rails (Left intake -> Core -> Right output)
      const leftX = w * 0.22;
      const rightX = w * 0.78;
      if (act !== 'sign') {
        for (let lane = -2; lane <= 2; lane++) {
          ctx.beginPath();
          ctx.moveTo(leftX - 40, centerY + lane * 26);
          ctx.bezierCurveTo(
            leftX + 50,
            centerY + lane * 26,
            centerX - 60,
            centerY + lane * 6,
            centerX,
            centerY
          );
          ctx.bezierCurveTo(
            centerX + 60,
            centerY + lane * 6,
            rightX - 50,
            centerY + lane * 22,
            rightX + 40,
            centerY + lane * 22
          );
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Flowing glowing particles along center track
        for (const sp of sparks) {
          const u = prefersReduced ? sp.offset : (sp.offset + now * 0.00028 * sp.speed * 3) % 1;
          const px = leftX - 30 + u * (rightX - leftX + 60);
          const squeeze = 1 - Math.exp(-Math.pow((px - centerX) / 70, 2));
          const py = centerY + sp.lane * 22 * squeeze;

          ctx.fillStyle = sp.red ? 'rgba(248, 113, 113, 0.75)' : 'rgba(226, 232, 240, 0.45)';
          ctx.beginPath();
          ctx.arc(px, py, sp.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Rotating precision conversion core (for pipeline scenes)
      if (act !== 'sign') {
        ctx.save();
        ctx.translate(centerX, centerY);

        // Outer dashed ring
        ctx.save();
        ctx.rotate(now * 0.0007);
        ctx.setLineDash([7, 7]);
        ctx.strokeStyle = 'rgba(200, 30, 58, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner counter-rotating ring
        ctx.save();
        ctx.rotate(-now * 0.0011);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Solid core disc
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C81E3A';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PDF', 0, 0.5);

        ctx.restore();
      }

      // 4. Act-Specific High-Craft Choreography
      const sheetW = Math.min(116, w * 0.2);
      const sheetH = sheetW * 1.32;

      if (act === 'merge') {
        // 3 source sheets sweep smoothly into the center core, then bound master emerges on right
        const flyP = easeInOutCubic(clamp01(t / 0.52));
        const outP = easeOutBack(clamp01((t - 0.34) / 0.38));

        const sources = [
          { label: 'DOC 1', color: '#334155', startY: centerY - 52, startRot: -0.22, variant: 'doc' as const },
          { label: 'CHART', color: '#0F172A', startY: centerY, startRot: -0.06, variant: 'chart' as const },
          { label: 'SCAN', color: '#C81E3A', startY: centerY + 52, startRot: 0.18, variant: 'image' as const },
        ];

        sources.forEach((src, i) => {
          const localFly = easeInOutCubic(clamp01((t - i * 0.06) / 0.44));
          const sx = leftX - 24 + mx * 0.5 + localFly * (centerX - leftX + 24);
          const sy = src.startY + my * 0.5 + (centerY - src.startY) * localFly;
          const alpha = localFly < 0.72 ? 1 : 1 - (localFly - 0.72) / 0.28;
          const sc = 0.82 - localFly * 0.28;
          drawCrispPdfSheet(ctx, sx, sy, sheetW * 0.9, sheetH * 0.9, {
            badge: src.label,
            badgeColor: src.color,
            angle: src.startRot * (1 - localFly),
            scale: sc,
            alpha: clamp01(alpha),
            variant: src.variant,
          });
        });

        // Stacked back sheets on output side
        const outX = centerX + (rightX - centerX) * clamp01(outP) + mx * 0.7;
        const outY = centerY + my * 0.7;
        if (t > 0.34) {
          drawCrispPdfSheet(ctx, outX + 12, outY - 8, sheetW, sheetH, {
            badge: 'P.3',
            badgeColor: '#64748B',
            angle: 0.08,
            scale: 0.96 * clamp01(outP),
            alpha: clamp01(outP) * 0.75,
            variant: 'image',
          });
          drawCrispPdfSheet(ctx, outX + 6, outY - 4, sheetW, sheetH, {
            badge: 'P.2',
            badgeColor: '#334155',
            angle: 0.04,
            scale: 0.98 * clamp01(outP),
            alpha: clamp01(outP) * 0.9,
            variant: 'chart',
          });
          drawCrispPdfSheet(ctx, outX, outY, sheetW, sheetH, {
            badge: 'MERGED',
            badgeColor: '#16A34A',
            angle: -0.02 + Math.sin(now * 0.002) * 0.02,
            scale: 1.04 * clamp01(outP),
            alpha: clamp01(outP),
            variant: 'doc',
            borderGlow: 'rgba(22, 163, 74, 0.45)',
          });
        }

        // Subtle pulse ring when merge completes
        if (flyP > 0.85 && t < 0.85) {
          const rp = (t - 0.44) / 0.41;
          ctx.strokeStyle = `rgba(22, 163, 74, ${0.55 * (1 - rp)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(outX, outY, 36 + rp * 44, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (act === 'compress') {
        // Bloated PDF enters left, passes laser squeeze beam, sheds byte particles, emerges compact & crisp
        const slideP = easeInOutCubic(clamp01(t / 0.65));
        const inAlpha = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.15;
        if (inAlpha > 0.02) {
          const inX = leftX - 18 + slideP * 60 + mx * 0.5;
          drawCrispPdfSheet(ctx, inX, centerY + my * 0.5, sheetW * 1.08, sheetH * 1.06, {
            badge: '4.8 MB',
            badgeColor: '#C81E3A',
            angle: -0.06,
            alpha: clamp01(inAlpha),
            variant: 'chart',
          });
        }

        // Vertical optical laser scan bar over core
        const laserOffset = Math.sin(now * 0.006) * 58;
        const laserGrad = ctx.createLinearGradient(centerX - 18, centerY + laserOffset, centerX + 18, centerY + laserOffset);
        laserGrad.addColorStop(0, 'rgba(200, 30, 58, 0)');
        laserGrad.addColorStop(0.5, 'rgba(248, 113, 113, 0.95)');
        laserGrad.addColorStop(1, 'rgba(200, 30, 58, 0)');
        ctx.fillStyle = laserGrad;
        ctx.fillRect(centerX - 24, centerY + laserOffset - 2, 48, 4);

        // Shedding dropped byte blocks near center
        for (let b = 0; b < 6; b++) {
          const bt = ((t * 1.6 + b * 0.17) % 1);
          const bx = centerX + (b - 2.5) * 9;
          const by = centerY + 18 + bt * 68;
          ctx.fillStyle = `rgba(200, 30, 58, ${(1 - bt) * 0.7})`;
          ctx.fillRect(bx, by, 5, 5);
        }

        // Sleek output sheet + live shrinking counter pill inside canvas
        const outP = easeOutBack(clamp01((t - 0.25) / 0.4));
        if (t > 0.25) {
          const outX = centerX + (rightX - centerX) * clamp01(outP) + mx * 0.7;
          const sizeVal = Math.round(4800 - clamp01((t - 0.25) / 0.45) * 4180);
          const label = sizeVal >= 1000 ? `${(sizeVal / 1000).toFixed(1)} MB` : `${sizeVal} KB`;

          drawCrispPdfSheet(ctx, outX, centerY + my * 0.7, sheetW * 0.94, sheetH * 0.94, {
            badge: label,
            badgeColor: '#16A34A',
            angle: 0.03,
            scale: clamp01(outP),
            alpha: clamp01(outP),
            variant: 'doc',
            borderGlow: 'rgba(22, 163, 74, 0.45)',
          });
        }
      } else if (act === 'sign') {
        // Center-stage large glossy contract sheet with live calligraphic pen writing!
        const bigW = Math.min(230, w * 0.42);
        const bigH = Math.min(216, h * 0.84);
        const sx = centerX + mx * 0.75;
        const sy = centerY + my * 0.75;

        drawCrispPdfSheet(ctx, sx, sy, bigW, bigH, {
          badge: 'CONTRACT',
          badgeColor: '#0F172A',
          angle: mx * 0.002,
          variant: 'doc',
          borderGlow: t > 0.72 ? 'rgba(22, 163, 74, 0.45)' : 'rgba(200, 30, 58, 0.35)',
        });

        // Signature Box inside the contract
        const boxW = bigW - 26;
        const boxH = 54;
        const boxX = sx - boxW / 2;
        const boxY = sy + bigH / 2 - boxH - 14;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(200, 30, 58, 0.55)';
        ctx.lineWidth = 1.2;
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 6);
        ctx.fillStyle = 'rgba(254, 242, 242, 0.65)';
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Animate signature writing from t=0.08 to t=0.68
        const sigP = easeInOutCubic(clamp01((t - 0.08) / 0.58));
        if (sigP > 0) {
          drawSignatureStrokeAndPen(ctx, boxX + 14, boxY + boxH * 0.56, boxW - 28, sigP);
        }

        // Crisp green SIGNED stamp pops in at t=0.70
        if (t > 0.68) {
          const sp = easeOutBack(clamp01((t - 0.68) / 0.18));
          ctx.save();
          ctx.translate(sx + bigW * 0.24, boxY - 6);
          ctx.rotate(-0.08);
          ctx.scale(sp, sp);
          drawRoundedRect(ctx, -34, -11, 68, 22, 5);
          ctx.fillStyle = '#16A34A';
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SIGNED ✓', 0, 0.5);
          ctx.restore();
        }
      } else if (act === 'protect') {
        // Sheet glides to output with real-time cipher sweep & animated padlock snap
        const scanP = clamp01((t - 0.12) / 0.5);
        const outX = centerX + (rightX - centerX) * 0.45 + mx * 0.7;

        drawCrispPdfSheet(ctx, leftX + mx * 0.4, centerY + my * 0.4, sheetW * 0.9, sheetH * 0.9, {
          badge: 'PLAIN',
          badgeColor: '#475569',
          angle: -0.08,
          variant: 'doc',
        });

        drawCrispPdfSheet(ctx, outX, centerY + my * 0.7, sheetW * 1.12, sheetH * 1.1, {
          badge: scanP > 0.75 ? 'AES-256' : 'LOCKING',
          badgeColor: scanP > 0.75 ? '#C81E3A' : '#0F172A',
          angle: 0.02,
          variant: 'cipher',
          cipherAmount: scanP,
          borderGlow: scanP > 0.75 ? 'rgba(200, 30, 58, 0.55)' : undefined,
        });

        // Animated Padlock dropping & locking onto the sheet
        const lockClose = easeInOutCubic(clamp01((t - 0.42) / 0.25));
        ctx.save();
        ctx.translate(outX, centerY + my * 0.7 + 16);

        // Protective ring wave on lock snap
        if (t > 0.65) {
          const rp = (t - 0.65) / 0.35;
          ctx.strokeStyle = `rgba(200, 30, 58, ${0.7 * (1 - rp)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 20 + rp * 44, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Shackle
        const shackleLift = (1 - lockClose) * 7;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, -10 - shackleLift, 9, Math.PI, 0, false);
        ctx.stroke();

        // Lock body
        drawRoundedRect(ctx, -14, -6, 28, 22, 5);
        ctx.fillStyle = '#C81E3A';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Multi-Format Export: 1 PDF fans into PNG, JPG, TXT, ZIP cards!
        const fanP = easeOutBack(clamp01((t - 0.15) / 0.45));

        drawCrispPdfSheet(ctx, leftX - 10 + mx * 0.5, centerY + my * 0.5, sheetW * 0.96, sheetH * 0.96, {
          badge: 'SOURCE',
          badgeColor: '#C81E3A',
          angle: -0.05,
          variant: 'doc',
        });

        const outputs = [
          { badge: 'PNG', color: '#0284C7', dy: -46, dx: -16, rot: -0.14, variant: 'image' as const },
          { badge: 'JPG', color: '#D97706', dy: -14, dx: 12, rot: -0.03, variant: 'image' as const },
          { badge: 'TXT', color: '#0F172A', dy: 20, dx: -6, rot: 0.06, variant: 'doc' as const },
          { badge: 'ZIP', color: '#16A34A', dy: 48, dx: 18, rot: 0.14, variant: 'chart' as const },
        ];

        outputs.forEach((out, idx) => {
          const itemP = easeOutBack(clamp01((t - 0.18 - idx * 0.06) / 0.36));
          const ox = centerX + (rightX - centerX + out.dx) * itemP + mx * 0.7;
          const oy = centerY + out.dy * itemP + my * 0.7;
          drawCrispPdfSheet(ctx, ox, oy, sheetW * 0.78, sheetH * 0.78, {
            badge: out.badge,
            badgeColor: out.color,
            angle: out.rot * itemP,
            scale: 0.7 + 0.3 * clamp01(fanP),
            alpha: clamp01(itemP),
            variant: out.variant,
          });
        });
      }

      // 5. Interactive click ripple
      if (rippleRef.current) {
        const rp = (now - rippleRef.current.start) / 600;
        if (rp >= 1) {
          rippleRef.current = null;
        } else {
          ctx.strokeStyle = `rgba(200, 30, 58, ${0.65 * (1 - rp)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rippleRef.current.x, rippleRef.current.y, 12 + rp * 72, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const current = SCENES[sceneIdx];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        mouseRef.current.active = false;
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: (e.clientX - rect.left) / Math.max(1, rect.width),
          y: (e.clientY - rect.top) / Math.max(1, rect.height),
          active: true,
        };
      }}
      className="relative rounded-2xl border border-slate-800/90 bg-[#0B0F17] overflow-hidden shadow-2xl shadow-black/50"
    >
      {/* Seamless Interactive Canvas Stage */}
      <div
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          rippleRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            start: performance.now(),
          };
          setSceneIdx((prev) => {
            const next = (prev + 1) % SCENES.length;
            sceneStartRef.current = performance.now();
            return next;
          });
        }}
        title="Click to switch animation mode"
        className="relative h-[270px] sm:h-[300px] w-full cursor-pointer select-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Subtle Top Caption Overlay */}
        <div className="pointer-events-none absolute top-4 left-5 right-5 flex items-center justify-between gap-4">
          <span className="font-mono text-xs font-semibold text-slate-300 tracking-tight">
            {current.tagline}
          </span>
          <span className="font-mono text-[11px] text-slate-500 hidden sm:inline">
            Click stage or choose mode
          </span>
        </div>
      </div>

      {/* Bottom Interactive Mode Controls & Direct Tool Launch */}
      <div className="px-4 py-3 bg-[#111827]/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="PDF animations">
          {SCENES.map((scene, idx) => {
            const active = idx === sceneIdx;
            const Icon =
              scene.id === 'merge'
                ? Layers
                : scene.id === 'compress'
                ? Minimize2
                : scene.id === 'sign'
                ? PenTool
                : scene.id === 'protect'
                ? Lock
                : Sparkles;
            return (
              <button
                key={scene.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSceneIdx(idx);
                  sceneStartRef.current = performance.now();
                }}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#F87171]' : ''}`} />
                <span>{scene.label}</span>
                {active && !paused && (
                  <span
                    key={`bar-${sceneIdx}`}
                    aria-hidden="true"
                    className="animate-pdf-progress absolute inset-x-2 bottom-0 h-[2px] bg-[#C81E3A] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSelectTool(current.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Open {current.label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
