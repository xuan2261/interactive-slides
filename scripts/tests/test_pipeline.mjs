import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parseMarkers,
  applyTemplate,
  escapeInlineScript,
  inlineHtmlAssets,
  buildFromContent,
  buildOfflineTemplate
} from '../build.mjs';
import { validateDeck } from '../validate.mjs';
import { checkDeckLogic } from '../check_logic.mjs';
import { buildGptsInstructions, buildMergeHtml } from '../export_bundles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const BUILD_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'build.mjs');
const VALIDATE_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'validate.mjs');
const CHECK_LOGIC_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'check_logic.mjs');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'interactive-slides-test-'));
}

function makeMiniTemplate(dir) {
  fs.writeFileSync(path.join(dir, 'style.css'), 'body { color: var(--text-primary); }', 'utf8');
  fs.writeFileSync(path.join(dir, 'app.js'), 'window.__DEMO__ = "</script> safe";', 'utf8');
  // 1x1 transparent PNG
  const pngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  fs.writeFileSync(path.join(dir, 'logo.png'), Buffer.from(pngB64, 'base64'));

  const tplPath = path.join(dir, 'mini-template.html');
  fs.writeFileSync(
    tplPath,
    `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{TITLE}}</title>
  <link href="style.css" rel="stylesheet">
  <style id="theme-override">{{THEME_OVERRIDE}}</style>
</head>
<body>
  {{LOGO_HTML}}
  <div class="reveal"><div class="slides">{{SLIDES}}</div></div>
  <script defer src="app.js"></script>
</body>
</html>`,
    'utf8'
  );
  return tplPath;
}

function buildValidDeckHtml(extraSlides = '') {
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bài 2.1 — Đại số Logic</title>
  <style id="theme-override">:root { --accent: #00b8d4; }</style>
</head>
<body>
  <img class="hvhq-logo" src="data:image/png;base64,AAAA" alt="Logo HVHQ">
  <div class="reveal">
    <div class="slides">
      <section class="slide-center">
        <h1>BÀI 2.1: ĐẠI SỐ LOGIC</h1>
        <p><a href="https://example.com">Tài liệu tham khảo</a></p>
        <aside class="notes">Mở đầu bài giảng.</aside>
      </section>
      <section>
        <h2>Kiểm tra bài cũ</h2>
        <div data-widget="random-picker" data-config='{"max":23}'></div>
        <aside class="notes">Quay số chọn học viên.</aside>
      </section>
      <section>
        <h2>Câu hỏi 1</h2>
        <div data-widget="quiz" data-config='{"type":"mcq","question":"Cổng NAND(1, 1) = ?","options":["0","1"],"correct":0,"explanation":"NAND(1,1) = NOT(1) = 0.","verify":{"kind":"gate","gate":"NAND","inputs":[1,1]}}'></div>
      </section>
      <section>
        <h2>Câu hỏi 2</h2>
        <div data-widget="quiz" data-config='{"type":"tf","question":"Cổng XOR cho Y=1 khi 2 đầu vào khác nhau.","correct":true,"explanation":"Định nghĩa cổng XOR."}'></div>
      </section>
      <section>
        <h2>Câu hỏi 3</h2>
        <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi số 25₁₀ sang hệ nhị phân:","options":["11000","11001","10101","11100"],"correct":1,"explanation":"25 = 16 + 8 + 1 = 11001₂."}'></div>
      </section>
      ${extraSlides}
      <section>
        <h2>Tổng kết bài học</h2>
        <ul><li>Ghi nhớ các định luật Boole.</li></ul>
      </section>
    </div>
  </div>
</body>
</html>`;
}

// ===== 1. Marker Parsing & Merge Tests =====

test('parseMarkers handles standard, reordered, missing optional, and fenced markers', () => {
  const reordered = `\`\`\`html
@@SLIDES@@
<section><h1>Slide với $$x^2 + y^2$$ và {{TITLE}} literal</h1></section>
@@TITLE@@
Tiêu đề đặt sau
\`\`\``;

  const parsed = parseMarkers(reordered);
  assert.equal(parsed.title, 'Tiêu đề đặt sau');
  assert.equal(parsed.themeOverride, '');
  assert.match(parsed.slides, /\$\$x\^2 \+ y\^2\$\$/);

  // Single-pass substitution must preserve $$ AND not re-substitute {{TITLE}} inside SLIDES!
  const tpl = '<title>{{TITLE}}</title><style>{{THEME_OVERRIDE}}</style><main>{{SLIDES}}</main>';
  const out = applyTemplate(tpl, {
    TITLE: parsed.title,
    THEME_OVERRIDE: parsed.themeOverride,
    SLIDES: parsed.slides
  });
  assert.ok(out.includes('<title>Tiêu đề đặt sau</title>'));
  assert.ok(out.includes('$$x^2 + y^2$$'), 'KaTeX $$ delimiters must NOT be mangled');
  assert.ok(out.includes('và {{TITLE}} literal'), 'Single-pass replacement must NOT cascade into SLIDES');
});

test('parseMarkers throws when @@SLIDES@@ is missing', () => {
  assert.throws(() => parseMarkers('@@TITLE@@\nChỉ có tiêu đề\n'), /@@SLIDES@@/);
});

// ===== 2. build.mjs Tests =====

test('build.mjs --content succeeds, inlines assets, escapes </script, and preserves KaTeX $$', () => {
  const tmp = makeTempDir();
  try {
    const tplPath = makeMiniTemplate(tmp);
    const contentPath = path.join(tmp, 'content.txt');
    const outPath = path.join(tmp, 'deck.html');
    fs.writeFileSync(
      contentPath,
      `@@TITLE@@
Demo Build & Math
@@THEME_OVERRIDE@@
:root { --accent: #00b8d4; }
@@SLIDES@@
<section>
  <h1>Công thức $$Y = A \\cdot B$$</h1>
  <img alt="Hình 1" src="logo.png">
</section>`,
      'utf8'
    );

    const res = buildFromContent({
      contentPath,
      templatePath: tplPath,
      outPath,
      noLogo: true
    });

    assert.equal(res.missing.length, 0);
    const built = fs.readFileSync(outPath, 'utf8');
    assert.ok(built.includes('<title>Demo Build &amp; Math</title>'));
    assert.ok(built.includes('$$Y = A \\cdot B$$'));
    assert.ok(built.includes('data:image/png;base64,'));
    assert.ok(built.includes('<\\/script> safe'), '</script inside JS must be escaped');
    assert.ok(!built.includes('href="style.css"'));
    assert.ok(!built.includes('src="app.js"'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('build.mjs fails fast (exit 1) on missing asset and does NOT overwrite output file', () => {
  const tmp = makeTempDir();
  try {
    const tplPath = makeMiniTemplate(tmp);
    const contentPath = path.join(tmp, 'bad.txt');
    const outPath = path.join(tmp, 'existing-deck.html');
    fs.writeFileSync(outPath, 'KEEP-EXISTING-CONTENT', 'utf8');
    fs.writeFileSync(
      contentPath,
      `@@TITLE@@
Missing Image Test
@@SLIDES@@
<section><img src="does-not-exist.png" alt="Broken"></section>`,
      'utf8'
    );

    const proc = spawnSync(
      process.execPath,
      [BUILD_SCRIPT, '--content', contentPath, '--template', tplPath, '--out', outPath, '--no-logo'],
      { encoding: 'utf8' }
    );
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /missing asset/i);
    assert.equal(fs.readFileSync(outPath, 'utf8'), 'KEEP-EXISTING-CONTENT');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('build.mjs exits 1 when @@SLIDES@@ marker is missing', () => {
  const tmp = makeTempDir();
  try {
    const tplPath = makeMiniTemplate(tmp);
    const contentPath = path.join(tmp, 'no-slides.txt');
    const outPath = path.join(tmp, 'never.html');
    fs.writeFileSync(contentPath, '@@TITLE@@\nNo slides here\n', 'utf8');

    const proc = spawnSync(
      process.execPath,
      [BUILD_SCRIPT, '--content', contentPath, '--template', tplPath, '--out', outPath, '--no-logo'],
      { encoding: 'utf8' }
    );
    assert.equal(proc.status, 1);
    assert.ok(!fs.existsSync(outPath));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('build.mjs --template-out embeds assets while preserving {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}}', () => {
  const tmp = makeTempDir();
  try {
    const tplPath = makeMiniTemplate(tmp);
    const outPath = path.join(tmp, 'TEMPLATE-offline.html');
    buildOfflineTemplate({ templatePath: tplPath, outPath, noLogo: true });
    const html = fs.readFileSync(outPath, 'utf8');
    assert.ok(html.includes('{{TITLE}}'));
    assert.ok(html.includes('{{THEME_OVERRIDE}}'));
    assert.ok(html.includes('{{SLIDES}}'));
    assert.ok(!html.includes('{{LOGO_HTML}}'));
    assert.ok(!html.includes('href="style.css"'));
    assert.ok(!html.includes('src="app.js"'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ===== 3. validate.mjs Tests =====

test('validate.mjs passes on valid deck (even with external <a href> and SVG hex colors)', () => {
  const svgSlide = `<section>
    <h2>Sơ đồ cổng</h2>
    <svg width="80" height="40"><rect width="80" height="40" style="fill:#ff0000;stroke:#00ff00"/></svg>
  </section>`;
  const report = validateDeck(buildValidDeckHtml(svgSlide), { strict: true });
  assert.equal(report.ok, true, `Unexpected errors: ${report.errors.join('; ')}`);
  assert.equal(report.stats.quizzes, 3);
});

test('validate.mjs fails on external CDN URLs in script/link/img', () => {
  const badHtml = buildValidDeckHtml('<section><script src="https://cdn.example.com/lib.js"></script></section>');
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /External script URL/i.test(e)));
});

test('validate.mjs fails on unknown data-widget', () => {
  const badHtml = buildValidDeckHtml('<section><div data-widget="not-a-widget" data-config="{}"></div></section>');
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /Unknown widget/i.test(e)));
});

test('validate.mjs fails on out-of-range quiz correct index', () => {
  const badHtml = buildValidDeckHtml(
    `<section><div data-widget="quiz" data-config='{"type":"mcq","question":"Q?","options":["A","B"],"correct":5,"explanation":"Exp"}'></div></section>`
  );
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /"correct" must be an integer/i.test(e)));
});

test('validate.mjs fails when 2 interactive exercises appear on 1 <section>', () => {
  const badHtml = buildValidDeckHtml(
    `<section>
      <h2>Hai bài tập (vi phạm!)</h2>
      <div data-widget="conversion-exercise" data-config='{"from":"bin","to":"dec","value":"101"}'></div>
      <div data-widget="tt-exercise" data-config='{"gate":"AND"}'></div>
    </section>`
  );
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /2 interactive exercises/i.test(e)));
});

test('validate.mjs fails on hardcoded hex color in inline style outside <svg> and missing img alt', () => {
  const badHtml = buildValidDeckHtml(
    `<section><p style="color: #ff4444">Sai màu cứng</p><img src="data:image/png;base64,AAAA"></section>`
  );
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /hardcoded hex color/i.test(e)));
  assert.ok(report.errors.some((e) => /missing a non-empty alt/i.test(e)));
});

// ===== 4. check_logic.mjs Tests =====

test('check_logic.mjs passes valid kmap, truth table, conversion-exercise, and quizzes', () => {
  const logicSlides = `
    <section>
      <h2>Bìa K 3 biến</h2>
      <div data-widget="kmap" data-config='{"vars":3,"minterms":[1,3,5,7],"dontCares":[],"expected":"C"}'></div>
    </section>
    <section>
      <h2>Bảng chân lý AND</h2>
      <table class="truth-table" data-verify-expr="A * B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>0</td><td>0</td></tr>
          <tr><td>0</td><td>1</td><td>0</td></tr>
          <tr><td>1</td><td>0</td><td>0</td></tr>
          <tr><td>1</td><td>1</td><td>1</td></tr>
        </tbody>
      </table>
    </section>
    <section>
      <h2>Bài tập chuyển đổi</h2>
      <div data-widget="conversion-exercise" data-config='{"type":"bin2hex","value":"101111001010","mode":"drag"}'></div>
    </section>
    <section>
      <h2>Bài tập chuyển đổi 2</h2>
      <div data-widget="conversion-exercise" data-config='{"from":"hex","to":"bin","value":"2A","answer":"101010"}'></div>
    </section>`;
  const report = checkDeckLogic(buildValidDeckHtml(logicSlides));
  assert.equal(report.ok, true, `Unexpected logic errors: ${report.errors.join('; ')}`);
  assert.ok(report.checksCount >= 6);
});

test('check_logic.mjs catches K-map overlap, wrong truth table row, bad radix digit, and wrong quiz answer', () => {
  const buggySlides = `
    <section>
      <div data-widget="kmap" data-config='{"vars":3,"minterms":[1,3,9],"dontCares":[3]}'></div>
    </section>
    <section>
      <table class="truth-table" data-verify-expr="A + B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>1</td><td>0</td></tr>
        </tbody>
      </table>
    </section>
    <section>
      <div data-widget="conversion-exercise" data-config='{"type":"bin2hex","value":"102"}'></div>
    </section>
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi số 10110₂ sang thập phân:","options":["20","21","22","24"],"correct":0,"explanation":"Sai đáp án!"}'></div>
    </section>`;
  const report = checkDeckLogic(buildValidDeckHtml(buggySlides));
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /out of range/i.test(e)));
  assert.ok(report.errors.some((e) => /BOTH minterms\/ones and dontCares/i.test(e)));
  assert.ok(report.errors.some((e) => /truth-table row/i.test(e)));
  assert.ok(report.errors.some((e) => /NOT valid for source radix/i.test(e)));
  assert.ok(report.errors.some((e) => /auto-radix/i.test(e)));
});

// ===== 5. Export Bundle & Browser Merger Tests =====

test('export_bundles instructions stay strictly <= 7,800 chars and merge.html embeds valid JS & decodable template', () => {
  const gptsInstr = buildGptsInstructions();
  assert.ok(gptsInstr.trimEnd().length <= 7800, `GPTs instructions too long: ${gptsInstr.length}`);
  assert.ok(gptsInstr.includes('@@TITLE@@'));
  assert.ok(gptsInstr.includes('@@SLIDES@@'));
  assert.ok(gptsInstr.includes('data-widget="quiz"'));
  assert.ok(!gptsInstr.includes('.quiz-container"'));

  const fakeTpl = '<!doctype html><html lang="vi"><head><title>{{TITLE}}</title><style>{{THEME_OVERRIDE}}</style></head><body><script>var x="</script>";</script>{{SLIDES}}</body></html>';
  const mergeHtml = buildMergeHtml(fakeTpl);
  const b64Match = mergeHtml.match(/<script type="text\/plain" id="tpl-b64">([A-Za-z0-9+/=]+)<\/script>/);
  assert.ok(b64Match, 'merge.html must embed Base64 template');
  const decoded = Buffer.from(b64Match[1], 'base64').toString('utf8');
  assert.equal(decoded, fakeTpl);

  // Verify inline browser JS inside merge.html compiles with zero syntax errors
  const scriptMatch = mergeHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'merge.html must contain inline browser script');
  assert.doesNotThrow(() => new Function(scriptMatch[1]));
});
