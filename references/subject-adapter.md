# Mở rộng theo Môn học (Subject Adapter Seam)

Kiến trúc v5 tách biệt phần lõi trình chiếu (`runtime/js/core/`) khỏi các widget chuyên ngành (`runtime/js/widgets/<subject>/`). Nhờ ranh giới này, giảng viên hoặc kỹ sư có thể bổ sung môn học mới (Vật lý, Giải tích, Tin học, Điều khiển tự động) mà không cần sửa `runtime/js/core/` hay `scripts/build.mjs`.

## 1. Cấu trúc thư mục theo môn

```text
runtime/js/
├── core/                  # Giữ nguyên: registry, reveal-init, menu-patch, quiz-engine, random-picker, toolbar
└── widgets/
    ├── dtso/              # 17 widget môn Điện tử số (mặc định)
    ├── physics/           # Ví dụ mở rộng: định luật Ohm, dao động điều hòa, mạch RLC
    ├── calculus/          # Ví dụ mở rộng: đồ thị đạo hàm, tích phân Riemann SVG
    └── cs/                # Ví dụ mở rộng: mô phỏng sắp xếp, cây nhị phân
```

## 2. Hợp đồng đăng ký `EduWidgets.register(name, spec)`

Mọi widget môn học mới đăng ký trực tiếp vào `window.EduWidgets` (định nghĩa tại `runtime/js/core/registry.js`):

- `name`: chuỗi kebab-case duy nhất (đặt tiền tố ngắn theo môn nếu có khả năng trùng tên, ví dụ `phy-ohm-slider`).
- `spec.mount(el, config)`: hàm dựng DOM/SVG nội tuyến bên trong `el` từ đối tượng `config` đã giải mã từ `data-config`. Dùng biến CSS (`var(--bg-card)`, `var(--accent)`, `var(--text-primary)`) để tự thích ứng Sáng/Tối và không gửi yêu cầu mạng ngoài.
- `spec.meta`: đối tượng `{ group, title, description, configExample }` để lệnh `node scripts/build.mjs --generate-catalog` tự tổng hợp vào `references/widget-catalog.md`.
- **Cô lập lỗi:** `EduWidgets.mountElement` tự bọc `try/catch` quanh `mount()`; nếu JSON sai hoặc lỗi runtime, chỉ vùng widget đó hiện hộp `.widget-error`, phần còn lại của bài giảng tiếp tục chạy bình thường.

## 3. Ví dụ widget môn mới (`physics/ohm-slider.js`)

```javascript
/**
 * Đặt tại: runtime/js/widgets/physics/ohm-slider.js
 * Chạy hoàn toàn offline, không phụ thuộc thư viện CDN.
 */
(function (root) {
  'use strict';

  function mountOhm(el, cfg) {
    var rVal = Number(cfg.r) > 0 ? Number(cfg.r) : 10;
    var iVal = Number(cfg.i) >= 0 ? Number(cfg.i) : 2;

    el.innerHTML =
      '<div class="seq-sim">' +
        '<div class="seq-sim-header"><span class="seq-sim-title">Định luật Ôm: U = I · R</span></div>' +
        '<label>R (Ω): <input type="range" min="1" max="50" value="' + rVal + '" data-role="r"> <strong data-out="r"></strong></label><br>' +
        '<label>I (A): <input type="range" min="0" max="10" step="0.5" value="' + iVal + '" data-role="i"> <strong data-out="i"></strong></label>' +
        '<p style="margin-top:0.5em;">Hiệu điện thế: <strong class="fg-accent" data-out="u"></strong> V</p>' +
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
        title: 'Mô phỏng định luật Ôm',
        description: 'Kéo thanh trượt điện trở R và dòng điện I để quan sát hiệu điện thế U = I·R.',
        configExample: { r: 10, i: 2 }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
```

Cách sử dụng trong khối `@@SLIDES@@` giữ nguyên hợp đồng chuẩn:

```html
<section>
  <h2>Khảo sát định luật Ôm</h2>
  <div data-widget="phy-ohm-slider" data-config='{"r": 10, "i": 2}'></div>
  <aside class="notes">Cho học viên dự đoán U khi tăng gấp đôi R rồi kéo thanh trượt đối chiếu.</aside>
</section>
```

## 4. Quy trình 4 bước tích hợp môn học mới

1. **Tạo widget:** thêm tệp JS vào `runtime/js/widgets/<subject>/` và (nếu cần) quy tắc CSS dùng biến chủ đề vào `runtime/css/components.css`.
2. **Tái sinh danh mục & gói phân phối:** chạy `npm run catalog && npm run export` để tự động cập nhật `references/widget-catalog.md`, `TEMPLATE-offline.html`, `merge.html` và các gói Gemini/ChatGPT từ `spec.meta`.
3. **Bổ sung & chạy kiểm thử:** viết bài test xác thực hàm tính và DOM trong `scripts/tests/` (có thể bổ sung trình kiểm tra chuyên môn mới cho `scripts/check_logic.mjs`) rồi chạy `npm test`.
4. **Kiểm chứng đầu cuối:** build một bài giảng mẫu của môn mới và chạy đủ 3 cổng `scripts/validate.mjs --strict`, `scripts/check_logic.mjs` và `scripts/qa.py` trong môi trường chặn mạng ngoài.
