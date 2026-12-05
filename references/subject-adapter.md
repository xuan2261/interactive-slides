# Mở rộng theo Môn học (Subject Pack & Adapter Architecture)

Kiến trúc `v5.3.0` tách runtime thành **3 lớp độc lập** khai báo tập trung tại `runtime/packs.json` và điều phối bởi `scripts/packs.mjs`:

1. **Core (`core`):** Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, `runtime/css/theme.css`, `runtime/css/components-core.css`, `runtime/js/core/` (`registry`, `i18n`, `reveal-init`, `menu-patch`, `quiz-engine`, `random-picker`, `toolbar`).
2. **Optional Math (`katex`):** KaTeX offline, tự động giữ lại khi phát hiện delimiter toán học (`\(`, `\[`, `$$`) hoặc chỉ định `--pack katex`.
3. **Subject Packs (`dtso`, `physics`, `economics`, ...):** thư mục widget `runtime/js/widgets/<pack>/`, CSS riêng `runtime/css/components-<pack>.css` và trình kiểm chứng tùy chọn `scripts/verifiers/<pack>.mjs`. Khi build với `--pack auto`, các pack không xuất hiện trong `@@SLIDES@@` bị cắt gọn hoàn toàn (tree-shaking qua sentinel blocks).

## 1. Sơ đồ tệp cho một Subject Pack

```text
runtime/
├── packs.json                     # Manifest khai báo pack: css, js, widgets, auto-detect, verifier
├── css/
│   ├── theme.css                  # Biến màu Sáng/Tối, .deck-logo / body.has-deck-logo, .diagram-img
│   ├── components-core.css        # CSS riêng cho toolbar, quiz, random-picker (luôn nạp)
│   ├── components-dtso.css        # CSS riêng của pack Điện tử số (chỉ nạp khi dùng pack dtso)
│   └── components-<pack>.css      # CSS riêng cho pack mới (dùng biến CSS, không hardcode hex)
└── js/
    ├── core/                      # Giữ nguyên cho mọi môn (gồm EduWidgets.i18n vi/en)
    └── widgets/
        ├── dtso/                  # Pack mặc định: 17 widget Điện tử số
        └── <pack>/                # Ví dụ: physics/, economics/, law/, cs/

scripts/
├── packs.mjs                      # Đọc runtime/packs.json, dò pack tự động (--pack auto) & lọc sentinel
├── check_logic.mjs                # Điều phối kiểm chứng logic, tự động nạp verifier theo pack
└── verifiers/
    ├── dtso.mjs                   # Verifier Điện tử số (cổng, K-map, hệ đếm, 5 FF, data-verify-expr)
    └── <pack>.mjs                 # Verifier chuyên ngành tùy chọn cho pack mới
```

## 2. Khai báo pack trong `runtime/packs.json`

Mỗi pack mới đăng ký một mục trong `runtime/packs.json` để `scripts/packs.mjs`, `scripts/build.mjs`, `scripts/build_web.py` và `scripts/check_logic.mjs` tự nhận diện:

```json
{
  "physics": {
    "title": "Physics Simulations",
    "css": ["runtime/css/components-<pack>.css"],
    "files": ["runtime/js/widgets/<pack>/ohm-slider.js"],
    "widgets": ["phy-ohm-slider"],
    "exerciseWidgets": [],
    "verifier": "scripts/verifiers/<pack>.mjs"
  }
}
```

## 3. Hợp đồng đăng ký `EduWidgets.register(name, spec)`

Mọi widget mới đăng ký vào `window.EduWidgets` (`runtime/js/core/registry.js`):

- `name`: chuỗi kebab-case duy nhất (nên có tiền tố ngắn theo môn như `phy-ohm-slider`).
- `spec.mount(el, config)`: dựng DOM/SVG nội tuyến từ `config`. Dùng biến CSS (`var(--bg-card)`, `var(--accent)`, `var(--text-primary)`) để thích ứng Sáng/Tối, dùng `EduWidgets.i18n` (hoặc kiểm tra `document.documentElement.lang`) để hỗ trợ song ngữ `vi`/`en`, và **không** gửi yêu cầu mạng ngoài.
- `spec.meta`: `{ group, title, description, schema, configExample }` để `node scripts/build.mjs --generate-catalog` tự tổng hợp vào `references/widget-catalog.md`.
- **Cô lập lỗi:** `EduWidgets.mountElement` tự bọc `try/catch`; lỗi cấu hình chỉ hiện `.widget-error` tại chỗ, không làm treo slide.

### Ví dụ widget môn mới (`runtime/js/widgets/physics/ohm-slider.js`)

```javascript
(function (root) {
  'use strict';

  function mountOhm(el, cfg) {
    var lang = (document.documentElement.lang || 'vi').toLowerCase().startsWith('en') ? 'en' : 'vi';
    var rVal = Number(cfg.r) > 0 ? Number(cfg.r) : 10;
    var iVal = Number(cfg.i) >= 0 ? Number(cfg.i) : 2;
    var title = lang === 'en' ? "Ohm's Law: V = I · R" : 'Định luật Ôm: U = I · R';
    var voltLbl = lang === 'en' ? 'Voltage:' : 'Hiệu điện thế:';

    el.innerHTML =
      '<div class="phy-card">' +
        '<strong>' + title + '</strong><br>' +
        '<label>R (Ω): <input type="range" min="1" max="50" value="' + rVal + '" data-role="r"> <strong data-out="r"></strong></label><br>' +
        '<label>I (A): <input type="range" min="0" max="10" step="0.5" value="' + iVal + '" data-role="i"> <strong data-out="i"></strong></label>' +
        '<p>' + voltLbl + ' <strong class="fg-accent" data-out="u"></strong> V</p>' +
      '</div>';

    var rIn = el.querySelector('[data-role="r"]');
    var iIn = el.querySelector('[data-role="i"]');
    function update() {
      var r = parseFloat(rIn.value);
      var i = parseFloat(iIn.value);
      el.querySelector('[data-out="r"]').textContent = r + ' Ω';
      el.querySelector('[data-out="i"]').textContent = i + ' A';
      el.querySelector('[data-out="u"]').textContent = (r * i).toFixed(1);
    }
    rIn.addEventListener('input', update);
    iIn.addEventListener('input', update);
    update();
  }

  if (root.EduWidgets) {
    root.EduWidgets.register('phy-ohm-slider', {
      mount: mountOhm,
      meta: {
        group: 'physics',
        title: "Ohm's Law Slider / Mô phỏng định luật Ôm",
        description: 'Interactive V = I·R slider / Kéo thanh trượt R và I để quan sát U = I·R.',
        configExample: { r: 10, i: 2 }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
```

## 4. Quy trình 5 bước tích hợp pack môn mới

1. **Tạo widget & CSS riêng:** viết JS vào `runtime/js/widgets/<pack>/` và CSS (chỉ dùng biến chủ đề, tách khỏi `runtime/css/components-core.css`) vào `runtime/css/components-<pack>.css`.
2. **Đăng ký vào `runtime/packs.json`:** thêm khai báo pack (CSS, JS, danh sách widget, đường dẫn verifier nếu có) và gắn khối sentinel tương ứng trong `templates/deck.html` để `scripts/packs.mjs` tự động cắt gọn khi `--pack auto`.
3. **Bổ sung verifier chuyên môn (tùy chọn):** tạo mô-đun `scripts/verifiers/<pack>.mjs` xuất hàm kiểm chứng cho các widget hoặc `quiz.verify` của môn đó để `scripts/check_logic.mjs` tự nạp khi deck chứa widget thuộc pack.
4. **Tái sinh danh mục & gói web:** chạy `npm run catalog && npm run export` để cập nhật `references/widget-catalog.md`, `TEMPLATE-offline.html`, `merge.html` và gói Gemini/ChatGPT.
5. **Kiểm thử & QA đầu cuối:** thêm unit test vào `scripts/tests/`, chạy `npm test`, build bài mẫu với `--profile general --pack auto` và kiểm chứng đủ 3 cổng (`validate.mjs --strict`, `check_logic.mjs`, `qa.py` 28px & 56px).
