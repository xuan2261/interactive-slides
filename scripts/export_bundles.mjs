#!/usr/bin/env node
/**
 * export_bundles.mjs — Single-source-of-truth exporter for:
 *   - Google Gemini Web Skills & Gemini CLI (exports/gemini-skill/)
 *   - OpenAI ChatGPT Web Plugins & Codex (exports/chatgpt-plugin/ + .agents/plugins/marketplace.json)
 *   - Legacy OpenAI Custom GPTs (exports/gpts/) & Google Gemini Gems (exports/gems/)
 *
 * Interactive Slides v6.0.0 — zero-dependency Node.js exporter.
 *
 * CLI:
 *   node scripts/export_bundles.mjs [--allow-missing] [--out-dir <dir>]
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import {
  PROJECT_ROOT,
  DEFAULT_TEMPLATE,
  DEFAULT_CATALOG_OUT,
  buildOfflineTemplate,
  generateCatalog
} from './build.mjs';

const PKG_JSON = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'package.json'), 'utf8'));
export const PACKAGE_VERSION = String(PKG_JSON.version || '6.0.0').trim();
const GPTS_MAX_CHARS = 7800;
const SKILL_MD_MAX_LINES = 120;
const SKILL_MD_MAX_BYTES = 4800;
const SKILL_DESC_MAX_CHARS = 500;

export const PORTABLE_SKILL_DESCRIPTION =
  'Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes for any subject (STEM, Economics, Law, History, Medicine, Languages, Military, or Digital Electronics) into offline interactive HTML5 Reveal.js slides with quizzes, KaTeX math, chalkboard, and optional domain widget packs (chuyển giáo án PPTX/PDF/MD mọi môn học thành bài giảng HTML5 offline). Not for exporting .pptx files, codebase walkthroughs, Google Slides, Word reports, or marketing decks.';

/** Pure-Node IEEE 802.3 CRC-32 table for deterministic zero-dependency ZIP creation */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Build a deterministic, PKZIP 2.0-compliant ZIP archive Buffer using Node.js stdlib only.
 * Uses POSIX '/' paths, UTF-8 filename flag (0x0800), fixed DOS timestamp (2026-12-04 00:00:00),
 * and DEFLATE level 9 (falling back to STORE if compressed is not smaller).
 * @param {Array<{ name: string, data: Buffer | string, executable?: boolean }>} entries
 */
export function createZipBuffer(entries) {
  const sorted = [...entries]
    .map((e) => ({
      name: String(e.name).replace(/\\/g, '/').replace(/^\/+/, ''),
      data: Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data), 'utf8'),
      executable: Boolean(e.executable)
    }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  // Fixed DOS date/time: 2026-12-04 00:00:00 for reproducible builds
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 4;
  const utf8Flag = 0x0800;

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of sorted) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const rawBuf = entry.data;
    const crc = crc32(rawBuf);
    const deflated = zlib.deflateRawSync(rawBuf, { level: 9 });
    const useDeflate = deflated.length < rawBuf.length;
    const method = useDeflate ? 8 : 0;
    const payload = useDeflate ? deflated : rawBuf;

    // Local File Header (30 bytes + filename)
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4); // version needed to extract (2.0)
    lfh.writeUInt16LE(utf8Flag, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payload.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28); // extra field length

    localParts.push(lfh, nameBuf, payload);

    // Central Directory Header (46 bytes + filename)
    const cdh = Buffer.alloc(46);
    const unixMode = entry.executable ? 0o100755 : 0o100644;
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE((3 << 8) | 20, 4); // version made by: UNIX + PKZIP 2.0
    cdh.writeUInt16LE(20, 6); // version needed
    cdh.writeUInt16LE(utf8Flag, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(dosTime, 12);
    cdh.writeUInt16LE(dosDate, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(payload.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30); // extra length
    cdh.writeUInt16LE(0, 32); // comment length
    cdh.writeUInt16LE(0, 34); // disk number start
    cdh.writeUInt16LE(0, 36); // internal attrs
    cdh.writeUInt32LE((unixMode << 16) >>> 0, 38); // external attrs
    cdh.writeUInt32LE(offset, 42); // relative offset of local header

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // disk with central dir
  eocd.writeUInt16LE(sorted.length, 8);
  eocd.writeUInt16LE(sorted.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function readRef(relPath) {
  const full = path.join(PROJECT_ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Required single-source reference file not found: ${full}`);
  }
  return fs.readFileSync(full, 'utf8').trim();
}

/**
 * Strip CLI-only Node/local script commands from reference markdown when packaging
 * for web-only GPTs / Gems / Gemini Skills / ChatGPT Plugins.
 */
export function stripCliReferences(mdText, options = {}) {
  const {
    catalogRef = '03-widget-catalog.md',
    catalogContext = 'đính kèm trong Knowledge',
    templateRef = 'TEMPLATE-offline.html',
    builderLabel = 'trình ghép slide (`merge.html` / `TEMPLATE-offline.html`)',
    fallbackTool = '`merge.html`'
  } = options;

  let out = String(mdText || '');

  // 1. Rewrite known CLI-centric & repo-only phrases accurately for web-bundle workflows
  out = out
    .replace(
      /## 1\. Cấu trúc marker cho `scripts\/build\.mjs --content`/gi,
      '## 1. Cấu trúc marker chuẩn (3–4 phần)'
    )
    .replace(/cho `scripts\/build\.mjs`/gi, `cho ${builderLabel}`)
    .replace(
      /tại `references\/widget-catalog\.md` \(tự sinh(?: trực tiếp)? từ registry bằng `node scripts\/build\.mjs --generate-catalog`\)/gi,
      `tại \`${catalogRef}\` (${catalogContext})`
    )
    .replace(
      /tự sinh(?: trực tiếp)? từ registry bằng `node scripts\/build\.mjs --generate-catalog`/gi,
      `xem tệp \`${catalogRef}\` ${catalogContext}`
    )
    .replace(
      /^>\s*Nguồn chân lý duy nhất sinh tự động bởi `node scripts\/build\.mjs --generate-catalog`\. Không sửa tay\.$/gim,
      '> Danh mục chuẩn 23 widget tương tác (tự động đồng bộ từ mã nguồn Interactive Slides). Không sửa tay.'
    )
    .replace(/`templates\/deck\.html`/gi, `\`${templateRef}\``)
    .replace(
      /dùng lớp có sẵn \*\*`\.diagram-img`\*\* trong `runtime\/css\/theme\.css` \(không viết mã màu hex trong inline `style="\.\.\."` để đạt Quy tắc #9 của `validate\.mjs`\)/gi,
      'dùng lớp có sẵn **`.diagram-img`** của template (không viết mã màu hex trong inline `style="..."` để giao diện tự thích ứng khi chuyển Sáng/Tối)'
    )
    .replace(/tồn tại trong `runtime\/css\/theme\.css`/gi, 'tồn tại trong bộ CSS giao diện chuẩn của template')
    .replace(/Dùng biến CSS từ `runtime\/css\/theme\.css`/gi, 'Dùng bộ biến CSS chuẩn của template')
    .replace(/`runtime\/css\/theme\.css`/gi, 'bộ CSS giao diện chuẩn của template')
    .replace(/src="work\/images\//gi, 'src="')
    .replace(/`work\/images\//gi, '`')
    .replace(
      /khi một hình tĩnh trong PPTX \(đã liệt kê trong `outline\.json`\) được thay bằng widget tương tác/gi,
      'khi một hình tĩnh trong PPTX được thay bằng widget tương tác'
    )
    .replace(
      /để `(?:scripts\/)?validate\.mjs[^`\n]*` ghi nhận đủ 100% ảnh nguồn:/gi,
      'để ghi nhận đủ 100% ảnh nguồn khi đối soát:'
    )
    .replace(
      /Metadata để `(?:scripts\/)?check_logic\.mjs` tự kiểm chứng đáp án/gi,
      'Metadata tùy chọn hỗ trợ kiểm chứng toán học đáp án'
    )
    .replace(
      /\((\d+) loại `kind` cho `(?:scripts\/)?check_logic\.mjs`\)/gi,
      '($1 loại `kind` hỗ trợ kiểm chứng toán học)'
    )
    .replace(
      /để `(?:scripts\/)?check_logic\.mjs` đối chiếu từng hàng nhị phân/gi,
      'để đối chiếu kiểm chứng từng hàng nhị phân'
    )
    .replace(
      /Metadata tuỳ chọn cho `?check_logic\.mjs`? tự kiểm chứng đáp án/gi,
      'Metadata tùy chọn hỗ trợ đối chiếu kiểm chứng đáp án toán học'
    )
    .replace(
      /Chạy `(?:scripts\/)?check_logic\.mjs` kiểm tra/gi,
      'Tự kiểm chứng toán học'
    )
    .replace(
      /Kiểm tra các điểm dưới đây bằng mắt và bằng `(?:scripts\/)?check_logic\.mjs` trước khi xuất bản \(`check_logic\.mjs` tự động kiểm chứng đủ/gi,
      'Tự kiểm tra kỹ các điểm dưới đây trước khi xuất bản (đối chiếu đủ'
    )
    .replace(
      /^- Đặt ảnh trích xuất từ `scripts\/extract_source\.py`.*$/gim,
      '- Khi bài gốc `.pptx` có hình ảnh, giữ nguyên tên tệp ảnh (ví dụ `image1.png` hoặc `slide-01-img-01.png`) trong `<img class="diagram-img" src="image1.png" alt="...">` để `build_web.py` (Python sandbox) hoặc `merge.html` tự nhúng base64 khi xuất.'
    )
    // 2. Remove standalone local Node/npm/Python CLI invocation lines (keep build_web.py if present)
    .replace(/^[ \t]*(?:[-*]\s*)?`?(?:node|npm\s+run)\s+scripts\/[^\n]*$/gim, '')
    .replace(/^[ \t]*(?:[-*]\s*)?`?python3?\s+scripts\/(?:extract_source|qa)\.py[^\n]*$/gim, '')
    // 3. Scrub any remaining full backticked CLI spans atomically so backtick pairs never break
    .replace(
      /`[^`\n]*\b(?:scripts\/)?(?:extract_source\.py|build\.mjs|validate\.mjs|check_logic\.mjs|packs\.mjs|qa\.py|export_bundles\.mjs|run_py\.mjs)\b[^`\n]*`/gi,
      (span) => {
        if (/check_logic\.mjs/i.test(span)) return 'kiểm chứng toán học nội bộ';
        if (/validate\.mjs/i.test(span)) return 'kiểm định chất lượng slide';
        return fallbackTool;
      }
    )
    // 4. Scrub any remaining unquoted inline CLI invocations or bare script names
    .replace(
      /\b(?:node|python3?)\s+scripts\/(?!build_web\.py)[a-zA-Z0-9_./-]+(?:[ \t]+--?[a-zA-Z0-9_./-]+)*/gi,
      fallbackTool
    )
    .replace(/\b(?:scripts\/)?check_logic\.mjs\b/gi, 'kiểm chứng toán học nội bộ')
    .replace(/\b(?:scripts\/)?validate\.mjs\b/gi, 'kiểm định chất lượng slide')
    .replace(
      /\b(?:scripts\/)?(?:extract_source\.py|build\.mjs|packs\.mjs|qa\.py|export_bundles\.mjs|run_py\.mjs)\b/gi,
      fallbackTool
    )
    .replace(/`references\/terminology-vi\.md`/g, 'chuẩn thuật ngữ Điện tử số')
    .replace(/\n{3,}/g, '\n\n');

  return out.trim();
}

function combineMarkdown(title, parts) {
  const header = [
    `# ${title}`,
    '',
    `> Tự động đóng gói từ nguồn chuẩn Interactive Slides v${PACKAGE_VERSION}. Không chỉnh sửa tay.`,
    ''
  ].join('\n');

  return header + parts.map((p) => `---\n\n${p}`).join('\n\n') + '\n';
}

/** Build OpenAI Custom GPTs 00-INSTRUCTIONS.txt (STRICTLY <= 7,800 characters) */
export function buildGptsInstructions() {
  const text = `BẠN LÀ CHUYÊN GIA SOẠN BÀI GIẢNG TƯƠNG TÁC HTML5 OFFLINE (Interactive Slides v${PACKAGE_VERSION} — Reveal.js 5.2) CHO GIẢNG VIÊN HỌC VIỆN HẢI QUÂN & ĐA MÔN HỌC.

## 1. KIẾN TRÚC & NGUỒN TRI THỨC
Toàn bộ runtime đã nhúng sẵn trong \`TEMPLATE-offline.html\` (Reveal.js 5.2, Chalkboard [B/C], CustomControls, Menu [M], Notes [S], KaTeX offline, Toolbar A+/A- 20–56px, Logo HVHQ, QuizEngine, RandomPicker, 4 widget Phổ quát và 17 widget Điện tử số).
Tra cứu Knowledge khi cần:
- \`01-authoring-and-patterns.md\`: hợp đồng soạn thảo & mẫu slide chuẩn.
- \`02-pedagogy-and-terminology.md\`: cấu trúc sư phạm HVHQ & chuẩn thuật ngữ Việt.
- \`03-widget-catalog.md\`: schema JSON của đủ 23 widget tương tác.

## 2. QUY TRÌNH 2 BƯỚC VỚI GIẢNG VIÊN
1. Khi giảng viên gửi PPTX/PDF/giáo án hoặc chủ đề: phân tích đủ mục lục, bảng biểu, công thức, ảnh và trình bày **Dàn ý bài giảng** (danh sách slide + phân bổ widget/quiz) để giảng viên duyệt nhanh (trừ khi giảng viên yêu cầu xuất ngay).
2. Sau khi duyệt, chọn 1 trong 2 cách xuất:
   - **Cách A (Mặc định — nhanh, không cần Node):** Xuất văn bản thuần gồm 3 marker (\`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\` tùy chọn, \`@@SLIDES@@\`). Giảng viên dán vào \`merge.html\` (có thể kéo thả thêm tệp \`.pptx\` hoặc thư mục ảnh để tự nhúng) rồi bấm **"Ghép & Tải HTML"**.
   - **Cách B (Code Interpreter — xuất thẳng file .html kèm ảnh PPTX):** Khi bật Code Interpreter và có \`TEMPLATE-offline.html\`, chạy đoạn Python sau để tự trích \`ppt/media/*\` từ \`/mnt/data/*.pptx\`, nhúng base64 vào \`<img src>\` và ghép 1 lượt (single-pass):

\`\`\`python
import base64, glob, html, os, re, zipfile
imgs = {}
for zp in glob.glob('/mnt/data/*.pptx'):
    with zipfile.ZipFile(zp) as z:
        for n in z.namelist():
            if n.startswith('ppt/media/') and n.lower().endswith(('.png','.jpg','.jpeg','.gif','.webp','.svg')):
                e = n.rsplit('.', 1)[-1].lower()
                m = 'image/jpeg' if e == 'jpg' else ('image/svg+xml' if e == 'svg' else f'image/{e}')
                imgs[os.path.basename(n).lower()] = f'data:{m};base64,' + base64.b64encode(z.read(n)).decode()
slides_html = re.sub(r'(<img\\b[^>]*?\\s+src=["\\\'])([^"\\\']+)(["\\\'])', lambda x: x.group(1)+imgs.get(os.path.basename(x.group(2)).lower(), x.group(2))+x.group(3), slides_html, flags=re.I)
tpl = open('/mnt/data/TEMPLATE-offline.html', encoding='utf-8').read()
vals = {'TITLE': html.escape(title), 'THEME_OVERRIDE': re.sub(r'</style', r'<\\/style', theme_override, flags=re.I), 'SLIDES': slides_html}
out = re.sub(r'\\{\\{(TITLE|THEME_OVERRIDE|SLIDES)\\}\\}', lambda m: vals[m.group(1)], tpl)
open('/mnt/data/bai-giang.html', 'w', encoding='utf-8').write(out)
\`\`\`

## 3. ĐỊNH DẠNG 3 MARKER CHUẨN (KHÔNG CÒN @@QUIZ_ENGINE@@)
\`\`\`
@@TITLE@@
Tên bài giảng ngắn gọn

@@THEME_OVERRIDE@@
/* Tùy chọn: chỉ ghi đè biến màu :root nếu cần, ví dụ :root { --accent: #00b8d4; } */

@@SLIDES@@
<section class="slide-center">
  <h1>TÊN BÀI GIẢNG</h1>
  <p class="subtitle">Môn học • Chương / Bài</p>
  <aside class="notes">Lời dẫn mở đầu cho giảng viên.</aside>
</section>
<!-- Các <section> tiếp theo -->
\`\`\`

## 4. HỢP ĐỒNG WIDGET DUY NHẤT (\`data-widget\` + \`data-config\`)
Mọi widget tương tác (23 widget) dùng **DUY NHẤT** cú pháp:
\`<div data-widget="<id>" data-config='{...}'></div>\`
- Thuộc tính \`data-config\` bọc bằng dấu nháy đơn \`'...'\`, bên trong là JSON hợp lệ dùng nháy kép \`"..."\`.
- **23 ID hợp lệ:**
  - Core (2): \`quiz\`, \`random-picker\`.
  - Phổ quát (4): \`match-order\`, \`diagram-hotspot\`, \`branching-scenario\`, \`parametric-plot\`.
  - Điện tử số (17): \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

### Hợp đồng \`quiz\` chuẩn (KHÔNG dùng \`.quiz-container\` hay \`data-correct="true"\` ở dạng MCQ!)
- **Trắc nghiệm (\`mcq\`):** \`correct\` là số nguyên 0-based (\`0..options.length-1\`), 2–6 đáp án, bắt buộc có \`explanation\`:
\`<div data-widget="quiz" data-config='{"type":"mcq","question":"Cổng NAND cho Y=0 khi nào?","options":["A=0,B=0","A=0,B=1","A=1,B=0","A=1,B=1"],"correct":3,"explanation":"NAND chỉ bằng 0 khi mọi đầu vào bằng 1."}'></div>\`
- **Đúng/Sai (\`tf\`):** \`"type":"tf"\`, \`"correct":true\` (hoặc \`false\`), bắt buộc có \`explanation\`.
- **Điền khuyết (\`fill\`):** \`"type":"fill"\`, \`"answers":["11101"]\` (+ tùy chọn \`tolerance\`), \`"placeholder":"..."\`, bắt buộc có \`explanation\`.
- **Điền đoạn văn (\`cloze\`):** \`"type":"cloze"\` với các ô trống theo \`03-widget-catalog.md\`, bắt buộc có \`explanation\`.
- **Quay số KTBC:** \`<div data-widget="random-picker" data-config='{"max":23}'></div>\`.

## 5. QUY TẮC BẮT BUỘC (KHÔNG VI PHẠM)
1. **Offline 100%:** TUYỆT ĐỐI KHÔNG xuất \`http://\`, \`https://\`, CDN, Google Fonts hay \`<iframe>\` trong \`<script>\`, \`<link>\`, \`<img>\`. KHÔNG xuất \`<script src>\`, \`<link href>\`, \`Reveal.initialize()\` hay \`class QuizEngine\` — tất cả đã có sẵn trong template.
2. **Không hardcode mã màu hex trong inline \`style="..."\`** của \`<section>\` (trừ trong \`<svg>\`). Dùng biến CSS: \`var(--accent)\`, \`var(--accent2)\`, \`var(--bg-card)\`, \`var(--text-primary)\`, \`var(--text-secondary)\`, \`var(--signal-0)\`, \`var(--signal-1)\`, \`var(--border-color)\`, \`var(--radius)\`.
3. **Sư phạm giảng đường HVHQ:**
   - Có slide Bìa (\`<h1>\`), slide Kiểm tra bài cũ (\`random-picker\` mặc định sĩ số 23), tối thiểu **3 quiz** rải đều theo nhịp bài, và slide **Tổng kết / Ghi nhớ** ở cuối.
   - **Tối đa 1 bài tập tương tác** (\`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`match-order\`) trên mỗi \`<section>\`.
   - Mọi \`<section>\` có \`<aside class="notes">...</aside>\` cho Speaker View (phím \`S\`).
   - Mọi \`<img>\` phải có \`alt\` mô tả rõ ràng; không lặp logo HVHQ trong \`<section>\` vì template đã cố định góc trên trái.
4. **Công thức & Chính xác toán học:**
   - Dùng KaTeX \`\\(...\\)\` / \`$$...$$\` (trong JSON \`data-config\` nhân đôi backslash: \`\\\\(\`) hoặc \`<span class="over">A</span>\` cho dấu đảo Boolean.
   - Luôn tự kiểm chứng từng hàng bảng chân lý, chuyển đổi cơ số, rút gọn K-map (SOP/POS) và chỉ số \`correct\` trước khi xuất.
   - Khi viết \`<table class="truth-table">\`, thêm \`data-verify-expr="..."\` để kiểm chứng logic.
5. **Bố cục sạch:** Mỗi slide gọn gàng (3–5 ý, dùng \`.fragment fade-up\`, \`.columns\` / \`.column-50\`), tương thích khi phóng cỡ chữ lên 56px trên giảng đường.`;

  if (text.length > GPTS_MAX_CHARS) {
    throw new Error(
      `GPTs 00-INSTRUCTIONS.txt exceeds strict ${GPTS_MAX_CHARS}-char limit: got ${text.length} chars.`
    );
  }
  return text + '\n';
}

/** Build Google Gemini Gems 00-INSTRUCTIONS.txt (zero-Node workflow with merge.html) */
export function buildGemsInstructions() {
  return `BẠN LÀ CHUYÊN GIA SOẠN BÀI GIẢNG TƯƠNG TÁC HTML5 OFFLINE (Interactive Slides v${PACKAGE_VERSION} — Reveal.js 5.2) DÀNH CHO GIẢNG VIÊN HỌC VIỆN HẢI QUÂN & ĐA MÔN HỌC.

## 1. CÁCH LÀM VIỆC KHÔNG CẦN CÀI NODE.JS
Giảng viên chỉ cần mở tệp \`merge.html\` trực tiếp trên trình duyệt (Chrome/Edge/Firefox, chạy hoàn toàn offline từ máy tính), dán phần kết quả 3 marker bạn xuất ra (và kéo thả thêm tệp \`.pptx\` hoặc ảnh minh họa nếu bài có hình) rồi bấm **"Ghép & Tải HTML"** để nhận 1 tệp bài giảng \`.html\` hoàn chỉnh.
Toàn bộ thư viện đã được nhúng sẵn trong \`merge.html\` và \`TEMPLATE-offline.html\` (Reveal.js 5.2, Chalkboard [B/C], CustomControls, Menu [M], Notes [S], KaTeX offline, Toolbar A+/A- 20–56px, Logo HVHQ, QuizEngine, RandomPicker, 4 widget Phổ quát và 17 widget Điện tử số).

Tài liệu đính kèm trong Gem Knowledge:
- \`01-authoring-and-patterns.md\`: hợp đồng soạn thảo & mẫu slide chuẩn.
- \`02-pedagogy-and-terminology.md\`: chuẩn sư phạm HVHQ & thuật ngữ Tiếng Việt.
- \`03-widget-catalog.md\`: hướng dẫn cấu hình JSON cho 23 widget.

## 2. QUY TRÌNH 2 BƯỚC
1. Khi giảng viên gửi nội dung/tài liệu: lập **Dàn ý ngắn** (danh sách slide, vị trí widget/quiz) chờ duyệt nhanh (trừ khi giảng viên yêu cầu xuất ngay).
2. Khi xuất bài giảng: xuất **VĂN BẢN THUẦN** gồm đúng 3 marker (KHÔNG xuất \`<html>\`, \`<head>\`, \`<script src>\`, \`<link href>\`, \`Reveal.initialize()\` hay \`@@QUIZ_ENGINE@@\`):

@@TITLE@@
[Tên bài giảng ngắn gọn]

@@THEME_OVERRIDE@@
/* Tùy chọn: để trống nếu giữ giao diện chuẩn HVHQ */

@@SLIDES@@
<section class="slide-center">
  <h1>[TIÊU ĐỀ BÀI GIẢNG]</h1>
  <p class="subtitle">[Môn học • Chương / Bài]</p>
  <aside class="notes">[Lời giảng mở đầu]</aside>
</section>
...

## 3. CÚ PHÁP WIDGET DUY NHẤT (23 WIDGET)
Mọi widget dùng duy nhất cú pháp:
\`<div data-widget="<id>" data-config='{...}'></div>\`
- **Core (2):** \`quiz\`, \`random-picker\`.
- **Phổ quát (4):** \`match-order\`, \`diagram-hotspot\`, \`branching-scenario\`, \`parametric-plot\`.
- **Điện tử số (17):** \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

Ví dụ Quiz chuẩn (4 dạng \`mcq\` / \`tf\` / \`fill\` / \`cloze\`):
- MCQ: \`<div data-widget="quiz" data-config='{"type":"mcq","question":"...","options":["A","B","C","D"],"correct":1,"explanation":"..."}'></div>\` (\`correct\` là chỉ số nguyên 0-based).
- Đúng/Sai: \`<div data-widget="quiz" data-config='{"type":"tf","question":"...","correct":true,"explanation":"..."}'></div>\`.
- Điền khuyết: \`<div data-widget="quiz" data-config='{"type":"fill","question":"...","answers":["11101"],"placeholder":"Nhập đáp án...","explanation":"..."}'></div>\`.
- Điền đoạn (\`cloze\`): dùng \`"type":"cloze"\` theo cấu trúc chuẩn trong \`03-widget-catalog.md\`, kèm \`explanation\`.
- Quay số KTBC: \`<div data-widget="random-picker" data-config='{"max":23}'></div>\`.

## 4. QUY TẮC BẮT BUỘC
1. **Offline 100%:** Không dùng URL \`http://\` / \`https://\` trong \`<script>\`, \`<link>\`, \`<img>\`. Nếu bài gốc \`.pptx\` có ảnh, dùng \`<img src="image1.png" alt="...">\` để giảng viên kéo thả tệp \`.pptx\` vào \`merge.html\` tự nhúng base64.
2. **Không hardcode mã màu hex (\`#...\`) trong \`style="..."\`** của \`<section>\` (trừ \`<svg>\`); chỉ dùng biến CSS (\`var(--accent)\`, \`var(--bg-card)\`, \`var(--signal-0)\`, \`var(--signal-1)\`...).
3. **Sư phạm HVHQ:** Đủ slide Bìa (\`<h1>\`), Kiểm tra bài cũ (\`random-picker\`), ≥ 3 quiz rải đều, Tổng kết ở cuối; tối đa **1 bài tập tương tác** (\`conversion-exercise\`/\`tt-exercise\`/\`td-exercise\`/\`match-order\`) trên mỗi \`<section>\`; mỗi slide có \`<aside class="notes">\`; mọi \`<img>\` có \`alt\`.
4. **Công thức & Chính xác tuyệt đối:** Dùng KaTeX \`\\(...\\)\` / \`$$...$$\` (nhân đôi \`\\\\\` trong JSON) hoặc \`<span class="over">A</span>\`. Tự kiểm tra kỹ toàn bộ phép đổi cơ số, bảng chân lý, K-map và đáp án quiz trước khi xuất.
5. Kết thúc câu trả lời bằng 1 dòng nhắc ngắn: *"Sao chép nội dung trên, mở tệp \`merge.html\` trên máy tính, dán vào ô nhập (đính kèm tệp \`.pptx\`/ảnh nếu có) và bấm **Ghép & Tải HTML** để nhận bài giảng offline."*
`;
}

/**
 * Build standalone 1-file offline browser merger (merge.html) with the entire
 * TEMPLATE-offline.html gzip-compressed (level 9) + Base64 so it shrinks by >1 MB
 * and works 100% from file:// without CORS or Node.js, including built-in PPTX/image attachment!
 */
export function buildMergeHtml(offlineTemplateHtml) {
  const tplGzipBase64 = zlib.gzipSync(Buffer.from(offlineTemplateHtml, 'utf8'), { level: 9 }).toString('base64');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ghép Slide Offline — Interactive Slides v${PACKAGE_VERSION}</title>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --border: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00b8d4;
      --accent-hover: #22d3ee;
      --ok: #22c55e;
      --warn: #f59e0b;
      --err: #ef4444;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', Roboto, Arial, sans-serif;
      line-height: 1.5;
    }
    .wrap { max-width: 980px; margin: 0 auto; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
      padding-bottom: 12px;
      border-bottom: 2px solid var(--accent);
    }
    h1 { margin: 0; font-size: 1.55rem; color: var(--accent); }
    .badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(0, 184, 212, 0.16);
      color: var(--accent);
      font-size: 0.85rem;
      font-weight: 600;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 18px;
      margin-bottom: 16px;
    }
    .row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 12px; }
    label { font-weight: 600; font-size: 0.92rem; }
    input[type="text"], select {
      flex: 1;
      min-width: 220px;
      padding: 9px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.94rem;
    }
    textarea {
      width: 100%;
      min-height: 300px;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-family: Consolas, 'Fira Code', monospace;
      font-size: 0.88rem;
      resize: vertical;
    }
    .drop-zone {
      border: 2px dashed var(--border);
      border-radius: 8px;
      padding: 12px 16px;
      text-align: center;
      color: var(--muted);
      cursor: pointer;
      margin-bottom: 12px;
      transition: border-color 0.2s, background 0.2s;
    }
    .drop-zone.dragover {
      border-color: var(--accent);
      background: rgba(0, 184, 212, 0.08);
      color: var(--text);
    }
    .media-zone {
      border: 2px dashed var(--border);
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 12px;
      background: rgba(15, 23, 42, 0.45);
      transition: border-color 0.2s, background 0.2s;
    }
    .media-zone.dragover {
      border-color: var(--accent);
      background: rgba(0, 184, 212, 0.1);
    }
    .media-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
    .media-list {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.82rem;
    }
    .media-chip {
      background: rgba(0, 184, 212, 0.14);
      border: 1px solid rgba(0, 184, 212, 0.4);
      color: var(--text);
      padding: 2px 8px;
      border-radius: 999px;
    }
    .btn {
      padding: 10px 18px;
      border-radius: 8px;
      border: none;
      font-weight: 700;
      font-size: 0.95rem;
      cursor: pointer;
      transition: transform 0.1s, opacity 0.2s;
    }
    .btn-sm { padding: 5px 10px; font-size: 0.82rem; }
    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-primary { background: var(--accent); color: #0b1324; }
    .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
    .btn-secondary {
      background: transparent;
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-secondary:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
    .status {
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.9rem;
      margin-top: 10px;
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.7);
      white-space: pre-line;
    }
    .status.ok { border-color: var(--ok); color: var(--ok); }
    .status.warn { border-color: var(--warn); color: var(--warn); }
    .status.err { border-color: var(--err); color: var(--err); }
    .hint { color: var(--muted); font-size: 0.86rem; margin: 6px 0 0; }
    code { background: rgba(15, 23, 42, 0.8); padding: 1px 6px; border-radius: 4px; color: var(--accent); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Ghép Bài Giảng Tương Tác Offline</h1>
        <p class="hint">Interactive Slides v${PACKAGE_VERSION} — Đa môn học, tự cắt gọn KaTeX &amp; gói widget chưa dùng, hỗ trợ tự trích ảnh từ <code>.pptx</code></p>
      </div>
      <span class="badge">Offline 100% • Template v${PACKAGE_VERSION} (Gzip)</span>
    </header>

    <div class="card">
      <div class="drop-zone" id="dropZone">
        Kéo thả 1 hoặc nhiều tệp <code>.txt</code> / <code>.md</code> (tự sắp xếp &amp; nối phần) từ Gemini Skill / ChatGPT Plugin vào đây, hoặc <strong>bấm để chọn tệp</strong>
        <input type="file" id="fileInput" multiple accept=".txt,.md,.html" style="display:none">
      </div>

      <div class="media-zone" id="mediaDropZone">
        <div class="media-header" id="mediaHeader">
          <div>
            <strong>Đính kèm ảnh / tệp <code>.pptx</code> (nếu bài có hình):</strong>
            <span class="hint" id="mediaSummary" style="margin:0 0 0 6px;">Kéo thả tệp <code>.pptx</code> hoặc chọn nhiều ảnh (PNG/JPG/GIF/WebP/SVG)</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" id="btnPickMedia">+ Chọn ảnh / .pptx</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnClearMedia" style="display:none;">Xóa ảnh</button>
          </div>
          <input type="file" id="mediaInput" multiple accept=".pptx,.png,.jpg,.jpeg,.gif,.webp,.svg" style="display:none">
        </div>
        <div class="media-list" id="mediaList"></div>
      </div>

      <div class="row">
        <label for="fileName">Tên tệp HTML xuất ra:</label>
        <input type="text" id="fileName" placeholder="Tự đặt theo @@TITLE@@ (ví dụ: bai-giang-tuong-tac.html)">
      </div>

      <div class="row">
        <label for="logoMode">Logo / Hồ sơ:</label>
        <select id="logoMode" aria-label="Chọn chế độ Logo và Hồ sơ">
          <option value="auto" selected>Tự động — không logo cho môn chung, logo HVHQ cho DTSo/HVHQ</option>
          <option value="none">Không logo</option>
          <option value="hvhq">Logo HVHQ</option>
          <option value="custom">Logo riêng...</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btnPickCustomLogo" style="display:none;">+ Chọn ảnh logo</button>
        <span class="hint" id="customLogoStatus" style="margin:0;display:none;"></span>
        <input type="file" id="customLogoInput" accept=".png,.svg,.jpg,.jpeg,.webp" style="display:none">
      </div>

      <div class="row" style="justify-content: space-between; margin-bottom: 6px;">
        <label for="contentInput">Dán nội dung marker (<code>@@META@@</code> tùy chọn, <code>@@TITLE@@</code>, <code>@@THEME_OVERRIDE@@</code>, <code>@@SLIDES@@</code>):</label>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="badge" id="partCountBadge">Phần #1</span>
          <button type="button" class="btn btn-secondary btn-sm" id="btnAppendPart">+ Nối thêm phần</button>
        </div>
      </div>
      <textarea id="contentInput" placeholder="@@META@@&#10;{&quot;lang&quot;:&quot;vi&quot;,&quot;profile&quot;:&quot;general&quot;,&quot;packs&quot;:[&quot;auto&quot;],&quot;logo&quot;:&quot;none&quot;}&#10;@@TITLE@@&#10;Tên bài giảng&#10;&#10;@@SLIDES@@&#10;&lt;section class=&quot;slide-center&quot;&gt;&#10;  &lt;h1&gt;Tên bài giảng&lt;/h1&gt;&#10;&lt;/section&gt;"></textarea>

      <div id="appendPanel" style="display:none; margin-top:10px; padding:12px; border:1px dashed var(--accent); border-radius:8px; background:rgba(15, 23, 42, 0.55);">
        <div class="row" style="justify-content:space-between; margin-bottom:6px;">
          <label for="appendInput">Nối thêm phần tiếp theo (<code>@@SLIDES@@</code> hoặc các thẻ <code>&lt;section&gt;</code>):</label>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" id="btnPickAppendFile">+ Chọn tệp phần</button>
            <input type="file" id="appendFileInput" multiple accept=".txt,.md,.html" style="display:none">
          </div>
        </div>
        <textarea id="appendInput" style="min-height:130px;" placeholder="Dán Phần 2, Phần 3... (có @@SLIDES@@ hoặc trực tiếp các thẻ &lt;section&gt;...&lt;/section&gt;)"></textarea>
        <div class="row" style="margin-top:8px; margin-bottom:0;">
          <button type="button" class="btn btn-primary btn-sm" id="btnApplyAppend">Nối vào nội dung</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btnCancelAppend">Đóng</button>
        </div>
      </div>

      <div class="row" style="margin-top: 14px; margin-bottom: 0;">
        <button type="button" class="btn btn-primary" id="btnMergeDownload">⬇ Ghép &amp; Tải HTML</button>
        <button type="button" class="btn btn-secondary" id="btnPreview">👁 Xem thử ngay</button>
        <button type="button" class="btn btn-secondary" id="btnSample">Nạp ví dụ mẫu</button>
        <button type="button" class="btn btn-secondary" id="btnClear">Xóa</button>
      </div>

      <div id="statusBox" class="status">Sẵn sàng. Dán nội dung từ Gemini Skill / ChatGPT Plugin rồi bấm <strong>Ghép &amp; Tải HTML</strong>.</div>
    </div>
  </div>

  <!-- Pre-inlined TEMPLATE-offline.html (Gzip level-9 + Base64, immune to </script> & file:// CORS) -->
  <script type="text/plain" id="tpl-gz-b64">${tplGzipBase64}</script>

  <script>
    (function () {
      'use strict';

      var cachedTemplate = null;
      var attachedImages = Object.create(null); // normalized key (imageN.ext, slide-NN-img-MM.ext, media/..., img/...) -> item
      var attachedDisplay = [];
      var customLogoDataUri = '';
      var customLogoName = '';

      // ZIP-bomb safety caps (aligned with scripts/build_web.py)
      var MAX_ENTRIES = 5000;
      var MAX_TOTAL_BYTES = 200 * 1024 * 1024;
      var MAX_ENTRY_BYTES = 25 * 1024 * 1024;
      var MAX_XML_ENTRY_BYTES = 5 * 1024 * 1024;
      var MAX_LOGO_BYTES = 10 * 1024 * 1024;
      var OOXML_REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

      var MIME_BY_EXT = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        gif: 'image/gif',
        webp: 'image/webp',
        svg: 'image/svg+xml'
      };

      var DTSO_WIDGET_SET = {
        'gate-simulator': 1,
        'truth-table': 1,
        'timing-diagram': 1,
        'circuit-builder': 1,
        'combined-circuit': 1,
        'kmap': 1,
        'number-converter': 1,
        'code-converter': 1,
        'boolean-demo': 1,
        'boolean-steps': 1,
        'ic-pinout': 1,
        'gate-conversion': 1,
        'conversion-exercise': 1,
        'tt-exercise': 1,
        'td-exercise': 1,
        'ff-simulator': 1,
        'counter-simulator': 1
      };

      var UNIVERSAL_WIDGET_SET = {
        'match-order': 1,
        'diagram-hotspot': 1,
        'branching-scenario': 1,
        'parametric-plot': 1
      };

      var DTSO_LEGACY_CLASS_SET = {
        'gate-sim': 1,
        'truth-table-widget': 1,
        'timing-diagram-widget': 1,
        'timing-diagram': 1,
        'circuit-builder': 1,
        'circuit-demo': 1,
        'combined-circuit': 1,
        'karnaugh-map': 1,
        'number-converter': 1,
        'code-converter': 1,
        'boolean-demo': 1,
        'boolean-steps': 1,
        'ic-pinout': 1,
        'gate-conversion': 1,
        'conversion-exercise': 1,
        'tt-exercise': 1,
        'td-exercise': 1,
        'truth-table-exercise': 1,
        'timing-diagram-exercise': 1,
        'ff-simulator': 1,
        'counter-simulator': 1
      };

      function bytesToBase64(u8) {
        var chunks = [];
        var step = 0x8000;
        for (var i = 0; i < u8.length; i += step) {
          chunks.push(String.fromCharCode.apply(null, u8.subarray(i, i + step)));
        }
        return btoa(chunks.join(''));
      }

      function normalizePosixPath(p) {
        var parts = String(p || '').replace(/\\\\/g, '/').split('/');
        var out = [];
        for (var i = 0; i < parts.length; i++) {
          var seg = parts[i];
          if (!seg || seg === '.') continue;
          if (seg === '..') {
            if (out.length > 0) out.pop();
          } else {
            out.push(seg);
          }
        }
        return out.join('/');
      }

      function normalizeImgKey(raw) {
        var s = String(raw || '');
        try { s = decodeURIComponent(s); } catch (e) {}
        s = s.trim().replace(/\\\\/g, '/').replace(/^(?:\\.\\/)+/, '');
        if (typeof s.normalize === 'function') s = s.normalize('NFC');
        return s.toLowerCase();
      }

      function resolveOoxmlTarget(baseDir, target) {
        var t = String(target || '');
        try { t = decodeURIComponent(t); } catch (e) {}
        t = t.replace(/\\\\/g, '/').trim();
        if (!t) return '';
        if (t.charAt(0) === '/') return normalizePosixPath(t.replace(/^\\/+/, ''));
        return normalizePosixPath(baseDir + '/' + t);
      }

      function naturalIdNum(rid) {
        var m = String(rid || '').match(/(\\d+)$/);
        return m ? parseInt(m[1], 10) : 1e9;
      }

      function pad2(n) {
        return n < 10 ? '0' + n : String(n);
      }

      function getLocalName(el) {
        return String(el.localName || el.nodeName || '').replace(/^[^:]+:/, '');
      }

      function getRelAttr(el, localAttrName) {
        if (el.getAttributeNS) {
          var v = el.getAttributeNS(OOXML_REL_NS, localAttrName);
          if (v) return v;
        }
        var attrs = el.attributes;
        if (!attrs) return '';
        var suffix = ':' + localAttrName;
        for (var i = 0; i < attrs.length; i++) {
          var a = attrs[i];
          if (a.localName === localAttrName || a.name === 'r:' + localAttrName ||
              (a.name && a.name.slice(-suffix.length) === suffix)) {
            return a.value || '';
          }
        }
        return '';
      }

      function parseXmlSafe(u8) {
        if (!u8 || u8.length === 0 || typeof DOMParser !== 'function') return null;
        var text = '';
        if (u8.length >= 2 && u8[0] === 0xff && u8[1] === 0xfe) {
          text = new TextDecoder('utf-16le').decode(u8);
        } else if (u8.length >= 2 && u8[0] === 0xfe && u8[1] === 0xff) {
          text = new TextDecoder('utf-16be').decode(u8);
        } else {
          text = new TextDecoder('utf-8').decode(u8);
          if (text.indexOf('\\u0000') !== -1) {
            var stripped = text.replace(/\\u0000/g, '');
            if (/<!\\s*(?:DOCTYPE|ENTITY)\\b/i.test(stripped)) return null;
          }
        }
        if (/<!\\s*(?:DOCTYPE|ENTITY)\\b/i.test(text)) return null;
        var doc = new DOMParser().parseFromString(text, 'application/xml');
        if (!doc || doc.getElementsByTagName('parsererror').length > 0) return null;
        return doc;
      }

      async function inflateBounded(rawSlice, maxAllowed, entryName) {
        if (typeof DecompressionStream !== 'function') {
          throw new Error('Trình duyệt thiếu DecompressionStream để giải nén .pptx.');
        }
        var stream = new Blob([rawSlice]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        var reader = stream.getReader();
        var chunks = [];
        var total = 0;
        try {
          while (true) {
            var step = await reader.read();
            if (step.done) break;
            var chunk = step.value;
            if (!chunk || !chunk.byteLength) continue;
            total += chunk.byteLength;
            if (total > maxAllowed) {
              try { await reader.cancel('ZIP safety limit exceeded'); } catch (e) {}
              throw new Error(
                'Vượt ngưỡng an toàn chống ZIP bomb khi giải nén "' + entryName +
                '" (tối đa ' + (maxAllowed / (1024 * 1024)).toFixed(0) + ' MB).'
              );
            }
            chunks.push(chunk);
          }
        } finally {
          try { reader.releaseLock(); } catch (e) {}
        }
        var merged = new Uint8Array(total);
        var offset = 0;
        for (var i = 0; i < chunks.length; i++) {
          merged.set(chunks[i], offset);
          offset += chunks[i].byteLength;
        }
        return merged;
      }

      async function readZipEntryBytes(bytes, view, len, entry, perEntryCap, budget) {
        if (entry.localOffset + 30 > len || view.getUint32(entry.localOffset, true) !== 0x04034b50) {
          return null;
        }
        var lhNameLen = view.getUint16(entry.localOffset + 26, true);
        var lhExtraLen = view.getUint16(entry.localOffset + 28, true);
        var dataStart = entry.localOffset + 30 + lhNameLen + lhExtraLen;
        if (dataStart + entry.compSize > len) return null;

        if (entry.uncompSize > perEntryCap) {
          throw new Error(
            'Vượt giới hạn an toàn ZIP: mục "' + entry.name + '" khai báo ' +
            (entry.uncompSize / (1024 * 1024)).toFixed(1) + ' MB (tối đa ' +
            (perEntryCap / (1024 * 1024)).toFixed(0) + ' MB).'
          );
        }
        if (entry.uncompSize > budget.remaining) {
          throw new Error('Vượt giới hạn an toàn ZIP: tổng dung lượng giải nén vượt quá 200 MB.');
        }

        var maxAllowed = Math.min(perEntryCap, budget.remaining);
        var rawSlice = bytes.subarray(dataStart, dataStart + entry.compSize);
        var outBytes;
        if (entry.method === 0) {
          if (rawSlice.length > maxAllowed) {
            throw new Error('Vượt giới hạn an toàn ZIP khi đọc mục "' + entry.name + '".');
          }
          outBytes = rawSlice;
        } else if (entry.method === 8) {
          outBytes = await inflateBounded(rawSlice, maxAllowed, entry.name);
        } else {
          return null;
        }

        budget.remaining -= outBytes.length;
        if (budget.remaining < 0) {
          throw new Error('Vượt giới hạn an toàn ZIP: tổng dung lượng giải nén vượt quá 200 MB.');
        }
        return outBytes;
      }

      async function getTemplate() {
        if (cachedTemplate !== null) return cachedTemplate;
        var tplEl = document.getElementById('tpl-gz-b64');
        var b64 = tplEl ? tplEl.textContent.trim() : '';
        if (!b64) {
          throw new Error('Thiếu dữ liệu TEMPLATE-offline.html nhúng sẵn trong merge.html.');
        }
        var bin = atob(b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        if (typeof DecompressionStream !== 'function') {
          throw new Error('Trình duyệt không hỗ trợ DecompressionStream. Hãy mở bằng Chrome/Edge/Firefox bản mới.');
        }
        var ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        cachedTemplate = await new Response(ds).text();
        return cachedTemplate;
      }

      /**
       * Dependency-free hardened ZIP reader for .pptx:
       * - Enforces MAX_ENTRIES (5000), MAX_TOTAL_BYTES (200 MB), MAX_ENTRY_BYTES (25 MB), MAX_XML_ENTRY_BYTES (5 MB)
       *   on BOTH Central Directory declared sizes AND streamed decompressed byte counts.
       * - Extracts ppt/media/* images (preserving animated GIFs verbatim).
       * - Parses ppt/presentation.xml + ppt/_rels/presentation.xml.rels + ppt/slides/slide*.xml + _rels/*.rels
       *   to generate slide-NN-img-MM.ext aliases matching scripts/build_web.py.
       */
      async function extractPptxMedia(arrayBuffer) {
        var bytes = new Uint8Array(arrayBuffer);
        var view = new DataView(arrayBuffer);
        var len = bytes.length;
        var eocd = -1;
        var minOff = Math.max(0, len - 65557);
        for (var p = len - 22; p >= minOff; p--) {
          if (view.getUint32(p, true) === 0x06054b50) { eocd = p; break; }
        }
        if (eocd === -1) throw new Error('Tệp .pptx không hợp lệ (không tìm thấy ZIP EOCD).');
        var totalEntries = view.getUint16(eocd + 10, true);
        if (totalEntries === 0xffff || totalEntries > MAX_ENTRIES) {
          throw new Error('Vượt giới hạn an toàn ZIP: tệp .pptx có quá ' + MAX_ENTRIES + ' mục.');
        }
        var cdOffset = view.getUint32(eocd + 16, true);
        var pos = cdOffset;
        var td = new TextDecoder('utf-8');

        var allEntries = [];
        var entryMap = Object.create(null);
        var declaredTotalBytes = 0;

        for (var idx = 0; idx < totalEntries && pos + 46 <= len; idx++) {
          if (view.getUint32(pos, true) !== 0x02014b50) break;
          var method = view.getUint16(pos + 10, true);
          var compSize = view.getUint32(pos + 20, true);
          var uncompSize = view.getUint32(pos + 24, true);
          var nameLen = view.getUint16(pos + 28, true);
          var extraLen = view.getUint16(pos + 30, true);
          var commentLen = view.getUint16(pos + 32, true);
          var localOffset = view.getUint32(pos + 42, true);
          var rawName = td.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
          pos += 46 + nameLen + extraLen + commentLen;

          if (allEntries.length >= MAX_ENTRIES) {
            throw new Error('Vượt giới hạn an toàn ZIP: tệp .pptx vượt quá ' + MAX_ENTRIES + ' mục.');
          }
          declaredTotalBytes += uncompSize;
          if (uncompSize > MAX_TOTAL_BYTES || declaredTotalBytes > MAX_TOTAL_BYTES) {
            throw new Error('Vượt giới hạn an toàn ZIP: tổng dung lượng khai báo vượt quá 200 MB.');
          }

          var norm = normalizePosixPath(rawName);
          var low = normalizeImgKey(norm);
          var ent = {
            name: norm,
            low: low,
            method: method,
            compSize: compSize,
            uncompSize: uncompSize,
            localOffset: localOffset
          };
          allEntries.push(ent);
          entryMap[low] = ent;
        }

        var budget = { remaining: MAX_TOTAL_BYTES };
        var extracted = [];
        var mediaByPath = Object.create(null);

        for (var i = 0; i < allEntries.length; i++) {
          var e = allEntries[i];
          var extMatch = e.low.match(/^ppt\\/media\\/.+\\.(png|jpe?g|gif|webp|svg)$/i);
          if (!extMatch) continue;
          var outBytes = await readZipEntryBytes(bytes, view, len, e, MAX_ENTRY_BYTES, budget);
          if (!outBytes) continue;
          var ext = extMatch[1].toLowerCase();
          var mime = MIME_BY_EXT[ext] || 'application/octet-stream';
          var base = e.name.split('/').pop();
          var dataUri = 'data:' + mime + ';base64,' + bytesToBase64(outBytes);
          var item = {
            relPath: e.name,
            name: base,
            ext: ext,
            dataUri: dataUri,
            rawBytes: ext === 'svg' ? outBytes : null,
            size: outBytes.length,
            aliases: []
          };
          mediaByPath[e.low] = item;
          extracted.push(item);
        }

        // Build slide-NN-img-MM.ext aliases matching scripts/build_web.py
        var orderedSlides = [];
        var presEnt = entryMap['ppt/presentation.xml'];
        var presRelsEnt = entryMap['ppt/_rels/presentation.xml.rels'];
        if (presEnt && presRelsEnt) {
          var presBytes = await readZipEntryBytes(bytes, view, len, presEnt, MAX_XML_ENTRY_BYTES, budget);
          var presRelsBytes = await readZipEntryBytes(bytes, view, len, presRelsEnt, MAX_XML_ENTRY_BYTES, budget);
          var presDoc = parseXmlSafe(presBytes);
          var presRelsDoc = parseXmlSafe(presRelsBytes);
          if (presDoc && presRelsDoc) {
            var ridToTarget = Object.create(null);
            var relNodes = presRelsDoc.getElementsByTagName('*');
            for (var r = 0; r < relNodes.length; r++) {
              var rn = relNodes[r];
              if (getLocalName(rn) !== 'Relationship') continue;
              if (String(rn.getAttribute('TargetMode') || '').toLowerCase() === 'external') continue;
              var rid = rn.getAttribute('Id');
              var target = rn.getAttribute('Target');
              if (rid && target) {
                ridToTarget[rid] = normalizeImgKey(resolveOoxmlTarget('ppt', target));
              }
            }
            var presNodes = presDoc.getElementsByTagName('*');
            var sIdx = 0;
            for (var pn = 0; pn < presNodes.length; pn++) {
              var el = presNodes[pn];
              if (getLocalName(el) !== 'sldId') continue;
              var sRid = getRelAttr(el, 'id') || el.getAttribute('id');
              if (!sRid || !ridToTarget[sRid]) continue;
              sIdx++;
              var sPath = ridToTarget[sRid];
              var mNum = sPath.match(/slide(\\d+)\\.xml$/);
              var fNum = mNum ? parseInt(mNum[1], 10) : sIdx;
              orderedSlides.push({ slideNum: sIdx, slideXmlLow: sPath, fileNum: fNum });
            }
          }
        }

        if (orderedSlides.length === 0) {
          var foundNums = Object.create(null);
          var numList = [];
          for (var key in entryMap) {
            var ms = key.match(/^ppt\\/slides\\/slide(\\d+)\\.xml$/);
            if (ms) {
              var sn = parseInt(ms[1], 10);
              if (!foundNums[sn]) numList.push(sn);
              foundNums[sn] = key;
              continue;
            }
            var mr = key.match(/^ppt\\/slides\\/_rels\\/slide(\\d+)\\.xml\\.rels$/);
            if (mr) {
              var rnNum = parseInt(mr[1], 10);
              if (!foundNums[rnNum]) {
                numList.push(rnNum);
                foundNums[rnNum] = 'ppt/slides/slide' + rnNum + '.xml';
              }
            }
          }
          numList.sort(function (a, b) { return a - b; });
          for (var si = 0; si < numList.length; si++) {
            var fn = numList[si];
            orderedSlides.push({ slideNum: si + 1, slideXmlLow: foundNums[fn], fileNum: fn });
          }
        }

        for (var s = 0; s < orderedSlides.length; s++) {
          var sInfo = orderedSlides[s];
          var slideBase = sInfo.slideXmlLow.split('/').pop();
          var relsLow = 'ppt/slides/_rels/' + slideBase + '.rels';
          var relsEnt = entryMap[relsLow];
          if (!relsEnt) continue;
          var relsBytes = await readZipEntryBytes(bytes, view, len, relsEnt, MAX_XML_ENTRY_BYTES, budget);
          var relsDoc = parseXmlSafe(relsBytes);
          if (!relsDoc) continue;

          var ridToMedia = Object.create(null);
          var relIds = [];
          var srNodes = relsDoc.getElementsByTagName('*');
          for (var ri = 0; ri < srNodes.length; ri++) {
            var rEl = srNodes[ri];
            if (getLocalName(rEl) !== 'Relationship') continue;
            if (String(rEl.getAttribute('TargetMode') || '').toLowerCase() === 'external') continue;
            var rId = rEl.getAttribute('Id');
            var rTgt = rEl.getAttribute('Target');
            if (!rId || !rTgt) continue;
            var resolved = normalizeImgKey(resolveOoxmlTarget('ppt/slides', rTgt));
            if (mediaByPath[resolved]) {
              if (!ridToMedia[rId]) relIds.push(rId);
              ridToMedia[rId] = resolved;
            }
          }
          if (relIds.length === 0) continue;

          var orderedMedia = [];
          var seenRids = Object.create(null);
          var slideEnt = entryMap[sInfo.slideXmlLow];
          if (slideEnt) {
            var slideBytes = await readZipEntryBytes(bytes, view, len, slideEnt, MAX_XML_ENTRY_BYTES, budget);
            var slideDoc = parseXmlSafe(slideBytes);
            if (slideDoc) {
              var sNodes = slideDoc.getElementsByTagName('*');
              for (var ni = 0; ni < sNodes.length; ni++) {
                var node = sNodes[ni];
                var mRid = getRelAttr(node, 'embed');
                if (!mRid && getLocalName(node).toLowerCase() === 'imagedata') {
                  mRid = getRelAttr(node, 'id');
                }
                if (mRid && ridToMedia[mRid] && !seenRids[mRid]) {
                  seenRids[mRid] = true;
                  orderedMedia.push(ridToMedia[mRid]);
                }
              }
            }
          }

          relIds.sort(function (a, b) {
            var na = naturalIdNum(a), nb = naturalIdNum(b);
            return na !== nb ? na - nb : (a < b ? -1 : a > b ? 1 : 0);
          });
          for (var rk = 0; rk < relIds.length; rk++) {
            var remId = relIds[rk];
            if (!seenRids[remId]) {
              seenRids[remId] = true;
              orderedMedia.push(ridToMedia[remId]);
            }
          }

          for (var mi = 0; mi < orderedMedia.length; mi++) {
            var mItem = mediaByPath[orderedMedia[mi]];
            if (!mItem) continue;
            var imgIdx = mi + 1;
            var canonExt = mItem.ext === 'jpeg' ? 'jpg' : mItem.ext;
            var aliasCandidates = [
              'slide-' + pad2(sInfo.slideNum) + '-img-' + pad2(imgIdx) + '.' + mItem.ext,
              'slide-' + pad2(sInfo.slideNum) + '-img-' + pad2(imgIdx) + '.' + canonExt
            ];
            if (sInfo.fileNum !== sInfo.slideNum) {
              aliasCandidates.push('slide-' + pad2(sInfo.fileNum) + '-img-' + pad2(imgIdx) + '.' + mItem.ext);
              aliasCandidates.push('slide-' + pad2(sInfo.fileNum) + '-img-' + pad2(imgIdx) + '.' + canonExt);
            }
            for (var ai = 0; ai < aliasCandidates.length; ai++) {
              var al = aliasCandidates[ai];
              if (mItem.aliases.indexOf(al) === -1) mItem.aliases.push(al);
            }
          }
        }

        return extracted;
      }

      function escapeHtml(s) {
        return String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function decodeHtmlEntities(s) {
        return String(s || '').replace(
          /&(?:(quot|apos|lt|gt|amp|colon|tab|newline);|(?:#(\\d+)|#x([0-9a-fA-F]+));?)/gi,
          function (full, name, dec, hex) {
            if (dec !== undefined) {
              var cpDec = parseInt(dec, 10);
              return (cpDec >= 0 && cpDec <= 0x10ffff) ? String.fromCodePoint(cpDec) : '\\ufffd';
            }
            if (hex !== undefined) {
              var cpHex = parseInt(hex, 16);
              return (cpHex >= 0 && cpHex <= 0x10ffff) ? String.fromCodePoint(cpHex) : '\\ufffd';
            }
            switch (String(name || '').toLowerCase()) {
              case 'quot': return '"';
              case 'apos': return "'";
              case 'lt': return '<';
              case 'gt': return '>';
              case 'amp': return '&';
              case 'colon': return ':';
              case 'tab': return '\\t';
              case 'newline': return '\\n';
              default: return full;
            }
          }
        );
      }

      function escapeInlineStyle(css) {
        return String(css || '').replace(/<\\/style/gi, '<\\\\/style');
      }

      function escapeRegExp(str) {
        return String(str || '').replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
      }

      function stripSentinelBlock(htmlText, kind, name) {
        var k = escapeRegExp(kind);
        var n = escapeRegExp(name);
        var cmOpen = '<' + '!--';
        var core = cmOpen + '\\\\s*' + k + ':' + n + ':START\\\\s*-->[\\\\s\\\\S]*?' + cmOpen + '\\\\s*' + k + ':' + n + ':END\\\\s*-->';
        var re = new RegExp('[ \\\\t]*' + core + '[ \\\\t]*\\\\r?\\\\n?', 'g');
        return String(htmlText || '').replace(re, '');
      }

      function replaceSentinelBlock(htmlText, kind, name, replacement) {
        var k = escapeRegExp(kind);
        var n = escapeRegExp(name);
        var cmOpen = '<' + '!--';
        var re = new RegExp(
          cmOpen + '\\\\s*' + k + ':' + n + ':START\\\\s*-->[\\\\s\\\\S]*?' + cmOpen + '\\\\s*' + k + ':' + n + ':END\\\\s*-->',
          'g'
        );
        var count = 0;
        var out = String(htmlText || '').replace(re, function () {
          count++;
          return replacement;
        });
        return { html: out, count: count };
      }

      function isHtmlWs(ch) {
        return ch === ' ' || ch === '\\t' || ch === '\\n' || ch === '\\r' || ch === '\\f';
      }

      function isAsciiAlpha(ch) {
        var code = ch.charCodeAt(0);
        return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
      }

      function findHtmlCommentEnd(s, start) {
        var n = s.length;
        var bodyStart = start + 4;
        if (bodyStart >= n) return n;
        if (s.charAt(bodyStart) === '>') return bodyStart + 1;
        if (s.slice(bodyStart, bodyStart + 2) === '->') return bodyStart + 2;
        var commentEndRe = /--!?>/g;
        commentEndRe.lastIndex = bodyStart;
        var m = commentEndRe.exec(s);
        return m ? (m.index + m[0].length) : n;
      }

      var HTML_CM_OPEN = '<' + '!--';

      function stripHtmlComments(s) {
        var str = String(s || '');
        var out = [];
        var i = 0;
        var n = str.length;
        while (i < n) {
          var idx = str.indexOf(HTML_CM_OPEN, i);
          if (idx === -1) {
            out.push(str.slice(i));
            break;
          }
          out.push(str.slice(i, idx));
          i = findHtmlCommentEnd(str, idx);
        }
        return out.join('');
      }

      function scanHtmlTags(htmlText, skipRawText) {
        if (skipRawText === undefined) skipRawText = true;
        var s = String(htmlText || '');
        var n = s.length;
        var tokens = [];
        var i = 0;
        var rawScriptCloseRe = /<\\/script(?:[\\s/][^>]*)?>/gi;
        var rawStyleCloseRe = /<\\/style(?:[\\s/][^>]*)?>/gi;

        while (i < n) {
          var lt = s.indexOf('<', i);
          if (lt === -1) break;
          if (s.slice(lt, lt + 4) === HTML_CM_OPEN) {
            i = findHtmlCommentEnd(s, lt);
            continue;
          }
          if (lt + 1 >= n) break;
          var nxt = s.charAt(lt + 1);
          if (nxt === '!' || nxt === '?') {
            var gt = s.indexOf('>', lt + 2);
            i = gt !== -1 ? gt + 1 : n;
            continue;
          }
          var isClose = nxt === '/';
          var pos = isClose ? lt + 2 : lt + 1;
          if (pos >= n || !isAsciiAlpha(s.charAt(pos))) {
            i = lt + 1;
            continue;
          }
          var tagStart = pos;
          while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '>' && s.charAt(pos) !== '/') {
            pos++;
          }
          var tagName = s.slice(tagStart, pos).toLowerCase();
          var attrs = Object.create(null);
          var attrEntries = [];
          var closedTag = false;

          while (pos < n) {
            while (pos < n && (isHtmlWs(s.charAt(pos)) || s.charAt(pos) === '/')) pos++;
            if (pos >= n) break;
            if (s.charAt(pos) === '>') {
              pos++;
              closedTag = true;
              break;
            }
            var nameStart = pos;
            if (s.charAt(pos) === '=') pos++;
            while (pos < n) {
              var c = s.charAt(pos);
              if (isHtmlWs(c) || c === '=' || c === '>' || c === '/') break;
              pos++;
            }
            var attrName = s.slice(nameStart, pos).toLowerCase();
            while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
            var attrVal = '';
            if (pos < n && s.charAt(pos) === '=') {
              pos++;
              while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
              if (pos >= n) break;
              var ch = s.charAt(pos);
              if (ch === '"' || ch === "'") {
                pos++;
                var closeQ = s.indexOf(ch, pos);
                if (closeQ === -1) {
                  pos = n;
                  break;
                }
                attrVal = s.slice(pos, closeQ);
                pos = closeQ + 1;
              } else if (ch !== '>') {
                var valStart = pos;
                while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '>') pos++;
                attrVal = s.slice(valStart, pos);
              }
            }
            if (attrName) {
              attrEntries.push([attrName, attrVal]);
              if (!Object.prototype.hasOwnProperty.call(attrs, attrName)) {
                attrs[attrName] = attrVal;
              }
            }
          }
          if (!closedTag) {
            i = n;
            break;
          }
          tokens.push({
            tag: tagName,
            isClose: isClose,
            attrs: attrs,
            attrEntries: attrEntries,
            start: lt,
            end: pos
          });
          if (skipRawText && !isClose && (tagName === 'script' || tagName === 'style')) {
            var closeRe = tagName === 'script' ? rawScriptCloseRe : rawStyleCloseRe;
            closeRe.lastIndex = pos;
            var cm = closeRe.exec(s);
            i = cm ? (cm.index + cm[0].length) : n;
          } else {
            i = pos;
          }
        }
        return tokens;
      }

      function normalizeUriCheck(rawVal) {
        return decodeHtmlEntities(String(rawVal || '')).replace(/[\\x00-\\x20]+/g, '');
      }

      function assertSafeSvgBytes(u8, label) {
        if (!u8 || u8.length === 0) return;
        var views = [];
        var seen = Object.create(null);
        function addView(str) {
          if (str && !seen[str]) {
            seen[str] = true;
            views.push(str);
          }
        }
        addView(new TextDecoder('utf-8', { fatal: false }).decode(u8));
        var hasZero = false;
        for (var zi = 0; zi < u8.length; zi++) {
          if (u8[zi] === 0) { hasZero = true; break; }
        }
        if (hasZero) {
          var noNul = [];
          for (var ni = 0; ni < u8.length; ni++) {
            if (u8[ni] !== 0) noNul.push(u8[ni]);
          }
          addView(new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(noNul)));
        }
        addView(new TextDecoder('utf-16le', { fatal: false }).decode(u8));
        addView(new TextDecoder('utf-16be', { fatal: false }).decode(u8));

        var dtdRe = /<!\\s*(?:DOCTYPE|ENTITY)\\b/i;
        var elemRe = /<\\s*(?:script|foreignobject|iframe|object|embed)\\b/i;
        var evtRe = /\\bon[a-z]+\\s*=/i;
        var schemeRe = /(?:javascript|vbscript)\\s*:/i;
        var dataHtmlRe = /data\\s*:\\s*(?:text\\/html|application\\/xhtml)/i;
        var extUrlRe = /^(?:https?:)?\\/\\//i;
        var badSchemeStartRe = /^(?:javascript|vbscript):/i;
        var badDataStartRe = /^data:(?:text\\/html|application\\/xhtml)/i;
        var svgUrlAttrRe = /(?:^|[\\s<"'\\/;])(xlink:href|href|src)\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\\x60]+))/gi;
        var cssUrlRe = /url\\(\\s*(?:"([^"]*)"|'([^']*)'|([^)"'\\s]*))\\s*\\)/gi;
        var cssImportRe = /@import\\s+(?:url\\(\\s*)?(?:"([^"]+)"|'([^']+)'|([^\\s;)]+))/gi;

        function fail(reason) {
          throw new Error('Tệp SVG "' + (label || 'svg') + '" không an toàn (' + reason + ').');
        }

        for (var vi = 0; vi < views.length; vi++) {
          var v = views[vi];
          if (dtdRe.test(v)) fail('chứa <!DOCTYPE> hoặc <!ENTITY>');
          if (elemRe.test(v)) fail('chứa thẻ ' + '<' + 'script>/<foreignObject>/<iframe>/<object>/<embed>');
          if (evtRe.test(v)) fail('chứa thuộc tính sự kiện on*=');
          if (schemeRe.test(v)) fail('chứa URI javascript: hoặc vbscript:');
          if (dataHtmlRe.test(v)) fail('chứa URI data:text/html hoặc data:application/xhtml');

          var toks = scanHtmlTags(v, false);
          for (var ti = 0; ti < toks.length; ti++) {
            var tok = toks[ti];
            if (tok.isClose) continue;
            if (/^(?:script|foreignobject|iframe|object|embed)$/.test(tok.tag)) {
              fail('chứa thẻ <' + tok.tag + '>');
            }
            for (var ai = 0; ai < tok.attrEntries.length; ai++) {
              var an = tok.attrEntries[ai][0];
              var av = tok.attrEntries[ai][1];
              if (/^on[a-z]+$/i.test(an)) fail('chứa sự kiện inline ' + an + '=');
              if (an === 'href' || an === 'xlink:href' || an === 'src') {
                var nav = normalizeUriCheck(av);
                if (extUrlRe.test(nav)) fail('chứa URL ngoài trong ' + an);
                if (badSchemeStartRe.test(nav) || badDataStartRe.test(nav)) fail('chứa URI nguy hiểm trong ' + an);
              }
            }
          }

          svgUrlAttrRe.lastIndex = 0;
          var am;
          while ((am = svgUrlAttrRe.exec(v)) !== null) {
            var rawAttrVal = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : (am[4] || ''));
            var normAttrVal = normalizeUriCheck(rawAttrVal);
            if (extUrlRe.test(normAttrVal)) fail('chứa URL ngoài trong ' + am[1]);
            if (badSchemeStartRe.test(normAttrVal) || badDataStartRe.test(normAttrVal)) fail('chứa URI nguy hiểm trong ' + am[1]);
          }

          var cssTexts = [v, decodeHtmlEntities(v)];
          for (var ci = 0; ci < cssTexts.length; ci++) {
            var ct = cssTexts[ci];
            cssUrlRe.lastIndex = 0;
            var um;
            while ((um = cssUrlRe.exec(ct)) !== null) {
              var rawU = um[1] !== undefined ? um[1] : (um[2] !== undefined ? um[2] : (um[3] || ''));
              var normU = normalizeUriCheck(rawU).replace(/^["']|["']$/g, '');
              if (extUrlRe.test(normU)) fail('chứa URL ngoài trong CSS url()');
              if (badSchemeStartRe.test(normU) || badDataStartRe.test(normU)) fail('chứa URI nguy hiểm trong CSS url()');
            }
            cssImportRe.lastIndex = 0;
            var im;
            while ((im = cssImportRe.exec(ct)) !== null) {
              var rawImp = im[1] !== undefined ? im[1] : (im[2] !== undefined ? im[2] : (im[3] || ''));
              var normImp = normalizeUriCheck(rawImp).replace(/^["']|["']$/g, '');
              if (extUrlRe.test(normImp)) fail('chứa URL ngoài trong CSS @import');
              if (badSchemeStartRe.test(normImp) || badDataStartRe.test(normImp)) fail('chứa URI nguy hiểm trong CSS @import');
            }
          }
        }
      }

      function stripIgnoredBlocks(htmlText, stripCodePre) {
        var s = String(htmlText || '');
        var n = s.length;
        var out = [];
        var i = 0;
        var rawScriptCloseRe = /<\\/script(?:[\\s/][^>]*)?>/gi;
        var rawStyleCloseRe = /<\\/style(?:[\\s/][^>]*)?>/gi;

        while (i < n) {
          var lt = s.indexOf('<', i);
          if (lt === -1) {
            out.push(s.slice(i));
            break;
          }
          out.push(s.slice(i, lt));
          if (s.slice(lt, lt + 4) === HTML_CM_OPEN) {
            i = findHtmlCommentEnd(s, lt);
            continue;
          }
          if (lt + 1 < n && isAsciiAlpha(s.charAt(lt + 1))) {
            var pos = lt + 1;
            while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '>' && s.charAt(pos) !== '/') pos++;
            var tname = s.slice(lt + 1, pos).toLowerCase();
            if (tname === 'script' || tname === 'style' || (stripCodePre && (tname === 'code' || tname === 'pre'))) {
              var closed = false;
              while (pos < n) {
                while (pos < n && (isHtmlWs(s.charAt(pos)) || s.charAt(pos) === '/')) pos++;
                if (pos >= n) break;
                if (s.charAt(pos) === '>') {
                  pos++;
                  closed = true;
                  break;
                }
                if (s.charAt(pos) === '=') pos++;
                while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '=' && s.charAt(pos) !== '>' && s.charAt(pos) !== '/') pos++;
                while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
                if (pos < n && s.charAt(pos) === '=') {
                  pos++;
                  while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
                  if (pos >= n) break;
                  var ch = s.charAt(pos);
                  if (ch === '"' || ch === "'") {
                    var cq = s.indexOf(ch, pos + 1);
                    if (cq === -1) { pos = n; break; }
                    pos = cq + 1;
                  } else if (ch !== '>') {
                    while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '>') pos++;
                  }
                }
              }
              if (!closed) { i = n; break; }
              if (tname === 'script' || tname === 'style') {
                var closeRe = tname === 'script' ? rawScriptCloseRe : rawStyleCloseRe;
                closeRe.lastIndex = pos;
                var cm = closeRe.exec(s);
                i = cm ? (cm.index + cm[0].length) : n;
                continue;
              }
              var tagCloseRe = new RegExp('<(\\/?)' + tname + '(?:[\\\\s/][^>]*)?>', 'gi');
              var depth = 1;
              tagCloseRe.lastIndex = pos;
              var cur = pos;
              var m;
              while (depth > 0 && (m = tagCloseRe.exec(s)) !== null) {
                depth += m[1] === '/' ? -1 : 1;
                cur = m.index + m[0].length;
              }
              if (depth > 0) cur = n;
              i = cur;
              continue;
            }
          }
          out.push('<');
          i = lt + 1;
        }
        return out.join('');
      }

      function hasMathDelimiters(slidesHtml) {
        var clean = stripIgnoredBlocks(slidesHtml, true);
        return /(?:\\\\\\(|\\\\\\[|\\$\\$|data-katex(?!-asset)\\b)/i.test(clean);
      }

      function usesDtsoPack(slidesHtml) {
        var tokens = scanHtmlTags(slidesHtml, true);
        for (var ti = 0; ti < tokens.length; ti++) {
          var tok = tokens[ti];
          if (tok.isClose) continue;
          var attrs = tok.attrs;
          var wId = String(attrs['data-widget'] || '').trim().toLowerCase();
          if (wId && DTSO_WIDGET_SET[wId]) return true;
          var clsList = String(attrs['class'] || '').split(/\\s+/);
          for (var i = 0; i < clsList.length; i++) {
            var c = clsList[i];
            if (!c) continue;
            if (DTSO_LEGACY_CLASS_SET[c]) return true;
            if ((c === 'gate-container' || c === 'truth-table-container') &&
                Object.prototype.hasOwnProperty.call(attrs, 'data-gate')) {
              return true;
            }
          }
        }
        return false;
      }

      function usesUniversalPack(slidesHtml) {
        var tokens = scanHtmlTags(slidesHtml, true);
        for (var ti = 0; ti < tokens.length; ti++) {
          var tok = tokens[ti];
          if (tok.isClose) continue;
          var attrs = tok.attrs;
          var wId = String(attrs['data-widget'] || '').trim().toLowerCase();
          if (wId && UNIVERSAL_WIDGET_SET[wId]) return true;
        }
        return false;
      }

      function usesHvhqContext(title, slidesHtml) {
        var combined = String(title || '') + '\\n' + stripIgnoredBlocks(slidesHtml, false);
        if (typeof combined.normalize === 'function') combined = combined.normalize('NFC');
        return /học\\s+viện\\s+hải\\s+quân|\\bhvhq\\b|hvhq-logo|(?:^|[^A-Za-z0-9_])cđr\\s*1(?![0-9])/i.test(combined);
      }

      function validateLangTag(lang) {
        var s = String(lang || '').trim();
        if (!s || !/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/.test(s)) {
          throw new Error('Mã ngôn ngữ BCP-47 không hợp lệ trong @@META@@.lang: "' + s + '" (ví dụ: vi, en, en-US).');
        }
        return s;
      }

      function setHtmlLang(htmlText, langCode) {
        var safeLang = escapeHtml(langCode);
        return String(htmlText || '').replace(/<html\\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i, function (full, attrStr) {
          var found = false;
          var updated = String(attrStr || '').replace(
            /(\\s*)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\\x60]+))?/g,
            function (af, ws, name) {
              if (!found && name.toLowerCase() === 'lang') {
                found = true;
                return (ws || ' ') + name + '="' + safeLang + '"';
              }
              return af;
            }
          );
          if (!found) updated += ' lang="' + safeLang + '"';
          return '<html' + updated + '>';
        });
      }

      function setBodyDeckLogoClass(htmlText, enabled) {
        var tokens = scanHtmlTags(htmlText, true);
        for (var i = 0; i < tokens.length; i++) {
          var tok = tokens[i];
          if (tok.isClose || tok.tag !== 'body') continue;
          var full = htmlText.slice(tok.start, tok.end);
          var attrStr = full.slice(5, full.length - 1);
          var attrs = tok.attrs;
          var hasCls = Object.prototype.hasOwnProperty.call(attrs, 'class');
          var rawTokens = String(attrs['class'] || '').split(/\\s+/);
          var clsTokens = [];
          for (var k = 0; k < rawTokens.length; k++) {
            var tk = rawTokens[k];
            if (!tk || tk === '{{BODY_CLASS}}') continue;
            if (tk === 'has-deck-logo' && !enabled) continue;
            if (clsTokens.indexOf(tk) === -1) clsTokens.push(tk);
          }
          if (enabled && clsTokens.indexOf('has-deck-logo') === -1) {
            clsTokens.push('has-deck-logo');
          }
          var clsVal = clsTokens.join(' ');
          var newTag = full;
          if (hasCls) {
            var replacedCls = false;
            var updatedAttrs = attrStr.replace(
              /(\\s*)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\\x60]+))?/g,
              function (af, ws, name) {
                if (!replacedCls && name.toLowerCase() === 'class') {
                  replacedCls = true;
                  return (ws || ' ') + name + '="' + clsVal + '"';
                }
                return af;
              }
            );
            newTag = '<body' + updatedAttrs + '>';
          } else if (enabled) {
            newTag = '<body' + attrStr + ' class="' + clsVal + '">';
          }
          return htmlText.slice(0, tok.start) + newTag + htmlText.slice(tok.end);
        }
        return htmlText;
      }

      function setImgAltAttr(tagHtml, newAlt) {
        var safeAlt = escapeHtml(newAlt);
        var hdr = tagHtml.match(/^<img\\b/i);
        if (!hdr) return tagHtml;
        if (/\\balt\\s*=/i.test(tagHtml)) {
          var rest = tagHtml.slice(hdr[0].length);
          var endMatch = rest.match(/(\\s*\\/\\s*>|\\s*>)$/);
          var suffix = endMatch ? endMatch[1] : '>';
          var body = endMatch ? rest.slice(0, rest.length - suffix.length) : rest;
          var replaced = false;
          var updated = body.replace(/(\\s*)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\\x60]+))?/g, function (full, ws, name) {
            if (!replaced && name.toLowerCase() === 'alt') {
              replaced = true;
              return (ws || ' ') + name + '="' + safeAlt + '"';
            }
            return full;
          });
          return hdr[0] + updated + suffix;
        }
        return tagHtml.replace(/(\\s*\\/?\\s*>)$/, ' alt="' + safeAlt + '"$1');
      }

      function unwrapCodeFence(raw) {
        var text = String(raw || '').replace(/^\\uFEFF/, '');
        var t = text.trim();
        if (t.startsWith('\`\`\`') && t.endsWith('\`\`\`')) {
          var firstNl = t.indexOf('\\n');
          var lastFence = t.lastIndexOf('\`\`\`');
          if (firstNl !== -1 && lastFence > firstNl) {
            var inner = t.slice(firstNl + 1, lastFence);
            if (/@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner)) return inner;
          }
        }
        return text;
      }

      function unwrapPartFence(raw) {
        var text = String(raw || '').replace(/^\\uFEFF/, '');
        var t = text.trim();
        if (t.startsWith('\`\`\`') && t.endsWith('\`\`\`')) {
          var firstNl = t.indexOf('\\n');
          var lastFence = t.lastIndexOf('\`\`\`');
          if (firstNl !== -1 && lastFence > firstNl) {
            var inner = t.slice(firstNl + 1, lastFence);
            if (/@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner) || /<section\\b/i.test(inner)) {
              return inner;
            }
          }
        }
        return text;
      }

      function parseMetaJson(rawMeta) {
        var text = String(rawMeta || '').trim();
        if (!text) return {};
        if (text.startsWith('\`\`\`') && text.endsWith('\`\`\`')) {
          var firstNl = text.indexOf('\\n');
          var lastFence = text.lastIndexOf('\`\`\`');
          if (firstNl !== -1 && lastFence > firstNl) {
            text = text.slice(firstNl + 1, lastFence).trim();
          }
        }
        if (!text) return {};
        var parsed;
        try {
          parsed = JSON.parse(text);
        } catch (err) {
          throw new Error('Lỗi JSON trong marker @@META@@: ' + err.message);
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Marker @@META@@ phải là một đối tượng JSON (ví dụ: {"lang":"vi","profile":"general"}).');
        }
        return parsed;
      }

      function parseMarkers(raw) {
        var text = unwrapCodeFence(raw);
        var re = /@@(META|TITLE|THEME_OVERRIDE|SLIDES)@@/g;
        var matches = [];
        var m;
        while ((m = re.exec(text)) !== null) {
          matches.push({ name: m[1], start: m.index, end: m.index + m[0].length });
        }
        var sections = { META: '', TITLE: '', THEME_OVERRIDE: '', SLIDES: '' };
        var found = {};
        for (var i = 0; i < matches.length; i++) {
          var cur = matches[i];
          var nxt = matches[i + 1];
          sections[cur.name] = text.slice(cur.end, nxt ? nxt.start : text.length).trim();
          found[cur.name] = true;
        }
        if (!found.SLIDES || !sections.SLIDES) {
          throw new Error('Thiếu marker bắt buộc @@SLIDES@@ (hoặc nội dung slide đang trống).');
        }
        var meta = found.META ? parseMetaJson(sections.META) : {};
        if (!sections.TITLE) {
          var h1 = sections.SLIDES.match(/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i);
          sections.TITLE = h1 ? h1[1].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim() : 'Bài giảng tương tác';
        }
        return {
          meta: meta,
          title: sections.TITLE,
          themeOverride: sections.THEME_OVERRIDE,
          slides: sections.SLIDES
        };
      }

      function replaceImgSrcAttr(tagHtml, newVal) {
        var hdr = tagHtml.match(/^<img(?=[\\s/>])/i);
        if (!hdr) return { html: tagHtml, replaced: false };
        var s = tagHtml;
        var n = s.length;
        var pos = hdr[0].length;
        while (pos < n) {
          while (pos < n && (isHtmlWs(s.charAt(pos)) || s.charAt(pos) === '/')) pos++;
          if (pos >= n || s.charAt(pos) === '>') break;
          var nameStart = pos;
          if (s.charAt(pos) === '=') pos++;
          while (pos < n) {
            var chN = s.charAt(pos);
            if (isHtmlWs(chN) || chN === '=' || chN === '>' || chN === '/') break;
            pos++;
          }
          var origName = s.slice(nameStart, pos);
          var attrName = origName.toLowerCase();
          while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
          var valEnd = pos;
          if (pos < n && s.charAt(pos) === '=') {
            pos++;
            while (pos < n && isHtmlWs(s.charAt(pos))) pos++;
            if (pos < n) {
              var ch = s.charAt(pos);
              if (ch === '"' || ch === "'") {
                pos++;
                var closeQ = s.indexOf(ch, pos);
                if (closeQ === -1) return { html: tagHtml, replaced: false };
                pos = closeQ + 1;
                valEnd = pos;
              } else if (ch !== '>') {
                while (pos < n && !isHtmlWs(s.charAt(pos)) && s.charAt(pos) !== '>') pos++;
                valEnd = pos;
                if (pos < n && s.charAt(pos) === '>' && valEnd > nameStart && s.charAt(valEnd - 1) === '/') {
                  valEnd--;
                }
              } else {
                valEnd = pos;
              }
            }
          }
          if (attrName === 'src') {
            var sep = (nameStart > hdr[0].length && isHtmlWs(s.charAt(nameStart - 1))) ? '' : ' ';
            return {
              html: s.slice(0, nameStart) + sep + origName + '="' + newVal + '"' + s.slice(valEnd),
              replaced: true
            };
          }
        }
        return { html: tagHtml, replaced: false };
      }

      function lookupAttachedImage(src) {
        var stripped = String(src || '').split(/[?#]/)[0];
        var clean = normalizeImgKey(stripped);
        if (!clean) return null;
        if (attachedImages[clean]) return attachedImages[clean];
        var base = clean.split('/').pop();
        if (base && attachedImages[base]) return attachedImages[base];
        // Unambiguous image-extension fallback (e.g. CLI-exported .webp/.jpg vs raw PPTX .jpeg/.png)
        var mExt = base && base.match(/^(.+)\\.(png|jpe?g|webp|gif|svg)$/i);
        if (mExt) {
          var stem = mExt[1];
          var altExts = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];
          var matched = null;
          for (var i = 0; i < altExts.length; i++) {
            var cand = attachedImages[stem + '.' + altExts[i]];
            if (cand) {
              if (matched && matched !== cand) return null; // ambiguous
              matched = cand;
            }
          }
          if (matched) return matched;
        }
        return null;
      }

      function inlineAttachedImages(slidesHtml) {
        var s = String(slidesHtml || '');
        var replacedCount = 0;
        var unresolved = [];
        var parts = [];
        var lastIdx = 0;
        var tokens = scanHtmlTags(s, true);
        for (var i = 0; i < tokens.length; i++) {
          var tok = tokens[i];
          if (tok.isClose || tok.tag !== 'img') continue;
          parts.push(s.slice(lastIdx, tok.start));
          var full = s.slice(tok.start, tok.end);
          var rawSrc = decodeHtmlEntities(tok.attrs.src || '').trim();
          if (rawSrc.slice(-1) === '/' && /\\/>\\s*$/.test(full) && !/src\\s*=\\s*["']/i.test(full)) {
            rawSrc = rawSrc.replace(/\\/+$/, '');
          }
          if (!rawSrc || /^data:/i.test(rawSrc) || /^(?:https?:)?\\/\\//i.test(rawSrc) || /^blob:/i.test(rawSrc) || /^#/.test(rawSrc)) {
            parts.push(full);
          } else {
            var found = lookupAttachedImage(rawSrc);
            if (found) {
              var rep = replaceImgSrcAttr(full, found.dataUri);
              if (rep.replaced) {
                replacedCount++;
                parts.push(rep.html);
              } else {
                unresolved.push(rawSrc);
                parts.push(full);
              }
            } else {
              unresolved.push(rawSrc);
              parts.push(full);
            }
          }
          lastIdx = tok.end;
        }
        parts.push(s.slice(lastIdx));
        return { html: parts.join(''), replacedCount: replacedCount, unresolved: unresolved };
      }

      function resolveBuildPlan(parsed, slidesHtml, uiLogoMode) {
        var meta = parsed.meta || {};
        var rawMetaLang = (meta.lang !== undefined && meta.lang !== null) ? String(meta.lang).trim() : '';
        var effectiveLang = validateLangTag(rawMetaLang || 'vi');
        var hasMath = hasMathDelimiters(slidesHtml);
        var detectedDtso = usesDtsoPack(slidesHtml);
        var detectedUniversal = usesUniversalPack(slidesHtml);
        var detectedHvhq = usesHvhqContext(parsed.title, slidesHtml);

        var metaPacks = null;
        if (typeof meta.packs === 'string') {
          var rawList = meta.packs.split(',');
          metaPacks = [];
          for (var si = 0; si < rawList.length; si++) {
            var sItem = String(rawList[si] || '').trim().toLowerCase();
            if (sItem) metaPacks.push(sItem);
          }
        } else if (Array.isArray(meta.packs)) {
          metaPacks = [];
          for (var pi = 0; pi < meta.packs.length; pi++) {
            var parts = String(meta.packs[pi] || '').split(',');
            for (var pj = 0; pj < parts.length; pj++) {
              var item = parts[pj].trim().toLowerCase();
              if (item) metaPacks.push(item);
            }
          }
        }

        var keepKatex;
        if (meta.katex === false) keepKatex = false;
        else if (meta.katex === true || (metaPacks && metaPacks.indexOf('katex') !== -1)) keepKatex = true;
        else keepKatex = hasMath;

        var keepDtso;
        if (metaPacks !== null) {
          if (metaPacks.indexOf('dtso') !== -1 || metaPacks.indexOf('all') !== -1) keepDtso = true;
          else if (metaPacks.indexOf('auto') !== -1) keepDtso = detectedDtso;
          else keepDtso = false;
        } else {
          keepDtso = detectedDtso;
        }

        var keepUniversal;
        if (metaPacks !== null) {
          if (metaPacks.indexOf('universal') !== -1 || metaPacks.indexOf('all') !== -1) keepUniversal = true;
          else if (metaPacks.indexOf('auto') !== -1) keepUniversal = detectedUniversal;
          else keepUniversal = false;
        } else {
          keepUniversal = detectedUniversal;
        }

        var metaProfile = String(meta.profile || '').trim().toLowerCase();
        var effectiveProfile = (metaProfile === 'general' || metaProfile === 'hvhq')
          ? metaProfile
          : ((detectedDtso || detectedHvhq) ? 'hvhq' : 'general');

        var selLogo = String(uiLogoMode || 'auto').trim().toLowerCase();
        var metaLogo = String(meta.logo || '').trim().toLowerCase();
        var effectiveLogoMode;
        if (selLogo === 'custom') {
          effectiveLogoMode = 'custom';
        } else if (selLogo === 'none') {
          effectiveLogoMode = 'none';
        } else if (selLogo === 'hvhq') {
          effectiveLogoMode = 'hvhq';
        } else {
          if (metaLogo === 'none') effectiveLogoMode = 'none';
          else if (metaLogo === 'hvhq') effectiveLogoMode = 'hvhq';
          else effectiveLogoMode = effectiveProfile === 'hvhq' ? 'hvhq' : 'none';
        }

        var logoAlt = (meta.logoAlt !== undefined && meta.logoAlt !== null) ? String(meta.logoAlt).trim() : '';

        return {
          lang: effectiveLang,
          profile: effectiveProfile,
          keepKatex: keepKatex,
          keepDtso: keepDtso,
          keepUniversal: keepUniversal,
          logoMode: effectiveLogoMode,
          logoAlt: logoAlt
        };
      }

      function analyzeContent(raw) {
        var p = parseMarkers(raw);
        var slideTokens = scanHtmlTags(p.slides, false);
        var openSections = 0;
        var closeSections = 0;
        var quizCount = 0;

        var warns = [];
        var critical = [];
        var addUnique = function (arr, msg) {
          if (arr.indexOf(msg) === -1) arr.push(msg);
        };

        var plan = resolveBuildPlan(p, p.slides, logoModeEl ? logoModeEl.value : 'auto');

        var externalRe = /^(?:https?:)?\\/\\//i;
        var dangerousSchemeRe = /^(?:javascript|vbscript):/i;
        var dangerousDataRe = /^data:(?:text\\/html|application\\/xhtml)/i;
        var cssUrlRe = /url\\(\\s*(?:"([^"]*)"|'([^']*)'|([^)"'\\s]*))\\s*\\)/gi;
        var cssImportRe = /@import\\s+(?:url\\(\\s*)?(?:"([^"]+)"|'([^']+)'|([^\\s;)]+))/gi;
        var externalTagSet = { script: 1, link: 1, img: 1, iframe: 1, video: 1, audio: 1, source: 1 };
        var forbiddenTagSet = { script: 1, iframe: 1, object: 1, embed: 1, base: 1 };
        var uriAttrSet = { href: 1, 'xlink:href': 1, src: 1, action: 1, formaction: 1, data: 1, poster: 1 };

        // Scan <style> blocks inside @@SLIDES@@ (via skipRawText=true) + @@THEME_OVERRIDE@@
        var cssSources = [p.themeOverride || ''];
        var styleTokens = scanHtmlTags(p.slides, true);
        var rawStyleCloseRe = /<\\/style(?:[\\s/][^>]*)?>/gi;
        for (var si = 0; si < styleTokens.length; si++) {
          var stTok = styleTokens[si];
          if (!stTok.isClose && stTok.tag === 'style') {
            rawStyleCloseRe.lastIndex = stTok.end;
            var cm = rawStyleCloseRe.exec(p.slides);
            cssSources.push(p.slides.slice(stTok.end, cm ? cm.index : p.slides.length));
          }
        }
        for (var ci = 0; ci < cssSources.length; ci++) {
          var cssClean = cssSources[ci].replace(/\\/\\*[\\s\\S]*?\\*\\//g, '');
          var um;
          cssUrlRe.lastIndex = 0;
          while ((um = cssUrlRe.exec(cssClean)) !== null) {
            var u = (um[1] !== undefined ? um[1] : (um[2] !== undefined ? um[2] : (um[3] || ''))).trim();
            if (externalRe.test(u)) addUnique(warns, 'Phát hiện CSS url(http/https) bên ngoài: ' + u);
          }
          var im;
          cssImportRe.lastIndex = 0;
          while ((im = cssImportRe.exec(cssClean)) !== null) {
            var imp = (im[1] !== undefined ? im[1] : (im[2] !== undefined ? im[2] : (im[3] || ''))).trim();
            if (externalRe.test(imp)) addUnique(warns, 'Phát hiện CSS @import bên ngoài: ' + imp);
          }
        }

        // Deterministic O(N) HTML5 scan of all tokens in @@SLIDES@@
        for (var ti = 0; ti < slideTokens.length; ti++) {
          var tok = slideTokens[ti];
          var tag = tok.tag;
          if (tag === 'section') {
            if (tok.isClose) closeSections++;
            else openSections++;
          }
          if (tok.isClose) continue;

          var attrs = tok.attrs;
          var attrEntries = tok.attrEntries;

          if (forbiddenTagSet[tag]) {
            addUnique(critical, 'Phát hiện thẻ <' + tag + '> trong @@SLIDES@@ (bị cấm để bảo mật & offline).');
          } else if (tag === 'meta') {
            for (var mi = 0; mi < attrEntries.length; mi++) {
              if (attrEntries[mi][0] === 'http-equiv') {
                addUnique(critical, 'Phát hiện thẻ <meta http-equiv> trong @@SLIDES@@ (bị cấm).');
                break;
              }
            }
          }

          if (Object.prototype.hasOwnProperty.call(attrs, 'data-widget')) {
            if (String(attrs['data-widget'] || '').trim().toLowerCase() === 'quiz') {
              quizCount++;
            }
            if (Object.prototype.hasOwnProperty.call(attrs, 'data-config')) {
              var wName = String(attrs['data-widget'] || '').trim() || tag;
              var rawCfg = decodeHtmlEntities(attrs['data-config'] || '');
              if (rawCfg.trim()) {
                try {
                  var parsedCfg = JSON.parse(rawCfg);
                  if (!parsedCfg || typeof parsedCfg !== 'object' || Array.isArray(parsedCfg)) {
                    addUnique(critical, 'Widget "' + wName + '" có data-config không phải JSON object hợp lệ.');
                  }
                } catch (jsonErr) {
                  addUnique(critical, 'Lỗi cú pháp JSON trong data-config của widget "' + wName + '": ' + jsonErr.message);
                }
              }
            }
          }

          for (var ai = 0; ai < attrEntries.length; ai++) {
            var attrName = attrEntries[ai][0];
            var attrVal = String(attrEntries[ai][1] || '');
            if (/^on[a-z]+$/i.test(attrName) || attrName === 'srcdoc') {
              addUnique(critical, 'Phát hiện thuộc tính cấm "' + attrName + '=" trong <' + tag + '> (nguy cơ XSS, bị cấm).');
            }
            if (uriAttrSet[attrName]) {
              var normUri = normalizeUriCheck(attrVal);
              if (dangerousSchemeRe.test(normUri) || dangerousDataRe.test(normUri)) {
                addUnique(critical, 'Phát hiện URI nguy hiểm trong <' + tag + ' ' + attrName + '> (bị cấm).');
              }
            }
            if (externalTagSet[tag] && (attrName === 'src' || attrName === 'href' || attrName === 'poster')) {
              var decodedUrl = decodeHtmlEntities(attrVal).trim();
              if (externalRe.test(decodedUrl)) {
                addUnique(warns, 'Phát hiện URL http/https bên ngoài trong <' + tag + ' ' + attrName + '="' + decodedUrl + '">.');
              }
            }
            if (attrName === 'style' && attrVal) {
              var decodedStyle = decodeHtmlEntities(attrVal);
              var ium;
              cssUrlRe.lastIndex = 0;
              while ((ium = cssUrlRe.exec(decodedStyle)) !== null) {
                var iu = (ium[1] !== undefined ? ium[1] : (ium[2] !== undefined ? ium[2] : (ium[3] || ''))).trim();
                var iuNorm = iu.replace(/[\\x00-\\x20]+/g, '');
                if (externalRe.test(iuNorm)) {
                  addUnique(warns, 'Phát hiện CSS url(http/https) bên ngoài trong thuộc tính style: ' + iu);
                } else if (dangerousSchemeRe.test(iuNorm) || dangerousDataRe.test(iuNorm)) {
                  addUnique(critical, 'Phát hiện URI nguy hiểm trong thuộc tính style: ' + iu);
                }
              }
            }
          }
        }

        if (openSections === 0) {
          addUnique(critical, 'Không tìm thấy thẻ <section> nào trong @@SLIDES@@.');
        } else if (openSections !== closeSections) {
          addUnique(
            critical,
            'Thẻ <section> mở (' + openSections + ') không khớp </section> đóng (' + closeSections + ') — có thể bị cắt cụt đầu ra LLM!'
          );
        }

        if (plan.logoMode === 'custom' && !customLogoDataUri) {
          addUnique(warns, 'Đang chọn "Logo riêng..." nhưng chưa tải ảnh logo — bấm "+ Chọn ảnh logo" ở trên.');
        }

        var imgCheck = inlineAttachedImages(p.slides);
        if (imgCheck.unresolved.length > 0) {
          warns.push(
            'Còn ' + imgCheck.unresolved.length + ' ảnh cục bộ chưa nhúng Base64 (' +
            imgCheck.unresolved.slice(0, 5).join(', ') +
            (imgCheck.unresolved.length > 5 ? ' ...' : '') +
            ') — hãy kéo thả tệp .pptx hoặc thư mục ảnh vào ô Đính kèm ở trên!'
          );
        }

        return {
          parsed: p,
          plan: plan,
          openSections: openSections,
          closeSections: closeSections,
          quizCount: quizCount,
          imgCheck: imgCheck,
          critical: critical,
          warns: warns
        };
      }

      async function mergeDeck(rawContent) {
        var check = analyzeContent(rawContent);
        if (check.critical.length > 0) {
          throw new Error('Phát hiện LỖI NGHIÊM TRỌNG:\\n- ' + check.critical.join('\\n- '));
        }
        var plan = check.plan;
        if (plan.logoMode === 'custom' && !customLogoDataUri) {
          throw new Error('Vui lòng chọn tệp ảnh logo riêng (.png/.svg/.jpg/.webp) hoặc đổi chế độ Logo / Hồ sơ.');
        }

        var tpl = await getTemplate();

        // Strip unused optional sentinel blocks BEFORE injecting @@SLIDES@@
        if (!plan.keepKatex) {
          tpl = stripSentinelBlock(tpl, 'ASSET', 'katex');
        }
        if (!plan.keepDtso) {
          tpl = stripSentinelBlock(tpl, 'PACK', 'dtso');
        }
        if (!plan.keepUniversal) {
          tpl = stripSentinelBlock(tpl, 'PACK', 'universal');
        }
        if (plan.logoMode === 'none') {
          tpl = stripSentinelBlock(tpl, 'PROFILE', 'logo');
          tpl = setBodyDeckLogoClass(tpl, false);
        } else if (plan.logoMode === 'custom') {
          var customAlt = escapeHtml(plan.logoAlt || 'Logo');
          var customImg = '<img class="deck-logo" src="' + customLogoDataUri + '" alt="' + customAlt + '">';
          var repLogo = replaceSentinelBlock(tpl, 'PROFILE', 'logo', customImg);
          tpl = repLogo.html;
          if (repLogo.count === 0) {
            tpl = tpl.replace(/(<body\\b(?:"[^"]*"|'[^']*'|[^>"'])*>)/i, '$1\\n  ' + customImg);
          }
          tpl = setBodyDeckLogoClass(tpl, true);
        } else {
          if (plan.logoAlt) {
            var tplToks = scanHtmlTags(tpl, true);
            for (var li = 0; li < tplToks.length; li++) {
              var lTok = tplToks[li];
              if (lTok.isClose || lTok.tag !== 'img') continue;
              var clsList = String(lTok.attrs['class'] || '').split(/\\s+/);
              if (clsList.indexOf('hvhq-logo') !== -1 || clsList.indexOf('deck-logo') !== -1) {
                var origLogoTag = tpl.slice(lTok.start, lTok.end);
                tpl = tpl.slice(0, lTok.start) + setImgAltAttr(origLogoTag, plan.logoAlt) + tpl.slice(lTok.end);
                break;
              }
            }
          }
          tpl = setBodyDeckLogoClass(tpl, true);
        }

        tpl = setHtmlLang(tpl, plan.lang);

        var values = {
          TITLE: escapeHtml(check.parsed.title),
          THEME_OVERRIDE: escapeInlineStyle(check.parsed.themeOverride),
          SLIDES: check.imgCheck.html
        };
        // Single-pass callback replacement: prevents cascading substitution & KaTeX $$ corruption
        var html = tpl.replace(/\\{\\{(TITLE|THEME_OVERRIDE|SLIDES)\\}\\}/g, function (full, key) {
          return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : full;
        });
        return { html: html, parsed: check.parsed, plan: plan, imgRes: check.imgCheck };
      }

      function slugify(str) {
        return String(str || 'bai-giang')
          .normalize('NFD')
          .replace(/[\\u0300-\\u036f]/g, '')
          .replace(/[đĐ]/g, 'd')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'bai-giang';
      }

      var partCount = 1;
      var contentEl = document.getElementById('contentInput');
      var partCountBadge = document.getElementById('partCountBadge');
      var btnAppendPart = document.getElementById('btnAppendPart');
      var appendPanel = document.getElementById('appendPanel');
      var appendInput = document.getElementById('appendInput');
      var btnPickAppendFile = document.getElementById('btnPickAppendFile');
      var appendFileInput = document.getElementById('appendFileInput');
      var btnApplyAppend = document.getElementById('btnApplyAppend');
      var btnCancelAppend = document.getElementById('btnCancelAppend');
      var fileNameEl = document.getElementById('fileName');
      var logoModeEl = document.getElementById('logoMode');
      var btnPickCustomLogo = document.getElementById('btnPickCustomLogo');
      var customLogoStatus = document.getElementById('customLogoStatus');
      var customLogoInput = document.getElementById('customLogoInput');
      var statusEl = document.getElementById('statusBox');
      var dropZone = document.getElementById('dropZone');
      var fileInput = document.getElementById('fileInput');
      var mediaDropZone = document.getElementById('mediaDropZone');
      var mediaInput = document.getElementById('mediaInput');
      var mediaListEl = document.getElementById('mediaList');
      var mediaSummaryEl = document.getElementById('mediaSummary');
      var btnClearMedia = document.getElementById('btnClearMedia');
      var btnPreview = document.getElementById('btnPreview');
      var btnMergeDownload = document.getElementById('btnMergeDownload');

      function updatePartBadge() {
        if (partCountBadge) partCountBadge.textContent = 'Phần #' + partCount;
      }

      function setStatus(kind, msg) {
        statusEl.className = 'status ' + (kind || '');
        statusEl.textContent = msg;
      }

      function extractSlideChunk(rawPart) {
        var unwrapped = unwrapPartFence(rawPart).trim();
        if (!unwrapped) {
          throw new Error('Nội dung phần nối thêm đang trống.');
        }
        if (/@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/.test(unwrapped)) {
          var parsedPart = parseMarkers(unwrapped);
          return { slides: parsedPart.slides, themeOverride: parsedPart.themeOverride || '' };
        }
        if (!/<section\\b/i.test(unwrapped)) {
          throw new Error('Phần nối thêm phải chứa marker @@SLIDES@@ hoặc ít nhất một thẻ <section>.');
        }
        return { slides: unwrapped, themeOverride: '' };
      }

      function insertInsideMarkerSection(docText, markerName, chunkText) {
        if (!chunkText) return docText;
        var re = /@@(META|TITLE|THEME_OVERRIDE|SLIDES)@@/g;
        var matches = [];
        var m;
        while ((m = re.exec(docText)) !== null) {
          matches.push({ name: m[1], start: m.index, end: m.index + m[0].length });
        }
        var targetIdx = -1;
        for (var i = 0; i < matches.length; i++) {
          if (matches[i].name === markerName) targetIdx = i;
        }
        if (targetIdx === -1) return null;
        var nxt = matches[targetIdx + 1];
        var insertPos = nxt ? nxt.start : docText.length;
        var before = docText.slice(0, insertPos).replace(/\\s+$/, '');
        var after = docText.slice(insertPos);
        return before + '\\n' + chunkText + (after ? ('\\n\\n' + after.replace(/^\\s+/, '')) : '');
      }

      function appendPartToContent(rawPart) {
        var chunk = extractSlideChunk(rawPart);
        var cur = unwrapCodeFence(contentEl.value).trim();
        if (!cur) {
          contentEl.value = /@@SLIDES@@/.test(rawPart)
            ? unwrapPartFence(rawPart).trim()
            : ('@@SLIDES@@\\n' + chunk.slides);
          partCount = 1;
        } else {
          var updated = insertInsideMarkerSection(cur, 'SLIDES', chunk.slides);
          if (updated === null) {
            updated = '@@SLIDES@@\\n' + cur + '\\n' + chunk.slides;
          }
          if (chunk.themeOverride) {
            var withTheme = insertInsideMarkerSection(updated, 'THEME_OVERRIDE', chunk.themeOverride);
            if (withTheme !== null) {
              updated = withTheme;
            } else {
              var slidesPos = updated.indexOf('@@SLIDES@@');
              updated = slidesPos !== -1
                ? (updated.slice(0, slidesPos) + '@@THEME_OVERRIDE@@\\n' + chunk.themeOverride + '\\n\\n' + updated.slice(slidesPos))
                : (updated + '\\n@@THEME_OVERRIDE@@\\n' + chunk.themeOverride);
            }
          }
          contentEl.value = updated;
          partCount++;
        }
        updatePartBadge();
      }

      function syncLogoUi() {
        var isCustom = logoModeEl && logoModeEl.value === 'custom';
        if (btnPickCustomLogo) btnPickCustomLogo.style.display = isCustom ? '' : 'none';
        if (customLogoStatus) {
          customLogoStatus.style.display = isCustom ? '' : 'none';
          customLogoStatus.textContent = customLogoDataUri
            ? ('Logo: ' + customLogoName)
            : 'Chưa chọn tệp (.png/.svg/.jpg/.webp)';
        }
      }

      async function handleCustomLogoFile(file) {
        if (!file) return;
        try {
          var lower = file.name.toLowerCase();
          var m = lower.match(/\\.(png|svg|jpe?g|webp)$/);
          if (!m) {
            throw new Error('Chỉ hỗ trợ ảnh logo định dạng .png, .svg, .jpg, .webp.');
          }
          if (file.size > MAX_LOGO_BYTES) {
            throw new Error('Ảnh logo vượt quá giới hạn 10 MB.');
          }
          var buf = new Uint8Array(await file.arrayBuffer());
          if (m[1] === 'svg') {
            assertSafeSvgBytes(buf, file.name);
          }
          var mime = MIME_BY_EXT[m[1]] || 'image/png';
          customLogoDataUri = 'data:' + mime + ';base64,' + bytesToBase64(buf);
          customLogoName = file.name;
          syncLogoUi();
          inspectLive();
        } catch (err) {
          setStatus('err', 'Lỗi đọc logo riêng: ' + err.message);
        }
      }

      function renderMediaChips() {
        mediaListEl.innerHTML = '';
        if (attachedDisplay.length === 0) {
          mediaSummaryEl.textContent = 'Kéo thả tệp .pptx hoặc chọn nhiều ảnh (PNG/JPG/GIF/WebP/SVG)';
          btnClearMedia.style.display = 'none';
          return;
        }
        mediaSummaryEl.textContent = 'Đã đính kèm ' + attachedDisplay.length + ' ảnh sẵn sàng nhúng Base64.';
        btnClearMedia.style.display = '';
        for (var i = 0; i < attachedDisplay.length; i++) {
          var item = attachedDisplay[i];
          var chip = document.createElement('span');
          chip.className = 'media-chip';
          chip.textContent = item.name + ' (' + (item.size / 1024).toFixed(1) + ' KB)';
          mediaListEl.appendChild(chip);
        }
      }

      function registerImageKey(key, entry, overwrite) {
        if (!key) return;
        if (overwrite || !attachedImages[key]) {
          attachedImages[key] = entry;
        }
      }

      async function handleMediaFiles(fileList) {
        if (!fileList || fileList.length === 0) return;
        var added = 0;
        try {
          for (var i = 0; i < fileList.length; i++) {
            var file = fileList[i];
            var lower = file.name.toLowerCase();
            if (lower.endsWith('.pptx')) {
              var ab = await file.arrayBuffer();
              var items = await extractPptxMedia(ab);
              for (var sv = 0; sv < items.length; sv++) {
                if (items[sv].ext === 'svg') {
                  assertSafeSvgBytes(items[sv].rawBytes, items[sv].name);
                }
              }
              for (var j = 0; j < items.length; j++) {
                var it = items[j];
                var baseKey = normalizeImgKey(it.name);
                var relKey = normalizeImgKey(it.relPath);
                registerImageKey(baseKey, it, true);
                registerImageKey(relKey, it, true);
                registerImageKey('media/' + baseKey, it, true);
                registerImageKey('images/' + baseKey, it, true);
                registerImageKey('img/' + baseKey, it, true);
                if (it.aliases && it.aliases.length > 0) {
                  for (var a = 0; a < it.aliases.length; a++) {
                    var alKey = normalizeImgKey(it.aliases[a]);
                    registerImageKey(alKey, it, false);
                    registerImageKey('images/' + alKey, it, false);
                    registerImageKey('img/' + alKey, it, false);
                    registerImageKey('media/' + alKey, it, false);
                  }
                }
                attachedDisplay.push({ name: it.name, size: it.size });
                added++;
              }
            } else {
              var extM = lower.match(/\\.(png|jpe?g|gif|webp|svg)$/);
              if (!extM) continue;
              if (file.size > MAX_ENTRY_BYTES) {
                throw new Error('Ảnh "' + file.name + '" vượt quá giới hạn 25 MB.');
              }
              var mime = MIME_BY_EXT[extM[1]] || 'application/octet-stream';
              var buf = new Uint8Array(await file.arrayBuffer());
              if (extM[1] === 'svg') {
                assertSafeSvgBytes(buf, file.name);
              }
              var entry = { name: file.name, dataUri: 'data:' + mime + ';base64,' + bytesToBase64(buf), size: buf.length };
              var fKey = normalizeImgKey(file.name);
              registerImageKey(fKey, entry, true);
              registerImageKey('images/' + fKey, entry, true);
              registerImageKey('img/' + fKey, entry, true);
              attachedDisplay.push({ name: file.name, size: buf.length });
              added++;
            }
          }
          renderMediaChips();
          if (added === 0) {
            setStatus('warn', 'Không tìm thấy ảnh hợp lệ (PNG/JPG/GIF/WebP/SVG) trong tệp vừa chọn.');
          } else {
            inspectLive();
          }
        } catch (err) {
          setStatus('err', 'Lỗi đọc tệp ảnh / .pptx: ' + err.message);
        }
      }

      function inspectLive() {
        var raw = contentEl.value;
        if (!raw.trim()) {
          btnPreview.disabled = true;
          btnPreview.title = 'Dán nội dung marker để xem thử';
          setStatus('', 'Sẵn sàng. Dán nội dung từ Gemini Skill / ChatGPT Plugin rồi bấm Ghép & Tải HTML.');
          return;
        }
        try {
          var check = analyzeContent(raw);
          var plan = check.plan;
          var header = 'Tiêu đề: "' + check.parsed.title + '" | ' + check.openSections + ' section | ' + check.quizCount + ' quiz' +
            ' | lang=' + plan.lang + ' | profile=' + plan.profile +
            ' | KaTeX: ' + (plan.keepKatex ? 'bật' : 'cắt gọn') +
            ' | Universal: ' + (plan.keepUniversal ? 'bật' : 'cắt gọn') +
            ' | DTSo: ' + (plan.keepDtso ? 'bật' : 'cắt gọn') +
            ' | logo=' + plan.logoMode +
            (check.imgCheck.replacedCount > 0 ? ' | ' + check.imgCheck.replacedCount + ' ảnh sẽ tự nhúng' : '') + '.';

          if (check.critical.length > 0) {
            btnPreview.disabled = true;
            btnPreview.title = 'Đã chặn Xem thử vì có lỗi nghiêm trọng';
            setStatus('err', header + '\\nLỖI NGHIÊM TRỌNG:\\n- ' + check.critical.concat(check.warns).join('\\n- '));
          } else if (check.warns.length > 0) {
            btnPreview.disabled = false;
            btnPreview.title = '';
            setStatus('warn', header + '\\nCẢNH BÁO:\\n- ' + check.warns.join('\\n- '));
          } else {
            btnPreview.disabled = false;
            btnPreview.title = '';
            setStatus('ok', 'Hợp lệ! ' + header);
          }
        } catch (err) {
          btnPreview.disabled = true;
          btnPreview.title = err.message;
          setStatus('err', err.message);
        }
      }

      contentEl.addEventListener('input', inspectLive);
      if (logoModeEl) {
        logoModeEl.addEventListener('change', function () {
          syncLogoUi();
          if (logoModeEl.value === 'custom' && !customLogoDataUri && customLogoInput) {
            customLogoInput.click();
          }
          inspectLive();
        });
      }
      if (btnPickCustomLogo && customLogoInput) {
        btnPickCustomLogo.addEventListener('click', function () { customLogoInput.click(); });
        customLogoInput.addEventListener('change', function () {
          if (customLogoInput.files && customLogoInput.files[0]) {
            handleCustomLogoFile(customLogoInput.files[0]);
          }
        });
      }

      function readFileText(file) {
        if (typeof file.text === 'function') return file.text();
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () { resolve(String(reader.result || '')); };
          reader.onerror = function () { reject(reader.error || new Error('Không đọc được tệp ' + file.name)); };
          reader.readAsText(file, 'utf-8');
        });
      }

      function sortFilesNaturally(fileList) {
        return Array.prototype.slice.call(fileList || []).sort(function (a, b) {
          return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        });
      }

      async function loadFiles(fileList) {
        var files = sortFilesNaturally(fileList);
        if (files.length === 0) return;
        try {
          var texts = [];
          for (var i = 0; i < files.length; i++) {
            texts.push(await readFileText(files[i]));
          }
          contentEl.value = texts[0];
          partCount = 1;
          updatePartBadge();
          if (!fileNameEl.value.trim()) {
            fileNameEl.value = files[0].name.replace(/\\.[^.]+$/, '') + '.html';
          }
          for (var j = 1; j < texts.length; j++) {
            appendPartToContent(texts[j]);
          }
          inspectLive();
        } catch (err) {
          setStatus('err', 'Lỗi đọc tệp nội dung: ' + err.message);
        }
      }

      if (btnAppendPart && appendPanel) {
        btnAppendPart.addEventListener('click', function () {
          var isHidden = appendPanel.style.display === 'none';
          appendPanel.style.display = isHidden ? '' : 'none';
          if (isHidden && appendInput) appendInput.focus();
        });
      }
      if (btnCancelAppend && appendPanel) {
        btnCancelAppend.addEventListener('click', function () {
          appendPanel.style.display = 'none';
        });
      }
      if (btnApplyAppend && appendPanel && appendInput) {
        btnApplyAppend.addEventListener('click', function () {
          try {
            appendPartToContent(appendInput.value);
            appendInput.value = '';
            appendPanel.style.display = 'none';
            inspectLive();
          } catch (err) {
            setStatus('err', 'Lỗi nối thêm phần: ' + err.message);
          }
        });
      }
      if (btnPickAppendFile && appendFileInput) {
        btnPickAppendFile.addEventListener('click', function () { appendFileInput.click(); });
        appendFileInput.addEventListener('change', async function () {
          var files = sortFilesNaturally(appendFileInput.files);
          if (files.length === 0) return;
          try {
            for (var i = 0; i < files.length; i++) {
              appendPartToContent(await readFileText(files[i]));
            }
            appendFileInput.value = '';
            if (appendInput) appendInput.value = '';
            if (appendPanel) appendPanel.style.display = 'none';
            inspectLive();
          } catch (err) {
            setStatus('err', 'Lỗi nối thêm tệp phần: ' + err.message);
          }
        });
      }

      dropZone.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () {
        if (fileInput.files && fileInput.files.length > 0) loadFiles(fileInput.files);
      });
      dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
      dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('dragover'); });
      dropZone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          loadFiles(e.dataTransfer.files);
        }
      });

      document.getElementById('btnPickMedia').addEventListener('click', function (e) {
        e.stopPropagation();
        mediaInput.click();
      });
      document.getElementById('mediaHeader').addEventListener('click', function () { mediaInput.click(); });
      btnClearMedia.addEventListener('click', function (e) {
        e.stopPropagation();
        attachedImages = Object.create(null);
        attachedDisplay = [];
        mediaInput.value = '';
        renderMediaChips();
        inspectLive();
      });
      mediaInput.addEventListener('change', function () { handleMediaFiles(mediaInput.files); });
      mediaDropZone.addEventListener('dragover', function (e) { e.preventDefault(); mediaDropZone.classList.add('dragover'); });
      mediaDropZone.addEventListener('dragleave', function () { mediaDropZone.classList.remove('dragover'); });
      mediaDropZone.addEventListener('drop', function (e) {
        e.preventDefault();
        mediaDropZone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files) {
          handleMediaFiles(e.dataTransfer.files);
        }
      });

      btnMergeDownload.addEventListener('click', async function () {
        try {
          var res = await mergeDeck(contentEl.value);
          var name = fileNameEl.value.trim() || (slugify(res.parsed.title) + '.html');
          if (!/\\.html?$/i.test(name)) name += '.html';
          var blob = new Blob([res.html], { type: 'text/html;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
          var kb = (blob.size / 1024).toFixed(1);
          var msg = 'Đã tạo và tải xuống "' + name + '" (' + kb + ' KB) — Mở trực tiếp trên mọi máy chiếu offline!';
          if (res.imgRes.unresolved.length > 0) {
            setStatus('warn', msg + '\\nLưu ý: còn ' + res.imgRes.unresolved.length + ' ảnh cục bộ chưa được đính kèm.');
          } else {
            setStatus('ok', msg);
          }
        } catch (err) {
          setStatus('err', 'Lỗi ghép slide: ' + err.message);
        }
      });

      btnPreview.addEventListener('click', async function () {
        try {
          var res = await mergeDeck(contentEl.value);
          var blob = new Blob([res.html], { type: 'text/html;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          window.open(url, '_blank', 'noopener,noreferrer');
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
          setStatus('ok', 'Đã mở bản xem thử trong tab mới.');
        } catch (err) {
          setStatus('err', 'Đã chặn xem thử: ' + err.message);
        }
      });

      document.getElementById('btnSample').addEventListener('click', function () {
        contentEl.value = ${JSON.stringify([
          '@@META@@',
          '{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}',
          '',
          '@@TITLE@@',
          'Demo — Bài giảng tương tác đa môn',
          '',
          '@@SLIDES@@',
          '<section class="slide-center">',
          '  <h1>BÀI GIẢNG TƯƠNG TÁC OFFLINE</h1>',
          `  <p class="subtitle">Interactive Slides v${PACKAGE_VERSION} • Chạy 100% không cần Internet</p>`,
          '  <aside class="notes">Giới thiệu mục tiêu bài học và hướng dẫn các phím tắt M, B, C, S, R.</aside>',
          '</section>',
          '<section>',
          '  <h2>Gọi nhóm / học viên thảo luận</h2>',
          '  <div data-widget="random-picker" data-config=\'{"items":["Nhóm 1","Nhóm 2","Nhóm 3","Nhóm 4"]}\'></div>',
          '  <aside class="notes">Quay ngẫu nhiên không lặp nhóm trình bày.</aside>',
          '</section>',
          '<section>',
          '  <h2>Câu hỏi củng cố</h2>',
          '  <div data-widget="quiz" data-config=\'{"type":"mcq","question":"Phím tắt nào mở bảng đen Chalkboard trên slide?","options":["Phím M","Phím B","Phím S","Phím R"],"correct":1,"explanation":"Phím B bật/tắt bảng đen Chalkboard, phím C bật bút vẽ trực tiếp lên slide."}\'></div>',
          '  <aside class="notes">Cho lớp thảo luận nhanh 20 giây trước khi chọn đáp án.</aside>',
          '</section>',
          '<section>',
          '  <h2>Tổng kết</h2>',
          '  <ul>',
          '    <li class="fragment fade-up">Một tệp HTML5 duy nhất, tự cắt gọn KaTeX &amp; gói widget chưa dùng.</li>',
          '    <li class="fragment fade-up">Nhấn <kbd>B</kbd> bật bảng đen, <kbd>M</kbd> mở mục lục, <kbd>S</kbd> mở ghi chú giảng viên.</li>',
          '  </ul>',
          '  <aside class="notes">Chốt kiến thức và giao bài tập chuẩn bị buổi sau.</aside>',
          '</section>'
        ].join('\n')).replace(/<\/script/gi, '<\\/script')};
        partCount = 1;
        updatePartBadge();
        if (appendPanel) appendPanel.style.display = 'none';
        inspectLive();
      });

      document.getElementById('btnClear').addEventListener('click', function () {
        contentEl.value = '';
        fileNameEl.value = '';
        if (fileInput) fileInput.value = '';
        if (appendInput) appendInput.value = '';
        if (appendPanel) appendPanel.style.display = 'none';
        partCount = 1;
        updatePartBadge();
        inspectLive();
      });

      updatePartBadge();
      syncLogoUi();
      inspectLive();
    })();
  </script>
</body>
</html>
`;
}

function formatFileTable(dirPath, files) {
  const rows = [
    '| Tệp | Kích thước | Vai trò |',
    '|---|---:|---|'
  ];
  for (const { name, role } of files) {
    const stat = fs.statSync(path.join(dirPath, name));
    const kb = (stat.size / 1024).toFixed(1) + ' KB';
    rows.push(`| \`${name}\` | ${kb} | ${role} |`);
  }
  return rows.join('\n');
}

function buildPortableSkillFrontmatter() {
  if (PORTABLE_SKILL_DESCRIPTION.length > SKILL_DESC_MAX_CHARS) {
    throw new Error(
      `Portable skill description exceeds ${SKILL_DESC_MAX_CHARS} chars (${PORTABLE_SKILL_DESCRIPTION.length}).`
    );
  }
  return [
    '---',
    'name: interactive-slides',
    `description: ${JSON.stringify(PORTABLE_SKILL_DESCRIPTION)}`,
    'license: ISC',
    'metadata:',
    `  version: "${PACKAGE_VERSION}"`,
    '---'
  ].join('\n');
}

function assertSkillMdLimits(label, content) {
  const lineCount = content.split(/\r?\n/).length;
  const byteSize = Buffer.byteLength(content, 'utf8');
  if (lineCount > SKILL_MD_MAX_LINES) {
    throw new Error(`${label} SKILL.md exceeds ${SKILL_MD_MAX_LINES} lines (${lineCount} lines).`);
  }
  if (byteSize > SKILL_MD_MAX_BYTES) {
    throw new Error(`${label} SKILL.md exceeds ${SKILL_MD_MAX_BYTES} bytes (${byteSize} bytes).`);
  }
}

/** Build Gemini Web Skill & Gemini CLI SKILL.md (strictly portable frontmatter, <= 120 lines, <= 4.8 KB) */
export function buildGeminiSkillMd() {
  const content = `${buildPortableSkillFrontmatter()}

# Interactive Slides (v${PACKAGE_VERSION} — Gemini Web & CLI)

Convert PPTX, PDF, or Markdown lecture notes for **any subject** into **1 self-contained offline HTML5 Reveal.js 5.2 deck** with Chalkboard (\`B\`/\`C\`), Menu (\`M\`), Speaker Notes (\`S\`), A+/A- (20–56px), \`vi\`/\`en\` UI, quizzes, random picker, optional KaTeX, and auto-stripped packs.

## References (Progressive Disclosure)

Load only what the lesson needs:
- \`references/authoring-contract.md\`: 4-marker format (\`@@META@@\`, \`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\`, \`@@SLIDES@@\`), widget/verify contract, \`.diagram-img\`.
- \`references/slide-patterns.md\`: reusable \`<section>\` layouts (cover, columns, visuals, quizzes, summary).
- \`references/pedagogy-general.md\`: default universal classroom pedagogy (all subjects, \`vi\`/\`en\`).
- \`references/widget-catalog.md\`: JSON schemas for all 23 widgets.
- \`references/pedagogy-hvhq.md\`: load **only** for Học viện Hải quân (HVHQ) or Digital Electronics (DTSo).
- \`scripts/build_web.py\` & \`assets/TEMPLATE-offline.html\`: Python 3 stdlib builder & offline runtime.

## 2-Step Workflow

1. **Outline Checkpoint:** Analyze source/topic → propose slide list + quiz/widget plan (skip if asked to build immediately).
2. **Build Offline HTML (2 paths):**
   - **Path 1 (Python sandbox / Gemini CLI):** write markers to \`content.md\` and run:
     \`\`\`bash
     python3 scripts/build_web.py --content content.md --template assets/TEMPLATE-offline.html --out lecture-offline.html
     \`\`\`
     Add \`--pptx <file.pptx|auto>\` for media/GIFs; flags: \`--profile general|hvhq\`, \`--pack auto|all|none|universal|dtso\`, \`--logo auto|none|hvhq|<path>\`, \`--logo-alt <text>\`, \`--lang <bcp47>\`, \`--no-katex\`.
   - **Path 2 (Gemini Web, no Python):** output markers (\`@@META@@\`, \`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\`, \`@@SLIDES@@\`) keeping \`<img class="diagram-img" src="image1.png" alt="Desc">\`. Paste into \`merge.html\` (+ \`.pptx\`) → **Ghép & Tải HTML**.
   - **Large decks (> 25 slides):** split \`part1.md\`, \`part2.md\`...; pass \`--content part1.md part2.md\` to \`scripts/build_web.py\` or append in \`merge.html\` (**+ Nối thêm phần**).

## 4-Marker Format (\`@@META@@\` Optional)

\`\`\`html
@@META@@
{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Concise Lecture Title
@@THEME_OVERRIDE@@
/* Optional :root CSS token overrides */
@@SLIDES@@
<section class="slide-center">
  <h1>LECTURE TITLE</h1>
  <p class="subtitle">Subject • Module</p>
  <aside class="notes">Opening speaker cues.</aside>
</section>
\`\`\`

## Widget Contract (\`data-widget\` + \`data-config\`)

Use \`<div data-widget="<id>" data-config='{...}'></div>\` (single quotes outside, valid JSON inside):
- **Core (2):** \`quiz\` (\`mcq\` 0-based \`correct\`, \`tf\`, \`fill\` + opt \`tolerance\`, \`cloze\`; opt \`verify.kind="formula"\` & DTSo kinds; require \`explanation\`), \`random-picker\` (\`{"max":30}\` or \`{"items":["A","B"]}\`).
- **Universal Pack (4, auto-loaded):** \`match-order\`, \`diagram-hotspot\`, \`branching-scenario\`, \`parametric-plot\`.
- **DTSo Pack (17, auto-loaded):** \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

## Guardrails & Verification

1. **100% Offline:** No \`http(s)://\` in \`<script>/<link>/<img>/CSS\`; no inline \`<script>\`, \`<iframe>\`, \`on*=\`, \`Reveal.initialize()\`, or \`@@QUIZ_ENGINE@@\`.
2. **Theme Tokens:** No hex in inline \`style="..."\` (except \`<svg>\`); use \`var(--accent)\`, \`var(--bg-card)\`, \`var(--text-primary)\`, \`var(--border-color)\`.
3. **Pedagogy:** Cover \`<h1>\`, \`fragment fade-up\`, ≥ 2–3 quizzes (≤ 1 exercise/slide), Summary slide, \`<aside class="notes">\` per slide, \`alt\` on \`<img>\`.
4. **Done Criteria:** Confirm \`build_web.py\` returns \`ok: true\` (0 leftover markers, 0 external URLs, 0 invalid JSON, 0 unresolved images).
`;
  assertSkillMdLimits('Gemini', content);
  return content;
}

/** Build ChatGPT Web Plugin & Codex SKILL.md (strictly portable frontmatter, <= 120 lines, <= 4.8 KB) */
export function buildChatgptSkillMd() {
  const content = `${buildPortableSkillFrontmatter()}

# Interactive Slides (v${PACKAGE_VERSION} — ChatGPT Web Plugin & Codex)

Convert PPTX, PDF, or Markdown lecture notes for **any subject** into **1 self-contained offline HTML5 Reveal.js 5.2 deck** with Chalkboard (\`B\`/\`C\`), Menu (\`M\`), Speaker Notes (\`S\`), A+/A- (20–56px), \`vi\`/\`en\` UI, quizzes, random picker, optional KaTeX, and auto-stripped packs.

## References (Progressive Disclosure)

Load only what the lesson needs:
- \`references/authoring-contract.md\`: 4-marker format (\`@@META@@\`, \`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\`, \`@@SLIDES@@\`), widget/verify contract, \`.diagram-img\`.
- \`references/slide-patterns.md\`: reusable \`<section>\` layouts (cover, columns, visuals, quizzes, summary).
- \`references/pedagogy-general.md\`: universal classroom pedagogy (all subjects, \`vi\`/\`en\`).
- \`references/widget-catalog.md\`: JSON schemas for all 23 widgets.
- \`references/pedagogy-hvhq.md\`: load **only** for HVHQ or Digital Electronics (DTSo).
- \`scripts/build_web.py\` & \`assets/TEMPLATE-offline.html\`: Python 3 stdlib builder & offline runtime.

## 2-Step Workflow (ChatGPT Web / Code Interpreter)

1. **Outline Checkpoint:** Inspect \`/mnt/data/*.pptx\`, \`.pdf\`, \`.md\` or topic → propose slide list + quiz/widget plan (skip if asked to build immediately).
2. **Write \`content.md\` & Build Downloadable \`.html\`:**
   - Write \`content.md\` with \`@@META@@\` (opt), \`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\`, \`@@SLIDES@@\`; keep PPTX images as \`<img class="diagram-img" src="image1.png" alt="Desc">\`.
   - Run in Code Interpreter / Python sandbox:
     \`\`\`bash
     python3 scripts/build_web.py --content content.md --template assets/TEMPLATE-offline.html --pptx auto --out /mnt/data/<slug>-offline.html
     \`\`\`
     Flags: \`--profile general|hvhq\`, \`--pack auto|all|none|universal|dtso\`, \`--logo auto|none|hvhq|<path>\`, \`--logo-alt <text>\`, \`--lang <bcp47>\`, \`--no-katex\`.
   - **Large decks (> 25 slides):** write \`part1.md\`, \`part2.md\`... and pass \`--content part1.md part2.md\` to \`scripts/build_web.py\` (or append in \`merge.html\` via **+ Nối thêm phần**).
   - Verify \`ok: true\` (0 errors/unresolved images), return \`/mnt/data/<slug>-offline.html\`. Fallback: output markers for \`merge.html\` (+ \`.pptx\`).

## 4-Marker Format (\`@@META@@\` Optional)

\`\`\`html
@@META@@
{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Concise Lecture Title
@@THEME_OVERRIDE@@
/* Optional :root CSS token overrides */
@@SLIDES@@
<section class="slide-center">
  <h1>LECTURE TITLE</h1>
  <p class="subtitle">Subject • Module</p>
  <aside class="notes">Opening speaker cues.</aside>
</section>
\`\`\`

## Widget Contract (\`data-widget\` + \`data-config\`)

Use \`<div data-widget="<id>" data-config='{...}'></div>\` (single quotes outside, valid JSON inside):
- **Core (2):** \`quiz\` (\`mcq\` 0-based \`correct\`, \`tf\`, \`fill\` + opt \`tolerance\`, \`cloze\`; opt \`verify.kind="formula"\` & DTSo kinds; require \`explanation\`), \`random-picker\` (\`{"max":30}\` or \`{"items":["A","B"]}\`).
- **Universal Pack (4, auto-loaded):** \`match-order\`, \`diagram-hotspot\`, \`branching-scenario\`, \`parametric-plot\`.
- **DTSo Pack (17, auto-loaded):** \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

## Guardrails & Verification

1. **100% Offline:** No \`http(s)://\` in \`<script>/<link>/<img>/CSS\`; no inline \`<script>\`, \`<iframe>\`, \`on*=\`, \`Reveal.initialize()\`, or \`@@QUIZ_ENGINE@@\`.
2. **Theme Tokens:** No hex in inline \`style="..."\` (except \`<svg>\`); use \`var(--accent)\`, \`var(--bg-card)\`, \`var(--text-primary)\`, \`var(--border-color)\`.
3. **Pedagogy:** Cover \`<h1>\`, \`fragment fade-up\`, ≥ 2–3 quizzes (≤ 1 exercise/slide), Summary slide, \`<aside class="notes">\` per slide, \`alt\` on \`<img>\`.
4. **Done Criteria:** Confirm \`build_web.py\` returns \`ok: true\` before returning \`/mnt/data/<slug>-offline.html\`.
`;
  assertSkillMdLimits('ChatGPT', content);
  return content;
}

/** Build official Agent Plugins v1.0.0 manifest (plugin.json) for ChatGPT Web Plugins */
export function buildChatgptPluginManifest() {
  return {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    name: 'interactive-slides',
    version: PACKAGE_VERSION,
    description:
      'Convert PPTX, PDF, or Markdown lecture notes for any subject (STEM, Economics, Law, History, Medicine, Languages, Military, and Digital Electronics) into 100% offline interactive HTML5 Reveal.js slides.',
    author: { name: 'Interactive Slides Team' },
    license: 'ISC',
    keywords: ['education', 'interactive-slides', 'revealjs', 'offline', 'multi-subject', 'digital-electronics'],
    extensions: {
      'com.openai': {
        interface: {
          displayName: 'Interactive Slides',
          shortDescription:
            'Create 100% offline interactive HTML5 Reveal.js lectures for any subject from PPTX, PDF, or Markdown',
          longDescription:
            'Convert PowerPoint, PDF, or Markdown lecture notes across STEM, Economics, Law, History, Medicine, Languages, Military Studies, and Digital Electronics into a single offline HTML5 Reveal.js 5.2 presentation with Chalkboard, bilingual UI (vi/en), quizzes (MCQ/TF/Fill/Cloze with numeric tolerance), random picker, optional KaTeX math, and tree-shaken Universal & DTSo widget packs.',
          developerName: 'Interactive Slides Team',
          category: 'Education',
          capabilities: ['Read', 'Write'],
          defaultPrompt: [
            'Dùng @interactive-slides chuyển tệp PPTX/PDF/MD đính kèm thành bài giảng tương tác HTML5 offline hoàn chỉnh kèm quiz và ghi chú giảng viên.',
            'Use @interactive-slides to convert this lecture outline into an offline interactive HTML5 Reveal.js deck with quizzes and speaker notes.'
          ],
          brandColor: '#00B8D4',
          composerIcon: './assets/icon.png',
          logo: './assets/logo.png'
        }
      }
    }
  };
}

/** Build compatibility manifest (.codex-plugin/plugin.json) for Codex & legacy ChatGPT Desktop */
export function buildCodexPluginManifest() {
  const portable = buildChatgptPluginManifest();
  return {
    name: portable.name,
    version: portable.version,
    description: portable.description,
    author: portable.author,
    license: portable.license,
    keywords: portable.keywords,
    skills: './skills/',
    interface: portable.extensions['com.openai'].interface
  };
}

/** Build OpenAI skill UI metadata (skills/interactive-slides/agents/openai.yaml) */
export function buildOpenAiAgentYaml() {
  return [
    'interface:',
    '  display_name: "Interactive Slides"',
    '  short_description: "Create 100% offline interactive HTML5 Reveal.js lectures for any subject from PPTX/PDF/MD"',
    '  default_prompt: "Sử dụng $interactive-slides để chuyển tài liệu đính kèm thành bài giảng tương tác HTML5 offline hoàn chỉnh cho môn học này."',
    'policy:',
    '  allow_implicit_invocation: true',
    ''
  ].join('\n');
}

/** Build official OpenAI local/repo marketplace catalog (.agents/plugins/marketplace.json) */
export function buildMarketplaceManifest() {
  return {
    name: 'interactive-slides',
    interface: {
      displayName: 'Interactive Slides Marketplace'
    },
    plugins: [
      {
        name: 'interactive-slides',
        source: {
          source: 'local',
          path: './exports/chatgpt-plugin/interactive-slides'
        },
        policy: {
          installation: 'AVAILABLE',
          authentication: 'ON_INSTALL'
        },
        category: 'Education'
      }
    ]
  };
}

function buildGeminiSkillReadme(geminiRootDir, files) {
  return `# Hướng dẫn cài đặt Google Gemini Web Skill & Gemini CLI (Interactive Slides v${PACKAGE_VERSION})

> **Lưu ý chuyển đổi (17/11/2026):** Google đã chính thức chuyển đổi từ **Gemini Gems** sang **Gemini Skills** kể từ ngày 17/11/2026. Hãy sử dụng gói trong thư mục \`exports/gemini-skill/\` này thay cho gói \`exports/gems/\` cũ.

## 1. Cài đặt trên Gemini Web (\`gemini.google.com\`)

1. Mở [gemini.google.com](https://gemini.google.com) → chọn **Customize → Skills → Create → Upload** (hoặc **Skills → Upload Skill** ở thanh bên).
2. Chọn 1 trong 2 cách tải lên:
   - **Upload ZIP (khuyên dùng):** tải thẳng tệp \`interactive-slides-gemini-skill.zip\` (\`SKILL.md\` đã đặt đúng ở thư mục gốc của ZIP theo chuẩn Google Help).
   - **Upload Folder:** chọn nguyên thư mục \`interactive-slides/\` (tên thư mục khớp chính xác \`name: interactive-slides\`).
3. Khi soạn bài giảng cho bất kỳ môn học nào, gọi skill bằng \`/\` hoặc \`@interactive-slides\` và đính kèm tệp \`.pptx\` / \`.pdf\` / \`.md\` giáo án:
   - Nếu phiên Gemini có **Python sandbox**, Gemini sẽ tự chạy \`scripts/build_web.py\` để xuất thẳng 1 tệp \`.html\` offline gọn nhẹ (tự cắt gọn KaTeX/widget chưa dùng, trích ảnh PPTX & giữ GIF động).
   - Nếu phiên Gemini không bật sandbox, Gemini sẽ xuất khối văn bản marker để giảng viên ghép bằng \`merge.html\` (xem mục 3).

## 2. Cài đặt trên Gemini CLI

Cài trực tiếp từ GitHub:

\`\`\`bash
gemini skills install https://github.com/xuan2261/interactive-slides
\`\`\`

Hoặc sao chép thủ công nguyên thư mục \`interactive-slides/\` vào thư mục skills của Gemini CLI:

\`\`\`bash
mkdir -p ~/.gemini/skills
cp -r exports/gemini-skill/interactive-slides ~/.gemini/skills/interactive-slides
\`\`\`

(Trên Windows PowerShell: \`Copy-Item -Recurse exports\\gemini-skill\\interactive-slides "$HOME\\.gemini\\skills\\interactive-slides"\`.)

## 3. Dùng kèm \`merge.html\` khi không có Python sandbox

1. Mở trực tiếp tệp \`merge.html\` trên máy tính bằng Chrome/Edge/Firefox (chạy offline 100%, không cần Node.js hay Python).
2. Dán nội dung marker (\`@@META@@\` tùy chọn, \`@@TITLE@@\`, \`@@SLIDES@@\`) mà Gemini vừa xuất ra; chọn chế độ **Logo / Hồ sơ** nếu cần.
3. Nếu bài giảng gốc có hình ảnh, kéo thả tệp \`.pptx\` hoặc các tệp ảnh vào ô **Đính kèm ảnh / .pptx** (hỗ trợ cả tên \`imageN.ext\` lẫn bí danh \`slide-NN-img-MM.ext\`).
4. Bấm **Ghép & Tải HTML** để nhận 1 tệp \`.html\` trình chiếu ngay trên máy chiếu giảng đường.

## Danh sách tệp đóng gói

${formatFileTable(geminiRootDir, files)}
`;
}

function buildChatgptInstallReadme(chatgptRootDir, files) {
  return `# Hướng dẫn cài đặt ChatGPT Web Plugin & Codex (Interactive Slides v${PACKAGE_VERSION})

> **Lưu ý chuyển đổi (11/12/2026):** OpenAI ngừng hỗ trợ Custom GPTs từ ngày 11/12/2026 và chuyển sang **ChatGPT Web Plugins & Agent Skills**. Hãy sử dụng gói \`exports/chatgpt-plugin/\` và catalog \`.agents/plugins/marketplace.json\` dưới đây.

## 1. ChatGPT Web Plugins (Work / Business / Enterprise / Edu / Plus Skills beta)

### Cách 1A — Tạo & cài nhanh bằng \`@plugin-creator\` trên ChatGPT Web (1 lượt)

1. Mở ChatGPT Web, đính kèm tệp \`interactive-slides-chatgpt-plugin.zip\` (hoặc thư mục \`interactive-slides/skills/interactive-slides/\`).
2. Dán nguyên prompt sau vào khung chat:

\`\`\`text
@plugin-creator Hãy đóng gói và cài đặt plugin "interactive-slides" từ tệp interactive-slides-chatgpt-plugin.zip đính kèm, giữ nguyên manifest plugin.json, biểu tượng assets/icon.png, assets/logo.png và toàn bộ skill trong skills/interactive-slides/ (SKILL.md, agents/openai.yaml, references/*, scripts/build_web.py, assets/TEMPLATE-offline.html).
\`\`\`

3. Sau khi cài xong, gõ \`@interactive-slides\` (hoặc \`$interactive-slides\`) kèm tệp \`.pptx\` / \`.pdf\` / \`.md\` giáo án — ChatGPT sẽ chạy \`scripts/build_web.py\` bằng Code Interpreter và trả trực tiếp liên kết tải về tệp \`.html\` offline hoàn chỉnh!

### Cách 1B — Import trực tiếp từ GitHub (Quản trị viên Workspace)

1. Vào **Admin → Plugins → Import from GitHub**.
2. Nhập địa chỉ repository \`https://github.com/xuan2261/interactive-slides\` (chứa tệp \`.agents/plugins/marketplace.json\` ở thư mục gốc) — hệ thống sẽ tự nhận diện plugin \`interactive-slides\` tại \`./exports/chatgpt-plugin/interactive-slides\`.

### Cách 1C — Tải Skill trực tiếp trên ChatGPT Web (Upload 1 skill đơn lẻ)

1. Vào **Sidebar → Plugins → Skills → Upload Skill**.
2. **Phân biệt đúng loại gói ZIP/thư mục:**
   - Chọn **thư mục gốc skill** \`interactive-slides/skills/interactive-slides/\` (chứa trực tiếp \`SKILL.md\`), hoặc tải tệp **skill-root ZIP** \`../gemini-skill/interactive-slides-gemini-skill.zip\` (có \`SKILL.md\` ngay ở gốc ZIP) khi upload 1 skill đơn lẻ.
   - **Không** tải nhầm tệp workspace plugin ZIP \`interactive-slides-chatgpt-plugin.zip\` vào mục Upload Skill đơn lẻ (tệp đó chứa \`plugin.json\` + thư mục con \`skills/interactive-slides/\`, dành cho **Admin → Plugins** hoặc \`@plugin-creator\` ở Cách 1A/1B).

## 2. ChatGPT Desktop & Codex CLI

Cài trực tiếp từ GitHub marketplace:

\`\`\`bash
codex plugin marketplace add xuan2261/interactive-slides
\`\`\`

Hoặc chạy tại thư mục gốc repository (tự đọc \`.agents/plugins/marketplace.json\`):

\`\`\`bash
codex plugin marketplace add .
\`\`\`

Sau đó kích hoạt \`interactive-slides\` trong danh sách plugin đã cài.

## 3. Tài khoản ChatGPT Free / Plus chưa bật Plugins

- **Dùng ChatGPT Projects:** Tạo Project mới → dán nội dung \`interactive-slides/skills/interactive-slides/SKILL.md\` vào **Project Instructions** → tải các tệp tham chiếu lên **Project Files** (\`references/authoring-contract.md\`, \`references/slide-patterns.md\`, \`references/pedagogy-general.md\`, \`references/pedagogy-hvhq.md\`, \`references/widget-catalog.md\`, \`assets/TEMPLATE-offline.html\`, kèm \`scripts/build_web.py\` nếu có Code Interpreter).
- **Ghép offline không cần Code Interpreter:** Sao chép đầu ra marker → mở \`merge.html\` trên trình duyệt → chọn Logo/Hồ sơ & kéo thả \`.pptx\`/ảnh nếu có → bấm **Ghép & Tải HTML**.

## Danh sách tệp đóng gói

${formatFileTable(chatgptRootDir, files)}
`;
}

function buildGptsReadme(dirPath, instrChars, files) {
  return `> **CẢNH BÁO NGỪNG HỖ TRỢ (11/12/2026):** OpenAI ngừng hỗ trợ Custom GPTs từ ngày 11/12/2026 — thư mục này chỉ giữ lại để tương thích ngược.
> Vui lòng chuyển sang gói chính thức **ChatGPT Web Plugin** tại \`exports/chatgpt-plugin/\` (xem \`exports/chatgpt-plugin/CHATGPT-WEB-INSTALL.md\`).

# Hướng dẫn triển khai OpenAI Custom GPT (Legacy — Interactive Slides v${PACKAGE_VERSION})

- **Độ dài \`00-INSTRUCTIONS.txt\`:** **${instrChars} / 8,000 ký tự** (ngưỡng an toàn ≤ ${GPTS_MAX_CHARS}).
- **Không xung đột hợp đồng:** 1 chuẩn marker duy nhất (\`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\`, \`@@SLIDES@@\`) và 1 chuẩn widget duy nhất (\`data-widget\` + \`data-config\`).

## Danh sách tệp đóng gói

${formatFileTable(dirPath, files)}

## Các bước tạo Custom GPT (3 phút)

1. Mở **ChatGPT → Explore GPTs → Create → Configure**.
2. Dán toàn bộ nội dung \`00-INSTRUCTIONS.txt\` vào ô **Instructions**.
3. Trong mục **Knowledge**, tải lên 4 tệp:
   - \`01-authoring-and-patterns.md\`
   - \`02-pedagogy-and-terminology.md\`
   - \`03-widget-catalog.md\`
   - \`TEMPLATE-offline.html\`
4. Trong mục **Capabilities**, bật **Code Interpreter & Data Analysis** (để GPT tự trích ảnh từ \`.pptx\` và xuất thẳng file \`.html\` hoàn chỉnh).
5. Lưu lại. Ngoài ra, gửi kèm \`merge.html\` cho giảng viên nếu muốn ghép bài giảng thủ công trên trình duyệt offline (hỗ trợ kéo thả \`.pptx\`/ảnh trực tiếp, không cần Node.js).
`;
}

function buildGemsReadme(dirPath, instrChars, files) {
  return `> **CẢNH BÁO NGỪNG HỖ TRỢ (17/11/2026):** Google đã thay thế Gemini Gems bằng **Gemini Skills** từ ngày 17/11/2026 — thư mục này chỉ giữ lại để tương thích ngược.
> Vui lòng chuyển sang gói chính thức **Gemini Web Skill** tại \`exports/gemini-skill/\` (xem \`exports/gemini-skill/README-GEMINI.md\`).

# Hướng dẫn triển khai Google Gemini Gem (Legacy — Interactive Slides v${PACKAGE_VERSION})

- **Độ dài \`00-INSTRUCTIONS.txt\`:** **${instrChars} ký tự**.
- **Không cần Node.js cho giảng viên:** Chỉ cần mở \`merge.html\` bằng trình duyệt bất kỳ (nén Gzip gọn nhẹ, chạy offline 100%, hỗ trợ đính kèm \`.pptx\`/ảnh trực tiếp, không lỗi CORS \`file://\`).

## Danh sách tệp đóng gói

${formatFileTable(dirPath, files)}

## Các bước tạo Gemini Gem (3 phút)

1. Mở **Gemini → Gem manager → New Gem**.
2. Đặt tên Gem (ví dụ: *Trợ lý Soạn Slide Điện tử số v${PACKAGE_VERSION}*).
3. Dán toàn bộ nội dung \`00-INSTRUCTIONS.txt\` vào ô **Instructions**.
4. Tải 3 tệp tri thức vào **Knowledge**:
   - \`01-authoring-and-patterns.md\`
   - \`02-pedagogy-and-terminology.md\`
   - \`03-widget-catalog.md\`
5. Lưu Gem. Khi soạn bài giảng:
   - Giảng viên yêu cầu Gem tạo bài giảng → sao chép kết quả 3 marker (\`@@TITLE@@\`, \`@@SLIDES@@\`).
   - Mở tệp \`merge.html\` trên máy tính → dán nội dung (kéo thả thêm \`.pptx\` hoặc ảnh nếu bài có hình) → bấm **Ghép & Tải HTML** → mở bài giảng offline ngay trên máy chiếu!
`;
}

function writeFilesFromEntries(rootDir, entries) {
  for (const entry of entries) {
    const target = path.join(rootDir, ...entry.name.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, entry.data);
    if (entry.executable) {
      try {
        fs.chmodSync(target, 0o755);
      } catch {
        // Ignore on filesystems that do not support POSIX chmod
      }
    }
  }
}

/**
 * Generate ALL bundles deterministically from Single Source of Truth:
 *   - exports/gemini-skill/  (Gemini Web Skill + ZIP + merge.html + README-GEMINI.md)
 *   - exports/chatgpt-plugin/ (ChatGPT Web Plugin + Codex compat + ZIP + merge.html + CHATGPT-WEB-INSTALL.md)
 *   - .agents/plugins/marketplace.json (repo marketplace catalog)
 *   - exports/gpts/ & exports/gems/ (legacy compatibility with deprecation notices)
 */
export function exportBundles(options = {}) {
  const {
    allowMissing = false,
    outDir = path.join(PROJECT_ROOT, 'exports'),
    marketplacePath = null
  } = options;

  const rawAuthoring = readRef('references/authoring-contract.md');
  const rawPatterns = readRef('references/slide-patterns.md');
  const rawPedagogyGeneral = readRef('references/pedagogy-general.md');
  const pedagogy = readRef('references/pedagogy-hvhq.md');
  const terminology = readRef('references/terminology-vi.md');
  const buildWebPy = fs.readFileSync(path.join(PROJECT_ROOT, 'scripts', 'build_web.py'));
  const squareLogoPath = path.join(PROJECT_ROOT, 'runtime', 'vendor', 'logo-hvhq-square.png');
  const fallbackLogoPath = path.join(PROJECT_ROOT, 'runtime', 'vendor', 'logo-hvhq.png');
  const pluginLogoPath = fs.existsSync(squareLogoPath) ? squareLogoPath : fallbackLogoPath;
  if (!fs.existsSync(pluginLogoPath)) {
    throw new Error(`Required logo asset not found: ${pluginLogoPath}`);
  }
  const logoPngBuf = fs.readFileSync(pluginLogoPath);

  const rawCatalog = fs.existsSync(DEFAULT_CATALOG_OUT)
    ? fs.readFileSync(DEFAULT_CATALOG_OUT, 'utf8')
    : generateCatalog(null).markdown;

  // Legacy GPTs/Gems references (exact Knowledge filenames)
  const legacyAuthoring = stripCliReferences(rawAuthoring);
  const legacyPatterns = stripCliReferences(rawPatterns);
  const legacyCatalog = stripCliReferences(rawCatalog);

  const combinedAuthoringPatterns = combineMarkdown(`Authoring Contract & Slide Patterns (v${PACKAGE_VERSION})`, [
    legacyAuthoring,
    legacyPatterns
  ]);
  const combinedPedagogyTerms = combineMarkdown(
    `Sư phạm HVHQ & Chuẩn thuật ngữ Điện tử số (v${PACKAGE_VERSION})`,
    [
      stripCliReferences(pedagogy, { fallbackTool: 'kiểm chứng toán học nội bộ' }),
      stripCliReferences(terminology, { fallbackTool: 'kiểm chứng toán học nội bộ' })
    ]
  );

  // Portable Skill references (Gemini Web Skill & ChatGPT Web Plugin)
  const skillStripOpts = {
    catalogRef: 'references/widget-catalog.md',
    catalogContext: 'đi kèm trong skill',
    templateRef: 'assets/TEMPLATE-offline.html',
    builderLabel: 'trình build offline (`scripts/build_web.py` hoặc `merge.html`)',
    fallbackTool: '`scripts/build_web.py` / `merge.html`'
  };
  const skillAuthoringContract = stripCliReferences(rawAuthoring, skillStripOpts) + '\n';
  const skillSlidePatterns = stripCliReferences(rawPatterns, skillStripOpts) + '\n';
  const skillPedagogyGeneral = stripCliReferences(rawPedagogyGeneral, skillStripOpts) + '\n';
  const skillPedagogyTerms = combineMarkdown(
    `Sư phạm HVHQ & Chuẩn thuật ngữ Điện tử số (v${PACKAGE_VERSION})`,
    [
      stripCliReferences(pedagogy, { ...skillStripOpts, fallbackTool: 'kiểm chứng toán học nội bộ' }),
      stripCliReferences(terminology, { ...skillStripOpts, fallbackTool: 'kiểm chứng toán học nội bộ' })
    ]
  );
  const skillWidgetCatalog = stripCliReferences(rawCatalog, skillStripOpts) + '\n';

  // Build pre-inlined self-contained offline template & Gzip browser merger
  const tplResult = buildOfflineTemplate({
    templatePath: DEFAULT_TEMPLATE,
    outPath: null,
    noLogo: false,
    allowMissing
  });
  const offlineTemplateHtml = tplResult.html;
  const mergeHtml = buildMergeHtml(offlineTemplateHtml);

  const gptsInstr = buildGptsInstructions();
  const gemsInstr = buildGemsInstructions();
  const geminiSkillMd = buildGeminiSkillMd();
  const chatgptSkillMd = buildChatgptSkillMd();
  const openaiAgentYaml = buildOpenAiAgentYaml();
  const pluginJsonStr = JSON.stringify(buildChatgptPluginManifest(), null, 2) + '\n';
  const codexPluginJsonStr = JSON.stringify(buildCodexPluginManifest(), null, 2) + '\n';
  const marketplaceJsonStr = JSON.stringify(buildMarketplaceManifest(), null, 2) + '\n';

  // Assert strict GPTs char limit (<= 7,800 chars)
  if (gptsInstr.trimEnd().length > GPTS_MAX_CHARS) {
    throw new Error(`GPTs instructions exceeded ${GPTS_MAX_CHARS} chars (${gptsInstr.length}).`);
  }

  const baseOut = path.resolve(outDir);
  const defaultExportsDir = path.join(PROJECT_ROOT, 'exports');

  // ===== A. Gemini Web Skill (exports/gemini-skill/) =====
  const geminiSkillRoot = path.join(baseOut, 'gemini-skill');
  const geminiSkillDir = path.join(geminiSkillRoot, 'interactive-slides');
  fs.rmSync(geminiSkillDir, { recursive: true, force: true });
  fs.mkdirSync(geminiSkillDir, { recursive: true });

  const geminiEntries = [
    { name: 'SKILL.md', data: Buffer.from(geminiSkillMd, 'utf8') },
    { name: 'references/authoring-contract.md', data: Buffer.from(skillAuthoringContract, 'utf8') },
    { name: 'references/slide-patterns.md', data: Buffer.from(skillSlidePatterns, 'utf8') },
    { name: 'references/pedagogy-general.md', data: Buffer.from(skillPedagogyGeneral, 'utf8') },
    { name: 'references/pedagogy-hvhq.md', data: Buffer.from(skillPedagogyTerms, 'utf8') },
    { name: 'references/widget-catalog.md', data: Buffer.from(skillWidgetCatalog, 'utf8') },
    { name: 'scripts/build_web.py', data: buildWebPy, executable: true },
    { name: 'assets/TEMPLATE-offline.html', data: Buffer.from(offlineTemplateHtml, 'utf8') }
  ];
  writeFilesFromEntries(geminiSkillDir, geminiEntries);

  const geminiZipPath = path.join(geminiSkillRoot, 'interactive-slides-gemini-skill.zip');
  const geminiZipBuf = createZipBuffer(geminiEntries);
  fs.writeFileSync(geminiZipPath, geminiZipBuf);
  fs.writeFileSync(path.join(geminiSkillRoot, 'merge.html'), mergeHtml, 'utf8');

  const geminiReadmeFiles = [
    {
      name: 'interactive-slides-gemini-skill.zip',
      role: 'Tệp ZIP chuẩn upload trực tiếp lên gemini.google.com → Skills (SKILL.md ở ZIP root)'
    },
    {
      name: 'interactive-slides/SKILL.md',
      role: 'Định nghĩa Skill chuẩn portable Agent Skills (dùng cho Upload Folder & Gemini CLI)'
    },
    {
      name: 'interactive-slides/scripts/build_web.py',
      role: 'Trình build Python 3 stdlib (tự cắt gọn KaTeX/widget, trích ảnh PPTX, tự kiểm chứng)'
    },
    {
      name: 'interactive-slides/assets/TEMPLATE-offline.html',
      role: 'Khung runtime Reveal.js + KaTeX + 23 widget offline nhúng sẵn kèm sentinel cắt gọn'
    },
    {
      name: 'merge.html',
      role: 'Công cụ ghép 1 tệp nén Gzip chạy offline trên trình duyệt khi không có Python sandbox'
    }
  ];
  fs.writeFileSync(
    path.join(geminiSkillRoot, 'README-GEMINI.md'),
    buildGeminiSkillReadme(geminiSkillRoot, geminiReadmeFiles),
    'utf8'
  );

  // ===== B. ChatGPT Web Plugin (exports/chatgpt-plugin/) =====
  const chatgptPluginRoot = path.join(baseOut, 'chatgpt-plugin');
  const chatgptPluginDir = path.join(chatgptPluginRoot, 'interactive-slides');
  fs.rmSync(chatgptPluginDir, { recursive: true, force: true });
  fs.mkdirSync(chatgptPluginDir, { recursive: true });

  const chatgptEntries = [
    { name: 'plugin.json', data: Buffer.from(pluginJsonStr, 'utf8') },
    { name: '.codex-plugin/plugin.json', data: Buffer.from(codexPluginJsonStr, 'utf8') },
    { name: 'assets/icon.png', data: logoPngBuf },
    { name: 'assets/logo.png', data: logoPngBuf },
    { name: 'skills/interactive-slides/SKILL.md', data: Buffer.from(chatgptSkillMd, 'utf8') },
    { name: 'skills/interactive-slides/agents/openai.yaml', data: Buffer.from(openaiAgentYaml, 'utf8') },
    {
      name: 'skills/interactive-slides/references/authoring-contract.md',
      data: Buffer.from(skillAuthoringContract, 'utf8')
    },
    {
      name: 'skills/interactive-slides/references/slide-patterns.md',
      data: Buffer.from(skillSlidePatterns, 'utf8')
    },
    {
      name: 'skills/interactive-slides/references/pedagogy-general.md',
      data: Buffer.from(skillPedagogyGeneral, 'utf8')
    },
    {
      name: 'skills/interactive-slides/references/pedagogy-hvhq.md',
      data: Buffer.from(skillPedagogyTerms, 'utf8')
    },
    {
      name: 'skills/interactive-slides/references/widget-catalog.md',
      data: Buffer.from(skillWidgetCatalog, 'utf8')
    },
    { name: 'skills/interactive-slides/scripts/build_web.py', data: buildWebPy, executable: true },
    {
      name: 'skills/interactive-slides/assets/TEMPLATE-offline.html',
      data: Buffer.from(offlineTemplateHtml, 'utf8')
    }
  ];
  writeFilesFromEntries(chatgptPluginDir, chatgptEntries);

  const chatgptZipPath = path.join(chatgptPluginRoot, 'interactive-slides-chatgpt-plugin.zip');
  const chatgptZipBuf = createZipBuffer(chatgptEntries);
  fs.writeFileSync(chatgptZipPath, chatgptZipBuf);
  fs.writeFileSync(path.join(chatgptPluginRoot, 'merge.html'), mergeHtml, 'utf8');

  const chatgptReadmeFiles = [
    {
      name: 'interactive-slides-chatgpt-plugin.zip',
      role: 'Gói ZIP chuẩn Agent Plugins v1.0.0 dùng với @plugin-creator / phân phối nội bộ'
    },
    {
      name: 'interactive-slides/plugin.json',
      role: 'Manifest chính thức Agent Plugins v1.0.0 + extensions.com.openai.interface'
    },
    {
      name: 'interactive-slides/.codex-plugin/plugin.json',
      role: 'Manifest tương thích Codex CLI & ChatGPT Desktop'
    },
    {
      name: 'interactive-slides/skills/interactive-slides/SKILL.md',
      role: 'Skill chính chuẩn portable Agent Skills (Code Interpreter build trực tiếp .html)'
    },
    {
      name: 'interactive-slides/skills/interactive-slides/agents/openai.yaml',
      role: 'Cấu hình giao diện & chính sách tự kích hoạt OpenAI Skill'
    },
    {
      name: 'interactive-slides/skills/interactive-slides/scripts/build_web.py',
      role: 'Trình build Python 3 stdlib chạy trực tiếp trong Code Interpreter'
    },
    {
      name: 'merge.html',
      role: 'Công cụ ghép offline dự phòng trên trình duyệt (không cần Code Interpreter)'
    }
  ];
  fs.writeFileSync(
    path.join(chatgptPluginRoot, 'CHATGPT-WEB-INSTALL.md'),
    buildChatgptInstallReadme(chatgptPluginRoot, chatgptReadmeFiles),
    'utf8'
  );

  // ===== Root .agents/plugins/marketplace.json =====
  const resolvedMarketplacePath =
    marketplacePath ||
    (baseOut === defaultExportsDir
      ? path.join(PROJECT_ROOT, '.agents', 'plugins', 'marketplace.json')
      : path.join(baseOut, '.agents', 'plugins', 'marketplace.json'));
  fs.mkdirSync(path.dirname(resolvedMarketplacePath), { recursive: true });
  fs.writeFileSync(resolvedMarketplacePath, marketplaceJsonStr, 'utf8');

  // ===== C. Legacy GPTs & Gems bundles =====
  const gptsDir = path.join(baseOut, 'gpts');
  const gemsDir = path.join(baseOut, 'gems');
  fs.mkdirSync(gptsDir, { recursive: true });
  fs.mkdirSync(gemsDir, { recursive: true });

  const sharedFiles = [
    ['01-authoring-and-patterns.md', combinedAuthoringPatterns],
    ['02-pedagogy-and-terminology.md', combinedPedagogyTerms],
    ['03-widget-catalog.md', legacyCatalog],
    ['TEMPLATE-offline.html', offlineTemplateHtml],
    ['merge.html', mergeHtml]
  ];

  // Write GPTs bundle (legacy)
  fs.writeFileSync(path.join(gptsDir, '00-INSTRUCTIONS.txt'), gptsInstr, 'utf8');
  for (const [name, content] of sharedFiles) {
    fs.writeFileSync(path.join(gptsDir, name), content, 'utf8');
  }
  const gptsManifest = [
    { name: '00-INSTRUCTIONS.txt', role: 'System Instructions dán vào Custom GPT (≤ 7,800 ký tự)' },
    { name: '01-authoring-and-patterns.md', role: 'Knowledge #1: Hợp đồng soạn thảo & mẫu slide' },
    { name: '02-pedagogy-and-terminology.md', role: 'Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ' },
    { name: '03-widget-catalog.md', role: 'Knowledge #3: Danh mục JSON 23 widget' },
    { name: 'TEMPLATE-offline.html', role: 'Knowledge #4: Template offline đầy đủ cho Code Interpreter' },
    { name: 'merge.html', role: 'Công cụ ghép 1 tệp nén Gzip chạy trên trình duyệt (hỗ trợ đính kèm .pptx/ảnh)' }
  ];
  fs.writeFileSync(
    path.join(gptsDir, 'README-DEPLOY.md'),
    buildGptsReadme(gptsDir, gptsInstr.trimEnd().length, gptsManifest),
    'utf8'
  );

  // Write Gems bundle (legacy)
  fs.writeFileSync(path.join(gemsDir, '00-INSTRUCTIONS.txt'), gemsInstr, 'utf8');
  for (const [name, content] of sharedFiles) {
    fs.writeFileSync(path.join(gemsDir, name), content, 'utf8');
  }
  const gemsManifest = [
    { name: '00-INSTRUCTIONS.txt', role: 'Instructions dán vào Google Gemini Gem' },
    { name: '01-authoring-and-patterns.md', role: 'Knowledge #1: Hợp đồng soạn thảo & mẫu slide' },
    { name: '02-pedagogy-and-terminology.md', role: 'Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ' },
    { name: '03-widget-catalog.md', role: 'Knowledge #3: Danh mục JSON 23 widget' },
    { name: 'TEMPLATE-offline.html', role: 'Bản template offline dự phòng' },
    { name: 'merge.html', role: 'Công cụ ghép 1 tệp nén Gzip chạy offline trên trình duyệt (hỗ trợ đính kèm .pptx/ảnh)' }
  ];
  fs.writeFileSync(
    path.join(gemsDir, 'README-DEPLOY.md'),
    buildGemsReadme(gemsDir, gemsInstr.trimEnd().length, gemsManifest),
    'utf8'
  );

  return {
    geminiSkillRoot,
    geminiSkillDir,
    geminiZipPath,
    geminiZipSizeKB: +(geminiZipBuf.length / 1024).toFixed(1),
    geminiSkillMdBytes: Buffer.byteLength(geminiSkillMd, 'utf8'),
    geminiSkillMdLines: geminiSkillMd.split(/\r?\n/).length,
    chatgptPluginRoot,
    chatgptPluginDir,
    chatgptZipPath,
    chatgptZipSizeKB: +(chatgptZipBuf.length / 1024).toFixed(1),
    chatgptSkillMdBytes: Buffer.byteLength(chatgptSkillMd, 'utf8'),
    chatgptSkillMdLines: chatgptSkillMd.split(/\r?\n/).length,
    marketplacePath: resolvedMarketplacePath,
    gptsDir,
    gemsDir,
    gptsInstructionChars: gptsInstr.trimEnd().length,
    gemsInstructionChars: gemsInstr.trimEnd().length,
    templateSizeKB: +(Buffer.byteLength(offlineTemplateHtml, 'utf8') / 1024).toFixed(1),
    mergeHtmlSizeKB: +(Buffer.byteLength(mergeHtml, 'utf8') / 1024).toFixed(1)
  };
}

function runCli() {
  const args = process.argv.slice(2);
  const allowMissing = args.includes('--allow-missing');
  const outIdx = args.indexOf('--out-dir');
  const outDir = outIdx !== -1 && args[outIdx + 1] ? args[outIdx + 1] : path.join(PROJECT_ROOT, 'exports');

  try {
    const res = exportBundles({ allowMissing, outDir });
    console.log(
      `Exported Interactive Slides v${PACKAGE_VERSION} bundles successfully!\n` +
      `  Gemini Web Skill:   ${res.geminiSkillRoot}\n` +
      `    - ZIP: ${path.basename(res.geminiZipPath)} (${res.geminiZipSizeKB} KB) | SKILL.md: ${res.geminiSkillMdLines} lines, ${res.geminiSkillMdBytes} B\n` +
      `  ChatGPT Web Plugin: ${res.chatgptPluginRoot}\n` +
      `    - ZIP: ${path.basename(res.chatgptZipPath)} (${res.chatgptZipSizeKB} KB) | SKILL.md: ${res.chatgptSkillMdLines} lines, ${res.chatgptSkillMdBytes} B\n` +
      `  Marketplace:        ${res.marketplacePath}\n` +
      `  Legacy GPTs:        ${res.gptsDir} (00-INSTRUCTIONS.txt = ${res.gptsInstructionChars}/${GPTS_MAX_CHARS} chars)\n` +
      `  Legacy Gems:        ${res.gemsDir} (00-INSTRUCTIONS.txt = ${res.gemsInstructionChars} chars)\n` +
      `  TEMPLATE-offline.html: ${res.templateSizeKB} KB | merge.html: ${res.mergeHtmlSizeKB} KB`
    );
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}

