import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parseMarkers,
  mergeContentParts,
  applyTemplate,
  escapeInlineScript,
  escapeInlineStyle,
  hasMathContent,
  inlineHtmlAssets,
  assertSafeSvgBytes,
  setBodyDeckLogoClass,
  buildFromContent,
  buildFromSrc,
  buildOfflineTemplate,
  generateCatalog
} from '../build.mjs';
import {
  validateDeck,
  extractLeafSections,
  extractSlidesRegion,
  scanHtmlTags,
  stripHtmlComments
} from '../validate.mjs';
import {
  checkDeckLogic,
  normalizeBooleanHtmlToExpr,
  computeFlipFlopNextState,
  detectRadixQuiz,
  extractClaimedOutputBit
} from '../check_logic.mjs';
import {
  buildGptsInstructions,
  buildMergeHtml,
  stripCliReferences,
  exportBundles
} from '../export_bundles.mjs';
import {
  loadPacksConfig,
  getProfileConfig,
  getCanonicalWidgets,
  getExerciseWidgets,
  detectUsedPacks,
  detectHvhqContext,
  stripSentinelBlock,
  parseMetaBlock,
  isValidBcp47Lang,
  resolveIncludedPacks
} from '../packs.mjs';
import { universalVerifier, loadMathExprEngine } from '../verifiers/universal.mjs';
import { findPython, isWindowsStoreStub } from '../run_py.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const BUILD_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'build.mjs');
const VALIDATE_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'validate.mjs');
const RUN_PY_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'run_py.mjs');

const PNG_1X1_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'interactive-slides-test-'));
}

function makeMiniTemplate(dir) {
  fs.writeFileSync(path.join(dir, 'style.css'), 'body { color: var(--text-primary); }', 'utf8');
  fs.writeFileSync(path.join(dir, 'app.js'), 'window.__DEMO__ = "</script> safe";', 'utf8');
  fs.writeFileSync(path.join(dir, 'logo.png'), Buffer.from(PNG_1X1_B64, 'base64'));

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
        <aside class="notes">Ghi chú câu 1.</aside>
      </section>
      <section>
        <h2>Câu hỏi 2</h2>
        <div data-widget="quiz" data-config='{"type":"tf","question":"Cổng XOR cho Y=1 khi 2 đầu vào khác nhau.","correct":true,"explanation":"Định nghĩa cổng XOR."}'></div>
        <aside class="notes">Ghi chú câu 2.</aside>
      </section>
      <section>
        <h2>Câu hỏi 3</h2>
        <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi số 25₁₀ sang hệ nhị phân:","options":["11000","11001","10101","11100"],"correct":1,"explanation":"25 = 16 + 8 + 1 = 11001₂."}'></div>
        <aside class="notes">Ghi chú câu 3.</aside>
      </section>
      ${extraSlides}
      <section>
        <h2>Tổng kết bài học</h2>
        <ul><li>Ghi nhớ các định luật Boole.</li></ul>
        <aside class="notes">Chốt bài học.</aside>
      </section>
    </div>
  </div>
</body>
</html>`;
}

// ===== 0. Cross-platform Python Launcher Tests =====

test('run_py.mjs locates Python >= 3.10 and forwards args & exit code', () => {
  const py = findPython();
  assert.ok(py, 'Expected Python >= 3.10 to be found');
  const [maj, min] = py.version.split('.').map(Number);
  assert.ok(maj > 3 || (maj === 3 && min >= 10), `Expected >=3.10, got ${py.version}`);

  const okProc = spawnSync(process.execPath, [RUN_PY_SCRIPT, '-c', 'import sys; print(sys.version_info.major)'], {
    encoding: 'utf8'
  });
  assert.equal(okProc.status, 0, okProc.stderr);
  assert.equal(okProc.stdout.trim(), '3');

  const failProc = spawnSync(process.execPath, [RUN_PY_SCRIPT, '-c', 'import sys; sys.exit(7)'], {
    encoding: 'utf8'
  });
  assert.equal(failProc.status, 7);
});

test('run_py.mjs honors options.platform === "win32" when skipping WindowsApps store stubs', () => {
  const winStub = 'C:\\Users\\demo\\AppData\\Local\\Microsoft\\WindowsApps\\python.exe';
  assert.equal(isWindowsStoreStub(winStub, 'win32'), true);
  assert.equal(isWindowsStoreStub('/tmp/WindowsApps/python3', 'win32'), true);
  assert.equal(isWindowsStoreStub(winStub, 'linux'), false);
  assert.equal(isWindowsStoreStub('/usr/bin/python3', 'win32'), false);

  const realPy = findPython();
  assert.ok(realPy, 'Expected a real Python >= 3.10 interpreter for cross-platform stub probe');

  if (process.platform !== 'win32') {
    const tmp = makeTempDir();
    try {
      const winAppsDir = path.join(tmp, 'WindowsApps');
      fs.mkdirSync(winAppsDir, { recursive: true });
      const fakeStub = path.join(winAppsDir, 'python3');
      fs.symlinkSync(realPy.executable, fakeStub);

      const onLinux = findPython({ platform: 'linux', env: { PYTHON: fakeStub }, cwd: tmp });
      assert.ok(onLinux, 'Expected fake stub path to be accepted when platform is linux');
      assert.equal(onLinux.cmd, fakeStub);

      const onWin32 = findPython({ platform: 'win32', env: { PYTHON: fakeStub }, cwd: tmp });
      assert.ok(
        !onWin32 || (onWin32.cmd !== fakeStub && onWin32.executable !== fakeStub),
        `Expected WindowsApps stub ${fakeStub} to be skipped when options.platform === "win32"`
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
});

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

// ===== 2. build.mjs Security, Inlining & Catalog Tests =====

test('build.mjs --content succeeds, inlines assets, escapes </script & </style in THEME_OVERRIDE, and preserves KaTeX $$', () => {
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
:root { --accent: #00b8d4; } /* </style><script>alert(1)</script> */
@@SLIDES@@
<section>
  <h1>Công thức $$Y = A \\cdot B$$</h1>
  <!-- <script src="commented-missing.js"></script><img src="commented-missing.png" alt="Ignored"> -->
  <img data-src="keep-me.png" alt="Mũi tên A -> B" src="logo.png">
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
    assert.ok(built.includes('data-src="keep-me.png"'), 'data-src attribute must NOT be mangled');
    assert.ok(built.includes('alt="Mũi tên A -> B"'), 'alt="A -> B" must remain intact');
    assert.ok(built.includes('src="data:image/png;base64,'), 'src must be inlined even after alt="A -> B" and data-src');
    assert.ok(built.includes('<\\/script> safe'), '</script inside JS must be escaped');
    assert.ok(built.includes('<\\/style><script>alert(1)</script>'), '</style inside THEME_OVERRIDE must be escaped');
    assert.ok(!built.includes('href="style.css"'));
    assert.ok(!built.includes('src="app.js"'));
    assert.ok(built.includes('commented-missing.js'), 'HTML comment should be preserved untouched');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('build.mjs rejects path traversal outside allowed roots unless --allow-external-paths is passed', () => {
  const outer = makeTempDir();
  try {
    const inner = path.join(outer, 'lesson');
    fs.mkdirSync(inner, { recursive: true });
    fs.writeFileSync(path.join(outer, 'secret.png'), Buffer.from(PNG_1X1_B64, 'base64'));
    const tplPath = makeMiniTemplate(inner);
    const contentPath = path.join(inner, 'content.txt');
    const outPath = path.join(inner, 'deck.html');
    fs.writeFileSync(
      contentPath,
      `@@TITLE@@\nTraversal Test\n@@SLIDES@@\n<section><img src="../secret.png" alt="Secret"></section>`,
      'utf8'
    );

    // Default: MUST reject traversal!
    assert.throws(
      () => buildFromContent({ contentPath, templatePath: tplPath, outPath, noLogo: true }),
      /path traversal blocked/i
    );
    assert.ok(!fs.existsSync(outPath), 'Output file must not be written when traversal is blocked');

    // Explicit opt-in: succeeds
    const res = buildFromContent({
      contentPath,
      templatePath: tplPath,
      outPath,
      noLogo: true,
      allowExternalPaths: true
    });
    assert.equal(res.stats.imgInlined, 1);
    assert.ok(fs.readFileSync(outPath, 'utf8').includes('data:image/png;base64,'));
  } finally {
    fs.rmSync(outer, { recursive: true, force: true });
  }
});

test('build.mjs inlines relative CSS url(...) assets and buildFromSrc --auto-katex ignores data-katex-asset', () => {
  const tmp = makeTempDir();
  try {
    fs.mkdirSync(path.join(tmp, 'css'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'css', 'bg.png'), Buffer.from(PNG_1X1_B64, 'base64'));
    fs.writeFileSync(path.join(tmp, 'css', 'local.css'), '.hero { background: url("./bg.png"); }', 'utf8');
    fs.writeFileSync(path.join(tmp, 'katex.css'), '.katex { font-size: 1em; }', 'utf8');
    fs.writeFileSync(path.join(tmp, 'katex.js'), 'window.katex = {};', 'utf8');

    const noMathSrc = path.join(tmp, 'no-math.html');
    fs.writeFileSync(
      noMathSrc,
      `<!doctype html><html lang="vi"><head>
        <link rel="stylesheet" href="css/local.css">
        <link rel="stylesheet" data-katex-asset="true" href="katex.css">
      </head><body>
        <section><h1>Không có công thức</h1></section>
        <script data-katex-asset="true" src="katex.js"></script>
      </body></html>`,
      'utf8'
    );

    assert.equal(hasMathContent(fs.readFileSync(noMathSrc, 'utf8')), false, 'data-katex-asset must NOT trigger hasMathContent');
    const resNoMath = buildFromSrc({ srcPath: noMathSrc, outPath: path.join(tmp, 'out-no-math.html'), autoKatex: true });
    assert.equal(resNoMath.keepKatex, false);
    assert.equal(resNoMath.stats.cssAssetsInlined, 1);
    assert.ok(resNoMath.html.includes('url("data:image/png;base64,'), 'CSS relative url() must be inlined');
    assert.ok(!resNoMath.html.includes('window.katex'), 'KaTeX JS should be stripped when no math exists');

    const withMathSrc = path.join(tmp, 'with-math.html');
    fs.writeFileSync(
      withMathSrc,
      `<!doctype html><html lang="vi"><head>
        <link rel="stylesheet" data-katex-asset="true" href="katex.css">
      </head><body>
        <section><p>Công thức \\(Y = A + B\\)</p></section>
        <script data-katex-asset="true" src="katex.js"></script>
      </body></html>`,
      'utf8'
    );
    const resMath = buildFromSrc({ srcPath: withMathSrc, outPath: null, autoKatex: true });
    assert.equal(resMath.keepKatex, true);
    assert.ok(resMath.html.includes('window.katex'));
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

test('build.mjs generateCatalog emits schema table for all 23 widgets within <= 220 lines', () => {
  const res = generateCatalog(null);
  assert.equal(res.count, 23);
  assert.ok(res.lineCount <= 220, `Catalog exceeded 220 lines: got ${res.lineCount}`);
  assert.ok(res.markdown.includes('## Schema thuộc tính'));
  assert.ok(res.markdown.includes('`parametric-plot`'));
  assert.ok(res.markdown.includes('`match-order`'));
  assert.ok(res.markdown.includes('`diagram-hotspot`'));
  assert.ok(res.markdown.includes('`branching-scenario`'));
  assert.ok(res.markdown.includes('`ff-simulator`'));
  assert.ok(res.markdown.includes('`kmap`'));
});

// ===== 3. validate.mjs Tests =====

test('validate.mjs passes on valid deck (with external <a href>, SVG hex, omitted quiz type, fill answers:[0], legacy TF)', () => {
  const extraSlides = `
    <section>
      <h2>Sơ đồ cổng &amp; Quiz nâng cao</h2>
      <svg width="80" height="40"><rect width="80" height="40" style="fill:#ff0000;stroke:#00ff00"/></svg>
      <div data-widget="quiz" data-config='{"question":"Mặc định MCQ không cần field type","options":["A","B"],"correct":0,"explanation":"Default mcq."}'></div>
      <div data-widget="quiz" data-config='{"type":"fill","question":"0 AND 1 = ?","answers":[0],"explanation":"Bằng 0."}'></div>
      <div class="quiz" data-type="tf" data-question="Legacy TF không cần data-options?" data-correct="true" data-explanation="Hợp lệ."></div>
      <aside class="notes">Ghi chú cho slide mở rộng.</aside>
    </section>`;
  const report = validateDeck(buildValidDeckHtml(extraSlides), { strict: true });
  assert.equal(report.ok, true, `Unexpected errors: ${report.errors.join('; ')}`);
  assert.equal(report.stats.quizzes, 6);
});

test('validate.mjs quote-aware OPEN_TAG_RE catches external URLs after alt="A -> B", iframes, and CSS @import/url()', () => {
  const badHtml = buildValidDeckHtml(`
    <section>
      <img alt="Mũi tên A -> B" src="https://evil.example/img.png">
      <iframe src="https://evil.example/embed"></iframe>
      <style>@import url("https://fonts.googleapis.com/css2?family=Inter"); .bg { background: url(https://evil.example/bg.png); }</style>
      <aside class="notes">Test.</aside>
    </section>`);
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /External image URL/i.test(e)));
  assert.ok(report.errors.some((e) => /External iframe URL/i.test(e)));
  assert.ok(report.errors.some((e) => /External CSS @import/i.test(e)));
  assert.ok(report.errors.some((e) => /External CSS url\(\)/i.test(e)));
});

test('validate.mjs extractLeafSections is quote-aware and ignores <section> inside data-config strings', () => {
  const html = `
    <section><h1>Cover</h1></section>
    <section>
      <h2>Slide 2</h2>
      <div data-widget="quiz" data-config='{"question":"Thẻ <section>demo</section> là gì?","options":["A","B"],"correct":0,"explanation":"Ok"}'></div>
    </section>`;
  const secs = extractLeafSections(html);
  assert.equal(secs.length, 2);
});

test('validate.mjs --outline recognizes <!-- replaced-image: ... --> declarations and --strict enforces speaker notes', () => {
  const tmp = makeTempDir();
  try {
    const outlinePath = path.join(tmp, 'outline.json');
    fs.writeFileSync(
      outlinePath,
      JSON.stringify({
        slide_count: 6,
        slides: [
          {
            index: 2,
            images: [
              { filename: 'slide-02-img-01.png', rel_path: 'images/slide-02-img-01.png', browser_compatible: true }
            ]
          }
        ]
      }),
      'utf8'
    );

    const deckWithReplaced = buildValidDeckHtml(
      `<!-- replaced-image: slide-02-img-01.png (replaced by gate-simulator widget) -->`
    );
    const repOk = validateDeck(deckWithReplaced, { strict: true, outlinePath });
    assert.equal(repOk.ok, true, `Unexpected errors: ${repOk.errors.join('; ')}`);
    assert.equal(repOk.outlineCoverage.coveredImages, 1);
    assert.deepEqual(repOk.outlineCoverage.replacedImages, ['slide-02-img-01.png']);

    // Missing speaker notes on non-title slide -> error under --strict, warning under non-strict
    const noNotesSlide = `<section><h2>Slide thiếu ghi chú</h2><p>Nội dung.</p></section>`;
    const repStrict = validateDeck(buildValidDeckHtml(noNotesSlide), { strict: true });
    assert.equal(repStrict.ok, false);
    assert.ok(repStrict.errors.some((e) => /missing speaker notes/i.test(e)));

    const repRelaxed = validateDeck(buildValidDeckHtml(noNotesSlide), { strict: false });
    assert.equal(repRelaxed.ok, true, `Non-strict should only warn: ${repRelaxed.errors.join('; ')}`);
    assert.ok(repRelaxed.warnings.some((w) => /missing speaker notes/i.test(w)));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validate.mjs fails on unknown data-widget, bad quiz index, 2 exercises per slide, hardcoded hex, and missing alt', () => {
  const badHtml = buildValidDeckHtml(`
    <section>
      <div data-widget="not-a-widget" data-config="{}"></div>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Q?","options":["A","B"],"correct":5,"explanation":"Exp"}'></div>
      <div data-widget="conversion-exercise" data-config='{"from":"bin","to":"dec","value":"101"}'></div>
      <div data-widget="tt-exercise" data-config='{"gate":"AND"}'></div>
      <p style="color: #ff4444">Sai màu cứng</p>
      <img src="data:image/png;base64,AAAA">
      <aside class="notes">Test.</aside>
    </section>`);
  const report = validateDeck(badHtml);
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /Unknown widget/i.test(e)));
  assert.ok(report.errors.some((e) => /"correct" must be an integer/i.test(e)));
  assert.ok(report.errors.some((e) => /2 interactive exercises/i.test(e)));
  assert.ok(report.errors.some((e) => /hardcoded hex color/i.test(e)));
  assert.ok(report.errors.some((e) => /missing a non-empty alt/i.test(e)));
});

// ===== 4. check_logic.mjs Tests =====

test('check_logic.mjs compiles infix & multi-arg NAND/NOR/XNOR and verifies truth tables accurately', () => {
  assert.equal(normalizeBooleanHtmlToExpr('A NAND B'), '!((A)*(B))');
  assert.equal(normalizeBooleanHtmlToExpr('A NOR B'), '!((A)+(B))');
  assert.equal(normalizeBooleanHtmlToExpr('A XNOR B'), '!((A)^(B))');

  const validSlides = `
    <section>
      <h2>Bảng chân lý NAND, NOR, XNOR &amp; !(A+B) NAND C</h2>
      <table class="truth-table" data-verify-expr="A NAND B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>0</td><td>1</td></tr>
          <tr><td>0</td><td>1</td><td>1</td></tr>
          <tr><td>1</td><td>0</td><td>1</td></tr>
          <tr><td>1</td><td>1</td><td>0</td></tr>
        </tbody>
      </table>
      <table class="truth-table" data-verify-expr="A NOR B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>0</td><td>1</td></tr>
          <tr><td>0</td><td>1</td><td>0</td></tr>
          <tr><td>1</td><td>0</td><td>0</td></tr>
          <tr><td>1</td><td>1</td><td>0</td></tr>
        </tbody>
      </table>
      <table class="truth-table" data-verify-expr="A XNOR B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody>
          <tr><td>0</td><td>0</td><td>1</td></tr>
          <tr><td>0</td><td>1</td><td>0</td></tr>
          <tr><td>1</td><td>0</td><td>0</td></tr>
          <tr><td>1</td><td>1</td><td>1</td></tr>
        </tbody>
      </table>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"NAND(1,1,1) = ?","options":["0","1"],"correct":0,"explanation":"0","verify":{"kind":"expr","expr":"NAND(A, B, C)","inputs":{"A":1,"B":1,"C":1}}}'></div>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"!(0+0) NAND 1 = ?","options":["0","1"],"correct":0,"explanation":"!(1*1)=0","verify":{"kind":"expr","expr":"!(A + B) NAND C","inputs":{"A":0,"B":0,"C":1}}}'></div>
      <aside class="notes">Test NAND/NOR/XNOR.</aside>
    </section>`;
  const rep = checkDeckLogic(buildValidDeckHtml(validSlides));
  assert.equal(rep.ok, true, `Unexpected errors: ${rep.errors.join('; ')}`);
  assert.equal(rep.enginesLoaded.FFLogic, true);
});

test('check_logic.mjs verifies all 5 Flip-Flop types including RS-NAND via FFLogic.step', () => {
  assert.equal(computeFlipFlopNextState('RS-NAND', { Sn: 0, Rn: 0 }, 0), 'INVALID');
  assert.equal(computeFlipFlopNextState('RS-NAND', { Sn: 0, Rn: 1 }, 0), 1);
  assert.equal(computeFlipFlopNextState('RS-NAND', { Sn: 1, Rn: 0 }, 1), 0);
  assert.equal(computeFlipFlopNextState('RS-NAND', { Sn: 1, Rn: 1 }, 1), 1);
  assert.equal(computeFlipFlopNextState('RS-NAND', { Sn: 1, Rn: 1 }, 0), 0);

  const ffSlides = `
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"RS-NAND với S̄=0, R̄=0?","options":["Giữ nguyên","Trạng thái cấm (không xác định)"],"correct":1,"explanation":"Cấm","verify":{"kind":"ff","ff":"RS-NAND","inputs":{"Sn":0,"Rn":0},"q":0}}'></div>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"RS-NAND với S̄=0, R̄=1, Q=0?","options":["Q(t+1) = 0","Q(t+1) = 1"],"correct":1,"explanation":"Set","verify":{"kind":"ff","ff":"RS-NAND","inputs":{"Sn":0,"Rn":1},"q":0}}'></div>
      <aside class="notes">FF RS-NAND.</aside>
    </section>`;
  const rep = checkDeckLogic(buildValidDeckHtml(ffSlides));
  assert.equal(rep.ok, true, `Unexpected errors: ${rep.errors.join('; ')}`);
});

test('check_logic.mjs verify:gate extracts output bit accurately and does NOT false-pass on input digits', () => {
  assert.equal(extractClaimedOutputBit('Khi A=0, B=1 thì Y = 1'), '1');
  assert.equal(extractClaimedOutputBit('Khi A=0, B=1 → 0'), '0');
  assert.equal(extractClaimedOutputBit('0'), '0');
  assert.equal(extractClaimedOutputBit('A=0, B=1'), null);

  // AND(0, 1) = 0, but answer claims "Khi A=0, B=1 thì Y = 1" -> MUST FAIL!
  const wrongGateSlide = `
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"AND(0,1)?","options":["Khi A=0, B=1 thì Y = 1","Khi A=0, B=1 thì Y = 0"],"correct":0,"explanation":"Sai","verify":{"kind":"gate","gate":"AND","inputs":[0,1]}}'></div>
      <aside class="notes">Test gate output extraction.</aside>
    </section>`;
  const repFail = checkDeckLogic(buildValidDeckHtml(wrongGateSlide));
  assert.equal(repFail.ok, false, 'Must catch wrong Y=1 despite A=0 appearing earlier');
  assert.ok(repFail.errors.some((e) => /verify:gate/i.test(e)));
});

test('check_logic.mjs auto-radix supports KaTeX _{10}, skips arithmetic, and matches "Số hexa 1A" without false-matching "A1A"', () => {
  // KaTeX braced subscripts supported
  assert.deepEqual(detectRadixQuiz('Chuyển đổi \\(25_{10}\\) sang hệ nhị phân:'), {
    from: 'dec',
    to: 'bin',
    value: '25'
  });
  // Arithmetic questions skipped
  assert.equal(detectRadixQuiz('Tính tổng nhị phân 1011₂ + 0110₂ = ?₂'), null);
  assert.equal(detectRadixQuiz('Thực hiện phép trừ 25_{10} − 10_{10} sang hệ nhị phân'), null);
  assert.equal(detectRadixQuiz('Tính 101₂ × 11₂ sang hệ 10'), null);
  assert.equal(detectRadixQuiz('Tính 1000₂ ÷ 10₂ = ?₂'), null);

  // "Số hexa 1A" matches 26_10 -> 1A_16, and MUST fail when expected is A1A (2586_10)
  const hexOkSlide = `
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi \\\\(26_{10}\\\\) sang hệ 16:","options":["Số hexa 1A","Số hexa 1B"],"correct":0,"explanation":"26 = 1A_16"}'></div>
      <aside class="notes">Hex ok.</aside>
    </section>`;
  assert.equal(checkDeckLogic(buildValidDeckHtml(hexOkSlide)).ok, true);

  const hexFalsePosSlide = `
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi \\\\(2586_{10}\\\\) sang hệ 16:","options":["Số hexa 1A","Số hexa A1A"],"correct":0,"explanation":"Sai!"}'></div>
      <aside class="notes">Hex false-positive trap.</aside>
    </section>`;
  const repTrap = checkDeckLogic(buildValidDeckHtml(hexFalsePosSlide));
  assert.equal(repTrap.ok, false, '"Số hexa 1A" must NOT false-match expected "A1A"');
});

test('check_logic.mjs handles kmap with mode:"sop" and maxterms identically to karnaugh-map.js', () => {
  // 3 vars, maxterms [3, 6], dontCares [1] -> effectiveOnes = [0, 2, 4, 5, 7]
  // Note m0..m7: 0=000(1), 1=001(x), 2=010(1), 3=011(0), 4=100(1), 5=101(1), 6=110(0), 7=111(1)
  // Valid SOP covering [0,2,4,5,7] with dc [1]: !A*!C + A*C + !B = ... let's check: !B + !A*!C + A*C
  // Wait: m0(000)->!B=1, m2(010)->!A*!C=1, m3(011)->0, m4(100)->!B=1, m5(101)->!B=1, m6(110)->0, m7(111)->A*C=1!
  const kmapSlide = `
    <section>
      <div data-widget="kmap" data-config='{"vars":3,"mode":"sop","maxterms":[3,6],"dontCares":[1],"expected":"!B + !A*!C + A*C"}'></div>
      <aside class="notes">K-map mode sop with maxterms.</aside>
    </section>`;
  const rep = checkDeckLogic(buildValidDeckHtml(kmapSlide));
  assert.equal(rep.ok, true, `Unexpected errors: ${rep.errors.join('; ')}`);
  const kmCheck = rep.checks.find((c) => c.kind === 'kmap');
  assert.deepEqual(kmCheck.effectiveOnes, [0, 2, 4, 5, 7]);
});

test('check_logic.mjs catches K-map overlap, wrong truth table row, bad radix digit, and wrong quiz answer', () => {
  const buggySlides = `
    <section>
      <div data-widget="kmap" data-config='{"vars":3,"minterms":[1,3,9],"dontCares":[3]}'></div>
      <aside class="notes">kmap.</aside>
    </section>
    <section>
      <table class="truth-table" data-verify-expr="A + B">
        <thead><tr><th>A</th><th>B</th><th>Y</th></tr></thead>
        <tbody><tr><td>0</td><td>1</td><td>0</td></tr></tbody>
      </table>
      <aside class="notes">tt.</aside>
    </section>
    <section>
      <div data-widget="conversion-exercise" data-config='{"type":"bin2hex","value":"102"}'></div>
      <aside class="notes">conv.</aside>
    </section>
    <section>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Đổi số 10110₂ sang thập phân:","options":["20","21","22","24"],"correct":0,"explanation":"Sai đáp án!"}'></div>
      <aside class="notes">radix.</aside>
    </section>`;
  const report = checkDeckLogic(buildValidDeckHtml(buggySlides));
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((e) => /out of range/i.test(e)));
  assert.ok(report.errors.some((e) => /BOTH minterms\/ones and dontCares/i.test(e)));
  assert.ok(report.errors.some((e) => /truth-table row/i.test(e)));
  assert.ok(report.errors.some((e) => /NOT valid for source radix/i.test(e)));
  assert.ok(report.errors.some((e) => /auto-radix/i.test(e)));
});

// ===== 5. Export Bundle & Gzipped Browser Merger Tests =====

test('export_bundles instructions stay <= 7,800 chars, include zipfile PPTX media snippet, and stripCliReferences cleans CLI commands', () => {
  const gptsInstr = buildGptsInstructions();
  assert.ok(gptsInstr.trimEnd().length <= 7800, `GPTs instructions too long: ${gptsInstr.length}`);
  assert.ok(gptsInstr.includes('@@TITLE@@'));
  assert.ok(gptsInstr.includes('@@SLIDES@@'));
  assert.ok(gptsInstr.includes('data-widget="quiz"'));
  assert.ok(gptsInstr.includes('zipfile') && gptsInstr.includes('ppt/media/'), 'Must include zipfile PPTX image extraction snippet');
  assert.ok(!gptsInstr.includes('.quiz-container"'));

  const dirtyMd = [
    'Tài liệu cho `scripts/build.mjs`.',
    'Chạy `node scripts/build.mjs --generate-catalog` hoặc `extract_source.py` và `qa.py`.',
    'node scripts/validate.mjs deck.html'
  ].join('\n');
  const cleaned = stripCliReferences(dirtyMd);
  assert.ok(!/extract_source\.py|build\.mjs|qa\.py|node scripts\//i.test(cleaned), `CLI refs leaked: ${cleaned}`);
});

test('export_bundles merge.html embeds gzipped Base64 template, valid browser JS, PPTX ZIP extractor & security checks', () => {
  const fakeTpl = '<!doctype html><html lang="vi"><head><title>{{TITLE}}</title><style>{{THEME_OVERRIDE}}</style></head><body><script>var x="</script>";</script>{{SLIDES}}</body></html>';
  const mergeHtml = buildMergeHtml(fakeTpl);
  const gzMatch = mergeHtml.match(/<script type="text\/plain" id="tpl-gz-b64">([A-Za-z0-9+/=]+)<\/script>/);
  assert.ok(gzMatch, 'merge.html must embed gzipped Base64 template in #tpl-gz-b64');
  const decoded = zlib.gunzipSync(Buffer.from(gzMatch[1], 'base64')).toString('utf8');
  assert.equal(decoded, fakeTpl);

  // Verify inline browser JS compiles with zero syntax errors and includes hardened features
  const scriptMatch = mergeHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'merge.html must contain inline browser script');
  assert.doesNotThrow(() => new Function(scriptMatch[1]));
  assert.ok(scriptMatch[1].includes("DecompressionStream('gzip')"));
  assert.ok(scriptMatch[1].includes("DecompressionStream('deflate-raw')"));
  assert.ok(scriptMatch[1].includes('noopener,noreferrer'));
  assert.ok(scriptMatch[1].includes('escapeInlineStyle'));
  assert.ok(scriptMatch[1].includes('extractPptxMedia'));

  // Test full exportBundles into an isolated temp directory (without touching repo exports/)
  const tmp = makeTempDir();
  try {
    const res = exportBundles({ outDir: tmp });
    assert.ok(res.gptsInstructionChars <= 7800);
    assert.ok(res.mergeHtmlSizeKB < res.templateSizeKB * 0.65, `Expected gzipped merge.html (${res.mergeHtmlSizeKB} KB) to be much smaller than template (${res.templateSizeKB} KB)`);
    const gptsAuth = fs.readFileSync(path.join(res.gptsDir, '01-authoring-and-patterns.md'), 'utf8');
    assert.ok(!/extract_source\.py|build\.mjs|qa\.py|node scripts\//i.test(gptsAuth), 'Exported 01-authoring-and-patterns.md must not contain CLI commands');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ===== 6. Vendored Reveal.js Security Hardening (F1) =====

test('reveal.js postMessage handler strips preview* fields from setState and previewIframe avoids innerHTML interpolation', () => {
  const revealPath = path.join(PROJECT_ROOT, 'runtime', 'vendor', 'reveal', 'reveal.js');
  const src = fs.readFileSync(revealPath, 'utf8');

  // Helper to extract a balanced-brace JS function/method body starting at a signature
  function extractBalanced(code, signature) {
    const start = code.indexOf(signature);
    assert.notEqual(start, -1, `Expected to find ${signature} in reveal.js`);
    const braceStart = code.indexOf('{', start);
    let depth = 0;
    let inStr = null;
    for (let i = braceStart; i < code.length; i++) {
      const ch = code[i];
      if (inStr) {
        if (ch === '\\') {
          i++;
        } else if (ch === inStr) {
          inStr = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        inStr = ch;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return code.slice(start, i + 1);
      }
    }
    assert.fail(`Unbalanced braces while extracting ${signature}`);
  }

  // 1. Static checks on previewIframe(e): zero raw template interpolation of URL into href/iframe innerHTML
  const previewIframeBody = extractBalanced(src, 'previewIframe(e)');
  assert.ok(!/href="\$\{/.test(previewIframeBody), 'previewIframe must not interpolate raw URLs into href="${...}"');
  assert.ok(!/<iframe\s+src="\$\{/.test(previewIframeBody), 'previewIframe must not interpolate raw URLs into <iframe src="${...}">');
  assert.ok(previewIframeBody.includes('sanitizePreviewUrl'), 'previewIframe must sanitize preview URLs');
  assert.ok(previewIframeBody.includes('rel="noopener noreferrer"'), 'previewIframe external link must set rel="noopener noreferrer"');

  // 2. Runtime test of sanitizePreviewUrl(e)
  const sanitizeMethod = extractBalanced(src, 'sanitizePreviewUrl(e)');
  const sanitizeFn = new Function(`return ({ ${sanitizeMethod} }).sanitizePreviewUrl;`)();
  assert.equal(sanitizeFn('javascript:alert(1)'), null);
  assert.equal(sanitizeFn('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeFn('vbscript:msgbox(1)'), null);
  assert.equal(sanitizeFn('https://example.com/demo'), 'https://example.com/demo');
  assert.equal(sanitizeFn('./slide-notes.html'), './slide-notes.html');

  // 3. Runtime test of postMessage handler wt(e): setState MUST strip preview* keys
  const wtCode = extractBalanced(src, 'function wt(e)');
  const blacklistMatch = src.match(/,b=(\/[^;]+\/)/);
  assert.ok(blacklistMatch, 'Expected postMessage method blacklist regex b in reveal.js');
  const receivedStates = [];
  const callbacks = [];
  let previewCalled = false;
  const mockReveal = {
    setState(st) {
      receivedStates.push(st);
      return 'ok';
    },
    previewIframe() {
      previewCalled = true;
    }
  };
  const wtRunner = new Function(
    'l',
    'b',
    'Ne',
    `${wtCode}; return wt;`
  )(mockReveal, new RegExp(blacklistMatch[1].slice(1, -1)), (ev, payload) => callbacks.push({ ev, payload }));

  wtRunner({
    data: JSON.stringify({
      method: 'setState',
      args: [
        {
          indexh: 3,
          indexv: 1,
          previewIframe: '"><img src=x onerror=window.__pm_xss=1>',
          previewImage: 'javascript:alert(1)',
          previewVideo: 'javascript:alert(2)',
          previewFit: 'cover'
        }
      ]
    })
  });
  assert.equal(receivedStates.length, 1);
  assert.deepEqual(receivedStates[0], { indexh: 3, indexv: 1 });
  assert.equal('previewIframe' in receivedStates[0], false);
  assert.equal('previewImage' in receivedStates[0], false);
  assert.equal('previewVideo' in receivedStates[0], false);
  assert.equal('previewFit' in receivedStates[0], false);

  // Direct previewIframe postMessage call MUST remain blacklisted
  wtRunner({ data: JSON.stringify({ method: 'previewIframe', args: ['https://example.com'] }) });
  assert.equal(previewCalled, false);
});

// ===== 7. v5.3.0 Multi-Subject Decoupling, Packs, @@META@@ & General Profile Tests =====

test('packs.mjs loads manifest, detects DTSo/universal widgets & HVHQ context, strips sentinels, and parses @@META@@', () => {
  const cfg = loadPacksConfig(PROJECT_ROOT);
  assert.ok(cfg.packs.core && cfg.packs.universal && cfg.packs.dtso, 'Manifest must define core, universal, and dtso packs');
  assert.equal(getCanonicalWidgets(PROJECT_ROOT).size, 23);
  assert.equal(getExerciseWidgets(PROJECT_ROOT).size, 5);

  // Pack detection: core-only deck -> 0 optional packs; universal & dtso detected accurately
  const generalSlides = '<section><h1>Macroeconomics</h1><div data-widget="quiz" data-config=\'{"type":"tf","question":"Q?","correct":true,"explanation":"E"}\'></div></section>';
  assert.equal(detectUsedPacks(generalSlides, PROJECT_ROOT).size, 0);
  assert.equal(detectUsedPacks('<!-- <div data-widget="kmap" data-config="{}"></div> -->', PROJECT_ROOT).size, 0);
  assert.equal(detectUsedPacks('<!-- <div data-widget="parametric-plot" data-config="{}"></div> -->', PROJECT_ROOT).size, 0);
  assert.equal(detectUsedPacks('<section><div data-widget="parametric-plot" data-config="{}"></div></section>', PROJECT_ROOT).has('universal'), true);
  assert.equal(detectUsedPacks('<section><div data-widget="kmap" data-config="{}"></div></section>', PROJECT_ROOT).has('dtso'), true);
  assert.equal(detectUsedPacks('<section><div class="karnaugh-map"></div></section>', PROJECT_ROOT).has('dtso'), true);

  // HVHQ context detection
  assert.equal(detectHvhqContext('Bài giảng Học viện Hải quân', '<section><h1>Demo</h1></section>'), true);
  assert.equal(detectHvhqContext('Supply and Demand', '<section><h1>Economics 101</h1></section>'), false);

  // Sentinel stripping
  const rawHtml = [
    '<head>',
    '  <!-- PACK:dtso:START -->',
    '  <style>.kmap-table{}</style>',
    '  <!-- PACK:dtso:END -->',
    '  <style>.core{}</style>',
    '</head>'
  ].join('\n');
  const stripped = stripSentinelBlock(rawHtml, 'PACK', 'dtso');
  assert.ok(!stripped.includes('PACK:dtso'));
  assert.ok(!stripped.includes('.kmap-table'));
  assert.ok(stripped.includes('.core{}'));

  // @@META@@ parser & BCP-47 validator
  assert.deepEqual(parseMetaBlock('{"lang":"en","profile":"general","packs":["auto"],"logo":"none"}'), {
    lang: 'en',
    profile: 'general',
    packs: ['auto'],
    logo: 'none'
  });
  assert.deepEqual(parseMetaBlock(''), {});
  assert.throws(() => parseMetaBlock('{bad json}'), /Invalid JSON in @@META@@/i);
  assert.throws(() => parseMetaBlock('[1, 2]'), /expected a JSON object/i);
  assert.equal(isValidBcp47Lang('vi'), true);
  assert.equal(isValidBcp47Lang('en'), true);
  assert.equal(isValidBcp47Lang('en-US'), true);
  assert.equal(isValidBcp47Lang('invalid lang!'), false);
});

test('build.mjs --profile general non-STEM build with @@META@@ is <= 480 KB raw with 0 DTSo, 0 Universal, 0 KaTeX, 0 hvhq-logo, body class="", and supports --lang en & custom --logo', () => {
  const tmp = makeTempDir();
  try {
    const contentPath = path.join(tmp, 'econ.md');
    const outPath = path.join(tmp, 'econ.html');
    fs.writeFileSync(
      contentPath,
      `@@META@@
{"lang":"en","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Supply and Demand Fundamentals
@@SLIDES@@
<section class="slide-center">
  <h1>Supply and Demand Fundamentals</h1>
  <p class="subtitle">Economics 101 • Week 2</p>
  <aside class="notes">Introduce equilibrium price and market clearing.</aside>
</section>
<section>
  <h2>Checkpoint 1</h2>
  <div data-widget="quiz" data-config='{"type":"mcq","question":"When price rises above equilibrium, what occurs?","options":["Shortage","Surplus","Zero supply","Lower demand curve"],"correct":1,"explanation":"Quantity supplied exceeds quantity demanded, creating a surplus."}'></div>
  <aside class="notes">Ask students to identify surplus vs shortage.</aside>
</section>
<section>
  <h2>Checkpoint 2</h2>
  <div data-widget="quiz" data-config='{"type":"tf","question":"A rightward shift of demand increases equilibrium price.","correct":true,"explanation":"Higher demand at every price pushes equilibrium price upward."}'></div>
  <aside class="notes">Discuss demand shifters.</aside>
</section>
<section>
  <h2>Checkpoint 3</h2>
  <div data-widget="quiz" data-config='{"type":"fill","question":"If equilibrium quantity is 50 units, enter 50:","answers":["50"],"tolerance":0.5,"explanation":"Market clears at Q = 50."}'></div>
  <aside class="notes">Verify numeric answer with tolerance.</aside>
</section>
<section>
  <h2>Key Takeaways &amp; Summary</h2>
  <ul><li class="fragment fade-up">Equilibrium occurs where quantity demanded equals quantity supplied.</li></ul>
  <aside class="notes">Wrap up and preview elasticity.</aside>
</section>`,
      'utf8'
    );

    const res = buildFromContent({
      contentPath,
      outPath,
      profile: 'general'
    });
    assert.equal(res.profile, 'general');
    assert.equal(res.lang, 'en');
    assert.equal(res.keepKatex, false);
    assert.equal(res.includeUniversal, false);
    assert.equal(res.includeDtso, false);

    const built = fs.readFileSync(outPath, 'utf8');
    const rawBytes = Buffer.byteLength(built, 'utf8');
    assert.ok(rawBytes <= 480 * 1024, `Expected non-STEM deck <= 480 KB raw, got ${(rawBytes / 1024).toFixed(1)} KB`);
    assert.ok(built.includes('<html lang="en">'), 'Expected <html lang="en">');
    assert.ok(built.includes('<body class="">'), 'Expected <body class=""> when logo is disabled');
    assert.doesNotMatch(built, /<img\b[^>]*\bhvhq-logo\b/i, 'Non-STEM general deck must NOT embed hvhq-logo <img>');
    assert.ok(!built.includes('Logo Học viện Hải quân'), 'Non-STEM general deck must NOT contain HVHQ logo alt text');
    assert.ok(!built.includes('PACK:universal'), 'Core-only general deck must strip PACK:universal sentinels');
    assert.ok(!built.includes('var EduMathExpr') && !built.includes('.pp-wrapper'), 'Core-only deck must contain 0 Universal JS/CSS');
    assert.ok(!built.includes('PACK:dtso'), 'Non-STEM general deck must strip PACK:dtso sentinels');
    assert.ok(!built.includes('QuineMcCluskey') && !built.includes('FFLogic'), 'Non-STEM general deck must contain 0 DTSo JS');
    assert.ok(!built.includes('.kmap-table'), 'Non-STEM general deck must contain 0 DTSo CSS');
    assert.ok(!built.includes('ASSET:katex'), 'Non-STEM general deck must strip ASSET:katex sentinels');
    assert.ok(!built.includes('.katex-display'), 'Non-STEM general deck must contain 0 KaTeX CSS');
    assert.ok(!built.includes('katex.min.js') && !built.includes('window.katex'), 'Non-STEM general deck must contain 0 KaTeX JS');

    // Test CLI --lang en and custom --logo <path>
    const customLogoPath = path.join(tmp, 'school-logo.png');
    fs.writeFileSync(customLogoPath, Buffer.from(PNG_1X1_B64, 'base64'));
    const outLogoPath = path.join(tmp, 'econ-custom-logo.html');
    const proc = spawnSync(
      process.execPath,
      [
        BUILD_SCRIPT,
        '--content', contentPath,
        '--out', outLogoPath,
        '--profile', 'general',
        '--lang', 'en',
        '--logo', customLogoPath
      ],
      { encoding: 'utf8' }
    );
    assert.equal(proc.status, 0, proc.stderr);
    const builtLogo = fs.readFileSync(outLogoPath, 'utf8');
    assert.ok(builtLogo.includes('<html lang="en">'));
    assert.ok(builtLogo.includes('<body class="has-deck-logo">'), 'Custom --logo must set body.has-deck-logo');
    assert.ok(builtLogo.includes('<img class="deck-logo" src="data:image/png;base64,'), 'Custom --logo must inline base64 data URI');
    assert.doesNotMatch(builtLogo, /<img\b[^>]*\bhvhq-logo\b/i, 'Custom --logo must not include hvhq-logo <img>');

    // Validate with validate.mjs --profile general --strict (accepts lang="en" + English summary without KTBC)
    const valReport = validateDeck(built, { strict: true, profile: 'general' });
    assert.equal(valReport.ok, true, `Expected general profile validation to pass: ${valReport.errors.join('; ')}`);

    const valCli = spawnSync(
      process.execPath,
      [VALIDATE_SCRIPT, outPath, '--profile', 'general', '--strict'],
      { encoding: 'utf8' }
    );
    assert.equal(valCli.status, 0, `validate.mjs --profile general --strict failed: ${valCli.stdout}\n${valCli.stderr}`);

    // Same deck without KTBC MUST fail strict validation under --profile hvhq
    const hvhqReport = validateDeck(built, { strict: true, profile: 'hvhq' });
    assert.equal(hvhqReport.ok, false, 'HVHQ profile strict mode must still require KTBC / random-picker');
    assert.ok(hvhqReport.errors.some((e) => /KTBC|random-picker/i.test(e)));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('check_logic.mjs runs universal quiz sanity on non-DTSo decks and catches out-of-range mcq correct index', () => {
  const nonDtsoBadDeck = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>World History</title></head>
<body class="">
  <div class="reveal"><div class="slides">
    <section><h1>Renaissance Europe</h1><aside class="notes">Intro.</aside></section>
    <section>
      <h2>Quick Check</h2>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"Which city led the early Italian Renaissance?","options":["Florence","Venice"],"correct":4,"explanation":"Florence was the cradle of the early Renaissance."}'></div>
      <aside class="notes">Discuss Florence.</aside>
    </section>
    <section><h2>Summary</h2><p>Key takeaways.</p><aside class="notes">Wrap up.</aside></section>
  </div></div>
</body>
</html>`;

  const badReport = checkDeckLogic(nonDtsoBadDeck);
  assert.equal(badReport.ok, false, 'Must catch out-of-range mcq correct index on non-DTSo deck');
  assert.ok(badReport.verifiersRun.includes('universal-quiz'));
  assert.equal(badReport.verifiersRun.includes('dtso'), false, 'DTSo verifier must stay inactive on non-DTSo deck');
  assert.ok(badReport.errors.some((e) => /out of range/i.test(e)), `Expected out of range error, got: ${badReport.errors.join('; ')}`);

  // Valid non-DTSo deck with numeric fill tolerance passes cleanly
  const nonDtsoGoodDeck = nonDtsoBadDeck.replace(
    '"correct":4',
    '"correct":0'
  ).replace(
    '<section><h2>Summary</h2>',
    `<section><div data-widget="quiz" data-config='{"type":"fill","question":"Approximate value of g (m/s^2):","answers":["9.81"],"tolerance":0.05,"explanation":"Standard gravity is 9.81 m/s^2."}'></div><aside class="notes">Tolerance check.</aside></section><section><h2>Summary</h2>`
  );
  const goodReport = checkDeckLogic(nonDtsoGoodDeck);
  assert.equal(goodReport.ok, true, `Unexpected errors on valid non-DTSo deck: ${goodReport.errors.join('; ')}`);
  assert.equal(goodReport.verifiersRun.includes('dtso'), false);
});

// ===== 8. v5.3.1 Security (H1, H2), Parity (H3, M3, M4, M5, M6, L3) & Multi-Part Tests =====

test('validate.mjs H1 security gates block abrupt comments, unquoted quote-injection, javascript:/data: URIs, active tags, stack parents, and inter-section markup', () => {
  // 1. Abrupt HTML5 comment + unquoted attribute quote-injection + dangerous URIs + active tags
  const xssVectors = buildValidDeckHtml(`
    <section>
      <h2>Security Vectors</h2>
      <!--><script>window.__xss1=1;</script><!-- -->
      <img title=a"b src="data:image/png;base64,${PNG_1X1_B64}" alt="a" onerror="window.__xss2=1">
      <a href="JaVaScRiPt:alert(1)">js</a>
      <a href="data:text/html,<script>alert(1)</script>">datahtml</a>
      <object data="x"></object>
      <embed src="y">
      <base href="/">
      <meta http-equiv="refresh" content="0;url=https://evil.example">
      <aside class="notes">Notes.</aside>
    </section>`);
  const r1 = validateDeck(xssVectors, { strict: true });
  assert.equal(r1.ok, false);
  for (const needle of [/<script>/i, /onerror/i, /javascript:/i, /data:text\/html/i, /<object>/i, /<embed>/i, /<base>/i, /http-equiv/i]) {
    assert.ok(r1.errors.some((e) => needle.test(e)), `Expected error matching ${needle}; got: ${r1.errors.join(' | ')}`);
  }

  // 2. Parent vertical stack <section onclick=...> + inter-section markup inside .slides
  const stackAndBetween = buildValidDeckHtml(`
    <section onclick="alert(1)">
      <section><h2>Child 1</h2><aside class="notes">N1</aside></section>
      <section><h2>Child 2</h2><aside class="notes">N2</aside></section>
    </section>
    <div onmouseover="alert(2)">between sections</div>`);
  const r2 = validateDeck(stackAndBetween, { strict: true });
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => /onclick/i.test(e)), `Expected parent <section onclick> error: ${r2.errors.join(' | ')}`);
  assert.ok(r2.errors.some((e) => /onmouseover/i.test(e)), `Expected inter-section onmouseover error: ${r2.errors.join(' | ')}`);

  // 3. Abrupt comment + quote-injection inside <div class="slides"> outside any <section> (caught in full .slides scan)
  const regionCheck = extractSlidesRegion(xssVectors);
  assert.ok(regionCheck && regionCheck.innerHtml.length > 0);
  const tokens = scanHtmlTags(stripHtmlComments('<img title=a"b src=x alt="a" onerror=1>'));
  assert.equal(tokens.length, 1);
  assert.ok(tokens[0].attrs.onerror !== undefined, 'HTML5 scanner must parse unquoted attr containing " without swallowing onerror');
});

test('build.mjs H2/H3/M3/M6/L3 & --parts: blocks non-image/unsafe SVG logos & imgs, handles logo=auto, meta.katex, unquoted src=sub/pic.png, TEMPLATE-offline logo stripping, buildFromSrc sentinels, and code $$ ignore', () => {
  const tmp = makeTempDir();
  try {
    const tplPath = makeMiniTemplate(tmp);
    fs.mkdirSync(path.join(tmp, 'sub'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'sub', 'pic.png'), Buffer.from(PNG_1X1_B64, 'base64'));
    fs.writeFileSync(
      path.join(tmp, 'safe.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tmp, 'bad-onload.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect/></svg>',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tmp, 'bad-utf16.svg'),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'utf16le')
    );

    // H2: Unit test assertSafeSvgBytes + buildFromContent blocks package.json and unsafe SVG logos
    assert.doesNotThrow(() => assertSafeSvgBytes(fs.readFileSync(path.join(tmp, 'safe.svg')), 'safe'));
    assert.throws(() => assertSafeSvgBytes(fs.readFileSync(path.join(tmp, 'bad-onload.svg')), 'bad-onload'), /event handler/i);
    assert.throws(() => assertSafeSvgBytes(fs.readFileSync(path.join(tmp, 'bad-utf16.svg')), 'bad-utf16'), /active\/embedded/i);
    assert.throws(
      () => assertSafeSvgBytes('<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body/></foreignObject></svg>', 'fo'),
      /active\/embedded/i
    );
    assert.throws(
      () => assertSafeSvgBytes('<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.example/a.png"/></svg>', 'ext'),
      /external href/i
    );

    const logoNonImg = path.join(tmp, 'meta-nonimg.md');
    fs.writeFileSync(
      logoNonImg,
      `@@META@@\n{"logo":"package.json"}\n@@TITLE@@\nBad Logo\n@@SLIDES@@\n<section><h1>Hi</h1></section>`,
      'utf8'
    );
    assert.throws(() => buildFromContent({ contentPath: logoNonImg, templatePath: tplPath, outPath: null }), /disallowed logo/i);

    const logoBadSvg = path.join(tmp, 'meta-badsvg.md');
    fs.writeFileSync(
      logoBadSvg,
      `@@META@@\n{"logo":"bad-onload.svg"}\n@@TITLE@@\nBad SVG\n@@SLIDES@@\n<section><h1>Hi</h1></section>`,
      'utf8'
    );
    assert.throws(() => buildFromContent({ contentPath: logoBadSvg, templatePath: tplPath, outPath: null }), /unsafe SVG/i);

    const imgBadSvg = path.join(tmp, 'img-badsvg.md');
    fs.writeFileSync(
      imgBadSvg,
      `@@TITLE@@\nBad Img SVG\n@@SLIDES@@\n<section><img src="bad-utf16.svg" alt="Bad SVG"></section>`,
      'utf8'
    );
    assert.throws(() => buildFromContent({ contentPath: imgBadSvg, templatePath: tplPath, outPath: null, noLogo: true }), /unsafe SVG/i);

    // H3 + M3 + L3: logo=auto, META.katex true/false, unquoted src=sub/pic.png, <code>$$ignored$$</code>, and TEMPLATE-offline body.has-deck-logo stripping
    const offlineTplPath = path.join(PROJECT_ROOT, 'exports', 'gemini-skill', 'interactive-slides', 'assets', 'TEMPLATE-offline.html');
    const tplToUse = fs.existsSync(offlineTplPath) ? offlineTplPath : path.join(PROJECT_ROOT, 'templates', 'deck.html');

    const part1 = path.join(tmp, 'part1.md');
    const part2 = path.join(tmp, 'part2.md');
    fs.writeFileSync(
      part1,
      `@@META@@\n{"lang":"en","profile":"general","packs":["auto"],"logo":"auto","katex":false}\n@@TITLE@@\nParity + MultiPart\n@@SLIDES@@\n<section class="slide-center"><h1>Title</h1><p>Literal <code>$$a+b$$</code> only</p><img src=sub/pic.png alt="Unquoted Pic"><aside class="notes">N1</aside></section>`,
      'utf8'
    );
    fs.writeFileSync(
      part2,
      `<section><h2>Part 2</h2><div data-widget="quiz" data-config='{"type":"tf","question":"OK?","correct":true,"explanation":"Yes"}'></div><aside class="notes">N2</aside></section>\n<section><h2>Summary</h2><div data-widget="quiz" data-config='{"type":"fill","question":"g=","answers":["9.81"],"tolerance":0.1,"explanation":"9.81"}'></div><aside class="notes">N3</aside></section>`,
      'utf8'
    );

    const mergedParsed = mergeContentParts([fs.readFileSync(part1, 'utf8'), fs.readFileSync(part2, 'utf8')]);
    assert.ok(mergedParsed.slides.includes('Part 2'));
    assert.equal(hasMathContent('<div><code>$$x^2$$</code><pre>\\(a\\)</pre></div>'), false, 'L3: code/pre math must not trigger KaTeX');

    const outMulti = path.join(tmp, 'multi-out.html');
    const procMulti = spawnSync(
      process.execPath,
      [BUILD_SCRIPT, '--content', part1, '--parts', part2, '--template', tplToUse, '--out', outMulti],
      { encoding: 'utf8' }
    );
    assert.equal(procMulti.status, 0, procMulti.stderr);
    const builtMulti = fs.readFileSync(outMulti, 'utf8');
    assert.match(builtMulti, /<body\b[^>]*\bclass=""/i, 'M3: TEMPLATE-offline general build must strip has-deck-logo from <body>');
    assert.doesNotMatch(builtMulti, /<body\b[^>]*has-deck-logo/i, 'M3: <body> must not retain has-deck-logo');
    assert.ok(!builtMulti.includes('src=sub/pic.png'), 'M3: unquoted src=sub/pic.png must be base64 inlined');
    assert.ok(builtMulti.includes(`src="data:image/png;base64,${PNG_1X1_B64}" alt="Unquoted Pic"`));
    assert.ok(!builtMulti.includes('katex-inline') && !builtMulti.includes('window.katex'), 'H3: katex:false must strip KaTeX');

    // H3: meta.katex === true preserves KaTeX even without delimiters
    const katexTruePath = path.join(tmp, 'katex-true.md');
    fs.writeFileSync(
      katexTruePath,
      `@@META@@\n{"profile":"general","katex":true,"logo":"auto"}\n@@TITLE@@\nKaTeX On\n@@SLIDES@@\n<section><h1>No Delim</h1></section>`,
      'utf8'
    );
    const resKatexOn = buildFromContent({ contentPath: katexTruePath, outPath: null });
    assert.equal(resKatexOn.keepKatex, true);

    // M3: setBodyDeckLogoClass unit verification
    assert.equal(setBodyDeckLogoClass('<body class="has-deck-logo dark">', false), '<body class="dark">');
    assert.equal(setBodyDeckLogoClass('<body>', true), '<body class="has-deck-logo">');

    // M6: detectHvhqContext ignores HTML comments & buildFromSrc preserves sentinel blocks inside .slides
    assert.equal(detectHvhqContext('Course 101', '<!-- Học viện Hải quân HVHQ -->\n<section><h1>Intro</h1></section>'), false);
    const srcInsideSlides = path.join(tmp, 'src-sentinel.html');
    fs.writeFileSync(
      srcInsideSlides,
      `<!doctype html><html lang="en"><head><!-- PACK:dtso:START --><style>.x{}</style><!-- PACK:dtso:END --></head><body><div class="reveal"><div class="slides"><section><p><!-- PACK:dtso:START -->Example Doc<!-- PACK:dtso:END --></p></section></div></div></body></html>`,
      'utf8'
    );
    const resSrc = buildFromSrc({ srcPath: srcInsideSlides, outPath: null, pack: 'auto' });
    assert.ok(!resSrc.html.includes('<style>.x{}</style>'), 'Head sentinel must still be stripped');
    assert.ok(resSrc.html.includes('Example Doc'), 'Sentinel example inside .slides must NOT be deleted by buildFromSrc');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validate.mjs M5 (general minQuizzes=2 vs hvhq=3) & check_logic.mjs M4 (comma decimal "9,81" tolerance)', () => {
  // M5: 2 quizzes passes in general profile, fails in hvhq profile
  const twoQuizGeneralHtml = `<!doctype html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>General 2-Quiz</title></head>
<body class="">
  <div class="reveal"><div class="slides">
    <section><h1>Môn học chung</h1><aside class="notes">Mở bài</aside></section>
    <section><div data-widget="quiz" data-config='{"type":"mcq","question":"Q1?","options":["A","B"],"correct":0,"explanation":"E1"}'></div><aside class="notes">N1</aside></section>
    <section><div data-widget="quiz" data-config='{"type":"fill","question":"Gia tốc g (m/s^2)?","answers":["9,81"],"tolerance":0.05,"explanation":"E2"}'></div><aside class="notes">N2</aside></section>
    <section><h2>Tổng kết</h2><aside class="notes">Chốt</aside></section>
  </div></div>
</body>
</html>`;
  const genCfg = getProfileConfig('general', PROJECT_ROOT);
  const hvhqCfg = getProfileConfig('hvhq', PROJECT_ROOT);
  assert.equal(genCfg.minQuizzes, 2);
  assert.equal(hvhqCfg.minQuizzes, 3);

  const repGen = validateDeck(twoQuizGeneralHtml, { strict: true, profile: 'general' });
  assert.equal(repGen.ok, true, `Expected 2 quizzes to pass general strict mode: ${repGen.errors.join('; ')}`);

  const repHvhq = validateDeck(twoQuizGeneralHtml, { strict: true, profile: 'hvhq' });
  assert.equal(repHvhq.ok, false, '2 quizzes must fail strict hvhq profile (minQuizzes=3)');
  assert.ok(repHvhq.errors.some((e) => /below recommended minimum 3/i.test(e)));

  // M4: check_logic.mjs accepts comma decimal "9,81" when tolerance is set
  const logicRep = checkDeckLogic(twoQuizGeneralHtml);
  assert.equal(logicRep.ok, true, `Expected check_logic.mjs to accept "9,81" with tolerance: ${logicRep.errors.join('; ')}`);
});

// ===== 9. v6.0.0 Universal Pack Tree-Shaking, Validate Cloze & Universal Verifier Tests =====

test('build.mjs & packs.mjs v6.0: auto-includes PACK:universal cleanly while preserving profile="general", supports --pack dtso,universal, and strips on core-only', () => {
  const optIds = ['universal', 'dtso'];
  assert.deepEqual(Array.from(resolveIncludedPacks('dtso,universal', null, new Set(), optIds)).sort(), ['dtso', 'universal']);
  assert.deepEqual(Array.from(resolveIncludedPacks('none', ['all'], new Set(['universal']), optIds)), []);
  assert.throws(() => resolveIncludedPacks('bogus', null, new Set(), optIds), /Unknown pack/i);

  const tmp = makeTempDir();
  try {
    const univMd = path.join(tmp, 'univ-no-katex.md');
    const univOut = path.join(tmp, 'univ-no-katex.html');
    fs.writeFileSync(
      univMd,
      `@@META@@
{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Luật Dân sự
@@SLIDES@@
<section class="slide-center"><h1>Luật Dân sự</h1><aside class="notes">Intro.</aside></section>
<section>
  <h2>Khám phá</h2>
  <div data-widget="diagram-hotspot" data-config='{"mode":"explore","hotspots":[{"id":"p1","x":30,"y":40,"label":"Điều 117","detail":"Hiệu lực"}]}'><svg viewBox="0 0 100 50"><rect width="100" height="50"/></svg></div>
  <aside class="notes">Hotspot note.</aside>
</section>
<section>
  <h2>Điền khuyết</h2>
  <div data-widget="quiz" data-config='{"type":"cloze","question":"Theo Điều {{blank}}, ý chí phải {{blank}}.","blanks":[{"answers":["117"]},{"answers":["tự nguyện"]}],"explanation":"BLDS 2015."}'></div>
  <aside class="notes">Cloze note.</aside>
</section>
<section>
  <h2>Câu hỏi trắc nghiệm</h2>
  <div data-widget="quiz" data-config='{"type":"tf","question":"Hợp đồng điện tử có giá trị như văn bản.","correct":true,"explanation":"Điều 119 BLDS 2015."}'></div>
  <aside class="notes">TF note.</aside>
</section>
<section><h2>Tổng kết</h2><p>Ghi nhớ Điều 117.</p><aside class="notes">Wrap up.</aside></section>`,
      'utf8'
    );

    const res = buildFromContent({ contentPath: univMd, outPath: univOut });
    assert.equal(res.profile, 'general', 'Universal pack alone must NOT trigger profile="hvhq"');
    assert.equal(res.includeUniversal, true);
    assert.equal(res.includeDtso, false);
    assert.equal(res.keepKatex, false);

    const html = fs.readFileSync(univOut, 'utf8');
    const sizeBytes = Buffer.byteLength(html, 'utf8');
    assert.ok(sizeBytes <= 600 * 1024, `Universal deck without KaTeX/DTSo must be <= 600 KB, got ${(sizeBytes / 1024).toFixed(1)} KB`);
    assert.ok(html.includes('var EduMathExpr') && html.includes('.pp-wrapper'));
    assert.ok(!html.includes('QuineMcCluskey'));
    assert.doesNotMatch(html, /<img\b[^>]*\bhvhq-logo\b/i);
    assert.ok(!html.includes('katex-display'));

    const valRep = validateDeck(html, { strict: true, profile: 'general' });
    assert.equal(valRep.ok, true, `validate.mjs strict general failed: ${valRep.errors.join('; ')}`);

    const logicRep = checkDeckLogic(html);
    assert.equal(logicRep.ok, true, `check_logic.mjs failed: ${logicRep.errors.join('; ')}`);
    assert.ok(logicRep.verifiersRun.includes('universal'));
    assert.equal(logicRep.verifiersRun.includes('dtso'), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validate.mjs & verifiers/universal.mjs v6.0 catch invalid cloze, formula mismatches, unsafe math injection, bad hotspots, and cyclic branching trees', () => {
  assert.ok(loadMathExprEngine(), 'MathExpr engine must load in Node');

  const validUniversalDeck = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Universal Valid</title></head>
<body class="">
  <div class="reveal"><div class="slides">
    <section><h1>Applied Math &amp; Physics</h1><aside class="notes">Cover</aside></section>
    <section>
      <div data-widget="quiz" data-config='{"type":"fill","question":"T = 2*pi*sqrt(1/16) = ?","answers":["1.57"],"tolerance":0.02,"verify":{"kind":"formula","expr":"2*pi*sqrt(m/k)","vars":{"m":1,"k":16},"tolerance":0.02},"explanation":"1.57s"}'></div>
      <div data-widget="quiz" data-config='{"type":"cloze","question":"Force F = {{blank}} * a at t={{blank}}","blanks":[{"answers":["m"]},{"answers":["2.5"],"tolerance":0.1}],"explanation":"Newton"}'></div>
      <div data-widget="quiz" data-config='{"type":"mcq","question":"With t=2 and a=3, x=0.5*a*t^2?","options":["6.0 m","12.0 m"],"correct":0,"verify":{"kind":"formula","expr":"0.5*a*t^2","vars":{"a":3,"t":2},"tolerance":0.01},"explanation":"6 m"}'></div>
      <aside class="notes">Quizzes</aside>
    </section>
    <section>
      <div data-widget="parametric-plot" data-config='{"xRange":[0,6.28],"yRange":[-3,3],"params":[{"name":"A","min":0.5,"max":3,"step":0.5,"value":2},{"name":"w","min":1,"max":4,"step":0.5,"value":2}],"curves":[{"expr":"A*cos(w*t)","label":"x(t)"}],"markers":[{"xExpr":"pi/2","yExpr":"A*cos(w*pi/2)","label":"Node"}],"readout":[{"label":"Amp","expr":"A"}]}'></div>
      <aside class="notes">Plot using independent var t.</aside>
    </section>
    <section>
      <div data-widget="diagram-hotspot" data-config='{"mode":"explore","hotspots":[{"id":"h1","x":20,"y":30,"label":"H1","detail":"D1"}]}'><svg viewBox="0 0 10 10"><circle cx="2" cy="3" r="1"/></svg></div>
      <aside class="notes">Hotspot.</aside>
    </section>
    <section>
      <div data-widget="match-order" data-config='{"mode":"match","pairs":[{"left":"A","right":"1"},{"left":"B","right":"2"}]}'></div>
      <aside class="notes">Match.</aside>
    </section>
    <section>
      <div data-widget="branching-scenario" data-config='{"start":"s1","nodes":{"s1":{"text":"Go?","choices":[{"label":"Yes","next":"end"}]},"end":{"text":"Done","outcome":"optimal"}}}'></div>
      <aside class="notes">Branch.</aside>
    </section>
    <section><h2>Summary</h2><aside class="notes">End</aside></section>
  </div></div>
</body>
</html>`;

  const okVal = validateDeck(validUniversalDeck, { strict: true, profile: 'general' });
  assert.equal(okVal.ok, true, `Unexpected validate errors: ${okVal.errors.join('; ')}`);
  const okLogic = checkDeckLogic(validUniversalDeck);
  assert.equal(okLogic.ok, true, `Unexpected check_logic errors: ${okLogic.errors.join('; ')}`);
  assert.ok(okLogic.verifiersRun.includes('universal'));

  // Negative cases: 2 exercises on 1 slide + wrong cloze count + formula mismatch + constructor in plot + out-of-range hotspot + branching loop with 0 endings
  const badUniversalDeck = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Universal Bugs</title></head>
<body class="">
  <div class="reveal"><div class="slides">
    <section><h1>Bugs</h1><aside class="notes">C</aside></section>
    <section>
      <div data-widget="quiz" data-config='{"type":"cloze","question":"One {{blank}} only","blanks":[{"answers":["a"]},{"answers":["b"]}],"explanation":"E"}'></div>
      <div data-widget="quiz" data-config='{"type":"fill","question":"2+2=?","answers":["5"],"verify":{"kind":"formula","expr":"2+2","tolerance":0.01},"explanation":"Wrong"}'></div>
      <div data-widget="match-order" data-config='{"mode":"order","items":["OnlyOne"]}'></div>
      <div data-widget="branching-scenario" data-config='{"start":"s1","nodes":{"s1":{"text":"Loop","choices":[{"label":"Again","next":"s1"},{"label":"Missing","next":"nope"}]}}}'></div>
      <aside class="notes">N</aside>
    </section>
    <section>
      <div data-widget="diagram-hotspot" data-config='{"mode":"explore","hotspots":[{"id":"dup","x":120,"y":50,"label":"X","detail":""},{"id":"dup","x":50,"y":50,"label":"Y","detail":"Ok"}]}'><svg/></div>
      <div data-widget="parametric-plot" data-config='{"xRange":[5,1],"yRange":[0,10],"params":[{"name":"constructor","min":0,"max":10,"step":1,"value":5}],"curves":[{"expr":"window + x"}]}'></div>
      <aside class="notes">N2</aside>
    </section>
  </div></div>
</body>
</html>`;

  const badVal = validateDeck(badUniversalDeck, { strict: true, profile: 'general' });
  assert.equal(badVal.ok, false);
  assert.ok(badVal.errors.some((e) => /2 interactive exercises/i.test(e)), 'validate.mjs must enforce 1 exercise/slide on match-order + branching-scenario');
  assert.ok(badVal.errors.some((e) => /cloze blank count/i.test(e)), 'validate.mjs must catch cloze placeholder vs blank count mismatch');

  const badLogic = checkDeckLogic(badUniversalDeck, { verifiers: [universalVerifier] });
  assert.equal(badLogic.ok, false);
  for (const pat of [
    /cloze blank count/i,
    /verify\.kind="formula"/i,
    /match-order/i,
    /diagram-hotspot.*x/i,
    /duplicate hotspot id/i,
    /0 reachable terminal/i,
    /doesnotexist|existing key/i,
    /Forbidden identifier|xRange/i
  ]) {
    const safePat = pat.source.includes('doesnotexist') ? /existing key in "nodes"/i : pat;
    assert.ok(badLogic.errors.some((e) => safePat.test(e)), `Expected error matching ${safePat} in: ${badLogic.errors.join(' | ')}`);
  }
});




