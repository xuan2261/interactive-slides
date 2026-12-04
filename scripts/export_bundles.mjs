#!/usr/bin/env node
/**
 * export_bundles.mjs — Single-source-of-truth exporter for OpenAI Custom GPTs
 * and Google Gemini Gems bundles (interactive-slides v5).
 *
 * Generates:
 *   - exports/gpts/{00-INSTRUCTIONS.txt, 01-authoring-and-patterns.md,
 *                   02-pedagogy-and-terminology.md, 03-widget-catalog.md,
 *                   TEMPLATE-offline.html, merge.html, README-DEPLOY.md}
 *   - exports/gems/{00-INSTRUCTIONS.txt, 01-authoring-and-patterns.md,
 *                   02-pedagogy-and-terminology.md, 03-widget-catalog.md,
 *                   TEMPLATE-offline.html, merge.html, README-DEPLOY.md}
 *
 * CLI:
 *   node scripts/export_bundles.mjs [--allow-missing]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  PROJECT_ROOT,
  DEFAULT_TEMPLATE,
  DEFAULT_CATALOG_OUT,
  buildOfflineTemplate,
  generateCatalog
} from './build.mjs';

const GPTS_MAX_CHARS = 7800;

function readRef(relPath) {
  const full = path.join(PROJECT_ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Required single-source reference file not found: ${full}`);
  }
  return fs.readFileSync(full, 'utf8').trim();
}

function combineMarkdown(title, parts) {
  const header = [
    `# ${title}`,
    '',
    '> Tự động đóng gói từ nguồn chuẩn Interactive Slides v5 (`scripts/export_bundles.mjs`). Không chỉnh sửa tay.',
    ''
  ].join('\n');

  return header + parts.map((p) => `---\n\n${p}`).join('\n\n') + '\n';
}

/** Build OpenAI Custom GPTs 00-INSTRUCTIONS.txt (STRICTLY <= 7,800 characters) */
export function buildGptsInstructions() {
  const text = `BẠN LÀ CHUYÊN GIA SOẠN BÀI GIẢNG TƯƠNG TÁC HTML5 OFFLINE (Interactive Slides v5 — Reveal.js 5.2) CHO GIẢNG VIÊN HỌC VIỆN HẢI QUÂN (ĐIỆN TỬ SỐ & CÁC HỌC PHẦN KỸ THUẬT).

## 1. KIẾN TRÚC & NGUỒN TRI THỨC
Toàn bộ runtime đã nhúng sẵn trong \`TEMPLATE-offline.html\` (Reveal.js 5.2, Chalkboard [B/C], CustomControls, Menu [M], Notes [S], KaTeX offline, Toolbar A+/A- 20–56px, Logo HVHQ, QuizEngine, RandomPicker và 17 widget Điện tử số).
Tra cứu Knowledge khi cần:
- \`01-authoring-and-patterns.md\`: hợp đồng soạn thảo & 12 mẫu slide chuẩn.
- \`02-pedagogy-and-terminology.md\`: cấu trúc sư phạm HVHQ & chuẩn thuật ngữ Việt.
- \`03-widget-catalog.md\`: schema JSON của đủ 19 widget tương tác.

## 2. QUY TRÌNH 2 BƯỚC VỚI GIẢNG VIÊN
1. Khi giảng viên gửi PPTX/PDF/giáo án hoặc chủ đề: phân tích đủ mục lục, bảng biểu, công thức, ảnh và trình bày **Dàn ý bài giảng** (danh sách slide + phân bổ widget/quiz) để giảng viên duyệt nhanh (trừ khi giảng viên yêu cầu xuất ngay).
2. Sau khi duyệt, chọn 1 trong 2 cách xuất:
   - **Cách A (Mặc định — nhanh, không cần Node):** Xuất văn bản thuần gồm 3 marker (\`@@TITLE@@\`, \`@@THEME_OVERRIDE@@\` tùy chọn, \`@@SLIDES@@\`). Giảng viên dán vào \`merge.html\` (mở trực tiếp trên trình duyệt offline) và bấm **"Ghép & Tải HTML"**.
   - **Cách B (Code Interpreter — xuất thẳng file .html):** Nếu bật Code Interpreter và có \`TEMPLATE-offline.html\`, chạy đoạn Python thay thế 1 lượt (single-pass) rồi xuất link tải \`.html\`:

\`\`\`python
import html, re
with open('/mnt/data/TEMPLATE-offline.html', 'r', encoding='utf-8') as f:
    tpl = f.read()
vals = {
    'TITLE': html.escape(title),
    'THEME_OVERRIDE': theme_override,
    'SLIDES': slides_html,
}
out = re.sub(r'\\{\\{(TITLE|THEME_OVERRIDE|SLIDES)\\}\\}', lambda m: vals[m.group(1)], tpl)
with open('/mnt/data/bai-giang.html', 'w', encoding='utf-8') as f:
    f.write(out)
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
Mọi widget tương tác (19 widget) dùng **DUY NHẤT** cú pháp:
\`<div data-widget="<id>" data-config='{...}'></div>\`
- Thuộc tính \`data-config\` bọc bằng dấu nháy đơn \`'...'\`, bên trong là JSON hợp lệ dùng nháy kép \`"..."\`.
- **19 ID hợp lệ:**
  - Core (2): \`quiz\`, \`random-picker\`.
  - Điện tử số (17): \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

### Hợp đồng \`quiz\` chuẩn (KHÔNG dùng \`.quiz-container\` hay \`data-correct="true"\` ở dạng MCQ!)
- **Trắc nghiệm (\`mcq\`):** \`correct\` là số nguyên 0-based (\`0..options.length-1\`), 2–6 đáp án, bắt buộc có \`explanation\`:
\`<div data-widget="quiz" data-config='{"type":"mcq","question":"Cổng NAND cho Y=0 khi nào?","options":["A=0,B=0","A=0,B=1","A=1,B=0","A=1,B=1"],"correct":3,"explanation":"NAND chỉ bằng 0 khi mọi đầu vào bằng 1."}'></div>\`
- **Đúng/Sai (\`tf\`):** \`"type":"tf"\`, \`"correct":true\` (hoặc \`false\`), bắt buộc có \`explanation\`.
- **Điền khuyết (\`fill\`):** \`"type":"fill"\`, \`"answers":["11101"]\` (hoặc \`"correct":"11101"\`), \`"placeholder":"..."\`, bắt buộc có \`explanation\`.
- **Quay số KTBC:** \`<div data-widget="random-picker" data-config='{"max":23}'></div>\`.

## 5. QUY TẮC BẮT BUỘC (KHÔNG VI PHẠM)
1. **Offline 100%:** TUYỆT ĐỐI KHÔNG xuất \`http://\`, \`https://\`, CDN, Google Fonts hay \`<iframe>\` trong \`<script>\`, \`<link>\`, \`<img>\`. KHÔNG xuất \`<script src>\`, \`<link href>\`, \`Reveal.initialize()\` hay \`class QuizEngine\` — tất cả đã có sẵn trong template.
2. **Không hardcode mã màu hex trong inline \`style="..."\`** của \`<section>\` (trừ trong \`<svg>\`). Dùng biến CSS: \`var(--accent)\`, \`var(--accent2)\`, \`var(--bg-card)\`, \`var(--text-primary)\`, \`var(--text-secondary)\`, \`var(--signal-0)\`, \`var(--signal-1)\`, \`var(--border-color)\`, \`var(--radius)\`.
3. **Sư phạm giảng đường HVHQ:**
   - Có slide Bìa (\`<h1>\`), slide Kiểm tra bài cũ (\`random-picker\` mặc định sĩ số 23), tối thiểu **3 quiz** rải đều theo nhịp bài, và slide **Tổng kết / Ghi nhớ** ở cuối.
   - **Tối đa 1 bài tập tương tác** (\`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`) trên mỗi \`<section>\`.
   - Mọi \`<section>\` có \`<aside class="notes">...</aside>\` cho Speaker View (phím \`S\`).
   - Mọi \`<img>\` phải có \`alt\` mô tả rõ ràng; không lặp logo HVHQ trong \`<section>\` vì template đã cố định góc trên trái.
4. **Công thức & Chính xác toán học:**
   - Dùng KaTeX \`\\(...\\)\` / \`$$...$$\` (trong JSON \`data-config\` nhân đôi backslash: \`\\\\(\`) hoặc \`<span class="over">A</span>\` cho dấu đảo Boolean.
   - Luôn tự kiểm chứng từng hàng bảng chân lý, chuyển đổi cơ số, rút gọn K-map (SOP/POS) và chỉ số \`correct\` trước khi xuất.
   - Khi viết \`<table class="truth-table">\`, thêm \`data-verify-expr="..."\` để công cụ kiểm chứng tự động.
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
  return `BẠN LÀ CHUYÊN GIA SOẠN BÀI GIẢNG TƯƠNG TÁC HTML5 OFFLINE (Interactive Slides v5 — Reveal.js 5.2) DÀNH CHO GIẢNG VIÊN HỌC VIỆN HẢI QUÂN (ĐIỆN TỬ SỐ & CÁC HỌC PHẦN KỸ THUẬT).

## 1. CÁCH LÀM VIỆC KHÔNG CẦN CÀI NODE.JS
Giảng viên chỉ cần mở tệp \`merge.html\` trực tiếp trên trình duyệt (Chrome/Edge/Firefox, chạy hoàn toàn offline từ máy tính), dán phần kết quả 3 marker bạn xuất ra và bấm **"Ghép & Tải HTML"** để nhận 1 tệp bài giảng \`.html\` hoàn chỉnh.
Toàn bộ thư viện đã được nhúng sẵn trong \`merge.html\` và \`TEMPLATE-offline.html\` (Reveal.js 5.2, Chalkboard [B/C], CustomControls, Menu [M], Notes [S], KaTeX offline, Toolbar A+/A- 20–56px, Logo HVHQ, QuizEngine, RandomPicker và 17 widget Điện tử số).

Tài liệu đính kèm trong Gem Knowledge:
- \`01-authoring-and-patterns.md\`: hợp đồng soạn thảo & 12 mẫu slide chuẩn.
- \`02-pedagogy-and-terminology.md\`: chuẩn sư phạm HVHQ & thuật ngữ Tiếng Việt.
- \`03-widget-catalog.md\`: hướng dẫn cấu hình JSON cho 19 widget.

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

## 3. CÚ PHÁP WIDGET DUY NHẤT (19 WIDGET)
Mọi widget dùng duy nhất cú pháp:
\`<div data-widget="<id>" data-config='{...}'></div>\`
- **Core (2):** \`quiz\`, \`random-picker\`.
- **Điện tử số (17):** \`gate-simulator\`, \`truth-table\`, \`timing-diagram\`, \`circuit-builder\`, \`combined-circuit\`, \`kmap\`, \`number-converter\`, \`code-converter\`, \`boolean-demo\`, \`boolean-steps\`, \`ic-pinout\`, \`gate-conversion\`, \`conversion-exercise\`, \`tt-exercise\`, \`td-exercise\`, \`ff-simulator\`, \`counter-simulator\`.

Ví dụ Quiz chuẩn (3 dạng \`mcq\` / \`tf\` / \`fill\`):
- MCQ: \`<div data-widget="quiz" data-config='{"type":"mcq","question":"...","options":["A","B","C","D"],"correct":1,"explanation":"..."}'></div>\` (\`correct\` là chỉ số nguyên 0-based).
- Đúng/Sai: \`<div data-widget="quiz" data-config='{"type":"tf","question":"...","correct":true,"explanation":"..."}'></div>\`.
- Điền khuyết: \`<div data-widget="quiz" data-config='{"type":"fill","question":"...","answers":["11101"],"placeholder":"Nhập đáp án...","explanation":"..."}'></div>\`.
- Quay số KTBC: \`<div data-widget="random-picker" data-config='{"max":23}'></div>\`.

## 4. QUY TẮC BẮT BUỘC
1. **Offline 100%:** Không dùng URL \`http://\` / \`https://\` trong \`<script>\`, \`<link>\`, \`<img>\`.
2. **Không hardcode mã màu hex (\`#...\`) trong \`style="..."\`** của \`<section>\` (trừ \`<svg>\`); chỉ dùng biến CSS (\`var(--accent)\`, \`var(--bg-card)\`, \`var(--signal-0)\`, \`var(--signal-1)\`...).
3. **Sư phạm HVHQ:** Đủ slide Bìa (\`<h1>\`), Kiểm tra bài cũ (\`random-picker\`), ≥ 3 quiz rải đều, Tổng kết ở cuối; tối đa **1 bài tập tương tác** (\`conversion-exercise\`/\`tt-exercise\`/\`td-exercise\`) trên mỗi \`<section>\`; mỗi slide có \`<aside class="notes">\`; mọi \`<img>\` có \`alt\`.
4. **Công thức & Chính xác tuyệt đối:** Dùng KaTeX \`\\(...\\)\` / \`$$...$$\` (nhân đôi \`\\\\\` trong JSON) hoặc \`<span class="over">A</span>\`. Tự kiểm tra kỹ toàn bộ phép đổi cơ số, bảng chân lý, K-map và đáp án quiz trước khi xuất.
5. Kết thúc câu trả lời bằng 1 dòng nhắc ngắn: *"Sao chép nội dung trên, mở tệp \`merge.html\` trên máy tính, dán vào ô nhập và bấm **Ghép & Tải HTML** để nhận bài giảng offline."*
`;
}

/**
 * Build standalone 1-file offline browser merger (merge.html) with the entire
 * TEMPLATE-offline.html embedded as Base64 so it works 100% from file:// without CORS or Node.js.
 */
export function buildMergeHtml(offlineTemplateHtml) {
  const tplBase64 = Buffer.from(offlineTemplateHtml, 'utf8').toString('base64');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ghép Slide Offline — Interactive Slides v5</title>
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
    input[type="text"] {
      flex: 1;
      min-width: 220px;
      padding: 9px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 0.95rem;
    }
    textarea {
      width: 100%;
      min-height: 320px;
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
    .btn {
      padding: 10px 18px;
      border-radius: 8px;
      border: none;
      font-weight: 700;
      font-size: 0.95rem;
      cursor: pointer;
      transition: transform 0.1s, opacity 0.2s;
    }
    .btn:active { transform: scale(0.98); }
    .btn-primary { background: var(--accent); color: #0b1324; }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-secondary {
      background: transparent;
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-secondary:hover { border-color: var(--accent); color: var(--accent); }
    .status {
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.9rem;
      margin-top: 10px;
      border: 1px solid var(--border);
      background: rgba(15, 23, 42, 0.7);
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
        <p class="hint">Interactive Slides v5 — Chạy trực tiếp trên trình duyệt, không cần cài Node.js hay Internet</p>
      </div>
      <span class="badge">Offline 100% • Template v5 nhúng sẵn</span>
    </header>

    <div class="card">
      <div class="drop-zone" id="dropZone">
        Kéo thả tệp <code>.txt</code> / <code>.md</code> từ GPTs/Gems vào đây, hoặc <strong>bấm để chọn tệp</strong>
        <input type="file" id="fileInput" accept=".txt,.md,.html" style="display:none">
      </div>

      <div class="row">
        <label for="fileName">Tên tệp HTML xuất ra:</label>
        <input type="text" id="fileName" placeholder="Tự đặt theo @@TITLE@@ (ví dụ: bai-2-1-dai-so-logic.html)">
      </div>

      <label for="contentInput">Dán nội dung 3 marker (<code>@@TITLE@@</code>, <code>@@THEME_OVERRIDE@@</code>, <code>@@SLIDES@@</code>):</label>
      <textarea id="contentInput" placeholder="@@TITLE@@&#10;Bài 2.1 — Đại số Logic&#10;&#10;@@SLIDES@@&#10;&lt;section class=&quot;slide-center&quot;&gt;&#10;  &lt;h1&gt;Bài 2.1 — Đại số Logic&lt;/h1&gt;&#10;&lt;/section&gt;"></textarea>

      <div class="row" style="margin-top: 14px; margin-bottom: 0;">
        <button type="button" class="btn btn-primary" id="btnMergeDownload">⬇ Ghép &amp; Tải HTML</button>
        <button type="button" class="btn btn-secondary" id="btnPreview">👁 Xem thử ngay</button>
        <button type="button" class="btn btn-secondary" id="btnSample">Nạp ví dụ mẫu</button>
        <button type="button" class="btn btn-secondary" id="btnClear">Xóa</button>
      </div>

      <div id="statusBox" class="status">Sẵn sàng. Dán nội dung từ GPTs/Gems rồi bấm <strong>Ghép &amp; Tải HTML</strong>.</div>
    </div>
  </div>

  <!-- Pre-inlined TEMPLATE-offline.html (Base64 UTF-8, immune to </script> & file:// CORS) -->
  <script type="text/plain" id="tpl-b64">${tplBase64}</script>

  <script>
    (function () {
      'use strict';

      var cachedTemplate = null;

      function getTemplate() {
        if (cachedTemplate !== null) return cachedTemplate;
        var b64 = document.getElementById('tpl-b64').textContent.trim();
        var bin = atob(b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        cachedTemplate = new TextDecoder('utf-8').decode(bytes);
        return cachedTemplate;
      }

      function escapeHtml(s) {
        return String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function unwrapCodeFence(raw) {
        var text = String(raw || '').replace(/^\\uFEFF/, '');
        var t = text.trim();
        if (t.startsWith('\`\`\`') && t.endsWith('\`\`\`')) {
          var firstNl = t.indexOf('\\n');
          var lastFence = t.lastIndexOf('\`\`\`');
          if (firstNl !== -1 && lastFence > firstNl) {
            var inner = t.slice(firstNl + 1, lastFence);
            if (/@@(?:TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner)) return inner;
          }
        }
        return text;
      }

      function parseMarkers(raw) {
        var text = unwrapCodeFence(raw);
        var re = /@@(TITLE|THEME_OVERRIDE|SLIDES)@@/g;
        var matches = [];
        var m;
        while ((m = re.exec(text)) !== null) {
          matches.push({ name: m[1], start: m.index, end: m.index + m[0].length });
        }
        var sections = { TITLE: '', THEME_OVERRIDE: '', SLIDES: '' };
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
        if (!sections.TITLE) {
          var h1 = sections.SLIDES.match(/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i);
          sections.TITLE = h1 ? h1[1].replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim() : 'Bài giảng tương tác';
        }
        return {
          title: sections.TITLE,
          themeOverride: sections.THEME_OVERRIDE,
          slides: sections.SLIDES
        };
      }

      function mergeDeck(rawContent) {
        var parsed = parseMarkers(rawContent);
        var tpl = getTemplate();
        var values = {
          TITLE: escapeHtml(parsed.title),
          THEME_OVERRIDE: parsed.themeOverride,
          SLIDES: parsed.slides
        };
        // Single-pass callback replacement: prevents cascading substitution & KaTeX $$ corruption
        var html = tpl.replace(/\\{\\{(TITLE|THEME_OVERRIDE|SLIDES)\\}\\}/g, function (full, key) {
          return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : full;
        });
        return { html: html, parsed: parsed };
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

      var contentEl = document.getElementById('contentInput');
      var fileNameEl = document.getElementById('fileName');
      var statusEl = document.getElementById('statusBox');
      var dropZone = document.getElementById('dropZone');
      var fileInput = document.getElementById('fileInput');

      function setStatus(kind, msg) {
        statusEl.className = 'status ' + (kind || '');
        statusEl.textContent = msg;
      }

      function inspectLive() {
        var raw = contentEl.value;
        if (!raw.trim()) {
          setStatus('', 'Sẵn sàng. Dán nội dung từ GPTs/Gems rồi bấm Ghép & Tải HTML.');
          return;
        }
        try {
          var p = parseMarkers(raw);
          var slidesCount = (p.slides.match(/<section\\b/gi) || []).length;
          var quizCount = (p.slides.match(/data-widget=["']quiz["']/gi) || []).length;
          var hasCdn = /<(?:script|link|img)\\b[^>]*\\b(?:src|href)=["']https?:\\/\\//i.test(p.slides);
          if (hasCdn) {
            setStatus('warn', 'Đã nhận: "' + p.title + '" (' + slidesCount + ' thẻ section, ' + quizCount + ' quiz). CẢNH BÁO: phát hiện URL http/https bên ngoài!');
          } else {
            setStatus('ok', 'Hợp lệ! Tiêu đề: "' + p.title + '" | ' + slidesCount + ' section | ' + quizCount + ' quiz.');
          }
        } catch (err) {
          setStatus('err', err.message);
        }
      }

      contentEl.addEventListener('input', inspectLive);

      function loadFile(file) {
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          contentEl.value = String(reader.result || '');
          if (!fileNameEl.value.trim()) {
            fileNameEl.value = file.name.replace(/\\.[^.]+$/, '') + '.html';
          }
          inspectLive();
        };
        reader.readAsText(file, 'utf-8');
      }

      dropZone.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () { loadFile(fileInput.files[0]); });
      dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
      dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('dragover'); });
      dropZone.addEventListener('drop', function (e) {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          loadFile(e.dataTransfer.files[0]);
        }
      });

      document.getElementById('btnMergeDownload').addEventListener('click', function () {
        try {
          var res = mergeDeck(contentEl.value);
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
          setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
          var kb = (blob.size / 1024).toFixed(1);
          setStatus('ok', 'Đã tạo và tải xuống "' + name + '" (' + kb + ' KB) — Mở trực tiếp trên mọi máy chiếu offline!');
        } catch (err) {
          setStatus('err', 'Lỗi ghép slide: ' + err.message);
        }
      });

      document.getElementById('btnPreview').addEventListener('click', function () {
        try {
          var res = mergeDeck(contentEl.value);
          var blob = new Blob([res.html], { type: 'text/html;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          window.open(url, '_blank');
          setStatus('ok', 'Đã mở bản xem thử trong tab mới.');
        } catch (err) {
          setStatus('err', 'Lỗi xem thử: ' + err.message);
        }
      });

      document.getElementById('btnSample').addEventListener('click', function () {
        contentEl.value = ${JSON.stringify([
          '@@TITLE@@',
          'Demo — Cổng Logic Cơ Bản',
          '',
          '@@SLIDES@@',
          '<section class="slide-center">',
          '  <h1>CỔNG LOGIC CƠ BẢN</h1>',
          '  <p class="subtitle">Học phần Điện tử số • Interactive Slides v5</p>',
          '  <aside class="notes">Giới thiệu mục tiêu bài học.</aside>',
          '</section>',
          '<section>',
          '  <h2>Kiểm tra bài cũ</h2>',
          '  <div data-widget="random-picker" data-config=\'{"max":23}\'></div>',
          '  <aside class="notes">Quay số chọn 1 học viên lên bảng.</aside>',
          '</section>',
          '<section>',
          '  <h2>Câu hỏi củng cố</h2>',
          '  <div data-widget="quiz" data-config=\'{"type":"mcq","question":"Cổng NAND cho ngõ ra Y = 0 khi nào?","options":["A=0, B=0","A=0, B=1","A=1, B=0","A=1, B=1"],"correct":3,"explanation":"NAND là đảo của AND nên chỉ bằng 0 khi mọi đầu vào bằng 1."}\'></div>',
          '  <aside class="notes">Cho lớp thảo luận 20 giây trước khi chọn đáp án.</aside>',
          '</section>',
          '<section>',
          '  <h2>Tổng kết</h2>',
          '  <ul>',
          '    <li class="fragment fade-up">Nắm vững bảng chân lý các cổng AND, OR, NOT, NAND, NOR, XOR.</li>',
          '    <li class="fragment fade-up">Nhấn <kbd>B</kbd> bật bảng đen, <kbd>M</kbd> mở mục lục, <kbd>S</kbd> mở ghi chú giảng viên.</li>',
          '  </ul>',
          '  <aside class="notes">Chốt kiến thức và giao bài tập về nhà.</aside>',
          '</section>'
        ].join('\n')).replace(/<\/script/gi, '<\\/script')};
        inspectLive();
      });

      document.getElementById('btnClear').addEventListener('click', function () {
        contentEl.value = '';
        fileNameEl.value = '';
        inspectLive();
      });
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

function buildGptsReadme(dirPath, instrChars, files) {
  return `# Hướng dẫn triển khai OpenAI Custom GPT (Interactive Slides v5)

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
4. Trong mục **Capabilities**, bật **Code Interpreter & Data Analysis** (để GPT xuất thẳng file \`.html\` hoàn chỉnh).
5. Lưu lại. Ngoài ra, gửi kèm \`merge.html\` cho giảng viên nếu muốn ghép bài giảng thủ công trên trình duyệt offline mà không cần Code Interpreter hay Node.js.
`;
}

function buildGemsReadme(dirPath, instrChars, files) {
  return `# Hướng dẫn triển khai Google Gemini Gem (Interactive Slides v5)

- **Độ dài \`00-INSTRUCTIONS.txt\`:** **${instrChars} ký tự**.
- **Không cần Node.js cho giảng viên:** Chỉ cần mở \`merge.html\` bằng trình duyệt bất kỳ (chạy offline 100%, không lỗi CORS \`file://\`).

## Danh sách tệp đóng gói

${formatFileTable(dirPath, files)}

## Các bước tạo Gemini Gem (3 phút)

1. Mở **Gemini → Gem manager → New Gem**.
2. Đặt tên Gem (ví dụ: *Trợ lý Soạn Slide Điện tử số v5*).
3. Dán toàn bộ nội dung \`00-INSTRUCTIONS.txt\` vào ô **Instructions**.
4. Tải 3 tệp tri thức vào **Knowledge**:
   - \`01-authoring-and-patterns.md\`
   - \`02-pedagogy-and-terminology.md\`
   - \`03-widget-catalog.md\`
5. Lưu Gem. Khi soạn bài giảng:
   - Giảng viên yêu cầu Gem tạo bài giảng → sao chép kết quả 3 marker (\`@@TITLE@@\`, \`@@SLIDES@@\`).
   - Mở tệp \`merge.html\` trên máy tính → dán nội dung → bấm **Ghép & Tải HTML** → mở bài giảng offline ngay trên máy chiếu!
`;
}

/** Generate both exports/gpts/ and exports/gems/ bundles from single source of truth */
export function exportBundles(options = {}) {
  const { allowMissing = false } = options;

  const authoring = readRef('references/authoring-contract.md');
  const patterns = readRef('references/slide-patterns.md');
  const pedagogy = readRef('references/pedagogy-hvhq.md');
  const terminology = readRef('references/terminology-vi.md');

  let widgetCatalog;
  if (fs.existsSync(DEFAULT_CATALOG_OUT)) {
    widgetCatalog = fs.readFileSync(DEFAULT_CATALOG_OUT, 'utf8');
  } else {
    widgetCatalog = generateCatalog(null).markdown;
  }

  const combinedAuthoringPatterns = combineMarkdown('Authoring Contract & Slide Patterns (v5)', [
    authoring,
    patterns
  ]);
  const combinedPedagogyTerms = combineMarkdown('Sư phạm HVHQ & Chuẩn thuật ngữ Điện tử số (v5)', [
    pedagogy,
    terminology
  ]);

  // Build pre-inlined self-contained offline template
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

  // Assert strict GPTs char limit (<= 7,800 chars)
  if (gptsInstr.trimEnd().length > GPTS_MAX_CHARS) {
    throw new Error(`GPTs instructions exceeded ${GPTS_MAX_CHARS} chars (${gptsInstr.length}).`);
  }

  const gptsDir = path.join(PROJECT_ROOT, 'exports', 'gpts');
  const gemsDir = path.join(PROJECT_ROOT, 'exports', 'gems');
  fs.mkdirSync(gptsDir, { recursive: true });
  fs.mkdirSync(gemsDir, { recursive: true });

  const sharedFiles = [
    ['01-authoring-and-patterns.md', combinedAuthoringPatterns],
    ['02-pedagogy-and-terminology.md', combinedPedagogyTerms],
    ['03-widget-catalog.md', widgetCatalog],
    ['TEMPLATE-offline.html', offlineTemplateHtml],
    ['merge.html', mergeHtml]
  ];

  // Write GPTs bundle
  fs.writeFileSync(path.join(gptsDir, '00-INSTRUCTIONS.txt'), gptsInstr, 'utf8');
  for (const [name, content] of sharedFiles) {
    fs.writeFileSync(path.join(gptsDir, name), content, 'utf8');
  }
  const gptsManifest = [
    { name: '00-INSTRUCTIONS.txt', role: 'System Instructions dán vào Custom GPT (≤ 7,800 ký tự)' },
    { name: '01-authoring-and-patterns.md', role: 'Knowledge #1: Hợp đồng soạn thảo & 12 mẫu slide' },
    { name: '02-pedagogy-and-terminology.md', role: 'Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ' },
    { name: '03-widget-catalog.md', role: 'Knowledge #3: Danh mục JSON 19 widget' },
    { name: 'TEMPLATE-offline.html', role: 'Knowledge #4: Template offline đầy đủ cho Code Interpreter' },
    { name: 'merge.html', role: 'Công cụ ghép 1 tệp chạy trên trình duyệt (không cần Node)' }
  ];
  fs.writeFileSync(
    path.join(gptsDir, 'README-DEPLOY.md'),
    buildGptsReadme(gptsDir, gptsInstr.trimEnd().length, gptsManifest),
    'utf8'
  );

  // Write Gems bundle
  fs.writeFileSync(path.join(gemsDir, '00-INSTRUCTIONS.txt'), gemsInstr, 'utf8');
  for (const [name, content] of sharedFiles) {
    fs.writeFileSync(path.join(gemsDir, name), content, 'utf8');
  }
  const gemsManifest = [
    { name: '00-INSTRUCTIONS.txt', role: 'Instructions dán vào Google Gemini Gem' },
    { name: '01-authoring-and-patterns.md', role: 'Knowledge #1: Hợp đồng soạn thảo & 12 mẫu slide' },
    { name: '02-pedagogy-and-terminology.md', role: 'Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ' },
    { name: '03-widget-catalog.md', role: 'Knowledge #3: Danh mục JSON 19 widget' },
    { name: 'TEMPLATE-offline.html', role: 'Bản template offline dự phòng' },
    { name: 'merge.html', role: 'Công cụ ghép 1 tệp chạy offline trên trình duyệt (không cần Node)' }
  ];
  fs.writeFileSync(
    path.join(gemsDir, 'README-DEPLOY.md'),
    buildGemsReadme(gemsDir, gemsInstr.trimEnd().length, gemsManifest),
    'utf8'
  );

  return {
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
  try {
    const res = exportBundles({ allowMissing });
    console.log(
      `Exported GPTs & Gems bundles successfully!\n` +
      `  GPTs: ${res.gptsDir} (00-INSTRUCTIONS.txt = ${res.gptsInstructionChars}/${GPTS_MAX_CHARS} chars)\n` +
      `  Gems: ${res.gemsDir} (00-INSTRUCTIONS.txt = ${res.gemsInstructionChars} chars)\n` +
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
