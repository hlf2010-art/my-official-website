/**
 * Minimal, dependency-free PPTX exporter.
 *
 * Builds a real OOXML package (a stored ZIP with hand-computed CRC32) that
 * PowerPoint, WPS and Keynote open natively — 4:3, brand-styled, one title
 * plus bullet body per slide. The demo's "导出 PPTX" therefore ends with an
 * actual file in the visitor's downloads, not a toast.
 */

export interface PptxSlide {
  title: string;
  subtitle?: string;
  bullets: string[];
  footer?: string;
}

/* ---------- CRC32 (IEEE) ---------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* ---------- stored ZIP writer ---------- */

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  /* fixed DOS timestamp: 2026-01-01 12:00 */
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  const u16 = (v: number) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff]);
  const u32 = (v: number) =>
    new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);
  const push = (target: Uint8Array[], ...parts: Uint8Array[]) => {
    for (const p of parts) target.push(p);
  };

  for (const e of entries) {
    const nameBytes = enc.encode(e.name);
    const crc = crc32(e.data);
    const headerParts = [
      u32(0x04034b50), u16(20), u16(0), u16(0), u16(dosTime), u16(dosDate),
      u32(crc), u32(e.data.length), u32(e.data.length), u16(nameBytes.length), u16(0),
      nameBytes,
    ];
    const headerLen = headerParts.reduce((s, p) => s + p.length, 0);
    push(chunks, ...headerParts, e.data);

    push(
      central,
      u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(dosTime), u16(dosDate),
      u32(crc), u32(e.data.length), u32(e.data.length), u16(nameBytes.length),
      u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), nameBytes,
    );
    offset += headerLen + e.data.length;
  }

  const centralSize = central.reduce((s, p) => s + p.length, 0);
  const end = [
    u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length),
    u32(centralSize), u32(offset), u16(0),
  ];

  const total = offset + centralSize + end.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of [...chunks, ...central, ...end]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

/* ---------- XML parts ---------- */

const xmlEscape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PML = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const AML = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const RML = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const RELS = 'http://schemas.openxmlformats.org/package/2006/relationships';

const GREEN = '147B58';
const ACCENT = '5CC693';
const INK = '1A1D1A';
const GRAY = '6B7268';

function contentTypes(slideCount: number): string {
  const slideOverrides = Array.from(
    { length: slideCount },
    (_, i) =>
      `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
${slideOverrides}
</Types>`;
}

const ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${RELS}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

function presentation(slideCount: number): string {
  const ids = Array.from(
    { length: slideCount },
    (_, i) => `<p:sldId id="${256 + i}" r:id="rId${2 + i}"/>`,
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="${AML}" xmlns:r="${RML}" xmlns:p="${PML}">
<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
<p:sldIdLst>${ids}</p:sldIdLst>
<p:sldSz cx="9144000" cy="6858000" type="screen4x3"/><p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;
}

function presentationRels(slideCount: number): string {
  const slides = Array.from(
    { length: slideCount },
    (_, i) =>
      `<Relationship Id="rId${2 + i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
  ).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${RELS}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
${slides}
</Relationships>`;
}

const SLIDE_MASTER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="${AML}" xmlns:r="${RML}" xmlns:p="${PML}">
<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FAFAF7"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
<p:txStyles>
<p:titleStyle><a:lvl1pPr><a:defRPr sz="3200" b="1"/></a:lvl1pPr></p:titleStyle>
<p:bodyStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:bodyStyle>
<p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle>
</p:txStyles>
</p:sldMaster>`;

const SLIDE_MASTER_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${RELS}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;

const SLIDE_LAYOUT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="${AML}" xmlns:r="${RML}" xmlns:p="${PML}" type="blank" preserve="1">
<p:cSld name="空白"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;

const SLIDE_LAYOUT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${RELS}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;

const THEME = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="${AML}" name="DeckBuddy">
<a:themeElements>
<a:clrScheme name="DeckBuddy">
<a:dk1><a:srgbClr val="${INK}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
<a:dk2><a:srgbClr val="3A3F3A"/></a:dk2><a:lt2><a:srgbClr val="FAFAF7"/></a:lt2>
<a:accent1><a:srgbClr val="${GREEN}"/></a:accent1><a:accent2><a:srgbClr val="${ACCENT}"/></a:accent2>
<a:accent3><a:srgbClr val="C9CFC7"/></a:accent3><a:accent4><a:srgbClr val="7FA8E0"/></a:accent4>
<a:accent5><a:srgbClr val="${GRAY}"/></a:accent5><a:accent6><a:srgbClr val="E3E6E1"/></a:accent6>
<a:hlink><a:srgbClr val="${GREEN}"/></a:hlink><a:folHlink><a:srgbClr val="2E9E72"/></a:folHlink>
</a:clrScheme>
<a:fontScheme name="DeckBuddy">
<a:majorFont><a:latin typeface="Microsoft YaHei"/><a:ea typeface="微软雅黑"/><a:cs typeface=""/></a:majorFont>
<a:minorFont><a:latin typeface="Microsoft YaHei"/><a:ea typeface="微软雅黑"/><a:cs typeface=""/></a:minorFont>
</a:fontScheme>
<a:fmtScheme name="DeckBuddy">
<a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="38100"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
</a:fmtScheme>
</a:themeElements>
</a:theme>`;

function textShape(id: number, name: string, x: number, y: number, cx: number, cy: number, paras: string): string {
  return `<p:sp>
<p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr/></p:nvSpPr>
<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr>
<p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${paras}</p:txBody>
</p:sp>`;
}

function para(text: string, opts: { size: number; bold?: boolean; color: string; bullet?: boolean; spaceAfter?: number }): string {
  const rPr = `<a:rPr lang="zh-CN" sz="${opts.size}"${opts.bold ? ' b="1"' : ''}><a:solidFill><a:srgbClr val="${opts.color}"/></a:solidFill><a:latin typeface="Microsoft YaHei"/><a:ea typeface="微软雅黑"/></a:rPr>`;
  const pPr = opts.bullet
    ? `<a:pPr marL="285750" indent="-285750"${opts.spaceAfter ? ` spcAft="${opts.spaceAfter}"` : ''}><a:buClr><a:srgbClr val="${GREEN}"/></a:buClr><a:buChar char="•"/></a:pPr>`
    : `<a:pPr${opts.spaceAfter ? ` spcAft="${opts.spaceAfter}"` : ''}/>`;
  return `<a:p>${pPr}<a:r>${rPr}<a:t>${xmlEscape(text)}</a:t></a:r></a:p>`;
}

function slideXml(s: PptxSlide, index: number, total: number): string {
  const shapes: string[] = [];
  if (index === 0) {
    /* cover — brand rule, big title, subtitle */
    shapes.push(
      `<p:sp><p:nvSpPr><p:cNvPr id="2" name="rule"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
<p:spPr><a:xfrm><a:off x="685800" y="2520000"/><a:ext cx="457200" cy="57150"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${GREEN}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>
<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="zh-CN"/></a:p></p:txBody></p:sp>`,
    );
    shapes.push(textShape(3, 'title', 685800, 2760000, 7772400, 1143000, para(s.title, { size: 4000, bold: true, color: INK })));
    if (s.subtitle) shapes.push(textShape(4, 'subtitle', 685800, 3960000, 7772400, 600000, para(s.subtitle, { size: 1800, color: GRAY })));
  } else {
    shapes.push(textShape(2, 'title', 685800, 480000, 7772400, 800000, para(s.title, { size: 2600, bold: true, color: INK })));
    shapes.push(
      `<p:sp><p:nvSpPr><p:cNvPr id="3" name="rule"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
<p:spPr><a:xfrm><a:off x="685800" y="1330000"/><a:ext cx="320040" cy="38100"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${GREEN}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>
<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="zh-CN"/></a:p></p:txBody></p:sp>`,
    );
    const bullets = s.bullets.map((b) => para(b, { size: 1600, color: '3A3F3A', bullet: true, spaceAfter: 120000 })).join('');
    shapes.push(textShape(4, 'body', 685800, 1650000, 7772400, 4200000, bullets));
  }
  const footer = s.footer ?? 'DeckBuddy 初稿 · AI 起草 · 人定稿';
  shapes.push(textShape(90, 'footer', 685800, 6420000, 6000000, 300000, para(footer, { size: 900, color: '9AA09A' })));
  shapes.push(textShape(91, 'pagenum', 8000000, 6420000, 800000, 300000, para(`${index + 1} / ${total}`, { size: 900, color: '9AA09A' })));

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="${AML}" xmlns:r="${RML}" xmlns:p="${PML}">
<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
${shapes.join('\n')}
</p:spTree></p:cSld>
<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

const SLIDE_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${RELS}">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;

function coreProps(title: string): string {
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${xmlEscape(title)}</dc:title><dc:creator>DeckBuddy</dc:creator>
<cp:lastModifiedBy>DeckBuddy</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`;
}

const APP_PROPS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
<Application>DeckBuddy</Application><Company>DeckBuddy</Company>
</Properties>`;

/* ---------- public API ---------- */

export function buildPptx(title: string, slides: PptxSlide[]): { bytes: Uint8Array; sizeKb: number } {
  const enc = new TextEncoder();
  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: enc.encode(contentTypes(slides.length)) },
    { name: '_rels/.rels', data: enc.encode(ROOT_RELS) },
    { name: 'docProps/core.xml', data: enc.encode(coreProps(title)) },
    { name: 'docProps/app.xml', data: enc.encode(APP_PROPS) },
    { name: 'ppt/presentation.xml', data: enc.encode(presentation(slides.length)) },
    { name: 'ppt/_rels/presentation.xml.rels', data: enc.encode(presentationRels(slides.length)) },
    { name: 'ppt/slideMasters/slideMaster1.xml', data: enc.encode(SLIDE_MASTER) },
    { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: enc.encode(SLIDE_MASTER_RELS) },
    { name: 'ppt/slideLayouts/slideLayout1.xml', data: enc.encode(SLIDE_LAYOUT) },
    { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: enc.encode(SLIDE_LAYOUT_RELS) },
    { name: 'ppt/theme/theme1.xml', data: enc.encode(THEME) },
  ];
  slides.forEach((s, i) => {
    entries.push({ name: `ppt/slides/slide${i + 1}.xml`, data: enc.encode(slideXml(s, i, slides.length)) });
    entries.push({ name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, data: enc.encode(SLIDE_RELS) });
  });
  const bytes = buildZip(entries);
  return { bytes, sizeKb: Math.max(1, Math.round(bytes.length / 1024)) };
}

export function downloadPptx(fileName: string, title: string, slides: PptxSlide[]): number {
  const { bytes, sizeKb } = buildPptx(title, slides);
  const buf = new ArrayBuffer(bytes.length);
  new Uint8Array(buf).set(bytes);
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return sizeKb;
}
