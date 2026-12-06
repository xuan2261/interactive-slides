#!/usr/bin/env node
/**
 * test_web_packages.mjs — Comprehensive validator for Interactive Slides v5.2.0
 * official December 2026 Web packages:
 *   1. Google Gemini Web Skill & Gemini CLI (exports/gemini-skill/)
 *   2. OpenAI ChatGPT Web Plugin & Codex (exports/chatgpt-plugin/)
 *   3. Repo Marketplace catalog (.agents/plugins/marketplace.json)
 *   4. Legacy GPTs & Gems deprecation notices + deterministic ZIP builds
 *
 * Run: node --test scripts/tests/test_web_packages.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { exportBundles, PACKAGE_VERSION, PORTABLE_SKILL_DESCRIPTION } from '../export_bundles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const PKG_VERSION = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ALLOWED_PORTABLE_FRONTMATTER_KEYS = ['description', 'license', 'metadata', 'name'];
const FORBIDDEN_CLAUDE_KEYS = [
  'when_to_use',
  'allowed-tools',
  'context',
  'agent',
  'hooks',
  'user-invocable',
  'compatibility'
];

const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Pure-Node ZIP reader with full decompression & CRC-32 verification */
function readAndVerifyZip(zipPath) {
  const buf = fs.readFileSync(zipPath);
  let eocd = -1;
  const minOff = Math.max(0, buf.length - 65557);
  for (let p = buf.length - 22; p >= minOff; p--) {
    if (buf.readUInt32LE(p) === 0x06054b50) {
      eocd = p;
      break;
    }
  }
  assert.notEqual(eocd, -1, `Invalid ZIP (missing EOCD): ${zipPath}`);

  const totalEntries = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  let pos = cdOffset;
  const files = new Map();

  for (let i = 0; i < totalEntries; i++) {
    assert.equal(buf.readUInt32LE(pos), 0x02014b50, `Invalid Central Directory signature at entry ${i}`);
    const method = buf.readUInt16LE(pos + 10);
    const expectedCrc = buf.readUInt32LE(pos + 16);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;

    assert.ok(!name.includes('\\'), `ZIP entry must use POSIX '/' paths: ${name}`);
    assert.ok(!name.startsWith('/'), `ZIP entry must not have leading '/': ${name}`);

    assert.equal(buf.readUInt32LE(localOffset), 0x04034b50, `Invalid Local File Header for ${name}`);
    const lfhNameLen = buf.readUInt16LE(localOffset + 26);
    const lfhExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
    const compSlice = buf.subarray(dataStart, dataStart + compSize);

    let raw;
    if (method === 0) {
      raw = Buffer.from(compSlice);
    } else if (method === 8) {
      raw = zlib.inflateRawSync(compSlice);
    } else {
      assert.fail(`Unsupported ZIP compression method ${method} for ${name}`);
    }

    assert.equal(raw.length, uncompSize, `Uncompressed size mismatch for ${name}`);
    assert.equal(crc32(raw), expectedCrc, `CRC-32 mismatch for ${name}`);
    files.set(name, raw);
  }

  return files;
}

/** Verify exported reference markdown has zero CLI leaks, phantom flags, repo-only paths, or broken backticks */
function assertCleanExportedReference(refTxt, label) {
  assert.ok(
    !/extract_source\.py|build\.mjs|validate\.mjs|check_logic\.mjs|qa\.py|node scripts\//i.test(refTxt),
    `Local Node CLI reference leaked in ${label}`
  );
  assert.ok(!/--outline\b|--strict\b|--generate-catalog\b/i.test(refTxt), `Phantom CLI flag leaked in ${label}`);
  assert.ok(!/templates\/deck\.html|runtime\/css\/theme\.css|work\/images\//i.test(refTxt), `Repo-only path leaked in ${label}`);
  assert.ok(!/Quy tắc #9/i.test(refTxt), `Misattributed Rule #9 leaked in ${label}`);

  let inFence = false;
  const lines = String(refTxt).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const backticks = (line.match(/`/g) || []).length;
    assert.equal(backticks % 2, 0, `Unbalanced backticks in ${label}:${i + 1}: ${line}`);
  }
}

/** Verify exported merge.html includes slide-NN-img-MM aliases, ZIP-bomb caps, H1/H2 XSS guards, v5.3+ sentinel stripping, chunked append UI, and dynamic version */
function assertHardenedMergeHtml(mergeHtml, label) {
  assert.ok(mergeHtml.includes(`v${PKG_VERSION}`), `${label} must display dynamic version v${PKG_VERSION}`);
  assert.ok(!/Interactive Slides v5\.1|Template v5\.1|GPTs\/Gems/.test(mergeHtml), `${label} must not contain stale v5.1 or GPTs/Gems labels`);
  assert.ok(mergeHtml.includes('MAX_ENTRIES'), `${label} must enforce MAX_ENTRIES ZIP-bomb cap`);
  assert.ok(mergeHtml.includes('MAX_TOTAL_BYTES'), `${label} must enforce MAX_TOTAL_BYTES ZIP-bomb cap`);
  assert.ok(mergeHtml.includes('MAX_ENTRY_BYTES'), `${label} must enforce MAX_ENTRY_BYTES ZIP-bomb cap`);
  assert.ok(mergeHtml.includes('MAX_XML_ENTRY_BYTES'), `${label} must enforce MAX_XML_ENTRY_BYTES cap`);
  assert.ok(mergeHtml.includes('ppt/presentation.xml'), `${label} must parse ppt/presentation.xml for slide-NN-img-MM aliases`);
  assert.ok(mergeHtml.includes("'slide-'") && mergeHtml.includes("'-img-'"), `${label} must generate slide-NN-img-MM aliases`);
  assert.ok(mergeHtml.includes('imagedata'), `${label} must support <v:imagedata r:id> alias ordering`);
  assert.ok(mergeHtml.includes('btnPreview.disabled'), `${label} must disable btnPreview on fatal errors`);
  assert.ok(mergeHtml.includes('stripSentinelBlock'), `${label} must include stripSentinelBlock helper for KaTeX/Universal/DTSo/Logo`);
  assert.ok(mergeHtml.includes('UNIVERSAL_WIDGET_SET') && mergeHtml.includes('usesUniversalPack'), `${label} must include universal pack detection`);
  assert.ok(mergeHtml.includes('logoMode'), `${label} must include #logoMode selector`);
  assert.ok(mergeHtml.includes('@@META@@'), `${label} must support optional @@META@@ marker`);
  assert.ok(mergeHtml.includes('data-config') && mergeHtml.includes('JSON.parse'), `${label} must validate widget data-config JSON`);
  assert.ok(mergeHtml.includes('scanHtmlTags') && mergeHtml.includes('stripHtmlComments'), `${label} must use HTML5 scanHtmlTags for H1/M1`);
  assert.ok(mergeHtml.includes('assertSafeSvgBytes'), `${label} must enforce multi-encoding assertSafeSvgBytes for H2`);
  assert.ok(mergeHtml.includes('btnAppendPart') && mergeHtml.includes('appendPartToContent'), `${label} must include chunked append UI`);
  assert.ok(mergeHtml.includes('(detectedDtso || detectedHvhq)'), `${label} effectiveProfile must use detectedDtso (M6)`);
  const scriptMatch = mergeHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, `${label} must contain inline script`);
  assert.ok(!scriptMatch[1].includes('<!--'), `${label} inline script must not contain literal <!-- (HTML5 double-escape trap)`);
  assert.ok(!/<script\b/i.test(scriptMatch[1]), `${label} inline script must not contain literal <script`);
  assert.ok(!/<\/script/i.test(scriptMatch[1]), `${label} inline script must not contain literal </script`);
  assert.doesNotThrow(() => new Function(scriptMatch[1]), `${label} inline script must compile cleanly`);
}

/** Parse flat + 1-level nested YAML (sufficient & strict for SKILL.md frontmatter and openai.yaml) */
function parseSimpleYaml(yamlText) {
  const lines = String(yamlText).replace(/\r\n/g, '\n').split('\n');
  const root = {};
  let currentMapKey = null;

  const parseScalar = (rawVal) => {
    const v = rawVal.trim();
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (/^-?\d+(?:\.\d+)?$/.test(v)) return Number(v);
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      if (v.startsWith('"')) return JSON.parse(v);
      return v.slice(1, -1).replace(/''/g, "'");
    }
    return v;
  };

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const nested = line.match(/^  ([A-Za-z0-9_-]+):\s*(.*)$/);
    if (nested) {
      assert.ok(currentMapKey, `Unexpected indented YAML key without parent: ${line}`);
      root[currentMapKey][nested[1]] = parseScalar(nested[2]);
      continue;
    }
    const top = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    assert.ok(top, `Unparseable YAML line: ${line}`);
    const key = top[1];
    const val = top[2].trim();
    if (val === '') {
      root[key] = {};
      currentMapKey = key;
    } else {
      root[key] = parseScalar(val);
      currentMapKey = null;
    }
  }
  return root;
}

function parseSkillFrontmatter(mdText, label) {
  const m = String(mdText).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  assert.ok(m, `${label} must start with valid --- YAML frontmatter ---`);
  const fm = parseSimpleYaml(m[1]);
  const body = m[2];

  const keys = Object.keys(fm).sort();
  assert.deepEqual(
    keys,
    ALLOWED_PORTABLE_FRONTMATTER_KEYS,
    `${label} frontmatter must ONLY contain portable Agent Skills keys ${JSON.stringify(ALLOWED_PORTABLE_FRONTMATTER_KEYS)}, got ${JSON.stringify(keys)}`
  );
  for (const badKey of FORBIDDEN_CLAUDE_KEYS) {
    assert.equal(Object.prototype.hasOwnProperty.call(fm, badKey), false, `${label} must not include Claude-only key "${badKey}"`);
  }

  assert.equal(fm.name, 'interactive-slides');
  assert.equal(typeof fm.description, 'string');
  assert.ok(fm.description.startsWith('Use when'), `${label} description must start with "Use when"`);
  assert.ok(fm.description.includes('codebase walkthroughs'), `${label} description must explicitly exclude codebase walkthroughs (neg-02)`);
  assert.ok(
    fm.description.length <= 500,
    `${label} description must be <= 500 chars (got ${fm.description.length})`
  );
  assert.equal(fm.license, 'ISC');
  assert.equal(typeof fm.metadata, 'object');
  assert.equal(fm.metadata.version, PKG_VERSION);

  const lines = mdText.split(/\r?\n/).length;
  const bytes = Buffer.byteLength(mdText, 'utf8');
  assert.ok(lines <= 120, `${label} must be <= 120 lines (got ${lines})`);
  assert.ok(bytes <= 4800, `${label} must be <= 4,800 B (got ${bytes} bytes)`);

  return { fm, body };
}

test('export_bundles PACKAGE_VERSION stays in lockstep with package.json', () => {
  assert.equal(PACKAGE_VERSION, PKG_VERSION);
  assert.ok(PORTABLE_SKILL_DESCRIPTION.includes('codebase walkthroughs'));
});

test('Gemini Web Skill directory & ZIP conform to official Nov 2026 Google Gemini Skills spec', () => {
  const geminiRoot = path.join(REPO_ROOT, 'exports', 'gemini-skill');
  const skillDir = path.join(geminiRoot, 'interactive-slides');
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  const zipPath = path.join(geminiRoot, 'interactive-slides-gemini-skill.zip');

  assert.ok(fs.existsSync(skillMdPath), 'Missing exports/gemini-skill/interactive-slides/SKILL.md');
  assert.ok(fs.existsSync(zipPath), 'Missing exports/gemini-skill/interactive-slides-gemini-skill.zip');
  assert.ok(fs.existsSync(path.join(geminiRoot, 'merge.html')), 'Missing exports/gemini-skill/merge.html');
  assert.ok(fs.existsSync(path.join(geminiRoot, 'README-GEMINI.md')), 'Missing exports/gemini-skill/README-GEMINI.md');

  const skillMd = fs.readFileSync(skillMdPath, 'utf8');
  const { body } = parseSkillFrontmatter(skillMd, 'Gemini SKILL.md');
  assert.ok(body.includes('scripts/build_web.py'), 'Gemini SKILL.md must document scripts/build_web.py path');
  assert.ok(body.includes('merge.html'), 'Gemini SKILL.md must document merge.html fallback path');
  assert.ok(body.includes('part1.md part2.md'), 'Gemini SKILL.md must document chunked part1/part2 workflow');
  assert.ok(body.includes('references/authoring-contract.md'));
  assert.ok(body.includes('references/pedagogy-general.md'));
  assert.ok(body.includes('references/pedagogy-hvhq.md'));
  assert.ok(body.includes('references/widget-catalog.md'));
  assert.ok(body.includes('assets/TEMPLATE-offline.html'));

  // Validate ZIP structure: SKILL.md MUST be at ZIP root (not nested!)
  const zipFiles = readAndVerifyZip(zipPath);
  const names = Array.from(zipFiles.keys()).sort();
  assert.ok(zipFiles.has('SKILL.md'), 'SKILL.md MUST be at ZIP root for gemini.google.com Upload ZIP');
  assert.ok(!names.some((n) => n.startsWith('interactive-slides/')), 'ZIP entries must NOT be nested under interactive-slides/');

  const expectedZipEntries = [
    'SKILL.md',
    'assets/TEMPLATE-offline.html',
    'references/authoring-contract.md',
    'references/pedagogy-general.md',
    'references/pedagogy-hvhq.md',
    'references/slide-patterns.md',
    'references/widget-catalog.md',
    'scripts/build_web.py'
  ];
  assert.deepEqual(names, expectedZipEntries);

  // Verify ZIP contents match disk byte-for-byte & references are scrubbed cleanly
  for (const rel of expectedZipEntries) {
    const diskBuf = fs.readFileSync(path.join(skillDir, ...rel.split('/')));
    assert.deepEqual(zipFiles.get(rel), diskBuf, `ZIP entry ${rel} differs from disk file`);
    if (rel.startsWith('references/')) {
      assertCleanExportedReference(diskBuf.toString('utf8'), `Gemini ${rel}`);
    }
  }

  // Verify exported TEMPLATE-offline.html preserves all 4 sentinel comment pairs
  const geminiTpl = zipFiles.get('assets/TEMPLATE-offline.html').toString('utf8');
  assert.ok(geminiTpl.includes('<!-- ASSET:katex:START -->') && geminiTpl.includes('<!-- ASSET:katex:END -->'), 'Gemini TEMPLATE-offline.html must preserve ASSET:katex sentinels');
  assert.ok(geminiTpl.includes('<!-- PACK:universal:START -->') && geminiTpl.includes('<!-- PACK:universal:END -->'), 'Gemini TEMPLATE-offline.html must preserve PACK:universal sentinels');
  assert.ok(geminiTpl.includes('<!-- PACK:dtso:START -->') && geminiTpl.includes('<!-- PACK:dtso:END -->'), 'Gemini TEMPLATE-offline.html must preserve PACK:dtso sentinels');
  assert.ok(geminiTpl.includes('<!-- PROFILE:logo:START -->') && geminiTpl.includes('<!-- PROFILE:logo:END -->'), 'Gemini TEMPLATE-offline.html must preserve PROFILE:logo sentinels');
  const geminiCat = zipFiles.get('references/widget-catalog.md').toString('utf8');
  assert.ok(geminiCat.includes('23 widgets') && geminiCat.includes('parametric-plot'), 'Gemini catalog must list all 23 widgets');

  // Verify merge.html hardening & version sync
  assertHardenedMergeHtml(fs.readFileSync(path.join(geminiRoot, 'merge.html'), 'utf8'), 'Gemini merge.html');

  // Verify README-GEMINI.md covers Web upload, Gemini CLI, GitHub install, merge.html, and Gems->Skills transition
  const readme = fs.readFileSync(path.join(geminiRoot, 'README-GEMINI.md'), 'utf8');
  assert.ok(readme.includes('gemini.google.com'));
  assert.ok(readme.includes('~/.gemini/skills/interactive-slides'));
  assert.ok(readme.includes('gemini skills install https://github.com/xuan2261/interactive-slides'));
  assert.ok(readme.includes('merge.html'));
  assert.ok(readme.includes('17/11/2026'));
});

test('ChatGPT Web Plugin directory & ZIP conform to official 2026 OpenAI Agent Plugins + Skills spec', () => {
  const pluginRoot = path.join(REPO_ROOT, 'exports', 'chatgpt-plugin');
  const pluginDir = path.join(pluginRoot, 'interactive-slides');
  const zipPath = path.join(pluginRoot, 'interactive-slides-chatgpt-plugin.zip');

  assert.ok(fs.existsSync(zipPath), 'Missing exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip');
  assert.ok(fs.existsSync(path.join(pluginRoot, 'merge.html')), 'Missing exports/chatgpt-plugin/merge.html');
  assert.ok(fs.existsSync(path.join(pluginRoot, 'CHATGPT-WEB-INSTALL.md')), 'Missing CHATGPT-WEB-INSTALL.md');

  // 1. Validate portable plugin.json
  const pluginJson = JSON.parse(fs.readFileSync(path.join(pluginDir, 'plugin.json'), 'utf8'));
  assert.equal(pluginJson.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(pluginJson.name, 'interactive-slides');
  assert.equal(pluginJson.version, PKG_VERSION);
  assert.equal(pluginJson.license, 'ISC');
  assert.ok(pluginJson.extensions && pluginJson.extensions['com.openai'] && pluginJson.extensions['com.openai'].interface);
  const iface = pluginJson.extensions['com.openai'].interface;
  assert.equal(iface.displayName, 'Interactive Slides');
  assert.equal(iface.category, 'Education');
  assert.equal(iface.brandColor, '#00B8D4');
  assert.equal(iface.composerIcon, './assets/icon.png');
  assert.equal(iface.logo, './assets/logo.png');
  assert.ok(Array.isArray(iface.defaultPrompt) && iface.defaultPrompt.length >= 2);

  // 2. Validate .codex-plugin/plugin.json compatibility manifest
  const codexJson = JSON.parse(fs.readFileSync(path.join(pluginDir, '.codex-plugin', 'plugin.json'), 'utf8'));
  assert.equal(codexJson.name, 'interactive-slides');
  assert.equal(codexJson.version, PKG_VERSION);
  assert.equal(codexJson.skills, './skills/');
  assert.deepEqual(codexJson.interface, iface);

  // 3. Validate PNG icons are valid AND square >= 256x256 (IHDR)
  for (const imgRel of ['assets/icon.png', 'assets/logo.png']) {
    const imgPath = path.join(pluginDir, ...imgRel.split('/'));
    assert.ok(fs.existsSync(imgPath), `Missing ${imgRel}`);
    const imgBuf = fs.readFileSync(imgPath);
    assert.deepEqual(imgBuf.subarray(0, 8), PNG_MAGIC, `${imgRel} must be a valid PNG file`);
    assert.equal(imgBuf.subarray(12, 16).toString('ascii'), 'IHDR', `${imgRel} must start with PNG IHDR chunk`);
    const width = imgBuf.readUInt32BE(16);
    const height = imgBuf.readUInt32BE(20);
    assert.equal(width, height, `${imgRel} must be square (got ${width}x${height})`);
    assert.ok(width >= 256, `${imgRel} must be at least 256x256 (got ${width}x${height})`);
  }

  // 4. Validate skills/interactive-slides/SKILL.md
  const skillDir = path.join(pluginDir, 'skills', 'interactive-slides');
  const skillMd = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const { body } = parseSkillFrontmatter(skillMd, 'ChatGPT Plugin SKILL.md');
  assert.ok(body.includes('scripts/build_web.py'));
  assert.ok(body.includes('/mnt/data/'));
  assert.ok(body.includes('merge.html'));
  assert.ok(body.includes('references/pedagogy-general.md'));
  assert.ok(body.includes('references/pedagogy-hvhq.md'));

  // 5. Validate skills/interactive-slides/agents/openai.yaml
  const openaiYamlText = fs.readFileSync(path.join(skillDir, 'agents', 'openai.yaml'), 'utf8');
  const openaiYaml = parseSimpleYaml(openaiYamlText);
  assert.equal(openaiYaml.interface.display_name, 'Interactive Slides');
  assert.ok(typeof openaiYaml.interface.short_description === 'string' && openaiYaml.interface.short_description.length > 10);
  assert.ok(openaiYaml.interface.default_prompt.includes('$interactive-slides'));
  assert.equal(openaiYaml.policy.allow_implicit_invocation, true);

  // 6. Validate ZIP structure, integrity & scrubbed references
  const zipFiles = readAndVerifyZip(zipPath);
  const expectedZipEntries = [
    '.codex-plugin/plugin.json',
    'assets/icon.png',
    'assets/logo.png',
    'plugin.json',
    'skills/interactive-slides/SKILL.md',
    'skills/interactive-slides/agents/openai.yaml',
    'skills/interactive-slides/assets/TEMPLATE-offline.html',
    'skills/interactive-slides/references/authoring-contract.md',
    'skills/interactive-slides/references/pedagogy-general.md',
    'skills/interactive-slides/references/pedagogy-hvhq.md',
    'skills/interactive-slides/references/slide-patterns.md',
    'skills/interactive-slides/references/widget-catalog.md',
    'skills/interactive-slides/scripts/build_web.py'
  ];
  assert.deepEqual(Array.from(zipFiles.keys()).sort(), expectedZipEntries);

  for (const rel of expectedZipEntries) {
    const diskBuf = fs.readFileSync(path.join(pluginDir, ...rel.split('/')));
    assert.deepEqual(zipFiles.get(rel), diskBuf, `ChatGPT ZIP entry ${rel} differs from disk`);
    if (rel.includes('/references/')) {
      assertCleanExportedReference(diskBuf.toString('utf8'), `ChatGPT ${rel}`);
    }
  }

  // Verify exported TEMPLATE-offline.html preserves all 4 sentinel comment pairs
  const chatgptTpl = zipFiles.get('skills/interactive-slides/assets/TEMPLATE-offline.html').toString('utf8');
  assert.ok(chatgptTpl.includes('<!-- ASSET:katex:START -->') && chatgptTpl.includes('<!-- ASSET:katex:END -->'), 'ChatGPT TEMPLATE-offline.html must preserve ASSET:katex sentinels');
  assert.ok(chatgptTpl.includes('<!-- PACK:universal:START -->') && chatgptTpl.includes('<!-- PACK:universal:END -->'), 'ChatGPT TEMPLATE-offline.html must preserve PACK:universal sentinels');
  assert.ok(chatgptTpl.includes('<!-- PACK:dtso:START -->') && chatgptTpl.includes('<!-- PACK:dtso:END -->'), 'ChatGPT TEMPLATE-offline.html must preserve PACK:dtso sentinels');
  assert.ok(chatgptTpl.includes('<!-- PROFILE:logo:START -->') && chatgptTpl.includes('<!-- PROFILE:logo:END -->'), 'ChatGPT TEMPLATE-offline.html must preserve PROFILE:logo sentinels');
  const chatgptCat = zipFiles.get('skills/interactive-slides/references/widget-catalog.md').toString('utf8');
  assert.ok(chatgptCat.includes('23 widgets') && chatgptCat.includes('parametric-plot'), 'ChatGPT catalog must list all 23 widgets');

  // Verify merge.html hardening & version sync
  assertHardenedMergeHtml(fs.readFileSync(path.join(pluginRoot, 'merge.html'), 'utf8'), 'ChatGPT merge.html');

  // 7. Validate CHATGPT-WEB-INSTALL.md covers all required installation methods & GitHub URL
  const installDoc = fs.readFileSync(path.join(pluginRoot, 'CHATGPT-WEB-INSTALL.md'), 'utf8');
  assert.ok(installDoc.includes('@plugin-creator'));
  assert.ok(installDoc.includes('Import from GitHub'));
  assert.ok(installDoc.includes('https://github.com/xuan2261/interactive-slides'));
  assert.ok(installDoc.includes('.agents/plugins/marketplace.json'));
  assert.ok(installDoc.includes('codex plugin marketplace add xuan2261/interactive-slides'));
  assert.ok(installDoc.includes('codex plugin marketplace add .'));
  assert.ok(installDoc.includes('ChatGPT Projects'));
  assert.ok(installDoc.includes('references/slide-patterns.md'));
  assert.ok(installDoc.includes('interactive-slides-gemini-skill.zip'));
});

test('Root .agents/plugins/marketplace.json resolves cleanly to exports/chatgpt-plugin/interactive-slides', () => {
  const mpPath = path.join(REPO_ROOT, '.agents', 'plugins', 'marketplace.json');
  assert.ok(fs.existsSync(mpPath), 'Missing .agents/plugins/marketplace.json');

  const mp = JSON.parse(fs.readFileSync(mpPath, 'utf8'));
  assert.ok(typeof mp.name === 'string' && mp.name.length > 0);
  assert.ok(Array.isArray(mp.plugins) && mp.plugins.length >= 1);

  const entry = mp.plugins.find((p) => p.name === 'interactive-slides');
  assert.ok(entry, 'marketplace.json must include plugin "interactive-slides"');
  assert.equal(entry.source.source, 'local');
  assert.equal(entry.source.path, './exports/chatgpt-plugin/interactive-slides');
  assert.equal(entry.policy.installation, 'AVAILABLE');
  assert.equal(entry.policy.authentication, 'ON_INSTALL');
  assert.equal(entry.category, 'Education');

  const resolvedPluginDir = path.resolve(REPO_ROOT, entry.source.path);
  assert.equal(resolvedPluginDir, path.join(REPO_ROOT, 'exports', 'chatgpt-plugin', 'interactive-slides'));
  assert.ok(fs.existsSync(path.join(resolvedPluginDir, 'plugin.json')));
  assert.ok(fs.existsSync(path.join(resolvedPluginDir, '.codex-plugin', 'plugin.json')));
});

test('Legacy GPTs & Gems READMEs carry deprecation notices and exportBundles produces deterministic ZIPs', () => {
  const gptsReadme = fs.readFileSync(path.join(REPO_ROOT, 'exports', 'gpts', 'README-DEPLOY.md'), 'utf8');
  const gemsReadme = fs.readFileSync(path.join(REPO_ROOT, 'exports', 'gems', 'README-DEPLOY.md'), 'utf8');

  assert.ok(gptsReadme.slice(0, 350).includes('11/12/2026'));
  assert.ok(gptsReadme.slice(0, 350).includes('exports/chatgpt-plugin/'));
  assert.ok(gemsReadme.slice(0, 350).includes('17/11/2026'));
  assert.ok(gemsReadme.slice(0, 350).includes('exports/gemini-skill/'));

  // Re-export into an isolated temp directory and verify byte-for-byte deterministic ZIP output
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'interactive-slides-web-pkg-'));
  try {
    const res = exportBundles({ outDir: tmpDir });
    const repoGeminiZip = fs.readFileSync(
      path.join(REPO_ROOT, 'exports', 'gemini-skill', 'interactive-slides-gemini-skill.zip')
    );
    const tmpGeminiZip = fs.readFileSync(res.geminiZipPath);
    assert.deepEqual(tmpGeminiZip, repoGeminiZip, 'Gemini Skill ZIP must be byte-for-byte deterministic');

    const repoChatgptZip = fs.readFileSync(
      path.join(REPO_ROOT, 'exports', 'chatgpt-plugin', 'interactive-slides-chatgpt-plugin.zip')
    );
    const tmpChatgptZip = fs.readFileSync(res.chatgptZipPath);
    assert.deepEqual(tmpChatgptZip, repoChatgptZip, 'ChatGPT Plugin ZIP must be byte-for-byte deterministic');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
