import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft, Building2, CalendarDays, Check, ChevronRight, MapPin,
  Search, SlidersHorizontal, Star, UserPlus, UsersRound, X,
} from 'lucide-react';

type Segment = 'all' | 'linked' | 'top';
type VisitKind = '学术拜访' | '业务跟进' | '客户支持';
type TierFilter = 'all' | 'A' | 'B';
type VisitFilter = 'all' | 'scheduled' | 'pending';

type Customer = {
  id: string;
  name: string;
  hospital: string;
  department: string;
  tier: 'A' | 'B';
  linked: boolean;
  top: boolean;
  lastVisit: string;
  nextVisit: string;
  note: string;
};

const CUSTOMERS: Customer[] = [
  { id: 'li', name: '李静', hospital: '上海第一人民医院', department: '呼吸与危重症医学科', tier: 'A', linked: true, top: true, lastVisit: '7 月 26 日', nextVisit: '明天 10:30', note: '关注慢阻肺患者教育物料的使用反馈。' },
  { id: 'wang', name: '王磊', hospital: '上海长海医院', department: '肿瘤内科', tier: 'A', linked: true, top: true, lastVisit: '7 月 22 日', nextVisit: '8 月 2 日', note: '已确认院内会前资料，请在本周完成确认。' },
  { id: 'chen', name: '陈敏', hospital: '上海市胸科医院', department: '心内科', tier: 'B', linked: true, top: false, lastVisit: '7 月 18 日', nextVisit: '待安排', note: '本月尚未完成例行拜访。' },
  { id: 'zhao', name: '赵婷', hospital: '上海第六人民医院', department: '内分泌科', tier: 'B', linked: false, top: false, lastVisit: '7 月 12 日', nextVisit: '8 月 6 日', note: '等待科室联系人确认可拜访时间。' },
];

const c: Record<string, string> = {
  canvas: '#F2F2F7', surface: '#FFFFFF', grouped: '#F2F2F7', label: '#6D6D72', text: '#111114', secondary: '#6E6E73',
  divider: 'rgba(60,60,67,0.18)', blue: '#C32670', blueWash: '#FCE9F2', indigo: '#84285F', indigoWash: '#F8EAF2',
  success: '#34C759', amber: '#FF9F0A', red: '#FF453A', shadow: '0 18px 44px rgba(76, 23, 54, 0.22)',
};

const buttonReset: CSSProperties = {
  border: 0, font: 'inherit', cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
};

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      style={{ ...buttonReset, width: 44, height: 44, display: 'inline-grid', placeItems: 'center', color: c.blue, background: 'transparent', borderRadius: 22 }}
    >
      {children}
    </button>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: 42, height: 42, borderRadius: 14, display: 'inline-grid', placeItems: 'center', flexShrink: 0, background: c.indigoWash, color: c.indigo, fontSize: 15, fontWeight: 650 }}
    >
      {name.slice(0, 1)}
    </span>
  );
}

function SegmentedControl({ value, onChange }: { value: Segment; onChange: (segment: Segment) => void }) {
  const items: { id: Segment; label: string }[] = [
    { id: 'all', label: '全部' }, { id: 'linked', label: '已关联' }, { id: 'top', label: '重点' },
  ];
  return (
    <div role="tablist" aria-label="客户范围" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: 2, background: 'rgba(118,118,128,0.12)', borderRadius: 10 }}>
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            data-icustomer-segment={item.id}
            style={{ ...buttonReset, minHeight: 32, borderRadius: 8, background: selected ? c.surface : 'transparent', color: selected ? c.text : c.secondary, fontSize: 13, fontWeight: selected ? 600 : 400, boxShadow: selected ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', transition: 'background-color 180ms ease, color 180ms ease' }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function CustomerRow({ customer, onOpen }: { customer: Customer; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      data-icustomer-customer={customer.id}
      style={{ ...buttonReset, display: 'flex', width: '100%', textAlign: 'left', alignItems: 'center', gap: 12, minHeight: 76, padding: '12px 16px', background: c.surface, color: c.text, borderBottom: `1px solid ${c.divider}` }}
    >
      <Avatar name={customer.name} />
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 16, lineHeight: 1.2, fontWeight: 650 }}>{customer.name}</span>
          <span style={{ padding: '2px 5px', borderRadius: 5, color: customer.tier === 'A' ? c.indigo : c.secondary, background: customer.tier === 'A' ? c.indigoWash : c.grouped, fontSize: 10, fontWeight: 650 }}>{customer.tier} 类</span>
          {customer.top && <Star size={13} fill={c.amber} color={c.amber} aria-label="重点客户" />}
        </span>
        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 4, color: c.secondary, fontSize: 12.5 }}>{customer.hospital} · {customer.department}</span>
        <span style={{ display: 'block', marginTop: 4, color: customer.nextVisit === '待安排' ? c.label : c.blue, fontSize: 11.5 }}>下次拜访：{customer.nextVisit}</span>
      </span>
      <ChevronRight size={17} color="#C7C7CC" aria-hidden="true" />
    </button>
  );
}

function DetailPage({ customer, top, onBack, onToggleTop, onNewVisit }: { customer: Customer; top: boolean; onBack: () => void; onToggleTop: () => void; onNewVisit: () => void }) {
  const profileRows: Array<[LucideIcon, string, string]> = [
    [Building2, '所属机构', customer.hospital],
    [MapPin, '覆盖区域', '上海 · 黄浦区'],
    [CalendarDays, '最近拜访', customer.lastVisit],
  ];
  return (
    <div style={{ minHeight: 780, background: c.canvas }}>
      <header style={{ height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', background: 'rgba(255,255,255,0.86)', borderBottom: `1px solid ${c.divider}` }}>
        <IconButton label="返回客户列表" onClick={onBack}><ArrowLeft size={21} strokeWidth={2.25} /></IconButton>
        <span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', color: c.text, fontSize: 17, fontWeight: 650, pointerEvents: 'none' }}>客户详情</span>
        <IconButton label={top ? '取消重点客户' : '设为重点客户'} onClick={onToggleTop}><Star size={20} fill={top ? c.amber : 'transparent'} color={top ? c.amber : c.blue} /></IconButton>
      </header>
      <main>
        <section style={{ padding: '22px 20px 18px', background: c.surface, textAlign: 'center' }}>
          <Avatar name={customer.name} />
          <h2 style={{ margin: '10px 0 4px', fontSize: 22, lineHeight: 1.25, color: c.text }}>{customer.name}</h2>
          <p style={{ margin: 0, color: c.secondary, fontSize: 13.5 }}>{customer.department}</p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 10, padding: '5px 9px', borderRadius: 999, background: top ? '#FFF3D6' : c.grouped, color: top ? '#B56B00' : c.secondary, fontSize: 12, fontWeight: 600 }}>
            <Star size={12} fill={top ? c.amber : 'transparent'} /> {top ? '重点客户' : '普通客户'}
          </span>
        </section>
        <section aria-label="客户信息" style={{ marginTop: 12, background: c.surface }}>
          {profileRows.map(([Icon, label, value], index) => {
            return <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 57, padding: '0 18px', borderBottom: index < 2 ? `1px solid ${c.divider}` : undefined }}><Icon size={19} color={c.blue} /><span style={{ color: c.secondary, fontSize: 14 }}>{label}</span><span style={{ marginLeft: 'auto', color: c.text, fontSize: 14, textAlign: 'right' }}>{value}</span></div>;
          })}
        </section>
        <section style={{ marginTop: 12, padding: '16px 18px', background: c.surface }}>
          <div style={{ fontSize: 12, color: c.label, fontWeight: 600 }}>拜访提示</div>
          <p style={{ margin: '7px 0 0', color: c.text, fontSize: 14, lineHeight: 1.55 }}>{customer.note}</p>
        </section>
      </main>
      <div style={{ position: 'sticky', bottom: 0, padding: '12px 16px 20px', background: 'rgba(242,242,247,0.92)', backdropFilter: 'blur(12px)' }}>
        <button onClick={onNewVisit} data-icustomer-new-visit style={{ ...buttonReset, width: '100%', minHeight: 50, borderRadius: 14, background: c.blue, color: '#fff', fontSize: 16, fontWeight: 650, boxShadow: '0 8px 18px rgba(195,38,112,0.24)' }}>新建拜访</button>
      </div>
    </div>
  );
}

function VisitSheet({ onClose, onConfirm }: { onClose: () => void; onConfirm: (kind: VisitKind) => void }) {
  const [kind, setKind] = useState<VisitKind>('学术拜访');
  const kinds: VisitKind[] = ['学术拜访', '业务跟进', '客户支持'];
  return (
    <div role="dialog" aria-modal="true" aria-label="新建拜访" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', background: 'rgba(0,0,0,0.28)', zIndex: 10 }}>
      <section style={{ width: '100%', padding: '10px 16px 20px', borderRadius: '22px 22px 0 0', background: c.surface, boxShadow: '0 -12px 36px rgba(0,0,0,0.14)' }}>
        <div style={{ width: 36, height: 5, borderRadius: 999, margin: '0 auto 14px', background: '#D1D1D6' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><h3 style={{ margin: 0, color: c.text, fontSize: 20 }}>新建拜访</h3><IconButton label="关闭" onClick={onClose}><X size={20} /></IconButton></div>
        <p style={{ margin: '2px 0 14px', color: c.secondary, fontSize: 13 }}>选择本次拜访类型，稍后可补充纪要。</p>
        <div style={{ display: 'grid', gap: 8 }}>
          {kinds.map((item) => <button key={item} onClick={() => setKind(item)} aria-pressed={kind === item} style={{ ...buttonReset, display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, padding: '0 14px', borderRadius: 12, color: c.text, background: kind === item ? c.blueWash : c.canvas, border: `1px solid ${kind === item ? '#EEA5C9' : 'transparent'}`, fontSize: 15, textAlign: 'left' }}><span>{item}</span>{kind === item && <Check size={18} color={c.blue} />}</button>)}
        </div>
        <button onClick={() => onConfirm(kind)} data-icustomer-confirm-visit style={{ ...buttonReset, width: '100%', minHeight: 50, marginTop: 18, borderRadius: 14, background: c.blue, color: '#fff', fontSize: 16, fontWeight: 650 }}>确认创建</button>
      </section>
    </div>
  );
}

function FilterSheet({
  tier, visit, onTierChange, onVisitChange, onReset, onClose,
}: {
  tier: TierFilter;
  visit: VisitFilter;
  onTierChange: (value: TierFilter) => void;
  onVisitChange: (value: VisitFilter) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const optionStyle = (selected: boolean): CSSProperties => ({
    ...buttonReset, minHeight: 38, padding: '0 12px', borderRadius: 999,
    color: selected ? c.blue : c.secondary,
    background: selected ? c.blueWash : c.canvas,
    border: `1px solid ${selected ? '#EEA5C9' : 'transparent'}`,
    fontSize: 13, fontWeight: selected ? 650 : 500,
  });
  return (
    <div role="dialog" aria-modal="true" aria-label="筛选客户" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', background: 'rgba(0,0,0,0.28)', zIndex: 10 }}>
      <section style={{ width: '100%', padding: '10px 16px 20px', borderRadius: '22px 22px 0 0', background: c.surface, boxShadow: '0 -12px 36px rgba(0,0,0,0.14)' }}>
        <div style={{ width: 36, height: 5, borderRadius: 999, margin: '0 auto 14px', background: '#D1D1D6' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, color: c.text, fontSize: 20 }}>筛选客户</h3>
          <IconButton label="关闭筛选" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div style={{ marginTop: 10, color: c.label, fontSize: 12, fontWeight: 650 }}>客户分层</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {([['all', '全部'], ['A', 'A 类'], ['B', 'B 类']] as const).map(([value, label]) => <button key={value} aria-pressed={tier === value} onClick={() => onTierChange(value)} style={optionStyle(tier === value)}>{label}</button>)}
        </div>
        <div style={{ marginTop: 18, color: c.label, fontSize: 12, fontWeight: 650 }}>拜访状态</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {([['all', '全部'], ['scheduled', '已安排'], ['pending', '待安排']] as const).map(([value, label]) => <button key={value} aria-pressed={visit === value} onClick={() => onVisitChange(value)} style={optionStyle(visit === value)}>{label}</button>)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '0.85fr 1.35fr', gap: 10, marginTop: 22 }}>
          <button type="button" onClick={onReset} style={{ ...buttonReset, minHeight: 50, borderRadius: 14, background: c.canvas, color: c.secondary, fontSize: 15, fontWeight: 650 }}>重置</button>
          <button type="button" onClick={onClose} data-icustomer-apply-filter style={{ ...buttonReset, minHeight: 50, borderRadius: 14, background: c.blue, color: '#fff', fontSize: 15, fontWeight: 650 }}>查看筛选结果</button>
        </div>
      </section>
    </div>
  );
}

function AddCustomerSheet({ onClose, onSubmit }: { onClose: () => void; onSubmit: (draft: Pick<Customer, 'name' | 'hospital' | 'department'>) => void }) {
  const [draft, setDraft] = useState({ name: '', hospital: '', department: '' });
  const canSubmit = Object.values(draft).every((value) => value.trim().length > 0);
  const fieldStyle: CSSProperties = { width: '100%', minHeight: 46, boxSizing: 'border-box', marginTop: 6, padding: '0 12px', borderRadius: 11, border: `1px solid ${c.divider}`, outline: 'none', color: c.text, background: c.canvas, font: 'inherit', fontSize: 14 };
  return (
    <div role="dialog" aria-modal="true" aria-label="添加客户" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', background: 'rgba(0,0,0,0.28)', zIndex: 10 }}>
      <form onSubmit={(event) => { event.preventDefault(); if (canSubmit) onSubmit(draft); }} style={{ width: '100%', padding: '10px 16px 20px', borderRadius: '22px 22px 0 0', background: c.surface, boxShadow: '0 -12px 36px rgba(0,0,0,0.14)' }}>
        <div style={{ width: 36, height: 5, borderRadius: 999, margin: '0 auto 14px', background: '#D1D1D6' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><h3 style={{ margin: 0, color: c.text, fontSize: 20 }}>添加客户</h3><IconButton label="关闭添加客户" onClick={onClose}><X size={20} /></IconButton></div>
        <p style={{ margin: '2px 0 14px', color: c.secondary, fontSize: 13 }}>先建立客户档案，后续可补充更多信息。</p>
        {([['name', '姓名', '输入客户姓名'], ['hospital', '所属医院', '输入医院名称'], ['department', '科室', '输入科室名称']] as const).map(([key, label, placeholder]) => <label key={key} style={{ display: 'block', marginTop: 11, color: c.label, fontSize: 12, fontWeight: 650 }}>{label}<input aria-label={label} value={draft[key]} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} placeholder={placeholder} style={fieldStyle} /></label>)}
        <button type="submit" data-icustomer-confirm-add disabled={!canSubmit} style={{ ...buttonReset, width: '100%', minHeight: 50, marginTop: 20, borderRadius: 14, background: canSubmit ? c.blue : '#D1D1D6', color: '#fff', fontSize: 16, fontWeight: 650, cursor: canSubmit ? 'pointer' : 'default' }}>添加客户</button>
      </form>
    </div>
  );
}

/** A self-contained mobile CRM prototype staged inside the iCustomer case. */
export default function IcustomerInteractive({ mode = 'interactive' }: { mode?: 'interactive' | 'showcase' }) {
  const [segment, setSegment] = useState<Segment>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customerRecords, setCustomerRecords] = useState(CUSTOMERS);
  const [topIds, setTopIds] = useState(() => new Set(CUSTOMERS.filter((customer) => customer.top).map((customer) => customer.id)));
  const [visitSheet, setVisitSheet] = useState(false);
  const [filterSheet, setFilterSheet] = useState(false);
  const [addCustomerSheet, setAddCustomerSheet] = useState(false);
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [visitFilter, setVisitFilter] = useState<VisitFilter>('all');
  const [toast, setToast] = useState('');
  const interactive = mode === 'interactive';
  const selected = customerRecords.find((customer) => customer.id === selectedId) ?? null;
  const customers = useMemo(() => customerRecords.filter((customer) => {
    const inSegment = segment === 'all' || (segment === 'linked' && customer.linked) || (segment === 'top' && topIds.has(customer.id));
    const inSearch = !query.trim() || `${customer.name}${customer.hospital}${customer.department}`.toLowerCase().includes(query.trim().toLowerCase());
    const inTier = tierFilter === 'all' || customer.tier === tierFilter;
    const inVisit = visitFilter === 'all' || (visitFilter === 'scheduled' ? customer.nextVisit !== '待安排' : customer.nextVisit === '待安排');
    return inSegment && inSearch && inTier && inVisit;
  }), [customerRecords, query, segment, tierFilter, topIds, visitFilter]);

  const toggleTop = () => {
    if (!selected) return;
    setTopIds((current) => {
      const next = new Set(current);
      if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id);
      return next;
    });
  };

  const confirmVisit = (kind: VisitKind) => {
    setVisitSheet(false);
    setToast(`已创建${kind} · 待同步`);
    window.setTimeout(() => setToast(''), 2600);
  };

  const addCustomer = (draft: Pick<Customer, 'name' | 'hospital' | 'department'>) => {
    const name = draft.name.trim();
    setCustomerRecords((current) => [...current, {
      id: `customer-${Date.now()}`, name, hospital: draft.hospital.trim(), department: draft.department.trim(),
      tier: 'B', linked: true, top: false, lastVisit: '未拜访', nextVisit: '待安排', note: '新建客户，待补充拜访计划。',
    }]);
    setAddCustomerSheet(false);
    setSegment('all');
    setQuery('');
    setToast(`已添加 ${name}`);
    window.setTimeout(() => setToast(''), 2600);
  };

  const activeFilterCount = Number(tierFilter !== 'all') + Number(visitFilter !== 'all');
  const activeFilters = [
    ...(tierFilter !== 'all' ? [{ id: 'tier', label: `${tierFilter} 类` }] : []),
    ...(visitFilter !== 'all' ? [{ id: 'visit', label: visitFilter === 'scheduled' ? '已安排' : '待安排' }] : []),
  ];
  const clearFilter = (id: string) => {
    if (id === 'tier') setTierFilter('all');
    if (id === 'visit') setVisitFilter('all');
  };

  const shell: CSSProperties = { width: 'min(100%, 393px)', minHeight: 780, position: 'relative', overflow: 'hidden', borderRadius: 30, background: c.canvas, color: c.text, fontFamily: '"Noto Sans SC", "Noto Sans SC Full", -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif', boxShadow: c.shadow, border: '1px solid rgba(255,255,255,0.72)' };
  if (selected) {
    return <div data-icustomer-app data-icustomer-mode={mode} style={shell}><DetailPage customer={selected} top={topIds.has(selected.id)} onBack={() => setSelectedId(null)} onToggleTop={toggleTop} onNewVisit={() => interactive && setVisitSheet(true)} />{interactive && visitSheet && <VisitSheet onClose={() => setVisitSheet(false)} onConfirm={confirmVisit} />}{toast && <div role="status" style={{ position: 'absolute', left: 20, right: 20, bottom: 22, zIndex: 20, padding: '12px 14px', borderRadius: 13, background: '#1C1C1E', color: '#fff', textAlign: 'center', fontSize: 13, boxShadow: '0 8px 22px rgba(0,0,0,0.24)' }}>{toast}</div>}</div>;
  }

  return (
    <div data-icustomer-app data-icustomer-mode={mode} style={shell}>
      <header style={{ padding: '16px 16px 12px', background: c.surface }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div><div style={{ color: c.label, fontSize: 12, fontWeight: 600 }}>上海西区 · 2021</div><h2 style={{ margin: '3px 0 0', color: c.text, fontSize: 24, lineHeight: 1.25, letterSpacing: '-0.03em' }}>客户管理</h2></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <button onClick={() => interactive && setAddCustomerSheet(true)} data-icustomer-add-customer aria-label="添加客户" style={{ ...buttonReset, minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0 6px', color: c.blue, background: 'transparent', fontSize: 13, fontWeight: 650 }}><UserPlus size={18} />添加</button>
          </div>
        </div>
        <div role="search" style={{ display: 'flex', alignItems: 'center', minHeight: 38, marginTop: 14, paddingLeft: 11, borderRadius: 10, background: c.grouped }}>
          <Search size={17} color={c.secondary} /><input aria-label="搜索客户、医院或科室" value={query} onChange={(event) => interactive && setQuery(event.target.value)} placeholder="搜索客户、医院或科室" readOnly={!interactive} style={{ minWidth: 0, flex: 1, outline: 'none', border: 0, padding: '0 8px', color: c.text, background: 'transparent', font: 'inherit', fontSize: 14 }} />
          <button type="button" onClick={() => interactive && setFilterSheet(true)} data-icustomer-open-filter aria-label={activeFilterCount ? `筛选客户，已选 ${activeFilterCount} 项` : '筛选客户'} style={{ ...buttonReset, position: 'relative', width: 40, alignSelf: 'stretch', display: 'inline-grid', placeItems: 'center', color: c.blue, background: 'transparent', borderLeft: `1px solid ${c.divider}` }}><SlidersHorizontal size={18} />{activeFilterCount > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 7, right: 7, width: 6, height: 6, borderRadius: 999, background: c.blue, boxShadow: `0 0 0 2px ${c.grouped}` }} />}</button>
        </div>
        <div style={{ marginTop: 12 }}><SegmentedControl value={segment} onChange={(next) => interactive && setSegment(next)} /></div>
      </header>
      <section style={{ padding: '13px 16px 9px', background: c.canvas }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: c.label, fontSize: 12, fontWeight: 600 }}>{segment === 'top' ? '重点客户' : '客户列表'} · {customers.length}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: c.blue, fontSize: 12, fontWeight: 600 }}><UsersRound size={15} /> 按最近拜访排序</span>
        </div>
        {activeFilterCount > 0 && <div aria-label="已选筛选条件" style={{ display: 'flex', gap: 6, marginTop: 9, overflowX: 'auto', scrollbarWidth: 'none' }}>
          {activeFilters.map((filter) => <button key={filter.id} type="button" aria-label={`清除筛选：${filter.label}`} onClick={() => interactive && clearFilter(filter.id)} data-icustomer-active-filter={filter.id} style={{ ...buttonReset, display: 'inline-flex', flexShrink: 0, alignItems: 'center', gap: 4, minHeight: 28, padding: '0 8px 0 10px', borderRadius: 999, color: c.indigo, background: c.indigoWash, fontSize: 12, fontWeight: 650 }}><span>{filter.label}</span><X size={13} strokeWidth={2.2} aria-hidden="true" /></button>)}
        </div>}
      </section>
      <section aria-label="客户列表" style={{ background: c.surface }}>
        {customers.length ? customers.map((customer) => <CustomerRow key={customer.id} customer={{ ...customer, top: topIds.has(customer.id) }} onOpen={() => interactive && setSelectedId(customer.id)} />) : <div style={{ padding: '40px 20px', textAlign: 'center', color: c.secondary, fontSize: 14 }}>没有匹配的客户</div>}
      </section>
      <div style={{ padding: '16px', background: c.canvas }}><div style={{ display: 'flex', gap: 10, padding: 13, borderRadius: 14, background: c.indigoWash, color: c.indigo }}><CalendarDays size={19} /><div><div style={{ fontSize: 13, fontWeight: 650 }}>今日待办</div><div style={{ marginTop: 3, fontSize: 12, lineHeight: 1.5 }}>还有 2 位客户等待安排拜访</div></div></div></div>
      {interactive && filterSheet && <FilterSheet tier={tierFilter} visit={visitFilter} onTierChange={setTierFilter} onVisitChange={setVisitFilter} onReset={() => { setTierFilter('all'); setVisitFilter('all'); }} onClose={() => setFilterSheet(false)} />}
      {interactive && addCustomerSheet && <AddCustomerSheet onClose={() => setAddCustomerSheet(false)} onSubmit={addCustomer} />}
      {toast && <div role="status" style={{ position: 'absolute', left: 20, right: 20, bottom: 22, zIndex: 20, padding: '12px 14px', borderRadius: 13, background: '#1C1C1E', color: '#fff', textAlign: 'center', fontSize: 13, boxShadow: '0 8px 22px rgba(0,0,0,0.24)' }}>{toast}</div>}
    </div>
  );
}
