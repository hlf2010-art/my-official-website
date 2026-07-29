import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import {
  Search, Sparkles, Check, ChevronLeft, ChevronRight, X, SendHorizonal, Mic, Clock, Globe, Paperclip, Calendar, MapPin,
  LayoutGrid, List, GitCompare,
} from 'lucide-react';
import { RadarCard, UploadCard, TrackerRow, Avatar, MatchCard } from './KoraBoard';
import { KoraMarkdown } from './KoraMarkdown';
import HireNowLogo, { HireNowMark } from './HireNowLogo';
import StageFrame from '../StageFrame';
import {
  K, FONT, CANDIDATES, REPLACEMENT, BANNER, TRACKER, CHAT, MATCHES,
  REJECT_REASONS, LEARNINGS, TOAST, SEARCH_TEXT,
  baseModel, applyLearning, adjustedBreakdown, modelScore,
} from './koraData';
import type { Candidate, MatchModel } from './koraData';
import { glassLight, glassDark, SPRING, SH, EASE_EXPO } from './glass';

/**
 * Interactive HireNow board — Claude-artifacts style split pane:
 *   LEFT  · live workbench — employer: the candidate board (search, profiles,
 *           reject-with-reason, live score re-weighting). seeker: skill map,
 *           uploads and the application tracker.
 *   RIGHT · agent pane — task status + HireNow's conversation. Board events
 *           (rejects, invites, tracker actions) stream INTO the chat; chat
 *           answers reference the board. Both sides stay in sync.
 * Material: liquid glass + spring physics (see glass.ts).
 */

/* magnetic tilt only where a precise pointer exists (desktop) */
const FINE_POINTER =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
  matches?: boolean;
  done?: boolean;
}

interface EmpMsg {
  role: 'user' | 'ai' | 'event';
  text: string;
  done?: boolean;
}

/* ---------- employer candidate card (interactive) ---------- */

function EmpCard({
  c, score, delta, rejecting, compareArmed, compareIdx, onView, onAskReject, onCancelReject, onReject, onToggleCompare,
}: {
  c: Candidate;
  score: number;
  delta?: number; // live re-weight in flight — floated beside the score
  rejecting: boolean;
  compareArmed: boolean;   // compare picking mode (topbar toggle); Shift-click always works
  compareIdx: number;      // -1 = not picked, 0/1 = pick order badge
  onView: (c: Candidate) => void;
  onAskReject: () => void;
  onCancelReject: () => void;
  onReject: (reason: string) => void;
  onToggleCompare: (c: Candidate) => void;
}) {
  const [hover, setHover] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);

  /* magnetic tilt — follows the pointer like an Apple TV poster card */
  const handleMove = (e: React.MouseEvent) => {
    if (!FINE_POINTER || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: -py * 6, y: px * 8 });
  };
  const resting = tilt.x === 0 && tilt.y === 0;

  return (
    <div style={{ perspective: 900, position: 'relative' }}>
      {compareIdx >= 0 && (
        <span
          style={{
            position: 'absolute', top: -7, left: -7, zIndex: 2,
            width: 20, height: 20, borderRadius: 10,
            background: K.indigo, color: '#fff',
            fontSize: 10, fontWeight: 700, fontFamily: FONT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(79,70,229,0.45)',
            animation: `kora-pop-in 0.3s ${SPRING} both`,
          }}
        >
          {compareIdx + 1}
        </span>
      )}
      <div
        ref={ref}
        onMouseMove={handleMove}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => { setHover(false); setTilt({ x: 0, y: 0 }); }}
        onClick={(e) => {
          if ((e.shiftKey || compareArmed) && !(e.target as HTMLElement).closest('button')) onToggleCompare(c);
        }}
        style={{
          ...glassLight,
          borderRadius: 14,
          padding: '12px 14px',
          display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0,
          cursor: compareArmed ? 'pointer' : 'default',
          outline: compareIdx >= 0 ? `2px solid ${K.indigo}` : '2px solid transparent',
          outlineOffset: 2,
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)${hover && FINE_POINTER ? ' translateY(-2px)' : ''}`,
          transition: resting
            ? `transform 0.7s ${SPRING}, box-shadow 0.35s ${EASE_EXPO}, outline-color 0.25s ${EASE_EXPO}`
            : 'transform 0.08s, box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1), outline-color 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
          boxShadow: hover
            ? 'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -0.5px 0 rgba(30,41,59,0.04), 0 2px 6px rgba(79,70,229,0.14), 0 24px 48px rgba(79,70,229,0.16)'
            : glassLight.boxShadow,
          animation: `kora-pop-in 0.55s ${SPRING} both`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar photo={c.photo} initials={c.initials} tint={c.tint} size={34} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap' }}>{c.name}</div>
            <div style={{ fontSize: 10, color: K.textLow, fontFamily: FONT }}>{c.loc} · Exp {c.exp}</div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right', position: 'relative' }}>
            <div style={{ fontSize: 21, fontWeight: 700, color: K.indigo, fontFamily: FONT, lineHeight: 1, transition: `color 0.3s ${EASE_EXPO}` }}>{score}%</div>
            <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.08em', marginTop: 2 }}>MATCH</div>
            {delta !== undefined && delta !== 0 && (
              <span
                style={{
                  position: 'absolute', top: -7, right: 34,
                  fontSize: 9.5, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap',
                  color: delta < 0 ? '#DC2626' : K.green,
                  animation: 'kora-pop-in 0.35s ease-out both',
                }}
              >
                {delta > 0 ? `+${delta}` : delta}
              </span>
            )}
          </div>
        </div>
        <div className="kora-summary" style={{ fontSize: 10.5, color: K.textMid, fontFamily: FONT, lineHeight: 1.5 }}>{c.summary}</div>
        {/* cross-border facts — what makes this product "cross-border" */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9.5, color: K.textMid, fontFamily: FONT, whiteSpace: 'nowrap' }}>
            <Clock size={10} color={K.textLow} /> GMT+8 · {c.overlap} overlap
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9.5, fontFamily: FONT, whiteSpace: 'nowrap', color: c.visa.startsWith('No') ? K.green : K.textMid }}>
            <Globe size={10} color={c.visa.startsWith('No') ? K.green : K.textLow} /> {c.visa}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {c.tags.map((t) => (
            <span
              key={t}
              style={{
                fontSize: 9, fontFamily: FONT, padding: '2px 8px', borderRadius: 8,
                color: K.indigoDeep, background: K.indigoDim, border: '1px solid rgba(79,70,229,0.16)',
                whiteSpace: 'nowrap',
              }}
            >
              {t}
            </span>
          ))}
        </div>
        {rejecting ? (
          <div
            style={{
              display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center', marginTop: 'auto',
              animation: `kora-pop-in 0.4s ${SPRING} both`,
            }}
          >
            <span style={{ fontSize: 9.5, color: K.textLow, fontFamily: FONT }}>Tell HireNow why:</span>
            {REJECT_REASONS.map((r) => (
              <button
                key={r}
                className="kora-press"
                onClick={() => onReject(r)}
                style={{
                  fontSize: 9, fontFamily: FONT, fontWeight: 500,
                  color: '#B91C1C', background: 'rgba(220,38,38,0.06)',
                  border: '1px solid rgba(220,38,38,0.22)', borderRadius: 10,
                  padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap',
                }}
              >
                {r}
              </button>
            ))}
            <button
              onClick={onCancelReject}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex' }}
            >
              <X size={10} color={K.textLow} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
            <button
              className="kora-press"
              onClick={() => onView(c)}
              style={{
                fontSize: 10.5, fontFamily: FONT, fontWeight: 600,
                color: '#FFFFFF', background: K.indigo, border: 'none',
                borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 4,
                transition: `filter 0.22s ${EASE_EXPO}`,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.12)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
            >
              View Profile <ChevronRight size={11} />
            </button>
            <button
              className="kora-press"
              onClick={onAskReject}
              style={{
                fontSize: 10.5, fontFamily: FONT,
                color: K.textMid, background: 'transparent',
                border: `1px solid ${K.border}`, borderRadius: 8, padding: '6px 12px',
                cursor: 'pointer', transition: `color 0.22s ${EASE_EXPO}, border-color 0.22s ${EASE_EXPO}`,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#DC2626'; e.currentTarget.style.borderColor = '#DC262655'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = K.textMid; e.currentTarget.style.borderColor = K.border; }}
            >
              Not a Fit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- employer candidate row (list layout — dense ATS-style scan) ---------- */

function EmpRow({
  c, score, delta, rejecting, compareArmed, compareIdx, onView, onAskReject, onCancelReject, onReject, onToggleCompare,
}: {
  c: Candidate;
  score: number;
  delta?: number;
  rejecting: boolean;
  compareArmed: boolean;
  compareIdx: number;
  onView: (c: Candidate) => void;
  onAskReject: () => void;
  onCancelReject: () => void;
  onReject: (reason: string) => void;
  onToggleCompare: (c: Candidate) => void;
}) {
  const [hover, setHover] = useState(false);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={(e) => {
        if ((e.shiftKey || compareArmed) && !(e.target as HTMLElement).closest('button')) onToggleCompare(c);
      }}
      style={{
        ...glassLight,
        borderRadius: 12,
        padding: '9px 12px',
        display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, position: 'relative',
        cursor: compareArmed ? 'pointer' : 'default',
        outline: compareIdx >= 0 ? `2px solid ${K.indigo}` : '2px solid transparent',
        outlineOffset: 2,
        transform: hover && FINE_POINTER ? 'translateY(-1px)' : 'none',
        boxShadow: hover
          ? 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 6px rgba(79,70,229,0.12), 0 14px 28px rgba(79,70,229,0.14)'
          : glassLight.boxShadow,
        transition: `transform 0.35s ${EASE_EXPO}, box-shadow 0.35s ${EASE_EXPO}, outline-color 0.25s ${EASE_EXPO}`,
        animation: `kora-pop-in 0.5s ${SPRING} both`,
      }}
    >
      {compareIdx >= 0 && (
        <span
          style={{
            position: 'absolute', top: -7, left: -7, zIndex: 2,
            width: 18, height: 18, borderRadius: 9,
            background: K.indigo, color: '#fff',
            fontSize: 9.5, fontWeight: 700, fontFamily: FONT,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(79,70,229,0.45)',
            animation: `kora-pop-in 0.3s ${SPRING} both`,
          }}
        >
          {compareIdx + 1}
        </span>
      )}
      <Avatar photo={c.photo} initials={c.initials} tint={c.tint} size={34} />
      <div style={{ width: 116, flexShrink: 0, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
        <div style={{ fontSize: 9.5, color: K.textLow, fontFamily: FONT, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.loc} · Exp {c.exp}</div>
      </div>
      <div
        className="kora-row-summary"
        style={{ flex: 1, minWidth: 0, fontSize: 10.5, color: K.textMid, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
      >
        {c.summary}
      </div>
      <div className="kora-row-facts" style={{ flexShrink: 0, width: 128, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: K.textMid, fontFamily: FONT, whiteSpace: 'nowrap' }}>
          <Clock size={9} color={K.textLow} /> GMT+8 · {c.overlap} overlap
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontFamily: FONT, whiteSpace: 'nowrap', color: c.visa.startsWith('No') ? K.green : K.textMid }}>
          <Globe size={9} color={c.visa.startsWith('No') ? K.green : K.textLow} /> {c.visa}
        </span>
      </div>
      <div style={{ flexShrink: 0, width: 50, textAlign: 'right', position: 'relative' }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: K.indigo, fontFamily: FONT, lineHeight: 1 }}>{score}%</div>
        <div style={{ fontSize: 7.5, color: K.textLow, fontFamily: FONT, letterSpacing: '0.08em', marginTop: 2 }}>MATCH</div>
        {delta !== undefined && delta !== 0 && (
          <span
            style={{
              position: 'absolute', top: -6, right: 44,
              fontSize: 9, fontWeight: 700, fontFamily: FONT, whiteSpace: 'nowrap',
              color: delta < 0 ? '#DC2626' : K.green,
              animation: 'kora-pop-in 0.35s ease-out both',
            }}
          >
            {delta > 0 ? `+${delta}` : delta}
          </span>
        )}
      </div>
      {rejecting ? (
        <div style={{ flexShrink: 0, display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center', animation: `kora-pop-in 0.4s ${SPRING} both` }}>
          {REJECT_REASONS.map((r) => (
            <button
              key={r}
              className="kora-press"
              onClick={() => onReject(r)}
              style={{
                fontSize: 9, fontFamily: FONT, fontWeight: 500,
                color: '#B91C1C', background: 'rgba(220,38,38,0.06)',
                border: '1px solid rgba(220,38,38,0.22)', borderRadius: 10,
                padding: '4px 9px', cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {r}
            </button>
          ))}
          <button
            onClick={onCancelReject}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex' }}
          >
            <X size={10} color={K.textLow} />
          </button>
        </div>
      ) : (
        <div style={{ flexShrink: 0, display: 'flex', gap: 6 }}>
          <button
            className="kora-press"
            onClick={() => onView(c)}
            style={{
              fontSize: 10, fontFamily: FONT, fontWeight: 600,
              color: '#FFFFFF', background: K.indigo, border: 'none',
              borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 3,
              transition: `filter 0.22s ${EASE_EXPO}`, whiteSpace: 'nowrap',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.12)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
          >
            View <ChevronRight size={10} />
          </button>
          <button
            className="kora-press"
            onClick={onAskReject}
            title="Not a fit"
            style={{
              background: 'transparent', border: `1px solid ${K.border}`, borderRadius: 8,
              padding: '5px 7px', cursor: 'pointer', display: 'inline-flex',
              transition: `border-color 0.22s ${EASE_EXPO}`,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#DC262655'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = K.border; }}
          >
            <X size={11} color={K.textMid} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- main interactive board ---------- */

export default function KoraInteractive() {
  const [view, setView] = useState<'employer' | 'seeker'>('employer');
  const [query, setQuery] = useState('');
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const [toastText, setToastText] = useState(TOAST);
  const [drawer, setDrawer] = useState<Candidate | null>(null);
  const [invited, setInvited] = useState(false);
  /* card layout + side-by-side compare (Shift-click any card, or arm Compare) */
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [compare, setCompare] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  /* per-candidate invite state for the compare drawer (single drawer uses `invited`) */
  const [invitedIds, setInvitedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState('All');
  /* seeker-side HireNow chat */
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  /* employer-side HireNow chat — seeded with the ranking brief */
  const [empMsgs, setEmpMsgs] = useState<EmpMsg[]>([
    {
      role: 'ai',
      text: `I ranked **${CANDIDATES.length} candidates** for "${SEARCH_TEXT}" — [Wei Chen](candidate:c1) leads at **${CANDIDATES[0].score}%**.\n\nOpen a profile, or reject anyone who misses the bar and tell me why — I re-weight the board in real time.`,
      done: true,
    },
  ]);
  const [empInput, setEmpInput] = useState('');
  const [empTyping, setEmpTyping] = useState(false);
  const timerRef = useRef<number | null>(null);
  const empTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);
  const flashTimer = useRef<number | null>(null);
  /* visible training loop — live scores, in-flight re-weights, learning note */
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    [...CANDIDATES, REPLACEMENT].forEach((c) => { m[c.id] = c.score; });
    return m;
  });
  const [adjusting, setAdjusting] = useState<Record<string, number>>({});
  /* the scoring model HireNow learns into — dimension weights + per-profile
     dim nudges; headline scores and breakdown bars both derive from it */
  const [model, setModel] = useState<MatchModel>(baseModel);
  const [learning, setLearning] = useState<string | null>(null);
  const learnTimer = useRef<number | null>(null);
  const scoreRaf = useRef<number | null>(null);
  const rejectTimer = useRef<number | null>(null);
  const chatEventTimer = useRef<number[]>([]);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (empTimerRef.current) window.clearInterval(empTimerRef.current);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    if (learnTimer.current) window.clearTimeout(learnTimer.current);
    if (rejectTimer.current) window.clearTimeout(rejectTimer.current);
    if (scoreRaf.current) cancelAnimationFrame(scoreRaf.current);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    chatEventTimer.current.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [msgs, typing, empMsgs, empTyping, view]);

  const shownCandidates = CANDIDATES.filter(
    (c) =>
      !rejected.has(c.id) &&
      (query.trim() === '' ||
        `${c.name} ${c.summary} ${c.tags.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()))
  );
  if (rejected.size > 0) shownCandidates.push(REPLACEMENT);

  /* prev/next inside the profile drawer — follows the ranked board order */
  const drawerIndex = drawer ? shownCandidates.findIndex((c) => c.id === drawer.id) : -1;
  const goDrawer = (offset: number) => {
    if (drawerIndex < 0) return;
    const next = shownCandidates[drawerIndex + offset];
    if (next) { setDrawer(next); setInvited(false); }
  };

  /* keyboard: ←/→ flips profiles, Esc closes — ignored while typing in any field */
  useEffect(() => {
    if (!drawer && compare.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') { setDrawer(null); setCompare([]); setCompareMode(false); }
      else if (drawer && e.key === 'ArrowLeft') goDrawer(-1);
      else if (drawer && e.key === 'ArrowRight') goDrawer(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* compare: pick up to 2 — a third pick rolls the oldest out; 2 opens the split view */
  const toggleCompare = (c: Candidate) => {
    const next = compare.includes(c.id)
      ? compare.filter((x) => x !== c.id)
      : compare.length >= 2
        ? [compare[1], c.id]
        : [...compare, c.id];
    setCompare(next);
    if (next.length === 2) setDrawer(null);
  };
  const comparePair = compare
    .map((id) => [...CANDIDATES, REPLACEMENT].find((x) => x.id === id))
    .filter((x): x is Candidate => Boolean(x));
  /* compare-drawer head-to-head pair, hoisted so the drawer JSX can stay a
   * plain expression (no render-scope IIFE) */
  const cmpA = comparePair[0];
  const cmpB = comparePair[1];
  const cmpSa = cmpA ? (scores[cmpA.id] ?? cmpA.score) : 0;
  const cmpSb = cmpB ? (scores[cmpB.id] ?? cmpB.score) : 0;

  const showToast = (text: string) => {
    setToastText(text);
    setToast(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(false), 2600);
  };

  /* deep-links from chat markdown — cross-view aware:
   *   candidate:c1   → open that profile drawer (jumps to employer side first)
   *   board:skillmap → seeker view, scroll to + flash the Skill Map radar
   *   board:tracker  → seeker view, scroll to + flash the application tracker
   *   board:matches  → seeker view, scroll to + flash the match cards in chat */
  const [flash, setFlash] = useState<string | null>(null);
  const skillMapRef = useRef<HTMLDivElement>(null);
  const trackerRef = useRef<HTMLDivElement>(null);
  const matchesRef = useRef<HTMLDivElement>(null);

  const flashTarget = (key: string, ref: RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    setFlash(null);
    window.setTimeout(() => setFlash(key), 60);
    flashTimer.current = window.setTimeout(() => setFlash(null), 1900);
  };

  const openChatLink = (href: string) => {
    if (href.startsWith('candidate:')) {
      const c = [...CANDIDATES, REPLACEMENT].find((x) => x.id === href.slice('candidate:'.length));
      if (c) {
        if (view !== 'employer') setView('employer');
        setDrawer(c);
        setInvited(false);
      }
      return;
    }
    const boardTargets: Record<string, [string, RefObject<HTMLDivElement | null>]> = {
      'board:skillmap': ['skillmap', skillMapRef],
      'board:tracker': ['tracker', trackerRef],
      'board:matches': ['matches', matchesRef],
    };
    const target = boardTargets[href];
    if (!target) return;
    const fire = () => flashTarget(target[0], target[1]);
    if (view !== 'seeker') {
      /* flip sides first, then highlight once the seeker board has mounted */
      setView('seeker');
      window.setTimeout(fire, 450);
    } else {
      fire();
    }
  };

  /* pulse ring + springy pop for chat→board deep-links */
  const flashStyle = (key: string): CSSProperties => ({
    borderRadius: 16,
    boxShadow:
      flash === key
        ? '0 0 0 2px rgba(79,70,229,0.65), 0 10px 30px rgba(79,70,229,0.28)'
        : '0 0 0 0 rgba(79,70,229,0)',
    animation: flash === key ? 'kora-flash-pop 0.6s cubic-bezier(0.34,1.56,0.64,1)' : 'none',
    transition: `box-shadow 0.45s ${EASE_EXPO}`,
  });

  const later = (fn: () => void, ms: number) => { chatEventTimer.current.push(window.setTimeout(fn, ms)); };

  /* employer chat plumbing */
  const pushEmpAi = (full: string) => {
    if (empTimerRef.current) window.clearInterval(empTimerRef.current);
    setEmpTyping(true);
    let i = 0;
    setEmpMsgs((m) => [...m, { role: 'ai', text: '' }]);
    empTimerRef.current = window.setInterval(() => {
      i += 2;
      const done = i >= full.length;
      setEmpMsgs((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: 'ai', text: full.slice(0, i), done };
        return copy;
      });
      if (done) {
        if (empTimerRef.current) window.clearInterval(empTimerRef.current);
        setEmpTyping(false);
      }
    }, 22);
  };

  const empReply = (text: string): string => {
    if (/visa|sponsor|h-?1b/i.test(text))
      return '**No sponsorship needed:**\n- [Corey Wang](candidate:c3)\n- [Jiale Li](candidate:c5)\n\n**Needs H-1B sponsorship:**\n- [Wei Chen](candidate:c1)\n- [Amanda Bai](candidate:c2)\n- [Lily Tang](candidate:c4)\n\nI flag this early so the offer stage never surprises you.';
    if (/timezone|overlap|gmt|hour/i.test(text))
      return '[Lily Tang](candidate:c4) offers the widest window — **6h with Berlin**.\n\n- [Wei Chen](candidate:c1), [Corey Wang](candidate:c3), [Jiale Li](candidate:c5) — **4h with SF**\n- [Amanda Bai](candidate:c2) — **5h with London**';
    if (/best|top|who|fit|react|recommend|rank/i.test(text))
      return `[Wei Chen](candidate:c1) leads at **${scores.c1}%** — 94 hard skills, 4h overlap with SF.\n\n- [Corey Wang](candidate:c3) — ${scores.c3}%, deepest experience\n- [Amanda Bai](candidate:c2) — strongest English (94)\n\nOpen any profile for the full breakdown.`;
    if (/reject|reason|learn|teach/i.test(text))
      return 'Hit **"Not a Fit"** on any card and pick a reason:\n\n1. I log the lesson\n2. Remaining matches re-weight in real time\n3. Similar profiles get deprioritized from now on';
    return 'I can rank candidates, explain match scores, compare **visa or timezone fit** — or reject a card on the left and watch me learn. Curious about the other side? Peek at the [seeker view](board:skillmap).';
  };

  const empSend = (raw?: string) => {
    const text = (raw ?? empInput).trim();
    if (!text || empTyping) return;
    setEmpInput('');
    setEmpMsgs((m) => [...m, { role: 'user', text }]);
    window.setTimeout(() => pushEmpAi(empReply(text)), 350);
  };

  /* reject with a reason → board event streams into the chat → HireNow says what
     she learned → remaining match scores visibly re-weight. The judgment is
     the recruiter's; the lesson is the model's. */
  const handleReject = (id: string, reason: string) => {
    const name = [...CANDIDATES, REPLACEMENT].find((c) => c.id === id)?.name ?? 'candidate';
    setRejected((s) => new Set(s).add(id));
    setRejectingId(null);
    showToast(TOAST);
    const L = LEARNINGS[reason];
    /* chat mirrors the board: event chip → learning reply → re-weight result */
    setEmpMsgs((m) => [...m, { role: 'event', text: `You rejected ${name} — "${reason}"` }]);
    if (!L) return;
    setLearning(`"${reason}" — ${L.text}`);
    if (learnTimer.current) window.clearTimeout(learnTimer.current);
    learnTimer.current = window.setTimeout(() => setLearning(null), 4600);
    later(() => pushEmpAi(`Got it — **"${reason}"** — ${L.text}. Re-weighting the remaining matches…`), 420);
    /* project the post-learning model: weight boost + dim nudges → re-scored
       pool, so HireNow can call the new leader in chat */
    const nextModel = applyLearning(model, L);
    const pool = [...CANDIDATES.filter((c) => c.id !== id && !rejected.has(c.id)), REPLACEMENT];
    const proj: Record<string, number> = {};
    pool.forEach((c) => { proj[c.id] = modelScore(c, nextModel); });
    const leader = pool.reduce((a, b) => (proj[b.id] > proj[a.id] ? b : a));
    later(() => pushEmpAi(`Done — **[${leader.name}](candidate:${leader.id})** now leads at **${proj[leader.id]}%**. A replacement profile ([${REPLACEMENT.name}](candidate:${REPLACEMENT.id})) was added to the board.`), 1650);
    later(() => pushEmpAi('By the way — candidates watch their own fit move on their [Skill Map](board:skillmap). Flip sides anytime to see what they see.'), 3400);
    if (rejectTimer.current) window.clearTimeout(rejectTimer.current);
    rejectTimer.current = window.setTimeout(() => {
      /* commit the model first — drawer breakdown bars recompute from it,
         then animate every score that actually moved */
      const targets: [string, number][] = pool
        .filter((c) => proj[c.id] !== scores[c.id])
        .map((c) => [c.id, proj[c.id] - scores[c.id]]);
      setModel(nextModel);
      if (targets.length === 0) return;
      const start: Record<string, number> = {};
      targets.forEach(([cid]) => { start[cid] = scores[cid]; });
      setAdjusting(Object.fromEntries(targets));
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 650);
        const e = 1 - Math.pow(1 - k, 3);
        setScores((s) => {
          const n = { ...s };
          targets.forEach(([cid, d]) => { n[cid] = Math.round(start[cid] + d * e); });
          return n;
        });
        if (k < 1) scoreRaf.current = requestAnimationFrame(step);
        else setAdjusting({});
      };
      scoreRaf.current = requestAnimationFrame(step);
    }, 720);
  };

  const handleInvite = (c: Candidate) => {
    setInvited(true);
    setInvitedIds((s) => new Set(s).add(c.id));
    setEmpMsgs((m) => [...m, { role: 'event', text: `You invited ${c.name} to interview` }]);
    later(() => pushEmpAi(`Invite sent to **[${c.name}](candidate:${c.id})**. I'll draft the intro email and propose slots inside your **${c.overlap}** overlap window.`), 420);
  };

  const TRACKER_ACTION_RESULT: Record<string, string> = {
    'Pick a time slot': 'Calendar opened — 3 slots proposed to the recruiter',
    'Nudge recruiter': "Nudge sent — you'll be notified on reply",
    'View feedback': 'Feedback: looking for 5+ yrs ML production experience',
  };

  const pushAi = (full: string, withMatches = false) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setTyping(true);
    let i = 0;
    setMsgs((m) => [...m, { role: 'ai', text: '', matches: withMatches }]);
    timerRef.current = window.setInterval(() => {
      i += 2;
      const done = i >= full.length;
      setMsgs((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: 'ai', text: full.slice(0, i), matches: withMatches, done };
        return copy;
      });
      if (done) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setTyping(false);
      }
    }, 22);
  };

  const reply = (text: string): string => {
    if (/remote|visa|sponsor|role|match|fit/i.test(text)) return CHAT.answer;
    if (/score|improve|skill|radar/i.test(text))
      return 'Your [Skill Map](board:skillmap) shows **Hard Skills** are strong (**90**). The fastest lift is **Global Readiness**:\n\n- Add a timezone-overlap note\n- Add a 60-second English intro video\n\nI can draft both for you.';
    if (/interview|status|application|track/i.test(text))
      return "Here's your [pipeline](board:tracker):\n\n- **1 confirmed interview** — Frontend Engineer · AI Startup\n- **1 application** awaiting response\n- **[12 new matches](board:matches)** queued\n\nWant me to start interview prep?";
    return 'I can help with [job matches](board:matches), [Skill Map](board:skillmap) improvements, **interview prep**, or [application tracking](board:tracker) — try one of the suggestions below.';
  };

  const send = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || typing) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text }]);
    const r = reply(text);
    window.setTimeout(() => pushAi(r, r === CHAT.answer), 350);
  };

  const FILTERS = ['All', 'Confirmed interview', 'Awaiting Response', 'Application Failed'];
  const shownRows = TRACKER.filter((r) => filter === 'All' || r.status === filter);

  /* employer task status */
  const reWeighting = learning !== null || Object.keys(adjusting).length > 0;
  const empTaskText = drawer
    ? `Reviewing ${drawer.name} · match breakdown open`
    : reWeighting
      ? 'Re-weighting matches from your feedback'
      : invited
        ? 'Invite sent · awaiting candidate reply'
        : rejected.size > 0
          ? 'Decision logged · HireNow is learning'
          : `${shownCandidates.length} candidates ranked · awaiting your review`;

  return (
    <StageFrame>
    <div
      style={{
        position: 'relative',
        fontFamily: FONT,
        background: `linear-gradient(165deg, ${K.bgTop}, ${K.bgBottom})`,
        border: '1px solid rgba(255,255,255,0.65)',
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        boxShadow: SH.four,
      }}
    >
      {/* window bar + view toggle */}
      <div
        className="kora-bar"
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 18px', borderBottom: `1px solid ${K.border}`,
          background: 'rgba(255,255,255,0.72)',
        }}
      >
        {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
          <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
        ))}
        <span className="kora-bar-brand" style={{ marginLeft: 10, fontSize: 11, color: K.textMid, letterSpacing: '0.08em' }}>
          HireNow · Global Tech Hiring
        </span>
        <div
          className="kora-viewtoggle"
          style={{
            marginLeft: 'auto', display: 'flex', gap: 2,
            background: K.cardSoft, borderRadius: 10, padding: 2,
            border: `1px solid ${K.border}`,
          }}
        >
          {(['employer', 'seeker'] as const).map((v) => (
            <button
              key={v}
              onClick={() => { setView(v); setDrawer(null); }}
              style={{
                fontSize: 10.5, fontFamily: FONT, fontWeight: view === v ? 600 : 400,
                color: view === v ? '#fff' : K.textMid,
                background: view === v ? K.indigo : 'transparent',
                border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
                transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`, whiteSpace: 'nowrap',
              }}
            >
              {v === 'employer' ? 'Employer' : 'Job Seeker'}
            </button>
          ))}
        </div>
      </div>

      <div className="kora-split" style={{ display: 'flex', height: 620 }}>
        {/* ===== left: live workbench ===== */}
        <div
          className="kora-wb"
          style={{ flex: '1 1 55%', minWidth: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}
        >
          <div
            className="kora-wb-scroll"
            data-lenis-prevent
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              padding: '16px 16px 14px',
              display: 'flex', flexDirection: 'column', gap: 12,
            }}
          >
          {view === 'employer' ? (
            <>
              <div className="kora-topbar" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: K.textHi, fontFamily: FONT }}>Welcome back, Hiring Team</div>
                  <div style={{ fontSize: 10.5, color: K.textMid, fontFamily: FONT, marginTop: 3 }}>
                    Here are the latest AI-ranked candidates based on your hiring needs
                  </div>
                </div>
                <div style={{ marginLeft: 'auto', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className="kora-press"
                    onClick={() => { setCompareMode((m) => !m); if (compareMode) setCompare([]); }}
                    title="Pick two candidates to compare — Shift-click works too"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      fontSize: 10, fontFamily: FONT, fontWeight: compareMode ? 600 : 400,
                      color: compareMode ? '#fff' : K.textMid,
                      background: compareMode ? K.indigo : K.card,
                      border: `1px solid ${compareMode ? K.indigo : K.border}`,
                      borderRadius: 10, padding: '8px 11px', cursor: 'pointer',
                      boxShadow: SH.one, whiteSpace: 'nowrap',
                      transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}, border-color 0.25s ${EASE_EXPO}`,
                    }}
                  >
                    <GitCompare size={12} />
                    Compare{compare.length > 0 ? ` ${compare.length}/2` : ''}
                  </button>
                  <div style={{ display: 'flex', gap: 2, background: K.card, border: `1px solid ${K.border}`, borderRadius: 10, padding: 2, boxShadow: SH.one }}>
                    {([['grid', LayoutGrid], ['list', List]] as const).map(([mode, Icon]) => (
                      <button
                        key={mode}
                        className="kora-press"
                        onClick={() => setLayout(mode)}
                        aria-label={`${mode} view`}
                        style={{
                          border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', display: 'inline-flex',
                          color: layout === mode ? '#fff' : K.textLow,
                          background: layout === mode ? K.indigo : 'transparent',
                          transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                        }}
                      >
                        <Icon size={12} />
                      </button>
                    ))}
                  </div>
                  <div
                    className="kora-search"
                    style={{
                      flexShrink: 0, minWidth: 150,
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: K.card, border: `1px solid ${K.border}`,
                      borderRadius: 10, padding: '8px 12px',
                      boxShadow: SH.one,
                    }}
                  >
                    <Search size={13} color={K.textLow} />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search skills or roles…"
                      style={{
                        flex: 1, background: 'transparent', border: 'none', outline: 'none',
                        color: K.textHi, fontSize: 11, fontFamily: FONT, minWidth: 0,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* the feedback loop, stated — what the last rejection taught the model */}
              {learning && (
                <div
                  style={{
                    display: 'flex', alignItems: 'center', gap: 7,
                    background: K.indigoDim, border: '1px solid rgba(79,70,229,0.22)',
                    borderRadius: 10, padding: '7px 12px',
                    animation: `kora-pop-in 0.4s ${SPRING} both`,
                  }}
                >
                  <Sparkles size={11} color={K.indigo} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 10, color: K.indigoDeep, fontFamily: FONT }}>
                    <strong>HireNow learned:</strong>&nbsp;{learning}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: 8.5, color: K.textLow, fontFamily: FONT, whiteSpace: 'nowrap' }}>
                    re-weighting matches
                  </span>
                </div>
              )}

              <div
                className={layout === 'grid' ? 'kora-grid' : 'kora-list'}
                style={layout === 'grid'
                  ? { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }
                  : { display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                {shownCandidates.map((c) => {
                  const cardProps = {
                    c,
                    score: scores[c.id] ?? c.score,
                    delta: adjusting[c.id],
                    rejecting: rejectingId === c.id,
                    compareArmed: compareMode,
                    compareIdx: compare.indexOf(c.id),
                    onView: (cc: Candidate) => { setDrawer(cc); setInvited(false); },
                    onAskReject: () => setRejectingId(c.id),
                    onCancelReject: () => setRejectingId(null),
                    onReject: (reason: string) => handleReject(c.id, reason),
                    onToggleCompare: toggleCompare,
                  };
                  return layout === 'grid'
                    ? <EmpCard key={c.id} {...cardProps} />
                    : <EmpRow key={c.id} {...cardProps} />;
                })}
              </div>
              {shownCandidates.length === 0 && (
                <div style={{ fontSize: 12, color: K.textMid, fontFamily: FONT, textAlign: 'center', padding: '40px 0' }}>
                  No candidates match — try a different search.
                </div>
              )}
            </>
          ) : (
            <>
              <div className="kora-seeker-row" style={{ display: 'flex', gap: 12 }}>
                <div ref={skillMapRef} style={{ flex: 1.2, minWidth: 0, ...flashStyle('skillmap') }}>
                  <RadarCard p={1} />
                </div>
                <UploadCard p={1} />
              </div>

              <div
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})`,
                  borderRadius: 12, padding: '10px 14px',
                  boxShadow: SH.indigo,
                }}
              >
                <Sparkles size={14} color="#fff" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 11.5, fontWeight: 600, color: '#fff', fontFamily: FONT }}>{BANNER}</span>
              </div>

              {/* tracker filter tabs */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    className="kora-press"
                    onClick={() => setFilter(f)}
                    style={{
                      fontSize: 10, fontFamily: FONT, fontWeight: filter === f ? 600 : 400,
                      color: filter === f ? '#fff' : K.textMid,
                      background: filter === f ? K.indigo : K.card,
                      border: `1px solid ${filter === f ? K.indigo : K.border}`,
                      borderRadius: 12, padding: '4px 11px', cursor: 'pointer',
                      transition: `color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}, border-color 0.25s ${EASE_EXPO}`,
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div ref={trackerRef} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 2, ...flashStyle('tracker') }}>
                {shownRows.map((r) => (
                  <TrackerRow
                    key={r.title}
                    r={r}
                    enter={1}
                    onAction={(row) => {
                      if (!row.action) return;
                      const result = TRACKER_ACTION_RESULT[row.action] ?? TOAST;
                      showToast(result);
                      setMsgs((m) => [...m, { role: 'ai', text: result, done: true }]);
                    }}
                  />
                ))}
                {shownRows.length === 0 && (
                  <div style={{ fontSize: 11, color: K.textMid, fontFamily: FONT, textAlign: 'center', padding: '16px 0' }}>
                    No applications in this state yet.
                  </div>
                )}
              </div>
            </>
          )}
          </div>

          {/* toast */}
          {toast && (
            <div
              style={{
                position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)',
                ...glassDark,
                color: '#fff',
                borderRadius: 20, padding: '7px 14px',
                display: 'inline-flex', alignItems: 'center', gap: 7,
                fontSize: 10.5, fontFamily: FONT,
                whiteSpace: 'nowrap', zIndex: 6,
                animation: `kora-pop-in 0.45s ${SPRING} both`,
              }}
            >
              <Check size={11} color="#4ADE80" /> {toastText}
            </div>
          )}

          {/* profile drawer */}
          {drawer && (
            <div
              key={drawer.id}
              className="kora-drawer"
              data-lenis-prevent
              style={{
                position: 'absolute', top: 12, right: 12, bottom: 12, width: 400, maxWidth: '80%',
                ...glassLight,
                borderRadius: 16,
                display: 'flex', flexDirection: 'column',
                zIndex: 5, overflowY: 'auto',
                animation: `kora-pop-in 0.55s ${SPRING} both`,
              }}
            >
              {/* 1 · identity + match hero */}
              <div style={{ padding: '14px 16px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <Avatar photo={drawer.photo} initials={drawer.initials} tint={drawer.tint} size={44} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: K.textHi, fontFamily: FONT }}>{drawer.name}</div>
                    <div style={{ fontSize: 10, color: K.textMid, fontFamily: FONT, marginTop: 2 }}>{drawer.loc} · Exp {drawer.exp}</div>
                  </div>
                  {drawerIndex >= 0 && (
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                      <button
                        className="kora-press"
                        onClick={() => goDrawer(-1)}
                        disabled={drawerIndex === 0}
                        aria-label="Previous candidate"
                        style={{ background: 'none', border: 'none', cursor: drawerIndex === 0 ? 'default' : 'pointer', padding: 2, display: 'inline-flex', opacity: drawerIndex === 0 ? 0.3 : 1, transition: `opacity 0.25s ${EASE_EXPO}` }}
                      >
                        <ChevronLeft size={13} color={K.textMid} />
                      </button>
                      <span style={{ fontSize: 9, color: K.textLow, fontFamily: FONT, minWidth: 27, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        {drawerIndex + 1} / {shownCandidates.length}
                      </span>
                      <button
                        className="kora-press"
                        onClick={() => goDrawer(1)}
                        disabled={drawerIndex === shownCandidates.length - 1}
                        aria-label="Next candidate"
                        style={{ background: 'none', border: 'none', cursor: drawerIndex === shownCandidates.length - 1 ? 'default' : 'pointer', padding: 2, display: 'inline-flex', opacity: drawerIndex === shownCandidates.length - 1 ? 0.3 : 1, transition: `opacity 0.25s ${EASE_EXPO}` }}
                      >
                        <ChevronRight size={13} color={K.textMid} />
                      </button>
                    </div>
                  )}
                  <button
                    className="kora-press"
                    onClick={() => setDrawer(null)}
                    style={{ marginLeft: drawerIndex >= 0 ? 6 : 'auto', background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex', flexShrink: 0 }}
                  >
                    <X size={13} color={K.textLow} />
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 14 }}>
                  <span style={{ fontSize: 30, fontWeight: 700, color: K.indigo, fontFamily: FONT, lineHeight: 1 }}>
                    {scores[drawer.id] ?? drawer.score}
                    <span style={{ fontSize: 12, fontWeight: 600, color: K.textLow }}>%</span>
                  </span>
                  <div style={{ flex: 1, paddingBottom: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, letterSpacing: '0.12em', color: K.textLow, fontFamily: FONT, textTransform: 'uppercase', marginBottom: 4 }}>
                      <span>HireNow Match</span>
                      <span>Confidence, not a decision</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 3, background: 'rgba(30,41,59,0.07)' }}>
                      <div style={{ width: `${scores[drawer.id] ?? drawer.score}%`, height: 5, borderRadius: 3, background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})`, animation: `kora-bar-grow 0.7s 0.1s ${SPRING} both` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2 · cross-border facts */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: '0 16px 12px' }}>
                {[
                  { Icon: Clock, label: 'Timezone', value: `GMT+8 · ${drawer.overlap}`, tone: K.textHi },
                  { Icon: Globe, label: 'Visa', value: drawer.visa, tone: drawer.visa.startsWith('No') ? K.green : K.textHi },
                  { Icon: Calendar, label: 'Availability', value: 'In 2 weeks', tone: K.textHi },
                  { Icon: MapPin, label: 'Location', value: drawer.loc, tone: K.textHi },
                ].map(({ Icon, label, value, tone }) => (
                  <div key={label} style={{ background: 'rgba(255,255,255,0.55)', border: `1px solid ${K.border}`, borderRadius: 10, padding: '7px 9px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 8, letterSpacing: '0.12em', textTransform: 'uppercase', color: K.textLow, fontFamily: FONT, marginBottom: 3 }}>
                      <Icon size={9} color={K.textLow} /> {label}
                    </div>
                    <div style={{ fontSize: 10.5, fontWeight: 600, color: tone, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* 3 · explainable match breakdown */}
              <div style={{ padding: '12px 16px 13px', borderTop: `1px solid ${K.border}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  Match Breakdown
                </div>
                {adjustedBreakdown(drawer, model).map((b, i) => (
                  <div key={b.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 10, color: K.textMid, fontFamily: FONT }}>{b.label}</span>
                      <span style={{ fontSize: 10, color: K.indigo, fontFamily: FONT, fontWeight: 600 }}>{b.v}%</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 3, background: 'rgba(30,41,59,0.07)' }}>
                      <div
                        style={{
                          width: `${b.v}%`, height: 5, borderRadius: 3,
                          background: `linear-gradient(90deg, ${K.indigo}, ${K.purple})`,
                          animation: `kora-bar-grow 0.7s ${0.06 * i}s ${SPRING} both`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* 4 · why this match — summary + skill tags */}
              <div style={{ padding: '12px 16px 13px', borderTop: `1px solid ${K.border}` }}>
                <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6 }}>
                  Why this match
                </div>
                <div style={{ fontSize: 10.5, color: K.textMid, fontFamily: FONT, lineHeight: 1.65 }}>{drawer.summary}</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 9 }}>
                  {drawer.tags.map((t) => (
                    <span key={t} style={{ fontSize: 9.5, fontFamily: FONT, color: K.indigoDeep, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.3)', borderRadius: 8, padding: '3px 9px' }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* 5 · decision CTA — pinned to the bottom */}
              <div style={{ marginTop: 'auto', padding: '12px 16px 14px', borderTop: `1px solid ${K.border}` }}>
                <button
                  className="kora-press"
                  onClick={() => !invited && handleInvite(drawer)}
                  style={{
                    width: '100%',
                    fontSize: 11, fontFamily: FONT, fontWeight: 600,
                    color: invited ? K.green : '#FFFFFF',
                    background: invited ? K.greenDim : K.indigo,
                    border: invited ? `1px solid ${K.green}55` : 'none',
                    borderRadius: 10, padding: '9px 0', cursor: 'pointer',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                    transition: `color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}`,
                  }}
                >
                  {invited ? (<><Check size={12} /> Invited</>) : 'Invite to Interview'}
                </button>
              </div>
            </div>
          )}

          {/* compare hint — one pick away from the split view */}
          {compare.length === 1 && (
            <div
              style={{
                position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)',
                ...glassDark, color: '#fff',
                borderRadius: 20, padding: '7px 14px',
                display: 'inline-flex', alignItems: 'center', gap: 8,
                fontSize: 10.5, fontFamily: FONT, whiteSpace: 'nowrap', zIndex: 5,
                animation: `kora-pop-in 0.45s ${SPRING} both`,
              }}
            >
              <GitCompare size={11} color="#C7D2FE" />
              {[...CANDIDATES, REPLACEMENT].find((x) => x.id === compare[0])?.name} selected — pick one more to compare
              <button
                onClick={() => { setCompare([]); setCompareMode(false); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', padding: 1 }}
              >
                <X size={11} color="rgba(255,255,255,0.75)" />
              </button>
            </div>
          )}

          {/* compare drawer — two profiles, one decision */}
          {comparePair.length === 2 && cmpA && cmpB && (
              <div
                className="kora-drawer"
                data-lenis-prevent
                style={{
                  position: 'absolute', top: 12, right: 12, bottom: 12, width: 560, maxWidth: '92%',
                  ...glassLight,
                  borderRadius: 16,
                  display: 'flex', flexDirection: 'column',
                  zIndex: 6, overflowY: 'auto',
                  animation: `kora-pop-in 0.55s ${SPRING} both`,
                }}
              >
                {/* header */}
                <div style={{ padding: '13px 16px 11px', borderBottom: `1px solid ${K.border}`, display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span
                    style={{
                      width: 26, height: 26, borderRadius: 13, flexShrink: 0,
                      background: `linear-gradient(135deg, ${K.indigo}, ${K.purple})`,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: SH.indigo,
                    }}
                  >
                    <GitCompare size={12} color="#fff" />
                  </span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: K.textHi, fontFamily: FONT }}>Candidate Comparison</div>
                    <div style={{ fontSize: 9, color: K.textLow, fontFamily: FONT, marginTop: 1 }}>Side by side · you decide</div>
                  </div>
                  <button
                    className="kora-press"
                    onClick={() => { setCompare([]); setCompareMode(false); }}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex', flexShrink: 0 }}
                  >
                    <X size={13} color={K.textLow} />
                  </button>
                </div>

                {/* identity — two columns, leader called out */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                  {[cmpA, cmpB].map((c, idx) => {
                    const sc = idx === 0 ? cmpSa : cmpSb;
                    const leads = (idx === 0) === cmpSa >= cmpSb;
                    const inv = invitedIds.has(c.id);
                    return (
                      <div key={c.id} style={{ padding: '12px 14px', borderLeft: idx === 1 ? `1px solid ${K.border}` : 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <Avatar photo={c.photo} initials={c.initials} tint={c.tint} size={36} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: K.textHi, fontFamily: FONT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                            <div style={{ fontSize: 9, color: K.textLow, fontFamily: FONT, marginTop: 2 }}>{c.loc} · Exp {c.exp}</div>
                          </div>
                        </div>
                        <div style={{ marginTop: 9, display: 'flex', alignItems: 'baseline', gap: 7 }}>
                          <span style={{ fontSize: 24, fontWeight: 700, color: leads ? K.indigo : K.textMid, fontFamily: FONT, lineHeight: 1 }}>
                            {sc}<span style={{ fontSize: 11, fontWeight: 600, color: K.textLow }}>%</span>
                          </span>
                          {leads && cmpSa !== cmpSb && (
                            <span style={{ fontSize: 8.5, fontWeight: 700, color: K.green, fontFamily: FONT, letterSpacing: '0.06em' }}>
                              LEADS BY {Math.abs(cmpSa - cmpSb)} PTS
                            </span>
                          )}
                        </div>
                        <button
                          className="kora-press"
                          onClick={() => {
                            if (!inv) handleInvite(c);
                          }}
                          style={{
                            marginTop: 9, width: '100%',
                            fontSize: 10, fontFamily: FONT, fontWeight: 600,
                            color: inv ? K.green : '#FFFFFF',
                            background: inv ? K.greenDim : K.indigo,
                            border: inv ? `1px solid ${K.green}55` : 'none',
                            borderRadius: 8, padding: '6px 0', cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                            transition: `color 0.3s ${EASE_EXPO}, background-color 0.3s ${EASE_EXPO}, border-color 0.3s ${EASE_EXPO}`,
                          }}
                        >
                          {inv ? (<><Check size={10} /> Invited</>) : 'Invite to Interview'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* head-to-head breakdown — tornado bars, winner takes the gradient */}
                <div style={{ padding: '11px 14px 12px', borderTop: `1px solid ${K.border}` }}>
                  <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 8 }}>
                    Match Breakdown · Head to Head
                  </div>
                  {adjustedBreakdown(cmpA, model).map((ba, i) => {
                    const bb = adjustedBreakdown(cmpB, model)[i];
                    if (!bb) return null;
                    const aWins = ba.v >= bb.v;
                    return (
                      <div key={ba.label} style={{ marginBottom: 7 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, fontFamily: FONT }}>
                          <span style={{ width: 26, textAlign: 'right', fontSize: 9.5, fontWeight: aWins ? 700 : 400, color: aWins ? K.indigo : K.textLow }}>{ba.v}</span>
                          <span style={{ fontSize: 9.5, color: K.textMid }}>{ba.label}</span>
                          <span style={{ width: 26, fontSize: 9.5, fontWeight: !aWins ? 700 : 400, color: !aWins ? K.indigo : K.textLow }}>{bb.v}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
                            <div style={{ width: `${ba.v}%`, height: 5, borderRadius: 3, background: aWins ? `linear-gradient(90deg, ${K.purple}, ${K.indigo})` : 'rgba(30,41,59,0.16)', animation: `kora-bar-grow 0.7s ${0.05 * i}s ${SPRING} both` }} />
                          </div>
                          <div style={{ width: 1, alignSelf: 'stretch', background: K.border }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ width: `${bb.v}%`, height: 5, borderRadius: 3, background: !aWins ? `linear-gradient(90deg, ${K.indigo}, ${K.purple})` : 'rgba(30,41,59,0.16)', animation: `kora-bar-grow 0.7s ${0.05 * i}s ${SPRING} both` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* cross-border facts — two values, one label */}
                <div style={{ padding: '11px 14px 12px', borderTop: `1px solid ${K.border}` }}>
                  <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>
                    Cross-border Facts
                  </div>
                  {([
                    ['Timezone', `GMT+8 · ${cmpA.overlap}`, `GMT+8 · ${cmpB.overlap}`, K.textHi, K.textHi],
                    ['Visa', cmpA.visa, cmpB.visa, cmpA.visa.startsWith('No') ? K.green : K.textHi, cmpB.visa.startsWith('No') ? K.green : K.textHi],
                    ['Availability', 'In 2 weeks', 'In 2 weeks', K.textHi, K.textHi],
                    ['Location', cmpA.loc, cmpB.loc, K.textHi, K.textHi],
                  ] as const).map(([label, va, vb, ta, tb]) => (
                    <div key={label} style={{ display: 'grid', gridTemplateColumns: '1fr 92px 1fr', gap: 6, padding: '5px 0' }}>
                      <span style={{ fontSize: 10, color: ta, fontWeight: 600, textAlign: 'right', fontFamily: FONT }}>{va}</span>
                      <span style={{ fontSize: 8, color: K.textLow, textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'center', alignSelf: 'center', fontFamily: FONT }}>{label}</span>
                      <span style={{ fontSize: 10, color: tb, fontWeight: 600, fontFamily: FONT }}>{vb}</span>
                    </div>
                  ))}
                </div>

                {/* skill tags */}
                <div style={{ padding: '11px 14px 13px', borderTop: `1px solid ${K.border}` }}>
                  <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 7 }}>
                    Skill Overlap
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[cmpA, cmpB].map((c) => (
                      <div key={c.id} style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {c.tags.map((t) => (
                          <span key={t} style={{ fontSize: 9, fontFamily: FONT, color: K.indigoDeep, background: 'rgba(79,70,229,0.07)', border: '1px solid rgba(79,70,229,0.3)', borderRadius: 8, padding: '2px 8px' }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 'auto', padding: '10px 16px 12px', borderTop: `1px solid ${K.border}`, fontSize: 8.5, color: K.textLow, textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: FONT }}>
                  Confidence, not a decision — HireNow explains, you decide
                </div>
              </div>
          )}
        </div>

        {/* ===== right: agent pane — task status + HireNow conversation ===== */}
        <div
          className="kora-agent"
          style={{
            flex: '0 0 380px', minWidth: 0,
            borderLeft: `1px solid ${K.border}`,
            background: 'rgba(255,255,255,0.45)',
            display: 'flex', flexDirection: 'column',
          }}
        >
          {/* nora presence header — an agent you talk to, not a stepper */}
          <div style={{ padding: '12px 16px', borderBottom: `1px solid ${K.border}`, background: 'rgba(255,255,255,0.5)' }}>
            <style>{'@keyframes kora-presence { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(0.72); opacity: 0.65; } }'}</style>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <span style={{ position: 'relative', flexShrink: 0 }}>
                <span style={{ display: 'inline-flex', borderRadius: 9, boxShadow: SH.indigo }}>
                  <HireNowMark size={30} />
                </span>
                <span
                  style={{
                    position: 'absolute', bottom: -1, right: -1,
                    width: 9, height: 9, borderRadius: 5,
                    background: K.green, border: '2px solid #FFFFFF', boxSizing: 'content-box',
                    animation: typing || empTyping || reWeighting ? 'kora-presence 1.1s ease-in-out infinite' : 'none',
                  }}
                />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <HireNowLogo variant="light" size={12.5} mark={false} />
                  <span
                    style={{
                      fontSize: 8, fontWeight: 600, color: K.indigo, background: K.indigoDim,
                      borderRadius: 5, padding: '2px 6px', letterSpacing: '0.08em', fontFamily: FONT,
                    }}
                  >
                    AI AGENT
                  </span>
                </div>
                <div style={{ fontSize: 10, color: K.textMid, fontFamily: FONT, marginTop: 2, lineHeight: 1.5 }}>
                  {view === 'employer' ? empTaskText : typing ? 'HireNow is typing…' : 'Working your pipeline — matches, applications, interview prep'}
                </div>
              </div>
              {view === 'employer' && (
                <span style={{ marginLeft: 'auto', fontSize: 9, color: K.textLow, fontFamily: FONT, whiteSpace: 'nowrap', textAlign: 'right', lineHeight: 1.6 }}>
                  {shownCandidates.length} ranked · {rejected.size} rejected{invited ? ' · 1 invited' : ''}
                </span>
              )}
            </div>
            {view === 'seeker' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 9 }}>
                {[
                  { t: '12 new matches', c: K.indigo, bg: K.indigoDim },
                  { t: '10+ auto-applied', c: K.purple, bg: K.purpleDim },
                  { t: '1 interview confirmed', c: K.green, bg: K.greenDim },
                ].map((kpi) => (
                  <span
                    key={kpi.t}
                    style={{
                      fontSize: 9.5, fontFamily: FONT, fontWeight: 600, color: kpi.c,
                      background: kpi.bg, borderRadius: 8, padding: '3px 9px', whiteSpace: 'nowrap',
                    }}
                  >
                    {kpi.t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* conversation */}
          <div
            ref={scrollRef}
            className="kora-agent-scroll"
            data-lenis-prevent
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: 8,
              padding: '12px 14px',
            }}
          >
            {view === 'employer' ? (
              <>
                {empMsgs.map((m, i) =>
                  m.role === 'event' ? (
                    <div key={i} style={{ textAlign: 'center', animation: `kora-pop-in 0.4s ${SPRING} both` }}>
                      <span
                        style={{
                          fontSize: 9.5, fontFamily: FONT, color: K.textMid,
                          background: K.cardSoft, border: `1px solid ${K.border}`,
                          borderRadius: 10, padding: '3px 11px', display: 'inline-block',
                        }}
                      >
                        {m.text}
                      </span>
                    </div>
                  ) : (
                    <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 7, alignItems: 'flex-end' }}>
                      {m.role === 'ai' && (
                        <span
                          style={{
                            width: 18, height: 18, borderRadius: 9, flexShrink: 0,
                            background: `linear-gradient(135deg, ${K.indigo}, ${K.purple})`,
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <Sparkles size={9} color="#fff" />
                        </span>
                      )}
                      <div
                        style={{
                          maxWidth: '88%',
                          background: m.role === 'user' ? K.indigoDim : K.card,
                          border: `1px solid ${m.role === 'user' ? 'rgba(79,70,229,0.25)' : K.border}`,
                          borderRadius: m.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                          padding: '6px 11px 6px',
                          fontSize: 11.5, color: K.textHi, fontFamily: FONT, lineHeight: 1.5,
                          boxShadow: SH.one,
                          animation: `kora-pop-in 0.4s ${SPRING} both`,
                        }}
                      >
                        {m.role === 'ai' && (
                          <div style={{ fontSize: 8.5, fontWeight: 700, color: K.indigo, fontFamily: FONT, letterSpacing: '0.1em', marginBottom: 2 }}>NORA</div>
                        )}
                        {m.role === 'ai' ? <KoraMarkdown text={m.text} onOpen={openChatLink} /> : m.text}
                      </div>
                    </div>
                  )
                )}
                {empTyping && <div style={{ fontSize: 10, color: K.textLow, fontFamily: FONT }}>HireNow is typing…</div>}
                {empMsgs.length <= 1 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                    {['Who fits the React role best?', 'Who needs visa sponsorship?', 'Compare timezone overlap'].map((s) => (
                      <button
                        key={s}
                        className="kora-press"
                        onClick={() => empSend(s)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          fontSize: 10, fontFamily: FONT, color: K.indigoDeep,
                          background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.35)',
                          borderRadius: 13, padding: '5px 11px', cursor: 'pointer',
                        }}
                      >
                        <Search size={9} color={K.indigo} />{s}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {msgs.map((m, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 7, alignItems: 'flex-end' }}>
                      {m.role === 'ai' && (
                        <span
                          style={{
                            width: 18, height: 18, borderRadius: 9, flexShrink: 0,
                            background: `linear-gradient(135deg, ${K.indigo}, ${K.purple})`,
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <Sparkles size={9} color="#fff" />
                        </span>
                      )}
                      <div
                        style={{
                          maxWidth: '88%',
                          background: m.role === 'user' ? K.indigoDim : K.card,
                          border: `1px solid ${m.role === 'user' ? 'rgba(79,70,229,0.25)' : K.border}`,
                          borderRadius: m.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                          padding: '6px 11px 6px',
                          fontSize: 11.5, color: K.textHi, fontFamily: FONT, lineHeight: 1.5,
                          boxShadow: SH.one,
                          animation: `kora-pop-in 0.4s ${SPRING} both`,
                        }}
                      >
                        {m.role === 'ai' && (
                          <div style={{ fontSize: 8.5, fontWeight: 700, color: K.indigo, fontFamily: FONT, letterSpacing: '0.1em', marginBottom: 2 }}>NORA</div>
                        )}
                        {m.role === 'ai' ? <KoraMarkdown text={m.text} onOpen={openChatLink} /> : m.text}
                      </div>
                    </div>
                    {m.role === 'ai' && m.matches && m.done && (
                      <>
                        <div ref={matchesRef} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 2, ...flashStyle('matches') }}>
                          {MATCHES.map((j, k) => (
                            <div key={j.title} style={{ animation: `kora-pop-in 0.5s ${0.12 * k}s ${SPRING} both` }}>
                              <MatchCard j={j} enter={1} />
                            </div>
                          ))}
                        </div>
                        <div
                          style={{
                            fontSize: 10, fontFamily: FONT, fontWeight: 600, color: K.indigo,
                            display: 'inline-flex', alignItems: 'center', gap: 3, paddingLeft: 2, cursor: 'pointer',
                            animation: `kora-pop-in 0.45s 0.4s ${SPRING} both`,
                          }}
                        >
                          View all 12 matches <ChevronRight size={11} />
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {typing && <div style={{ fontSize: 10, color: K.textLow, fontFamily: FONT }}>HireNow is typing…</div>}
                {msgs.length === 0 && (
                  <>
                    <div style={{
                      background: K.card, border: `1px solid ${K.border}`, borderRadius: 12,
                      padding: '11px 12px 6px', boxShadow: SH.one,
                    }}>
                      <div style={{ fontSize: 11, color: K.textMid, fontFamily: FONT, lineHeight: 1.5, marginBottom: 6 }}>
                        Meet <strong style={{ color: K.indigo }}>HireNow</strong> — your AI career agent. The more you share, the better your matches.
                      </div>
                      {[
                        { Icon: Globe, t: 'Finds visa-friendly remote roles across timezones' },
                        { Icon: Sparkles, t: 'Sharpens your Skill Map and lifts your match score' },
                        { Icon: Clock, t: 'Tracks every application in one timeline' },
                      ].map(({ Icon, t }, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: `1px solid ${K.border}` }}>
                          <span style={{
                            width: 18, height: 18, borderRadius: 5, background: K.indigoDim, flexShrink: 0,
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Icon size={10} color={K.indigo} />
                          </span>
                          <span style={{ fontSize: 10, color: K.textMid, fontFamily: FONT }}>{t}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { Icon: Globe, s: 'Find remote roles with visa sponsorship' },
                        { Icon: Sparkles, s: 'How do I improve my score?' },
                        { Icon: Clock, s: "What's my application status?" },
                      ].map(({ Icon, s }) => (
                        <button
                          key={s}
                          className="kora-press"
                          onClick={() => send(s)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            fontSize: 10, fontFamily: FONT, color: K.indigoDeep,
                            background: 'rgba(79,70,229,0.06)', border: `1px solid rgba(79,70,229,0.35)`,
                            borderRadius: 13, padding: '5px 11px', cursor: 'pointer',
                          }}
                        >
                          <Icon size={9} color={K.indigo} />{s}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* input */}
          <div style={{ padding: '8px 14px 10px', borderTop: `1px solid ${K.border}`, background: 'rgba(255,255,255,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, ...glassLight, borderRadius: 10, padding: '7px 12px', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(30,41,59,0.04), 0 6px 16px rgba(30,41,59,0.06)' }}>
              <span title={view === 'employer' ? '上傳 JD' : '上傳簡歷'} style={{ display: 'inline-flex', flexShrink: 0, cursor: 'pointer' }}>
                <Paperclip size={12} color={K.textLow} />
              </span>
              <input
                value={view === 'employer' ? empInput : input}
                onChange={(e) => (view === 'employer' ? setEmpInput(e.target.value) : setInput(e.target.value))}
                onKeyDown={(e) => e.key === 'Enter' && (view === 'employer' ? empSend() : send())}
                placeholder={view === 'employer' ? 'Ask HireNow about the candidates…' : 'Ask HireNow anything…'}
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  color: K.textHi, fontSize: 11, fontFamily: FONT, minWidth: 0,
                }}
              />
              <Mic size={12} color={K.textLow} />
              <button
                className="kora-press"
                onClick={() => (view === 'employer' ? empSend() : send())}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
              >
                <SendHorizonal size={12} color={K.indigo} />
              </button>
            </div>
            {view === 'seeker' && (
              <div style={{ fontSize: 8, color: K.textLow, fontFamily: FONT, textAlign: 'center', marginTop: 5 }}>{CHAT.disclaimer}</div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes kora-pop-in {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes kora-flash-pop {
          0% { transform: scale(0.985); }
          45% { transform: scale(1.02); }
          100% { transform: scale(1); }
        }
        @keyframes kora-bar-grow {
          from { width: 0; }
        }
        .kora-press {
          transition: transform 0.55s ${SPRING};
        }
        .kora-press:active {
          transform: scale(0.96);
          transition-duration: 0.07s;
        }
        /* no overscroll-behavior:contain — inner panes scroll while they can,
           then hand the gesture back to the page instead of trapping it */
        .kora-wb-scroll, .kora-agent-scroll { -webkit-overflow-scrolling: touch; }
        /* reserve clearance for the detail page's floating collapse pill
           (absolute, top:10 right:10, ~95px CN / ~135px EN) so the view
           toggle is never covered — applies at every width above 520 */
        .kora-viewtoggle { margin-right: 148px; }
        @media (max-width: 767px) {
          /* !important: the brand span's inline styles would otherwise keep
             it visible, crowding the toggle under the collapse pill */
          .kora-bar-brand { display: none !important; }
        }
        @media (max-width: 520px) {
          /* two-row bar — the view toggle takes row 2 so row 1's right
             side stays free for the floating collapse pill; margin-top
             pushes row 2 below the pill's ~41px-tall float zone */
          .kora-bar { flex-wrap: wrap; }
          .kora-viewtoggle { flex: 1 1 100%; order: 2; margin-right: 0; margin-left: 0 !important; margin-top: 24px; }
        }
        @media (max-width: 767px) {
          .kora-split { flex-direction: column; height: auto !important; }
          .kora-agent {
            order: 1; flex: none !important;
            border-left: none !important;
            border-bottom: 1px solid ${K.border} !important;
          }
          .kora-agent-scroll { max-height: 46vh; }
          .kora-wb { order: 2; max-height: 58vh !important; }
        }
        @media (max-width: 720px) {
          .kora-grid { grid-template-columns: 1fr !important; gap: 8px !important; }
          .kora-summary { display: none; }
          .kora-topbar { flex-direction: column; align-items: stretch !important; gap: 8px !important; }
          /* let the toolbar wrap: Compare + grid/list on one row, search on its own */
          .kora-topbar > div:last-child { margin-left: 0 !important; min-width: 0 !important; flex-wrap: wrap; }
          .kora-search { flex: 1 1 100% !important; min-width: 0 !important; }
          .kora-seeker-row { flex-direction: column; }
          .kora-upload-card { display: none !important; }
          .kora-drawer { width: 82% !important; }
          .kora-track-time { display: none; }
          .kora-row-facts { display: none !important; }
          .kora-row-summary { display: none; }
        }
      `}</style>
    </div>
    </StageFrame>
  );
}
