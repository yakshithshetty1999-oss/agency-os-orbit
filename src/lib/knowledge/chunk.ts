// Pure chunker: keeps page references and nearest heading, splits on paragraph boundaries.
export type Page = { page: number | null; text: string };
export type Chunk = { index: number; page: number | null; section: string | null; content: string };
const HEADING = /^(#{1,6}\s+.+|[A-Z0-9][A-Za-z0-9 &/:,'()-]{2,80}:?|\d+(\.\d+)*\.?\s+[A-Z].{2,80}|# Sheet: .+)$/;
export function isHeading(line: string) { const t = line.trim(); return t.length > 2 && t.length <= 90 && !/[.!?]$/.test(t) && HEADING.test(t) && t.split(" ").length <= 12; }
export function chunkPages(pages: Page[], maxChars = 1800, overlap = 200): Chunk[] {
  const out: Chunk[] = []; let section: string | null = null;
  for (const p of pages) {
    const paras = p.text.replace(/\r/g, "").split(/\n{2,}|\n(?=#)/).map((x) => x.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
    let buf = ""; let bufSection = section;
    const flush = () => { const c = buf.trim(); if (c.length >= 40) out.push({ index: out.length, page: p.page, section: bufSection, content: c }); buf = c.length > overlap ? c.slice(-overlap) : ""; bufSection = section; };
    for (const para of paras) {
      const first = para.split("\n")[0]!;
      if (isHeading(first)) { if (buf.length > overlap + 40) flush(); section = first.replace(/^#+\s*/, "").replace(/:$/, ""); bufSection = section; }
      if (para.length > maxChars) { const step = maxChars - overlap - 2; for (let i = 0; i < para.length; i += step) { const piece = para.slice(i, i + step); if (buf.length + piece.length + 2 > maxChars) flush(); buf += (buf ? "\n\n" : "") + piece; } continue; }
      if (buf.length + para.length + 2 > maxChars) flush();
      buf += (buf ? "\n\n" : "") + para;
    }
    if (buf.trim().length > (out.length && out[out.length - 1]!.page === p.page ? overlap + 40 : 0)) { const c = buf.trim(); if (c.length >= 40 || !out.length) out.push({ index: out.length, page: p.page, section: bufSection, content: c }); }
  }
  return out.filter((c) => c.content.trim().length > 0);
}
