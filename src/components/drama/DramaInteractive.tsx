import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Check, CheckCheck, Clapperboard, Download, Film, Lock, Play, Settings2, ShieldCheck, Sparkles, User, X,
} from 'lucide-react';
import { DramaMark } from './DramaBoard';
import StageFrame from '../StageFrame';
import { useIsMobile } from '../../hooks/useIsMobile';
import {
  D, FONT, MONO, IDEA, ACTS, TREATMENT, DIRECTOR_STEPS, LEAD, CAST, SHOTS,
  STORYBOARD_STEPS, QC, QC_FIX, COMPOSE_STEPS, EXPORT, GATES, DRX_BODY_H,
} from './dramaData';

/**
 * Interactive 剧创 AI — Claude-artifacts style split pane:
 *   LEFT  · live workbench — the episode grows here: the one-line idea sits on
 *           top; treatment, cast, storyboard, timeline/QC and export cards land
 *           one by one, each sealed by an explicit human approval gate.
 *   RIGHT · director agent pane — project status + the running conversation:
 *           the AI narrates every step, argues its recommendations (which look,
 *           why the half-line), and never advances the pipeline without a gate.
 * The visitor plays the producer: five gates, five放行 — AI 执行，人做决定。
 */

const EASE_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SH_CARD = '0 1px 2px rgba(0,0,0,0.22), 0 5px 14px rgba(0,0,0,0.18)';

type ExportSettings = {
  aspect: '9:16' | '16:9';
  resolution: '1080P' | '2K' | '4K';
  codec: 'H.264' | 'H.265';
  fps: '24' | '30' | '60';
  captions: '内嵌字幕' | '独立 SRT' | '不含字幕';
  container: 'MP4' | 'MOV';
  fileName: string;
};

const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  aspect: '9:16', resolution: '2K', codec: 'H.264', fps: '30', captions: '内嵌字幕', container: 'MP4',
  fileName: '她的第二人生-第1集-验证样片',
};

const exportSpec = (settings: ExportSettings) => [
  `${settings.aspect} ${settings.aspect === '9:16' ? '竖屏' : '横屏'}`,
  `${settings.resolution} · ${settings.codec}`,
  `${settings.fps} FPS`,
  settings.captions,
];

function ExportSettingsPanel({
  value, onChange, onClose,
}: {
  value: ExportSettings;
  onChange: (patch: Partial<ExportSettings>) => void;
  onClose: () => void;
}) {
  const selectStyle: CSSProperties = {
    width: '100%', minHeight: 34, padding: '0 9px', borderRadius: 7,
    border: `1px solid ${D.border}`, background: 'rgba(3,13,27,0.76)', color: D.textHi,
    font: `500 10.5px ${FONT}`, outline: 'none', cursor: 'pointer',
  };
  const labelStyle: CSSProperties = { display: 'grid', gap: 5, color: D.textLow, fontSize: 9, letterSpacing: '0.04em' };

  return (
    <section
      aria-label="导出设置"
      style={{ padding: 12, borderRadius: 10, background: 'rgba(4,15,31,0.54)', border: `1px solid ${D.border}`, animation: `drx-in 0.26s ${EASE_EXPO} both` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div><div style={{ color: D.textHi, fontSize: 11.5, fontWeight: 650 }}>导出设置</div><div style={{ marginTop: 2, color: D.textLow, fontSize: 9 }}>仅影响新生成的交付文件</div></div>
        <button aria-label="关闭导出设置" onClick={onClose} className="drx-press" style={{ width: 28, height: 28, display: 'grid', placeItems: 'center', border: 0, borderRadius: 7, color: D.textMid, background: 'transparent', cursor: 'pointer' }}><X size={15} /></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        <label style={labelStyle}>画幅<select aria-label="导出画幅" value={value.aspect} onChange={(event) => onChange({ aspect: event.target.value as ExportSettings['aspect'] })} style={selectStyle}><option value="9:16">9:16 竖屏</option><option value="16:9">16:9 横屏</option></select></label>
        <label style={labelStyle}>清晰度<select aria-label="导出清晰度" value={value.resolution} onChange={(event) => onChange({ resolution: event.target.value as ExportSettings['resolution'] })} style={selectStyle}><option value="1080P">1080P</option><option value="2K">2K</option><option value="4K">4K</option></select></label>
        <label style={labelStyle}>帧率<select aria-label="导出帧率" value={value.fps} onChange={(event) => onChange({ fps: event.target.value as ExportSettings['fps'] })} style={selectStyle}><option value="24">24 FPS</option><option value="30">30 FPS</option><option value="60">60 FPS</option></select></label>
        <label style={labelStyle}>编码<select aria-label="导出编码" value={value.codec} onChange={(event) => onChange({ codec: event.target.value as ExportSettings['codec'] })} style={selectStyle}><option value="H.264">H.264</option><option value="H.265">H.265 / HEVC</option></select></label>
        <label style={labelStyle}>字幕<select aria-label="字幕交付方式" value={value.captions} onChange={(event) => onChange({ captions: event.target.value as ExportSettings['captions'] })} style={selectStyle}><option value="内嵌字幕">内嵌字幕</option><option value="独立 SRT">独立 SRT</option><option value="不含字幕">不含字幕</option></select></label>
        <label style={labelStyle}>容器<select aria-label="导出容器" value={value.container} onChange={(event) => onChange({ container: event.target.value as ExportSettings['container'] })} style={selectStyle}><option value="MP4">MP4</option><option value="MOV">MOV</option></select></label>
      </div>
      <label style={{ ...labelStyle, marginTop: 9 }}>文件名<input aria-label="导出文件名" value={value.fileName} onChange={(event) => onChange({ fileName: event.target.value })} style={{ ...selectStyle, cursor: 'text' }} /></label>
      <div style={{ marginTop: 9, color: D.textLow, fontSize: 8.8, lineHeight: 1.45 }}>时长 60.0 秒由已批准时间线决定；如需变更，请回到合成与质检阶段调整。</div>
    </section>
  );
}

const fmtTime = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ---------- chat bubble ---------- */

function Bubble({
  role, time, children,
}: {
  role: 'user' | 'ai';
  time?: string;
  children: React.ReactNode;
}) {
  const isUser = role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', animation: `drx-in 0.45s ${EASE_EXPO} both` }}>
      <div
        style={{
          maxWidth: '92%',
          background: isUser ? D.accentDim : D.bgCard,
          border: `1px solid ${isUser ? D.accent + '44' : D.borderSoft}`,
          borderLeft: isUser ? undefined : `2px solid ${D.accent}66`,
          borderRadius: isUser ? '8px 8px 3px 8px' : '8px 8px 8px 3px',
          padding: '7px 12px 7px',
          fontSize: 12.5, color: D.textHi, fontFamily: FONT, lineHeight: 1.5,
          boxShadow: SH_CARD,
        }}
      >
        <div style={{
          fontFamily: `'Geist', 'Noto Sans SC', 'PingFang SC', sans-serif`,
          fontSize: 11, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 3,
          color: isUser ? D.textLow : D.accent,
          display: 'flex', alignItems: 'baseline', gap: 6,
        }}>
          <span>{isUser ? '制片人 · 你' : '导演 Agent'}</span>
          {time && <span style={{ fontFamily: FONT, fontSize: 8.5, fontWeight: 400, color: D.textLow, letterSpacing: '0.06em' }}>{time}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- AI typing indicator ---------- */

function Typing() {
  return (
    <div style={{ display: 'flex', animation: `drx-in 0.3s ${EASE_EXPO} both` }}>
      <div
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: D.bgCard, border: `1px solid ${D.borderSoft}`,
          borderLeft: `2px solid ${D.accent}66`, borderRadius: '8px 8px 8px 3px',
          padding: '10px 14px', boxShadow: SH_CARD,
        }}
      >
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            style={{
              width: 5, height: 5, borderRadius: 3, background: D.accent,
              animation: `drx-typing 1.05s ${0.16 * d}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- narrated generation checklist inside a bubble ---------- */

function StepList({ steps, genStep, finished }: { steps: string[]; genStep: number; finished: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 7 }}>
      {steps.map((s, i) => {
        const done = finished || genStep > i;
        const active = !finished && genStep === i;
        if (!finished && genStep < i) return null;
        return (
          <span
            key={s}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              fontSize: 11, color: done ? D.textMid : D.textHi,
              animation: `drx-in 0.4s ${EASE_EXPO} both`,
            }}
          >
            {done ? (
              <Check size={11} color={D.accent} style={{ flexShrink: 0 }} />
            ) : (
              <span
                style={{
                  width: 11, height: 11, borderRadius: 6, flexShrink: 0,
                  border: `1.5px solid ${D.accent}`, borderTopColor: 'transparent',
                  animation: 'drx-spin 0.8s linear infinite',
                  boxSizing: 'border-box',
                }}
              />
            )}
            <span style={{ opacity: active || done ? 1 : 0.6 }}>{s}</span>
          </span>
        );
      })}
    </div>
  );
}

/* ---------- workbench gate row: hint + approve button ---------- */

function GateRow({
  enabled, approved, cta, doneText, onApprove,
}: {
  enabled: boolean;
  approved: boolean;
  cta: string;
  doneText: string;
  onApprove: () => void;
}) {
  return (
    <div
      className="drx-confirm-row"
      style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}
    >
      <span style={{ fontSize: 9.5, color: approved ? D.accent : D.textLow, letterSpacing: '0.04em', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        {approved ? <CheckCheck size={11} /> : <Lock size={10} />}
        {approved ? doneText : GATES.hint}
      </span>
      <button
        onClick={onApprove}
        disabled={!enabled || approved}
        className="drx-press"
        style={{
          marginLeft: 'auto',
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
          color: approved ? D.accent : enabled ? D.textHi : D.textLow,
          background: approved ? 'transparent' : enabled ? D.blue : 'rgba(255,255,255,0.07)',
          border: `1px solid ${approved ? D.accent + '66' : 'transparent'}`,
          borderRadius: 10, padding: '7px 16px',
          cursor: enabled && !approved ? 'pointer' : 'default',
          transition: `all 0.3s ${EASE_EXPO}`,
          whiteSpace: 'nowrap',
        }}
      >
        {approved ? (<><Check size={12} /> 已放行</>) : cta}
      </button>
    </div>
  );
}

/* ---------- shot row in the storyboard card ---------- */

function ShotRow({ index, approved }: { index: number; approved: boolean }) {
  const s = SHOTS[index];
  return (
    <div
      style={{
        display: 'flex', gap: 10, alignItems: 'flex-start',
        background: 'rgba(0,0,0,0.18)',
        border: `1px solid ${s.note ? D.accent + '33' : D.borderSoft}`,
        borderRadius: 10, padding: '8px 11px',
        animation: `drx-row-in 0.5s ${EASE_EXPO} both`,
      }}
    >
      <span
        style={{
          flexShrink: 0, marginTop: 1,
          fontSize: 9.5, fontFamily: MONO, fontWeight: 700,
          color: approved ? '#0E0A04' : D.accent,
          background: approved ? D.accent : D.accentDim,
          border: `1px solid ${D.accent}55`,
          borderRadius: 6, padding: '2px 7px',
          transition: `all 0.35s ${EASE_EXPO}`,
        }}
      >
        {s.id}
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>{s.title}</span>
          <span className="drx-shotmeta" style={{ fontSize: 9, color: D.textLow, fontFamily: MONO, whiteSpace: 'nowrap' }}>
            {s.size} · {s.move} · {s.secs}s
          </span>
          {approved && (
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: D.accent, whiteSpace: 'nowrap' }}>
              <Check size={9} /> 已批准
            </span>
          )}
        </div>
        <div style={{ fontSize: 11, color: D.textMid, lineHeight: 1.6, marginTop: 3 }}>{s.desc}</div>
        {s.line && (
          <div style={{ fontSize: 11, color: D.accent, lineHeight: 1.6, marginTop: 2, borderLeft: `2px solid ${D.accent}55`, paddingLeft: 8 }}>
            「{s.line}」
          </div>
        )}
        {s.note && (
          <div style={{ fontSize: 9.5, color: D.info, marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={9} style={{ flexShrink: 0 }} /> {s.note}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- main ---------- */

export default function DramaInteractive() {
  const isMobile = useIsMobile();
  const [stage, setStage] = useState(0); // 0 idea · 1 treatment · 2 cast · 3 storyboard · 4 compose · 5 export
  const [gates, setGates] = useState(0); // approved gates 0..5
  const [acks, setAcks] = useState(0);   // gate-acknowledgement bubbles shown
  const [typing, setTyping] = useState(false);
  const [introShown, setIntroShown] = useState(false);
  const [goCueShown, setGoCueShown] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [actsShown, setActsShown] = useState(0);
  const [candsShown, setCandsShown] = useState(0);
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const [shotsShown, setShotsShown] = useState(0);
  const [s03TipShown, setS03TipShown] = useState(false);
  const [tlShown, setTlShown] = useState(0);
  const [qcShown, setQcShown] = useState(0);
  const [exporting, setExporting] = useState<'idle' | 'running' | 'done'>('idle');
  const [exported, setExported] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportSettingsOpen, setExportSettingsOpen] = useState(false);
  const [exportSettings, setExportSettings] = useState<ExportSettings>(DEFAULT_EXPORT_SETTINGS);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const wbScrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  /* message-clock anchor — lazy initializer keeps render pure */
  const [t0] = useState(() => Date.now());

  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)); }, []);

  /* keep both panes pinned to their newest artifact / message */
  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [introShown, goCueShown, typing, stage, genStep, actsShown, candsShown, shotsShown, s03TipShown, tlShown, qcShown, acks, exporting, exported]);
  useEffect(() => {
    wbScrollRef.current?.scrollTo({ top: 99999, behavior: 'smooth' });
  }, [stage, actsShown, candsShown, shotsShown, tlShown, qcShown, exporting, exported]);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  /* opening beat: the producer's one-liner is already on the table;
     the director agent reads it and answers */
  const kickOff = () => {
    later(() => setTyping(true), 500);
    later(() => { setIntroShown(true); setTyping(false); }, 1300);
    later(() => setGoCueShown(true), 1600);
  };
  useEffect(kickOff, []);

  /* ---------- pipeline ---------- */

  const startPipeline = () => {
    if (stage !== 0) return;
    setStage(1);
    setGenStep(0);
    setActsShown(0);
    DIRECTOR_STEPS.forEach((_, i) => later(() => setGenStep(i + 1), 500 + i * 620));
    ACTS.forEach((_, i) => later(() => setActsShown(i + 1), 460 + i * 540));
  };

  const approveG1 = () => {
    if (stage !== 1 || actsShown < ACTS.length || gates !== 0) return;
    setGates(1);
    setAcks(1);
    later(() => { setStage(2); setCandsShown(0); }, 700);
    CAST.forEach((_, i) => later(() => setCandsShown(i + 1), 1350 + i * 580));
  };

  const lockCast = () => {
    if (stage !== 2 || !chosen || gates !== 1) return;
    setGates(2);
    setAcks(2);
    later(() => { setStage(3); setGenStep(0); setShotsShown(0); }, 700);
    STORYBOARD_STEPS.forEach((_, i) => later(() => setGenStep(i + 1), 1200 + i * 620));
    SHOTS.forEach((s, i) => later(() => {
      setShotsShown(i + 1);
      if (s.id === 'S03') setS03TipShown(true);
    }, 1100 + i * 430));
  };

  const approveG3 = () => {
    if (stage !== 3 || shotsShown < SHOTS.length || gates !== 2) return;
    setGates(3);
    setAcks(3);
    later(() => { setStage(4); setGenStep(0); setTlShown(0); setQcShown(0); }, 700);
    [1, 2, 3].forEach((n, i) => later(() => setTlShown(n), 1250 + i * 500));
    COMPOSE_STEPS.forEach((_, i) => later(() => setGenStep(i + 1), 1200 + i * 620));
    QC.forEach((_, i) => later(() => setQcShown(i + 1), 1500 + i * 470));
  };

  const approveG4 = () => {
    if (stage !== 4 || qcShown < QC.length || gates !== 3) return;
    setGates(4);
    setAcks(4);
    later(() => setStage(5), 700);
  };

  const runExport = () => {
    if (exporting !== 'idle' || stage !== 5) return;
    setExportSettingsOpen(false);
    setExporting('running');
    for (let i = 1; i <= 20; i++) later(() => setExportPct(i * 5), 90 + i * 85);
    later(() => { setExporting('done'); setExported(true); setGates(5); }, 90 + 20 * 85 + 340);
  };

  const updateExportSettings = (patch: Partial<ExportSettings>) => {
    setExportSettings((current) => ({ ...current, ...patch }));
    if (exported) {
      setExported(false);
      setExporting('idle');
      setExportPct(0);
    }
  };

  /* ---------- derived view state ---------- */

  const streaming =
    (stage === 1 && actsShown < ACTS.length) ||
    (stage === 2 && candsShown < CAST.length) ||
    (stage === 3 && shotsShown < SHOTS.length) ||
    (stage === 4 && qcShown < QC.length);

  const progressPct =
    stage === 0 ? 4
    : stage === 1 ? 8 + (actsShown / ACTS.length) * 14
    : stage === 2 ? 24 + (candsShown / CAST.length) * 10
    : stage === 3 ? 36 + (shotsShown / SHOTS.length) * 24
    : stage === 4 ? 62 + ((tlShown + qcShown) / 7) * 18
    : exported ? 100
    : exporting === 'running' ? 84 + exportPct * 0.14
    : 84;

  const gateText =
    stage === 0 ? '批准门 0 / 5 · 等待开始'
    : exported ? '批准门 5 / 5 · 全部放行'
    : `批准门 ${gates} / 5 · ${['导演方案', '角色锁定', '分镜确认', '合成质检', '导出交付'][Math.min(stage, 4)]}`;

  const statusPill = (() => {
    if (exported) return { t: '已导出', c: '#F2F8FF', bg: D.blue, pulse: false };
    if (exporting === 'running') return { t: '渲染导出中…', c: D.accent, bg: D.accentDim, pulse: true };
    if (stage === 5) return { t: '导出已解锁', c: D.accent, bg: D.accentDim, pulse: false };
    if (stage === 0) return { t: '待开始', c: D.textLow, bg: 'rgba(255,255,255,0.06)', pulse: false };
    if (streaming) return { t: '生成中…', c: D.accent, bg: D.accentDim, pulse: true };
    return { t: `待放行 · G${stage}`, c: D.info, bg: D.infoDim, pulse: true };
  })();

  const chosenCast = CAST.find((c) => c.id === chosen) ?? null;
  const currentExportSpec = [...exportSpec(exportSettings), '60.0 秒'];
  const exportBaseName = (exportSettings.fileName || DEFAULT_EXPORT_SETTINGS.fileName).replace(/\.(mp4|mov)$/i, '');
  const exportFileName = `${exportBaseName}.${exportSettings.container.toLowerCase()}`;
  const exportSummary = `已导出 · ${exportSettings.aspect === '9:16' ? '竖屏' : '横屏'} ${exportSettings.resolution} · ${exportSettings.codec} · 60.0 秒`;

  /* message clock — each bubble stamped one minute apart, anchored at mount */
  let msgSeq = 0;
  const nextTime = () => fmtTime(t0 + (msgSeq++) * 60000);

  return (
    <StageFrame>
    <div
      style={{
        fontFamily: FONT,
        background: `radial-gradient(120% 90% at 10% 0%, ${D.glowBlue}, transparent 55%), linear-gradient(160deg, ${D.bgDeep}, #05101F)`,
        border: `1px solid ${D.borderSoft}`,
        borderRadius: 18,
        overflow: 'hidden',
        contain: 'layout style',
        boxShadow: '0 4px 12px rgba(0,0,0,0.32), 0 28px 72px rgba(0,0,0,0.42)',
      }}
    >
      {/* window bar — pinned to 46px, same as the poster's bar */}
      <div
        className="drx-bar"
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          height: isMobile ? undefined : 46, boxSizing: 'border-box',
          padding: isMobile ? '12px 18px' : '0 18px',
          borderBottom: `1px solid ${D.borderSoft}`,
          background: 'rgba(0,0,0,0.22)',
        }}
      >
        {['#E5484D', '#E8C35A', '#7BC47F'].map((c) => (
          <span key={c} style={{ width: 10, height: 10, borderRadius: 5, background: c, opacity: 0.85 }} />
        ))}
        <span className="drx-brand" style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <DramaMark size={11.5} />
          <span style={{ fontSize: 11, color: D.textMid, letterSpacing: '0.08em' }}>· AI 短剧创作工作台</span>
        </span>
        <div className="drx-gate-zone" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="drx-gate-cap" style={{ fontSize: 9.5, color: D.textLow, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>你的角色 · 制片人</span>
          <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
            {[1, 2, 3, 4, 5].map((g) => (
              <span
                key={g}
                style={{
                  width: 18, height: 18, borderRadius: 9,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontFamily: MONO, fontWeight: 700,
                  color: gates >= g ? '#0E0A04' : D.textLow,
                  background: gates >= g ? D.accent : 'rgba(0,0,0,0.28)',
                  border: `1px solid ${gates >= g ? D.accent : D.borderSoft}`,
                  transition: `all 0.35s ${EASE_EXPO}`,
                }}
              >
                {gates >= g ? <Check size={10} /> : g}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="drx-split" style={{ display: 'flex', height: DRX_BODY_H }}>
        {/* ===== left: live workbench — the episode grows here ===== */}
        <div
          ref={wbScrollRef}
          className="drx-wb"
          data-lenis-prevent
          style={{
            flex: '1 1 55%', minWidth: 0, padding: 18,
            display: 'flex', flexDirection: 'column', gap: 12,
            overflowY: 'auto',
          }}
        >
          {/* ---- idea card — the one line everything starts from ---- */}
          <div
            style={{
              background: D.bgCard,
              border: `1px solid ${stage > 0 ? D.accent + '55' : D.borderSoft}`,
              borderRadius: 12, padding: '14px 16px',
              display: 'flex', flexDirection: 'column', gap: 10,
              boxShadow: SH_CARD,
              transition: `border-color 0.35s ${EASE_EXPO}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Film size={13} color={D.accent} />
              <span style={{ fontSize: 12.5, color: D.textHi, fontWeight: 600 }}>一句话想法</span>
              <span style={{ fontSize: 10, color: D.textLow }}>{IDEA.note}</span>
              <span
                style={{
                  marginLeft: 'auto', fontSize: 9.5, padding: '2px 9px', borderRadius: 6, whiteSpace: 'nowrap',
                  color: stage > 0 ? D.textHi : D.accent,
                  background: stage > 0 ? D.blue : D.accentDim,
                  border: `1px solid ${stage > 0 ? D.blue : D.accent + '55'}`,
                  transition: `all 0.35s ${EASE_EXPO}`,
                }}
              >
                {stage > 0 ? '已进入管线' : '待生成'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: D.textHi, lineHeight: 1.7, borderLeft: `2px solid ${D.accent}66`, paddingLeft: 10 }}>
              「{IDEA.text}」
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[IDEA.genre, IDEA.length].map((c) => (
                <span
                  key={c}
                  style={{
                    fontSize: 9.5, color: D.textMid,
                    background: 'rgba(0,0,0,0.25)', border: `1px solid ${D.borderSoft}`,
                    borderRadius: 6, padding: '3px 9px', whiteSpace: 'nowrap',
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
            {stage === 0 && (
              <button
                onClick={startPipeline}
                className="drx-press"
                style={{
                  alignSelf: 'flex-start',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                  color: '#F2F8FF', background: D.blue, border: 'none',
                  borderRadius: 10, padding: '7px 16px', cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkles size={12} /> 生成导演方案
              </button>
            )}
          </div>

          {/* ---- skeleton placeholder — the bench is never a void ---- */}
          {stage === 0 && (
            <div
              style={{
                border: `1.5px dashed ${D.border}`,
                borderRadius: 12, padding: '18px 16px',
                display: 'flex', flexDirection: 'column', gap: 10,
                background: 'rgba(0,0,0,0.12)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: D.textLow }}>方案区 · 待生成</span>
                <span style={{ marginLeft: 'auto', fontSize: 9.5, color: D.textLow, letterSpacing: '0.08em' }}>
                  批准门 G1—G5 将依次在这里出现
                </span>
              </div>
              {[86, 64, 74].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 12, width: `${w}%`, borderRadius: 6,
                    background: `linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.1), rgba(255,255,255,0.05))`,
                    backgroundSize: '200% 100%',
                    animation: `drx-shimmer 2.2s ${0.25 * i}s linear infinite`,
                  }}
                />
              ))}
            </div>
          )}

          {/* ---- G1 · treatment card ---- */}
          {stage >= 1 && (
            <div
              style={{
                background: D.bgCard, border: `1px solid ${gates >= 1 ? D.accent + '44' : D.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8,
                boxShadow: SH_CARD,
                animation: `drx-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>导演方案 · 三幕八镜</span>
                <span style={{ fontSize: 10.5, color: D.textMid }}>AI 生成 · 待你放行</span>
                <span
                  style={{
                    marginLeft: 'auto', fontSize: 9, color: D.accent, fontFamily: MONO, whiteSpace: 'nowrap',
                  }}
                >
                  G1
                </span>
              </div>
              {ACTS.slice(0, actsShown).map((a) => (
                <div
                  key={a.no}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: 'rgba(0,0,0,0.18)', border: `1px solid ${D.borderSoft}`,
                    borderRadius: 10, padding: '8px 12px',
                    animation: `drx-row-in 0.5s ${EASE_EXPO} both`,
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0, fontSize: 9.5, color: D.accent,
                      background: D.accentDim, border: `1px solid ${D.accent}44`,
                      borderRadius: 6, padding: '2px 8px', whiteSpace: 'nowrap',
                    }}
                  >
                    {a.no}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>{a.title}</span>
                      <span style={{ fontSize: 9.5, color: D.textLow, fontFamily: MONO, whiteSpace: 'nowrap' }}>
                        {a.shots} 镜 · {a.secs}s · {a.tone}
                      </span>
                    </div>
                    <div style={{ fontSize: 10.5, color: D.textMid, lineHeight: 1.55, marginTop: 2 }}>{a.logline}</div>
                  </div>
                </div>
              ))}
              {actsShown >= ACTS.length && (
                <div
                  style={{
                    fontSize: 10, color: D.textMid, lineHeight: 1.7,
                    borderTop: `1px dashed ${D.borderSoft}`, paddingTop: 8,
                    animation: `drx-in 0.4s ${EASE_EXPO} both`,
                  }}
                >
                  影调：{TREATMENT.grading}<br />
                  运镜：{TREATMENT.camera}
                </div>
              )}
              <GateRow
                enabled={actsShown >= ACTS.length}
                approved={gates >= 1}
                cta={GATES.g1.cta}
                doneText={GATES.g1.done}
                onApprove={approveG1}
              />
            </div>
          )}

          {/* ---- G2 · cast card ---- */}
          {stage >= 2 && (
            <div
              style={{
                background: D.bgCard, border: `1px solid ${gates >= 2 ? D.accent + '44' : D.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10,
                boxShadow: SH_CARD,
                animation: `drx-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <User size={13} color={D.accent} />
                <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>
                  角色锁定 · {LEAD.name}
                </span>
                <span style={{ fontSize: 10.5, color: D.textMid }}>{LEAD.age} —— {LEAD.arc}</span>
                <span style={{ marginLeft: 'auto', fontSize: 9, color: D.accent, fontFamily: MONO }}>G2</span>
              </div>
              <div className="drx-options" style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
                {CAST.slice(0, candsShown).map((c) => {
                  const sel = chosen === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => { if (gates < 2) setChosen(c.id); }}
                      className="drx-press"
                      style={{
                        flex: '1 1 0', minWidth: 0, textAlign: 'left',
                        background: sel ? D.accentDim : 'rgba(0,0,0,0.18)',
                        border: `1.5px solid ${sel ? D.accent : D.borderSoft}`,
                        borderRadius: 12, padding: '10px 12px',
                        cursor: gates < 2 ? 'pointer' : 'default',
                        display: 'flex', flexDirection: 'column', gap: 6,
                        animation: `drx-row-in 0.5s ${EASE_EXPO} both`,
                        transition: `border-color 0.25s ${EASE_EXPO}, background-color 0.25s ${EASE_EXPO}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {/* code-drawn headshot — grading chip, not imagery */}
                        <span
                          style={{
                            width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                            background: c.id === 'A'
                              ? 'radial-gradient(90% 90% at 35% 30%, #C9B08A, #6E5A3E 70%, #3A2F20)'
                              : 'radial-gradient(90% 90% at 35% 30%, #E8D4B8, #A98F6E 70%, #5C4A34)',
                            border: `1.5px solid ${sel ? D.accent : D.border}`,
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, color: D.textHi, fontWeight: 700,
                          }}
                        >
                          悦
                        </span>
                        <span style={{ fontSize: 11.5, color: D.textHi, fontWeight: 600 }}>{c.label}</span>
                        {sel && (
                          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, color: D.accent, whiteSpace: 'nowrap' }}>
                            <Check size={9} /> {gates >= 2 ? '已锁定' : '已选'}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 10.5, color: D.textMid, lineHeight: 1.55 }}>{c.look}</span>
                      <span style={{ fontSize: 9, color: D.textLow, fontFamily: MONO }}>{c.detail}</span>
                      <span className="drx-reason" style={{ fontSize: 9.5, color: sel ? D.accent : D.textLow, lineHeight: 1.6, borderTop: `1px dashed ${D.borderSoft}`, paddingTop: 6 }}>
                        {c.reason}
                      </span>
                    </button>
                  );
                })}
              </div>
              <GateRow
                enabled={Boolean(chosen) && candsShown >= CAST.length}
                approved={gates >= 2}
                cta={chosen ? `${GATES.g2.cta} · ${chosenCast?.label ?? ''}` : '先选择一版形象'}
                doneText={GATES.g2.done}
                onApprove={lockCast}
              />
            </div>
          )}

          {/* ---- G3 · storyboard card ---- */}
          {stage >= 3 && (
            <div
              style={{
                background: D.bgCard, border: `1px solid ${gates >= 3 ? D.accent + '44' : D.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8,
                boxShadow: SH_CARD,
                animation: `drx-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Clapperboard size={13} color={D.accent} />
                <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>分镜 · 8 镜 / 60 秒</span>
                <span style={{ fontSize: 10.5, color: D.textMid }}>逐镜流入，含无对白节奏镜头</span>
                <span style={{ marginLeft: 'auto', fontSize: 9.5, color: D.accent, fontFamily: MONO, whiteSpace: 'nowrap' }}>
                  G3 · {shotsShown} / {SHOTS.length} 镜
                </span>
              </div>
              {SHOTS.slice(0, shotsShown).map((_, i) => (
                <ShotRow key={SHOTS[i].id} index={i} approved={gates >= 3} />
              ))}
              <GateRow
                enabled={shotsShown >= SHOTS.length}
                approved={gates >= 3}
                cta={GATES.g3.cta}
                doneText={GATES.g3.done}
                onApprove={approveG3}
              />
            </div>
          )}

          {/* ---- G4 · compose + QC card ---- */}
          {stage >= 4 && (
            <div
              style={{
                background: D.bgCard, border: `1px solid ${gates >= 4 ? D.accent + '44' : D.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10,
                boxShadow: SH_CARD,
                animation: `drx-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <ShieldCheck size={13} color={D.accent} />
                <span style={{ fontSize: 12, color: D.textHi, fontWeight: 600 }}>合成 · 时间线小样</span>
                <span style={{ fontSize: 10.5, color: D.textMid }}>质检规则实时运行</span>
                <span style={{ marginLeft: 'auto', fontSize: 9, color: D.accent, fontFamily: MONO }}>G4</span>
              </div>

              {/* timeline — three acts assemble into a 60s cut */}
              <div>
                <div style={{ display: 'flex', gap: 3, height: 44 }}>
                  {ACTS.map((a, i) => {
                    const shown = tlShown > i;
                    return (
                      <div
                        key={a.no}
                        style={{
                          width: `${(a.secs / TREATMENT.totalSecs) * 100}%`,
                          borderRadius: 8,
                          background: shown
                            ? [
                                'linear-gradient(155deg, #16222E, #0E1822)',
                                'linear-gradient(155deg, #26241F, #2E2418)',
                                'linear-gradient(155deg, #3A2A15, #453216)',
                              ][i]
                            : 'rgba(255,255,255,0.05)',
                          border: `1px solid ${shown ? D.accent + '44' : D.borderSoft}`,
                          display: 'flex', flexDirection: 'column', justifyContent: 'center',
                          padding: '0 10px', overflow: 'hidden',
                          transform: `scaleX(${shown ? 1 : 0.2})`,
                          transformOrigin: 'left center',
                          opacity: shown ? 1 : 0.35,
                          transition: `all 0.6s ${EASE_EXPO}`,
                        }}
                      >
                        <span style={{ fontSize: 10, color: D.textHi, fontWeight: 600, whiteSpace: 'nowrap' }}>{a.title}</span>
                        <span style={{ fontSize: 8.5, color: 'rgba(242,248,255,0.6)', fontFamily: MONO, whiteSpace: 'nowrap' }}>{a.secs}s</span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  {['0s', '15s', '30s', '45s', '60s'].map((t) => (
                    <span key={t} style={{ fontSize: 8, color: D.textLow, fontFamily: MONO }}>{t}</span>
                  ))}
                </div>
              </div>

              {/* QC rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {QC.slice(0, qcShown).map((q) => (
                  <div
                    key={q.item}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      animation: `drx-row-in 0.4s ${EASE_EXPO} both`,
                    }}
                  >
                    <Check size={11} color={D.ok} style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: D.textHi, minWidth: 68 }}>{q.item}</span>
                    <span style={{ fontSize: 10, color: D.textMid, fontFamily: MONO }}>{q.result}</span>
                  </div>
                ))}
                {qcShown >= QC.length && (
                  <div
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6, marginTop: 2,
                      fontSize: 10, color: D.warn,
                      animation: `drx-in 0.4s ${EASE_EXPO} both`,
                    }}
                  >
                    <Sparkles size={10} style={{ flexShrink: 0 }} /> {QC_FIX}
                  </div>
                )}
              </div>

              <GateRow
                enabled={qcShown >= QC.length}
                approved={gates >= 4}
                cta={GATES.g4.cta}
                doneText={GATES.g4.done}
                onApprove={approveG4}
              />
            </div>
          )}

          {/* ---- G5 · export card ---- */}
          {stage >= 5 && (
            <div
              style={{
                background: D.bgCard, border: `1px solid ${exported ? D.accent + '55' : D.borderSoft}`, borderRadius: 12,
                padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10,
                boxShadow: SH_CARD,
                animation: `drx-in 0.5s ${EASE_EXPO} both`,
                transition: `border-color 0.35s ${EASE_EXPO}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Play size={13} color={D.accent} />
                <span style={{ fontSize: 12.5, color: D.textHi, fontWeight: 600 }}>
                  {exported ? exportSummary : EXPORT.ready}
                </span>
                <button
                  type="button"
                  data-drama-export-settings
                  aria-expanded={exportSettingsOpen}
                  aria-controls="drama-export-settings"
                  onClick={() => setExportSettingsOpen((open) => !open)}
                  disabled={exporting === 'running'}
                  className="drx-press"
                  style={{
                    marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5,
                    minHeight: 28, padding: '0 9px', borderRadius: 7,
                    border: `1px solid ${exportSettingsOpen ? D.accent + '66' : D.borderSoft}`,
                    background: exportSettingsOpen ? D.accentDim : 'rgba(255,255,255,0.03)',
                    color: exportSettingsOpen ? D.accent : D.textMid,
                    font: `500 9.5px ${FONT}`, cursor: exporting === 'running' ? 'default' : 'pointer',
                    opacity: exporting === 'running' ? 0.55 : 1,
                  }}
                >
                  <Settings2 size={12} /> {exportSettingsOpen ? '收起设置' : '导出设置'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {currentExportSpec.map((s) => (
                  <span
                    key={s}
                    style={{
                      fontSize: 9.5, color: D.textMid, fontFamily: MONO,
                      background: 'rgba(0,0,0,0.25)', border: `1px solid ${D.borderSoft}`,
                      borderRadius: 6, padding: '3px 9px', whiteSpace: 'nowrap',
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
              {exportSettingsOpen && (
                <div id="drama-export-settings">
                  <ExportSettingsPanel
                    value={exportSettings}
                    onChange={updateExportSettings}
                    onClose={() => setExportSettingsOpen(false)}
                  />
                </div>
              )}
              {exporting === 'running' && (
                <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${exportPct}%`, height: 4, borderRadius: 2,
                      background: `linear-gradient(90deg, ${D.blue}, ${D.accent})`,
                      transition: 'width 0.15s linear',
                    }}
                  />
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 9.5, color: exported ? D.accent : D.textLow, letterSpacing: '0.04em', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  {exported ? <CheckCheck size={11} /> : <Lock size={10} />}
                  {exported ? exportFileName : exportSettingsOpen ? `将导出为 ${exportFileName}` : '最后一道门：导出即发布就绪'}
                </span>
                <button
                  onClick={runExport}
                  disabled={exporting !== 'idle'}
                  className="drx-press"
                  style={{
                    marginLeft: 'auto',
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                    color: exported ? D.accent : exporting === 'running' ? D.textLow : D.textHi,
                    background: exported ? 'transparent' : exporting === 'running' ? 'rgba(255,255,255,0.07)' : D.blue,
                    border: `1px solid ${exported ? D.accent + '66' : 'transparent'}`,
                    borderRadius: 10, padding: '7px 16px',
                    cursor: exporting === 'idle' ? 'pointer' : 'default',
                    transition: `all 0.3s ${EASE_EXPO}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {exported ? (<><Check size={12} /> 已导出</>) : exporting === 'running' ? `渲染中 ${exportPct}%` : (<>{exportSettingsOpen ? '按当前设置导出' : EXPORT.cta} <Download size={12} /></>)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ===== right: director agent pane ===== */}
        <div
          className="drx-agent"
          style={{
            flex: '0 0 380px', minWidth: 0,
            borderLeft: `1px solid ${D.borderSoft}`,
            background: 'rgba(0,0,0,0.18)',
            display: 'flex', flexDirection: 'column',
          }}
        >
          {/* project header — an episode's identity, not a stepper */}
          <div style={{ padding: '13px 16px 12px', borderBottom: `1px solid ${D.borderSoft}`, background: 'rgba(0,0,0,0.14)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 26, height: 26, borderRadius: 7, flexShrink: 0,
                  background: D.accentDim, border: `1px solid ${D.accent}44`,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Film size={12} color={D.accent} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, color: D.textHi, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  她的第二人生 · 第 1 集
                </div>
                <div style={{ fontSize: 10, color: D.textLow, marginTop: 2 }}>
                  {gateText}
                </div>
              </div>
              <span
                style={{
                  marginLeft: 'auto', flexShrink: 0,
                  fontSize: 9, color: D.info, whiteSpace: 'nowrap',
                  background: D.infoDim, border: '1px solid rgba(143,180,232,0.28)',
                  borderRadius: 6, padding: '2px 8px',
                }}
              >
                9:16 · 2K
              </span>
              <span
                style={{
                  flexShrink: 0, fontSize: 9.5, fontWeight: 600, whiteSpace: 'nowrap',
                  color: statusPill.c, background: statusPill.bg, borderRadius: 6, padding: '3px 9px',
                  animation: statusPill.pulse ? 'drx-pulse 1.2s ease-in-out infinite' : 'none',
                  transition: `all 0.4s ${EASE_EXPO}`,
                }}
              >
                {statusPill.t}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 11 }}>
              <div style={{ flex: 1, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${progressPct}%`,
                    height: 3, borderRadius: 2,
                    background: `linear-gradient(90deg, ${D.blue}, ${D.accent})`,
                    transition: `width 0.5s ${EASE_EXPO}`,
                  }}
                />
              </div>
              <span style={{ fontSize: 9, color: D.textLow, fontFamily: MONO, whiteSpace: 'nowrap' }}>
                8 镜 · 60s
              </span>
            </div>
          </div>

          {/* conversation — the director narrates, the producer decides */}
          <div
            ref={chatScrollRef}
            className="drx-agent-scroll"
            data-lenis-prevent
            style={{
              flex: 1, minHeight: 0, overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: 8,
              padding: '12px 14px 8px',
            }}
          >
            <Bubble role="user" time={nextTime()}>{IDEA.text}</Bubble>
            {introShown && (
              <Bubble role="ai" time={nextTime()}>
                好故事。给我 60 秒，我还你一支三幕短剧——方案、角色、分镜、成片，每一步都先给你看，你放行，我才继续。
              </Bubble>
            )}

            {typing && <Typing />}

            {/* go cue */}
            {goCueShown && stage === 0 && (
              <Bubble role="ai" time={nextTime()}>
                题材定位「{IDEA.genre}」，规格 {IDEA.length}。准备好了就动笔：
                <div style={{ marginTop: 8 }}>
                  <button
                    onClick={startPipeline}
                    className="drx-press"
                    style={{
                      fontSize: 11.5, fontFamily: FONT, fontWeight: 600,
                      color: '#F2F8FF', background: D.blue, border: 'none',
                      borderRadius: 9, padding: '7px 16px', cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                    }}
                  >
                    <Sparkles size={12} /> 生成导演方案
                  </button>
                </div>
              </Bubble>
            )}

            {/* G1 — treatment narration */}
            {stage >= 1 && (
              <Bubble role="ai" time={nextTime()}>
                开始拆解——每一步都会落在左侧工作台：
                <StepList steps={DIRECTOR_STEPS} genStep={genStep} finished={stage > 1} />
              </Bubble>
            )}
            {stage === 1 && actsShown >= ACTS.length && (
              <Bubble role="ai" time={nextTime()}>
                三幕八镜方案就绪：坠落 18 秒建立失去，觉醒 22 秒给一个可执行的选择，重新选择 20 秒用行动收束。影调从冷蓝雨夜走到暖金灯火——情绪变了，色温才变。方案在手边，批准后我才会去训练角色。
              </Bubble>
            )}

            {/* G2 — cast */}
            {acks >= 1 && (
              <Bubble role="ai" time={nextTime()}>
                导演方案已放行。现在训练主角{LEAD.name}的形象候选——两版都基于同一组面部参考：
              </Bubble>
            )}
            {stage === 2 && candsShown >= CAST.length && (
              <Bubble role="ai" time={nextTime()}>
                我推荐 A「写实 · 电影感」：坠落段的脆弱感需要真实的皮肤质感，柔光会把雨夜的粗粝磨平。但最终是你锁——锁定后每一镜的{LEAD.name}都长这样，全片一致性由角色 LoRA 保证。
              </Bubble>
            )}

            {/* G3 — storyboard */}
            {acks >= 2 && (
              <Bubble role="ai" time={nextTime()}>
                角色已锁定。开始逐镜生成分镜：
                <StepList steps={STORYBOARD_STEPS} genStep={genStep} finished={stage > 3} />
              </Bubble>
            )}
            {s03TipShown && (
              <Bubble role="ai" time={nextTime()}>
                一条建议，已按此生成：让 S03 的妹妹只说半句——剩下的威胁放进「手压住钥匙」的动作里，转折更克制，还能省约 1.2 秒对白。
              </Bubble>
            )}
            {stage === 3 && shotsShown >= SHOTS.length && (
              <Bubble role="ai" time={nextTime()}>
                8 镜分镜就绪。注意 3 个无对白镜头（S02 / S04 / S06）——它们不是省预算，是让节奏有呼吸。逐镜过目，然后一起放行。
              </Bubble>
            )}

            {/* G4 — compose + QC */}
            {acks >= 3 && (
              <Bubble role="ai" time={nextTime()}>
                分镜已放行。进入合成与质检：
                <StepList steps={COMPOSE_STEPS} genStep={genStep} finished={stage > 4} />
              </Bubble>
            )}
            {stage === 4 && qcShown >= QC.length && (
              <Bubble role="ai" time={nextTime()}>
                小样合成完毕：60.0 秒，四项质检全过。有一处我自己动了手——S02 的静默镜头拉伸了 1.2 秒，坠落段的呼吸感才够。修改留痕在时间线上，成片等你放行。
              </Bubble>
            )}

            {/* G5 — export */}
            {acks >= 4 && !exported && (
              <Bubble role="ai" time={nextTime()}>
                成片已批准，导出已解锁——9:16 · 2K · 字幕内嵌，发布就绪。
              </Bubble>
            )}
            {exported && (
              <Bubble role="ai" time={nextTime()}>
                《她的第二人生》第 1 集导出完成。回看这条管线：AI 做了所有执行，你做了所有决定——五道门，一道都没绕。这就是普通人一句话产出专业短剧的方式。
              </Bubble>
            )}
          </div>

          {/* footer — the pipeline's promise, stated where it can be seen */}
          <div style={{
            padding: '9px 16px 10px', borderTop: `1px solid ${D.borderSoft}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <div style={{ fontSize: 9, color: D.textLow, lineHeight: 1.7, letterSpacing: '0.06em' }}>
              AI 生成 · 人做放行——方案、角色、分镜、成片、导出<br />
              五道批准门，未经批准管线不进入下一步
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span style={{
                fontSize: 8, fontWeight: 700, letterSpacing: '0.16em',
                color: D.accent, border: `1px solid ${D.accent}55`,
                borderRadius: 4, padding: '2px 6px',
              }}>EP01</span>
              <span style={{ fontSize: 8.5, color: D.textLow, letterSpacing: '0.1em' }}>验证样片</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes drx-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes drx-row-in {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes drx-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes drx-typing {
          0%, 100% { opacity: 0.25; transform: translateY(0); }
          40% { opacity: 1; transform: translateY(-3px); }
        }
        @keyframes drx-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes drx-shimmer {
          from { background-position: 200% 0; }
          to { background-position: -200% 0; }
        }
        .drx-press {
          transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .drx-press:active {
          transform: scale(0.96);
          transition-duration: 0.07s;
        }
        /* no overscroll-behavior:contain — inner panes scroll while they can,
           then hand the gesture back to the page instead of trapping it */
        .drx-wb, .drx-agent-scroll { -webkit-overflow-scrolling: touch; }
        /* reserve clearance for the detail page's floating collapse pill
           (absolute, top:10 right:10, ~95px CN / ~135px EN) so the gate chips
           are never covered — applies at every width above 520 */
        .drx-gate-zone { margin-right: 148px; }
        @media (max-width: 767px) {
          .drx-split { flex-direction: column; height: auto !important; }
          .drx-agent {
            order: 1; flex: none !important;
            border-left: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.07) !important;
          }
          .drx-agent-scroll { max-height: 46vh; }
          .drx-wb { order: 2; max-height: 58vh !important; }
          .drx-gate-cap { display: none; }
        }
        @media (max-width: 767px) {
          /* !important: the brand span carries inline display:inline-flex,
             which otherwise beats this rule and pushes the gate chips clear
             out of the frame on narrow screens */
          .drx-brand { display: none !important; }
        }
        @media (max-width: 520px) {
          .drx-options { flex-direction: column; }
          .drx-shotmeta { display: none; }
          .drx-reason { padding-left: 0 !important; }
          /* two-row bar — the gate chips take row 2 so row 1's right side
             stays free for the floating collapse pill */
          .drx-bar { flex-wrap: wrap; }
          .drx-gate-zone { flex: 1 1 100%; order: 2; margin-right: 0; margin-top: 24px; }
        }
      `}</style>
    </div>
    </StageFrame>
  );
}
