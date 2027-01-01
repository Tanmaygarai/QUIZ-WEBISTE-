import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, PartyPopper, RotateCcw, Sparkles, Star, Target, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOGO_URL } from '../data/demoData';

export const NEW_YEAR_2027_SESSION_KEY = 'ltg_ny_2027_seen_v2';
// Auto-hides after 7 full days (through 7 January 2027, 23:59:59 IST)
export const NEW_YEAR_2027_EXPIRES_AT_MS = new Date('2027-01-08T00:00:00+05:30').getTime();

export function isNewYear2027Active(nowMs = Date.now()): boolean {
  return nowMs < NEW_YEAR_2027_EXPIRES_AT_MS;
}

const GOAL_STORAGE_KEY = 'ltg_2027_exam_goal';

const GOALS_2027 = ['SSC', 'Railway', 'Banking', 'WBPSC / WBCS', 'Police', 'UPSC'] as const;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  shape: 'circle' | 'rect' | 'star';
  rotation: number;
  vr: number;
}

const FIREWORK_COLORS = [
  '#FFC928',
  '#FFE082',
  '#FFFFFF',
  '#60A5FA',
  '#38BDF8',
  '#F59E0B',
  '#A5F3FC',
];

function createBurst(cx: number, cy: number, count: number): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
    const speed = 1.6 + Math.random() * 4.8;
    const shapes: Particle['shape'][] = ['circle', 'rect', 'star'];
    list.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      size: 2.5 + Math.random() * 4.5,
      alpha: 1,
      decay: 0.008 + Math.random() * 0.012,
      color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
      shape: shapes[i % shapes.length],
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.14,
    });
  }
  return list;
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outer = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const inner = outer + Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(outer) * r, Math.sin(outer) * r);
    else ctx.lineTo(Math.cos(outer) * r, Math.sin(outer) * r);
    ctx.lineTo(Math.cos(inner) * (r * 0.45), Math.sin(inner) * (r * 0.45));
  }
  ctx.closePath();
  ctx.fill();
}

export interface NewYear2027ModalProps {
  open: boolean;
  onClose: () => void;
}

export const NewYear2027Modal: React.FC<NewYear2027ModalProps> = ({ open, onClose }) => {
  const { state, showToast } = useApp();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const burstTimersRef = useRef<number[]>([]);

  const [selectedGoal, setSelectedGoal] = useState<string>(() => {
    try {
      return localStorage.getItem(GOAL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const launchCelebration = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    burstTimersRef.current.forEach((t) => window.clearTimeout(t));
    burstTimersRef.current = [];

    particlesRef.current.push(...createBurst(w * 0.22, h * 0.24, 38));
    burstTimersRef.current.push(
      window.setTimeout(() => {
        particlesRef.current.push(...createBurst(w * 0.78, h * 0.22, 42));
      }, 280)
    );
    burstTimersRef.current.push(
      window.setTimeout(() => {
        particlesRef.current.push(...createBurst(w * 0.5, h * 0.16, 46));
      }, 620)
    );
    burstTimersRef.current.push(
      window.setTimeout(() => {
        particlesRef.current.push(...createBurst(w * 0.16, h * 0.62, 26));
        particlesRef.current.push(...createBurst(w * 0.84, h * 0.6, 26));
      }, 980)
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      particlesRef.current = [];
      burstTimersRef.current.forEach((t) => window.clearTimeout(t));
      burstTimersRef.current = [];
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    launchCelebration();

    const tick = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const next: Particle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065; // gentle gravity
        p.vx *= 0.992;
        p.rotation += p.vr;
        p.alpha -= p.decay;
        if (p.alpha <= 0.02 || p.y > h + 24) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'rect') {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        } else {
          drawStar(ctx, p.size);
        }
        ctx.restore();
        next.push(p);
      }
      particlesRef.current = next;
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      burstTimersRef.current.forEach((t) => window.clearTimeout(t));
      burstTimersRef.current = [];
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, launchCelebration]);

  const handleSelectGoal = (goal: string) => {
    setSelectedGoal(goal);
    try {
      localStorage.setItem(GOAL_STORAGE_KEY, goal);
    } catch {
      // Ignore storage access errors
    }
    launchCelebration();
  };

  const handleStartPrep = () => {
    showToast(
      selectedGoal
        ? `Best wishes for ${selectedGoal} 2027! Let's begin.`
        : 'Happy New Year 2027! Best wishes for your exams.'
    );
    onClose();
    navigate('/tests?type=Daily+Quiz');
  };

  const copy =
    state.language === 'hi'
      ? {
          eyebrow: 'नव वर्ष 2027 की हार्दिक शुभकामनाएँ',
          headline: 'नया साल, नई मंज़िल, पक्की तैयारी!',
          sub: 'Learn With TG परिवार की ओर से आपको और आपके परिवार को 2027 की ढेरों शुभकामनाएँ। यह साल आपकी सफलता का साल बने।',
          goalLabel: '2027 में आपका लक्ष्य परीक्षा चुनें:',
          goalWish: (g: string) => `2027 में ${g} क्रैक करने के लिए शुभकामनाएँ!`,
          cta: '2027 की तैयारी शुरू करें',
          later: 'वेबसाइट पर जाएँ',
        }
      : state.language === 'en'
      ? {
          eyebrow: 'Happy New Year 2027 • শুভ নববর্ষ ২০২৭',
          headline: 'New Year, Fresh Focus, Big Success!',
          sub: 'Warm wishes to you and your family from Learn With TG. May 2027 bring confidence, consistency, and your dream selection.',
          goalLabel: 'Pick your 2027 target exam:',
          goalWish: (g: string) => `Cheering for your ${g} selection in 2027!`,
          cta: 'Start 2027 Preparation',
          later: 'Continue to Website',
        }
      : {
          eyebrow: 'শুভ নববর্ষ ২০২৭ • Happy New Year 2027',
          headline: 'নতুন বছর, নতুন স্বপ্ন, সাফল্যের ২০২৭!',
          sub: 'Learn With TG পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে ২০২৭ সালের আন্তরিক শুভেচ্ছা ও অভিনন্দন। এই বছরই হোক আপনার স্বপ্নের চাকরির বছর।',
          goalLabel: '২০২৭-এ আপনার লক্ষ্য পরীক্ষা বেছে নিন:',
          goalWish: (g: string) => `২০২৭-এ ${g} সাফল্যের জন্য রইল অসংখ্য শুভকামনা!`,
          cta: '২০২৭-এর প্রস্তুতি শুরু করুন',
          later: 'ওয়েবসাইটে প্রবেশ করুন',
        };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Happy New Year 2027 Greeting"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#031331]/72 p-3 backdrop-blur-sm sm:p-5"
        >
          {/* Golden Fireworks Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 h-full w-full"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-[500px] overflow-hidden rounded-[28px] border border-[#FFC928]/45 bg-white shadow-[0_28px_80px_rgba(3,19,49,0.55)] dark:bg-[#071630]"
          >
            {/* Festive Royal Navy Top Stage */}
            <div className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_18%,#1454BE_0%,#06285C_56%,#031639_100%)] px-6 pb-6 pt-6 text-center text-white sm:px-8 sm:pt-7">
              {/* Decorative Soft Glows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-14 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#FFC928]/25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#FFC928]/60 to-transparent"
              />

              {/* Close Button */}
              <button
                type="button"
                aria-label="Close 2027 greeting"
                onClick={onClose}
                className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 transition hover:bg-white/20"
              >
                <X className="h-4.5 w-4.5" />
              </button>

              {/* Brand Crest */}
              <div className="relative z-10 inline-flex items-center gap-2 rounded-full border border-[#FFC928]/35 bg-white/10 px-3 py-1 backdrop-blur-sm">
                <img
                  src={LOGO_URL}
                  alt="Learn With TG"
                  className="h-5 w-5 rounded-full object-cover ring-1 ring-[#FFC928]/70"
                />
                <span className="text-[11px] font-bold tracking-wide text-[#FFE79A]">
                  {state.pdfBranding.brandName || 'Learn With TG'}
                </span>
              </div>

              {/* Twinkling Stars Row */}
              <div className="relative z-10 mt-3 flex items-center justify-center gap-2 text-[#FFC928]">
                <Star className="h-3.5 w-3.5 animate-pulse fill-current opacity-75" />
                <Sparkles className="h-4 w-4" />
                <span className="text-[11px] font-extrabold tracking-wide text-[#FFE28A] sm:text-xs">
                  {copy.eyebrow}
                </span>
                <Sparkles className="h-4 w-4" />
                <Star className="h-3.5 w-3.5 animate-pulse fill-current opacity-75" />
              </div>

              {/* Giant Luminous 2027 Display */}
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 16 }}
                className="relative z-10 mt-1 select-none"
              >
                <span className="bg-[linear-gradient(180deg,#FFF6CC_0%,#FFD54F_42%,#F59E0B_100%)] bg-clip-text font-extrabold leading-none tracking-[-0.04em] text-transparent drop-shadow-[0_6px_24px_rgba(255,201,40,0.45)] text-[72px] sm:text-[88px]">
                  2027
                </span>
              </motion.div>

              <p className="relative z-10 mt-1 text-base font-extrabold tracking-tight text-white sm:text-lg">
                {copy.headline}
              </p>
            </div>

            {/* Warm Wish Body */}
            <div className="px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
              <p className="text-center text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                {copy.sub}
              </p>

              {/* Interactive 2027 Exam Goal Picker */}
              <div className="mt-4 rounded-2xl border border-[#DCE8FA] bg-[#F5F9FF] p-3.5 dark:border-[#1B335B] dark:bg-[#0B2044]/75">
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#06285C] dark:text-[#CFE2FF]">
                  <Target className="h-3.5 w-3.5 text-[#0B63F6] dark:text-[#FFC928]" />
                  <span>{copy.goalLabel}</span>
                </div>
                <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
                  {GOALS_2027.map((goal) => {
                    const active = selectedGoal === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => handleSelectGoal(goal)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                          active
                            ? 'border-[#06285C] bg-[#06285C] text-[#FFC928] shadow-xs dark:border-[#FFC928] dark:bg-[#FFC928] dark:text-[#06285C]'
                            : 'border-[#CFE0F8] bg-white text-[#06285C] hover:border-[#0B63F6] hover:bg-[#EAF3FF] dark:border-[#244170] dark:bg-[#071630] dark:text-slate-200'
                        }`}
                      >
                        {goal}
                      </button>
                    );
                  })}
                </div>
                {selectedGoal && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    <PartyPopper className="h-3.5 w-3.5 shrink-0" />
                    <span>{copy.goalWish(selectedGoal)}</span>
                  </motion.div>
                )}
              </div>

              {/* Actions */}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleStartPrep}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(90deg,#FFC928_0%,#FFB300_100%)] px-4 py-3 text-sm font-extrabold text-[#06285C] shadow-[0_8px_22px_rgba(255,201,40,0.35)] transition hover:brightness-105 active:scale-[0.98]"
                >
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={launchCelebration}
                  title="Replay fireworks"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE8FA] bg-white px-3.5 py-2.5 text-xs font-bold text-[#06285C] transition hover:bg-[#EAF3FF] dark:border-[#244170] dark:bg-[#0B2044] dark:text-[#FFE28A]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Sparkles</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-2.5 w-full rounded-lg py-1.5 text-center text-xs font-semibold text-slate-500 transition hover:text-[#06285C] dark:text-slate-400 dark:hover:text-white"
              >
                {copy.later}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
