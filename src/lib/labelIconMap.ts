import type { LucideIcon } from 'lucide-react';
import {
  Briefcase,
  Building2,
  GraduationCap,
  CircleHelp,
  FileSearch,
  Footprints,
  CircleDot,
  Clock3,
  Code2,
  Cpu,
  Flag,
  GitCompareArrows,
  Ruler,
  LayoutTemplate,
  GitFork,
  Hammer,
  Hand,
  HardDrive,
  Layers,
  Lightbulb,
  MonitorSmartphone,
  Network,
  PanelsTopLeft,
  PenLine,
  Plug,
  RefreshCw,
  ScanSearch,
  Shapes,
  ShieldCheck,
  UserRound,
  Workflow,
} from 'lucide-react';

/**
 * One glyph per recurring label, in both languages. A label that has a glyph
 * shows the glyph with the word kept for screen readers and as a tooltip, so
 * a scanning eye reads the shape and a curious one can still hover for it.
 * Labels without an entry render as text, unchanged.
 */
const MAP: Record<string, LucideIcon> = {
  /* foyer facts */
  现任: Briefcase,
  Now: Briefcase,
  教育: GraduationCap,
  Education: GraduationCap,
  经验: Layers,
  Experience: Layers,
  /* case facts */
  角色: UserRound,
  Role: UserRound,
  客户: Building2,
  Client: Building2,
  领域: Shapes,
  Domain: Shapes,
  类型: Shapes,
  Type: Shapes,
  Field: Shapes,
  周期: Clock3,
  Duration: Clock3,
  Timeline: Clock3,
  成果: Flag,
  Outcome: Flag,
  开发: Code2,
  Development: Code2,
  模型: Cpu,
  Models: Cpu,
  状态: CircleDot,
  Status: CircleDot,
  架构: Network,
  Architecture: Network,
  平台: MonitorSmartphone,
  Platforms: MonitorSmartphone,
  /* 90-second case read */
  问题: CircleHelp,
  Problem: CircleHelp,
  行动: Footprints,
  Action: Footprints,
  证据: FileSearch,
  Evidence: FileSearch,
  结果: Flag,
  Result: Flag,
  /* the agent loop */
  上下文: Layers,
  Context: Layers,
  提议: Lightbulb,
  Propose: Lightbulb,
  决定: Hand,
  Decide: Hand,
  回流: RefreshCw,
  Learn: RefreshCw,
  /* Sympo's four roles */
  Scout: ScanSearch,
  Strategist: GitFork,
  Wright: Hammer,
  Critic: ShieldCheck,
  /* toolkit */
  Claude: PanelsTopLeft,
  Codex: Code2,
  Gemini: PenLine,
  'DeepSeek harness': Plug,
  本地模型: HardDrive,
  'Local models': HardDrive,
  ComfyUI: Workflow,
  交叉验证: GitCompareArrows,
  'Cross-checking': GitCompareArrows,
  Impeccable: Ruler,
  'frontend-design': LayoutTemplate,
};

export function iconFor(label: string): LucideIcon | undefined {
  return MAP[label.trim()];
}
