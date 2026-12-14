# Kế hoạch dự án: Website vòng quay may mắn

> Cập nhật: 14/12/2026
> Công nghệ: Vite 8, TypeScript 7, HTML/CSS, Canvas, pnpm 12, Node 26
> Hiện trạng: đã có khung project, cấu trúc thư mục, CSS nền (reset, tokens, base) và hàm `qs()`. Chưa có tính năng nào.

## 1. Mục tiêu

Làm một website vòng quay may mắn chạy hoàn toàn trên trình duyệt:

- Vòng tròn vẽ bằng canvas, chia thành các ô chứa phần thưởng. Mũi tên ở đỉnh chỉ vào ô trúng, nút QUAY nằm ở tâm.
- Panel bên phải để thêm, sửa, xóa các ô. Vòng quay cập nhật ngay.
- Bấm QUAY: chọn kết quả trước, sau đó vòng quay chạy nhanh rồi chậm dần, dừng đúng ô trúng và thông báo cho người dùng.

Về code: dễ đọc, dễ mở rộng, phần tính toán quan trọng có test tự động.

## 2. Phạm vi

**Làm trong bản đầu tiên (v1):**

- Vòng quay vẽ từ dữ liệu, từ 2 đến 24 ô.
- Quay với kết quả được chọn trước, popup thông báo kết quả.
- Panel thêm/sửa/xóa ô, lưu vào `localStorage` để tải lại trang không bị mất.
- Dùng được trên cả máy tính và điện thoại.

**Chưa làm trong v1:**

- Server, tài khoản, đăng nhập.
- Quản lý số lượng quà thật (tồn kho).
- Đa ngôn ngữ.

## 3. Tham khảo giao diện

Ảnh mẫu là một vòng quay khuyến mãi. Các thành phần và cách làm:

| Thành phần | Trong ảnh mẫu                                                                                                | Làm bằng            |
| ---------- | ------------------------------------------------------------------------------------------------------------ | ------------------- |
| Các ô      | 16 ô xen kẽ vàng/đen. Chữ in hoa, font hẹp, chạy dọc bán kính. Chữ đen trên nền vàng, chữ trắng trên nền đen | Canvas              |
| Viền       | Vành đỏ có một hàng bóng đèn sáng                                                                            | HTML/CSS            |
| Mũi tên    | Hình giọt nước đỏ viền vàng ở đỉnh, chỉ xuống                                                                | HTML/CSS hoặc SVG   |
| Tâm        | Hình tròn đỏ viền vàng                                                                                       | `<button>` QUAY     |
| Chân đế    | Đế đỏ hình thang bên dưới                                                                                    | HTML/CSS (tùy chọn) |

Chỉ tham khảo bố cục và phong cách. Logo trong ảnh là của một thương hiệu khác, cần thay bằng nội dung của mình.

## 4. Các quyết định kỹ thuật

| #   | Quyết định                                                                                                      | Lý do                                                                                                                                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Chọn kết quả trước, animation chỉ diễn lại kết quả đó                                                           | Chỉ một hàm quyết định kết quả nên test được. Sau này chuyển việc chọn kết quả lên server thì không phải sửa animation                                                                           |
| 2   | Canvas chỉ vẽ phần xoay (các ô và chữ). Phần đứng yên làm bằng HTML/CSS                                         | Nút QUAY là `<button>` thật nên click, bàn phím, focus có sẵn. Đèn và mũi tên dễ làm hiệu ứng bằng CSS                                                                                           |
| 3   | Chỉ vẽ lại canvas khi dữ liệu hoặc kích thước thay đổi. Khi quay, xoay cả canvas bằng CSS `transform: rotate()` | Không phải vẽ lại 60 lần mỗi giây, mượt cả trên máy yếu                                                                                                                                          |
| 4   | Mọi thứ vẽ từ dữ liệu (mảng `segments`)                                                                         | Panel chỉ cần sửa dữ liệu, không đụng vào canvas                                                                                                                                                 |
| 5   | Dữ liệu đi một chiều: giao diện gọi action → store cập nhật → giao diện vẽ lại                                  | Panel, vòng quay và popup không cần biết nhau                                                                                                                                                    |
| 6   | Store không chứa góc quay                                                                                       | Góc đổi 60 lần mỗi giây. Đưa vào store sẽ làm mọi nơi theo dõi store chạy lại liên tục                                                                                                           |
| 7   | Phần tính toán (`model/`) là hàm thuần, không đụng DOM                                                          | Test bằng Vitest mà không cần trình duyệt                                                                                                                                                        |
| 8   | Lint bằng Oxlint thay cho ESLint                                                                                | `typescript-eslint` chưa hỗ trợ TypeScript 7 (kiểm tra ngày 14/12/2026: chỉ hỗ trợ TypeScript dưới 6.1). Oxlint có các luật cần thông tin kiểu qua `oxlint-tsgolint`, chạy được với TypeScript 7 |

## 5. Kiến trúc

### 5.1 Bố cục trang

```html
<main class="layout">
  <section id="wheel" aria-label="Vòng quay"></section>
  <aside id="editor" aria-label="Danh sách ô"></aside>
</main>
```

- Màn hình rộng: 2 cột, vòng quay bên trái, panel bên phải.
- Màn hình hẹp: 1 cột, panel nằm dưới vòng quay.

### 5.2 Các lớp của vòng quay

Bốn lớp chồng lên nhau trong cùng một khung vuông:

```
┌────────────────────────────────┐
│ 4. Nút QUAY ở tâm   (đứng yên) │
│ 3. Mũi tên ở đỉnh   (đứng yên) │
│ 2. Canvas: ô + chữ  (XOAY)     │
│ 1. Viền + bóng đèn  (đứng yên) │
└────────────────────────────────┘
```

```html
<div class="wheel">
  <div class="wheel__rim"><!-- các bóng đèn tạo bằng JS --></div>
  <canvas
    class="wheel__canvas"
    role="img"
    aria-label="Vòng quay gồm 8 ô: ..."
  ></canvas>
  <div class="wheel__pointer" aria-hidden="true"></div>
  <button class="wheel__spin" type="button">QUAY</button>
</div>
```

Screen reader không đọc được nội dung canvas, nên `aria-label` của canvas phải liệt kê các ô và được cập nhật mỗi khi danh sách thay đổi.

### 5.3 Dữ liệu

```ts
// features/wheel/model/wheel.types.ts
export interface Segment {
  id: string // id riêng, không dùng vị trí trong mảng
  label: string // 1–30 ký tự, đã bỏ khoảng trắng thừa
  color?: string // để trống thì tự lấy màu theo vị trí
}

export type SpinStatus = 'idle' | 'spinning' | 'result'

export interface WheelState {
  segments: readonly Segment[] // luôn có từ 2 đến 24 ô
  status: SpinStatus
  winnerId: string | null // có giá trị khi đang quay hoặc đang hiện kết quả
}

export type Rng = () => number // trả về số trong [0, 1), mặc định là Math.random
```

- Cần `id` vì khi xóa một ô, các ô phía sau bị dịch vị trí. Sửa hoặc xóa theo vị trí sẽ trúng nhầm ô.
- `color` để trống thì màu được tính theo vị trí, nhờ vậy thêm hoặc xóa ô thì màu vẫn xen kẽ đúng. Ô nào người dùng tự chọn màu thì giữ màu đó.

### 5.4 Store

`shared/lib/store.ts` là store dùng chung, khoảng 30 dòng:

```ts
createStore<T>(initial: T): {
  getState(): T
  setState(update: Partial<T> | ((state: T) => Partial<T>)): void
  subscribe(listener: (state: T, prev: T) => void): () => void // trả về hàm hủy theo dõi
}
```

Listener nhận cả state cũ để biết cái gì vừa đổi:

```ts
store.subscribe((state, prev) => {
  if (state.segments !== prev.segments) redraw()
  if (prev.status === 'idle' && state.status === 'spinning')
    void spinTo(state.winnerId)
  spinButton.disabled = state.status !== 'idle'
})
```

Để phép so sánh `state.segments !== prev.segments` hoạt động, action luôn tạo mảng mới, không sửa trực tiếp mảng cũ.

`features/wheel/model/wheel.store.ts` tạo store cho vòng quay: `createWheelStore({ segments, rng })`. Nhận `rng` qua tham số để khi test có thể truyền hàm random cho kết quả cố định.

| Action                       | Việc làm                             | Chỉ chạy khi                          |
| ---------------------------- | ------------------------------------ | ------------------------------------- |
| `addSegment(label, color?)`  | Thêm ô vào cuối                      | đang `idle`, chưa đủ 24 ô, tên hợp lệ |
| `updateSegment(id, changes)` | Sửa tên hoặc màu                     | đang `idle`, tên hợp lệ               |
| `removeSegment(id)`          | Xóa ô                                | đang `idle`, còn nhiều hơn 2 ô        |
| `resetSegments()`            | Về danh sách mặc định                | đang `idle`                           |
| `startSpin()`                | Chọn ô trúng, chuyển sang `spinning` | đang `idle`                           |
| `finishSpin()`               | Chuyển sang `result`                 | đang `spinning`                       |
| `dismissResult()`            | Về lại `idle`                        | đang `result`                         |

Điều kiện được kiểm tra ngay trong action, không dựa vào việc giao diện đã khóa nút.

### 5.5 Trạng thái và luồng quay

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> spinning: bấm QUAY (startSpin)
    spinning --> result: animation kết thúc (finishSpin)
    result --> idle: đóng popup (dismissResult)
```

| Trạng thái | Nút QUAY | Panel    | Popup |
| ---------- | -------- | -------- | ----- |
| `idle`     | bấm được | sửa được | đóng  |
| `spinning` | khóa     | khóa     | đóng  |
| `result`   | khóa     | khóa     | mở    |

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant W as Vòng quay
    participant S as Store
    participant D as Popup
    U->>W: bấm QUAY
    W->>S: startSpin()
    S->>S: pickWinner() chọn ô trúng, status = spinning
    S-->>W: báo state mới
    W->>W: tính góc dừng, quay chậm dần tới đó
    W->>S: finishSpin()
    S-->>D: status = result, mở popup với tên ô trúng
    U->>D: đóng popup
    D->>S: dismissResult(), status = idle
```

### 5.6 Cấu trúc thư mục

```
src/
├── main.ts
├── app/
│   └── bootstrap.ts                   # tạo store, mount các feature
├── features/
│   ├── wheel/                         # vòng quay: dữ liệu, vẽ, quay
│   │   ├── model/
│   │   │   ├── wheel.types.ts
│   │   │   ├── wheel.constants.ts     # số ô tối thiểu/tối đa, độ dài tên, thời gian quay
│   │   │   ├── default-segments.ts    # danh sách mặc định
│   │   │   ├── segment.ts             # tạo id, chuẩn hóa và kiểm tra tên ô
│   │   │   ├── geometry.ts            # ô nằm dưới mũi tên, góc dừng
│   │   │   ├── pick-winner.ts         # chọn ô trúng
│   │   │   ├── easing.ts              # hàm giảm tốc
│   │   │   ├── palette.ts             # màu ô theo vị trí, màu chữ
│   │   │   ├── wheel.persistence.ts   # đọc/lưu danh sách, kiểm tra dữ liệu đã lưu
│   │   │   ├── wheel.store.ts         # state + action
│   │   │   └── *.test.ts              # test đặt cạnh file được test
│   │   ├── ui/
│   │   │   ├── draw-wheel.ts          # vẽ ô + chữ lên canvas
│   │   │   ├── fit-text.ts            # thu nhỏ hoặc cắt chữ cho vừa ô
│   │   │   ├── spin-animation.ts      # requestAnimationFrame + hàm giảm tốc
│   │   │   ├── wheel-view.ts          # dựng DOM, nối với store
│   │   │   └── wheel.css
│   │   └── index.ts                   # createWheelStore, mountWheel, các type
│   ├── segment-editor/                # panel bên phải
│   │   ├── ui/
│   │   │   ├── segment-editor.ts
│   │   │   └── segment-editor.css
│   │   └── index.ts                   # mountSegmentEditor
│   └── spin-result/                   # popup thông báo kết quả
│       ├── ui/
│       │   ├── result-dialog.ts
│       │   └── result-dialog.css
│       └── index.ts                   # mountResultDialog
├── shared/
│   ├── lib/
│   │   ├── dom.ts                     # (đã có) qs()
│   │   ├── store.ts                   # createStore
│   │   └── storage.ts                 # đọc/ghi localStorage, bắt lỗi
│   └── utils/
│       └── math.ts                    # mod(), clamp()
└── styles/                            # (đã có) reset, tokens, base
```

Quy tắc phụ thuộc:

- `segment-editor` và `spin-result` chỉ dùng những gì `features/wheel/index.ts` export ra.
- `wheel` không import feature nào khác.
- `shared/` không import `features/`.

`app/bootstrap.ts` khi làm xong sẽ trông như sau:

```ts
export function bootstrap(): void {
  const store = createWheelStore({
    segments: loadSavedSegments() ?? DEFAULT_SEGMENTS,
  })
  mountWheel(qs('#wheel'), { store })
  mountSegmentEditor(qs('#editor'), { store })
  mountResultDialog(document.body, { store })
  saveSegmentsOnChange(store)
}
```

## 6. Quy ước góc và công thức

Đây là phần dễ sai nhất, cần thống nhất trước khi code.

- **Đơn vị:** dùng độ trong `model/` cho dễ đọc và dễ test. Chỉ đổi sang radian khi gọi API của canvas: `rad = deg * Math.PI / 180`.
- **Hướng:** trong canvas, góc 0° chỉ sang phải (hướng 3 giờ) và góc tăng theo chiều kim đồng hồ, vì trục y hướng xuống. CSS `rotate()` với góc dương cũng xoay theo chiều kim đồng hồ, nên hai bên khớp nhau.
- **Mũi tên:** đứng yên ở đỉnh, tức góc -90° (hướng 12 giờ).
- **Ký hiệu:** `n` là số ô, `s = 360 / n` là độ rộng một ô, `rotation` là góc xoay hiện tại của canvas (tăng dần qua mỗi lần quay, có thể lớn hơn 360).
- **Vẽ:** ô thứ `i` (đếm từ 0) vẽ từ góc `-90 - s/2 + i*s` đến `-90 - s/2 + (i+1)*s`. Lùi nửa ô để khi chưa xoay, mũi tên chỉ đúng giữa ô 0.

```ts
// Toán tử % của JS giữ dấu âm (-30 % 360 === -30), nên cần hàm mod riêng (đặt trong shared/utils/math.ts)
export const mod = (a: number, n: number): number => ((a % n) + n) % n

// Ô đang nằm dưới mũi tên khi canvas đã xoay một góc `rotation`
export function segmentIndexAtAngle(rotation: number, n: number): number {
  const s = 360 / n
  return mod(Math.floor(0.5 - rotation / s), n)
}

// Góc dừng để mũi tên chỉ vào ô `k`, xuất phát từ góc hiện tại `from`
export function computeTargetAngle(
  from: number,
  k: number,
  n: number,
  rng: Rng,
  extraTurns = 6,
): number {
  const s = 360 / n
  const margin = 0.1 // chừa 10% độ rộng ô ở mỗi mép
  const jitter = (rng() - 0.5) * (1 - 2 * margin) * s // điểm dừng ngẫu nhiên trong ô
  const target = mod(-k * s + jitter, 360) // góc cần đạt, trong [0, 360)
  const forward = mod(target - from, 360) // quãng còn thiếu theo chiều kim đồng hồ
  return from + extraTurns * 360 + forward
}
```

Điều kiện đúng, dùng làm test: với mọi `n`, `k`, `from` thì `segmentIndexAtAngle(computeTargetAngle(from, k, n, rng), n) === k`.

**Animation:**

```ts
const easeOutQuart = (t: number): number => 1 - (1 - t) ** 4

// Mỗi frame, requestAnimationFrame gọi lại với thời điểm hiện tại `now`
const t = Math.min((now - startTime) / duration, 1) // tiến độ từ 0 đến 1 theo thời gian thật
const rotation = from + (to - from) * easeOutQuart(t)
canvas.style.transform = `rotate(${rotation}deg)`
// t === 1: dừng animation, gọi finishSpin()
```

| Thông số       | Bình thường    | Khi người dùng bật giảm chuyển động |
| -------------- | -------------- | ----------------------------------- |
| Thời gian quay | 5–7 giây       | khoảng 1 giây                       |
| Số vòng thêm   | 5–8            | 1                                   |
| Hàm giảm tốc   | `easeOutQuart` | `easeOutQuart`                      |

Sau mỗi lần quay, đặt lại góc về `mod(rotation, 360)` để con số không lớn dần. Hình ảnh không thay đổi vì hai góc trùng nhau, với điều kiện canvas không có CSS `transition`.

**Vẽ chữ:**

- Chữ chạy dọc bán kính, đầu chữ hướng vào tâm, cuối chữ sát viền (`textAlign = 'right'`), giống nhau ở mọi ô. Ảnh mẫu lật chữ ở nửa bên trái cho dễ đọc, nhưng vòng quay dừng ở góc bất kỳ nên sau khi quay việc lật không còn tác dụng.
- Cỡ chữ bị giới hạn bởi cả chiều dài bán kính lẫn độ rộng ô (càng nhiều ô thì ô càng hẹp). Cách làm: đo bằng `measureText` và thu nhỏ dần tới cỡ tối thiểu. Vẫn dài thì cắt bớt và thêm "…".
- Màu chữ: nền sáng thì chữ đen, nền tối thì chữ trắng (tính độ sáng của màu nền).

**Màu ô** khi người dùng không tự chọn (`segment.color ?? autoColor(i, n)`):

```ts
export function autoColor(index: number, count: number): string {
  if (count % 2 === 1 && index === count - 1) return COLOR_THIRD // ô cuối khi số ô lẻ
  return index % 2 === 0 ? COLOR_YELLOW : COLOR_DARK
}
```

**Canvas nét trên màn hình độ phân giải cao:**

```ts
const dpr = window.devicePixelRatio || 1
canvas.width = Math.round(size * dpr) // size: kích thước hiển thị, đơn vị CSS px
canvas.height = Math.round(size * dpr)
ctx.setTransform(dpr, 0, 0, dpr, 0, 0) // từ đây vẽ theo đơn vị CSS px
```

## 7. Lộ trình

| Giai đoạn | Nội dung                          | Kết quả                                | Trạng thái |
| --------- | --------------------------------- | -------------------------------------- | ---------- |
| 0         | Công cụ: Prettier, Oxlint, Vitest | `pnpm check` chạy được                 | Xong       |
| 1         | Vòng quay tĩnh                    | Vòng quay giống ảnh mẫu, vẽ từ dữ liệu | Chưa làm   |
| 2         | Quay                              | Dừng đúng ô đã chọn, có popup kết quả  | Chưa làm   |
| 3         | Panel bên phải                    | Thêm/sửa/xóa ô, lưu `localStorage`     | Chưa làm   |
| 4         | Hoàn thiện (tùy chọn)             | Hiệu ứng, âm thanh, tính năng phụ      | Chưa làm   |
| 5         | Đưa lên mạng                      | Có link công khai                      | Chưa làm   |

Làm quay (giai đoạn 2) trước panel (giai đoạn 3) vì quay là phần cốt lõi và nhiều toán nhất. Làm sớm thì sớm có bản chạy được, và khi làm panel đã biết phải khóa panel trong lúc quay.

### Giai đoạn 0: Công cụ

Mục tiêu: có sẵn format, lint, test trước khi viết logic.

- [x] Prettier: cài `prettier`. Tạo `.prettierrc` với `{ "semi": false, "singleQuote": true }` cho khớp style code mẫu của Vite. Tạo `.prettierignore` bỏ qua `pnpm-lock.yaml` và `.github/modernize` (thư mục do một extension VS Code tạo; Prettier không đọc file `.gitignore` nằm trong thư mục con). `node_modules` và `dist` đã được bỏ qua nhờ `.gitignore` ở thư mục gốc.
- [x] Oxlint: cài `oxlint` và `oxlint-tsgolint`, tạo file cấu hình bằng `oxlint --init`, thêm `"options": { "typeAware": true }` vào `.oxlintrc.json` để có luật `no-floating-promises` (bắt lỗi quên `await`).
- [x] Vitest: cài `vitest`. Không cần file cấu hình, Vitest tự đọc `vite.config.ts`. Test trong `model/` chạy ở môi trường Node, không cần DOM.
- [x] `tsconfig.json`: bật `noUncheckedIndexedAccess`. Khi đó `segments[i]` có kiểu `Segment | undefined`, buộc phải xử lý trường hợp không có phần tử.
- [x] Thêm script vào `package.json`:
  ```jsonc
  "typecheck": "tsc",
  "lint": "oxlint",
  "lint:fix": "oxlint --fix",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "test": "vitest",
  "test:run": "vitest run --passWithNoTests", // không có file test nào thì vitest run mặc định báo lỗi
  "check": "pnpm typecheck && pnpm lint && pnpm format:check && pnpm test:run"
  ```
- [x] `.vscode/extensions.json` gợi ý các extension `esbenp.prettier-vscode`, `oxc.oxc-vscode`, `vitest.explorer`. `.vscode/settings.json` bật format khi lưu và dùng xuống dòng LF cho file mới. File này bị `.gitignore` bỏ qua nên chỉ nằm trên máy.
- [x] Tạo `.nvmrc` chứa `26`.

**Xong khi:** `pnpm check` chạy qua. Lưu file thì code tự format. Viết thử một lỗi quên `await` thì VS Code gạch chân.

### Giai đoạn 1: Vòng quay tĩnh

Mục tiêu: vòng quay giống ảnh mẫu, vẽ từ dữ liệu, chưa quay được.

Logic (`model/`):

- [ ] `shared/utils/math.ts`: `mod()`, `clamp()` + test.
- [ ] `wheel.types.ts` và `wheel.constants.ts` (`MIN_SEGMENTS = 2`, `MAX_SEGMENTS = 24`, `MAX_LABEL_LENGTH = 30`).
- [ ] `default-segments.ts`: 8 ô mẫu.
- [ ] `geometry.ts`: `segmentIndexAtAngle()` + test.
- [ ] `palette.ts`: màu ô theo vị trí, màu chữ theo nền + test không có hai ô kề nhau cùng màu.
- [ ] `shared/lib/store.ts`: `createStore()` + test.
- [ ] `wheel.store.ts`: tạo store với `segments` và `status`.

Giao diện (`ui/`):

- [ ] `index.html`: thay `<div id="app">` bằng bố cục `#wheel` và `#editor` (mục 5.1).
- [ ] Bố cục trang: 2 cột trên màn hình rộng, 1 cột trên màn hình hẹp.
- [ ] Font: chọn một font chữ hẹp có hỗ trợ tiếng Việt (Oswald hoặc Barlow Condensed), cài bằng gói `@fontsource` để tự host.
- [ ] `wheel.css`: khung vuông co giãn theo màn hình (`aspect-ratio: 1`), viền đỏ, bóng đèn, mũi tên, nút QUAY ở tâm. Thêm các màu mới vào `styles/tokens.css`.
- [ ] `fit-text.ts`: thu nhỏ hoặc cắt chữ cho vừa ô.
- [ ] `draw-wheel.ts`: vẽ các ô, đường chia giữa các ô, chữ.
- [ ] `wheel-view.ts`: dựng DOM theo mục 5.2. Nhân kích thước canvas với `devicePixelRatio`. Vẽ lại khi khung đổi kích thước (`ResizeObserver`). Chờ font tải xong mới vẽ.
- [ ] `features/wheel/index.ts` export `mountWheel`, gọi trong `bootstrap.ts`.

**Xong khi:**

- Đổi danh sách mặc định thành 2, 3, 5, 8, 16, 24 ô đều vẽ đúng, không có hai ô kề nhau cùng màu.
- Tên dài và tiếng Việt có dấu hiển thị đủ, không tràn ra ngoài ô.
- Zoom trình duyệt 200% chữ vẫn nét.

### Giai đoạn 2: Quay

Mục tiêu: bấm QUAY thì vòng quay dừng đúng ô đã chọn và hiện popup.

Logic (`model/`):

- [ ] `pick-winner.ts`: `pickWinner(segments, rng)` + test.
- [ ] `geometry.ts`: `computeTargetAngle()` + test 1000 trường hợp ngẫu nhiên (mục 6).
- [ ] `easing.ts`: `easeOutQuart()` + test.
- [ ] `wheel.store.ts`: thêm `winnerId`, `startSpin()`, `finishSpin()`, `dismissResult()` + test chuyển trạng thái (không quay khi đang quay, không bỏ qua bước nào).

Giao diện (`ui/`):

- [ ] `spin-animation.ts`: chạy bằng `requestAnimationFrame`, tính theo thời gian thật, trả về `Promise` hoàn tất khi vòng quay dừng. Rút ngắn khi người dùng bật giảm chuyển động (`prefers-reduced-motion`).
- [ ] `wheel-view.ts`: bấm nút thì gọi `startSpin()`. Khi `status` chuyển sang `spinning` thì tính góc và chạy animation, xong gọi `finishSpin()`. Khóa nút khi không ở `idle`. Sau mỗi lần quay đặt lại góc về khoảng `[0, 360)`.
- [ ] `spin-result`: popup bằng thẻ `<dialog>` mở bằng `showModal()`, hiện tên ô trúng. Lắng nghe sự kiện `close` để gọi `dismissResult()`, vì người dùng có thể bấm Esc thay cho nút Đóng. Đóng xong thì focus lại nút QUAY.

**Xong khi:**

- Quay 20 lần liên tiếp, lần nào mũi tên cũng chỉ đúng ô ghi trong popup, không lần nào dừng trên vạch chia.
- Lần quay sau bắt đầu từ chỗ lần trước dừng, không bị giật.
- Bấm QUAY liên tục trong lúc đang quay không gây lỗi.
- Dùng được hoàn toàn bằng bàn phím: Tab tới nút, Enter để quay, Esc để đóng popup.

### Giai đoạn 3: Panel bên phải

Mục tiêu: thêm/sửa/xóa ô, vòng quay cập nhật ngay, tải lại trang không mất dữ liệu.

Logic (`model/`):

- [ ] `segment.ts`: `createId()` (dùng `crypto.randomUUID()` nếu có, không thì tự tạo id), chuẩn hóa tên (bỏ khoảng trắng thừa), kiểm tra tên (không rỗng, tối đa 30 ký tự) + test.
- [ ] `wheel.store.ts`: `addSegment`, `updateSegment`, `removeSegment`, `resetSegments` + test giới hạn 2–24 ô và khóa khi đang quay.
- [ ] `shared/lib/storage.ts`: đọc/ghi JSON, bắt lỗi (`localStorage` có thể báo lỗi ở chế độ duyệt riêng tư).
- [ ] `wheel.persistence.ts`: kiểm tra dữ liệu đọc được. Sai cấu trúc hoặc sai số lượng ô thì bỏ qua và dùng danh sách mặc định. Lưu với key có số phiên bản, ví dụ `lucky-wheel:segments:v1`. Kèm test với dữ liệu hỏng.

Giao diện (`ui/`):

- [ ] Form thêm ô: ô nhập tên, chọn màu, nút Thêm (nhấn Enter cũng thêm được). Hiện số ô hiện tại, ví dụ "8/24".
- [ ] Danh sách ô: mỗi dòng có chọn màu, ô nhập tên, nút Xóa.
- [ ] Cập nhật store ở sự kiện `change` (khi người dùng rời ô nhập), không phải mỗi lần gõ phím.
- [ ] Render theo `id`: giữ nguyên dòng cũ và chỉ cập nhật giá trị, chỉ tạo hoặc xóa dòng khi thêm hoặc xóa ô. Nếu xóa đi vẽ lại cả danh sách thì ô nhập đang được focus sẽ mất focus.
- [ ] Bọc panel trong `<fieldset>`. Đặt `disabled` cho fieldset khi đang quay là khóa hết các ô nhập và nút bên trong.
- [ ] Khóa nút Thêm khi đủ 24 ô, khóa nút Xóa khi còn 2 ô. Hiện thông báo lỗi cạnh ô nhập khi tên không hợp lệ.
- [ ] Nút "Khôi phục mặc định".
- [ ] Hiển thị tên ô bằng `textContent` hoặc `value`, không dùng `innerHTML`.
- [ ] Cập nhật `aria-label` của canvas khi danh sách đổi.
- [ ] Thử trên điện thoại thật: chạy `pnpm dev --host`, rồi mở địa chỉ IP của máy tính trên điện thoại (cùng mạng Wi-Fi).

**Xong khi:**

- Thêm, sửa, xóa ô thì vòng quay cập nhật ngay.
- Tải lại trang (F5) danh sách vẫn còn.
- Sửa dữ liệu trong `localStorage` thành dữ liệu rác rồi tải lại trang: web vẫn chạy với danh sách mặc định.
- Trên điện thoại, panel nằm dưới vòng quay và dùng được.

### Giai đoạn 4: Hoàn thiện (tùy chọn)

Mỗi mục độc lập, làm theo thứ tự ưu tiên:

- [ ] Đèn viền nhấp nháy, nháy nhanh hơn khi đang quay (CSS animation).
- [ ] Mũi tên rung nhẹ mỗi khi lướt qua một vạch chia (tính từ góc ở mỗi frame).
- [ ] Âm thanh "tách" khi qua vạch chia và âm thanh khi trúng (Web Audio API). Trình duyệt chỉ cho phát âm thanh sau khi người dùng bấm, nên chỉ phát sau cú bấm QUAY.
- [ ] Pháo giấy khi hiện kết quả (thư viện `canvas-confetti`, import động để không làm chậm lần tải trang đầu).
- [ ] Chân đế dưới vòng quay.
- [ ] Tùy chọn "xóa ô vừa trúng", dùng khi bốc thăm không trùng.
- [ ] Lịch sử các lần quay.
- [ ] Tỉ lệ trúng riêng cho từng ô (`weight`). Ảnh mẫu lặp "Khẩu trang 70K" ở 6/16 ô để tăng tỉ lệ trúng; có `weight` thì không cần lặp ô.

### Giai đoạn 5: Đưa lên mạng

- [ ] Kiểm tra bản build: `pnpm build` rồi `pnpm preview`.
- [ ] Thay favicon (đang là logo Vite), thêm meta description và ảnh xem trước khi chia sẻ link (Open Graph).
- [ ] Chọn nơi host. Vercel, Netlify, Cloudflare Pages: kết nối repo GitHub là tự build và deploy mỗi lần push. GitHub Pages: miễn phí, nhưng phải đặt `base: '/Lucky-Wheel/'` (tên repo) trong `vite.config.ts` và tạo workflow GitHub Actions để build.
- [ ] Chạy Lighthouse trong Chrome DevTools, sửa các lỗi về hiệu năng và accessibility.

**Xong khi:** có link công khai, mở được trên cả máy tính và điện thoại.

## 8. Kế hoạch test

Test tự động bằng Vitest cho phần logic:

| File                   | Cần kiểm tra                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `math.ts`              | `mod()` đúng với số âm và số rất lớn                                                                                                                                                        |
| `geometry.ts`          | Góc 0 thì mũi tên chỉ ô 0. Xoay thêm một ô theo chiều kim đồng hồ thì chỉ ô `n-1`. Góc âm và góc nhiều vòng vẫn đúng. 1000 trường hợp ngẫu nhiên của `computeTargetAngle()` đều dừng đúng ô |
| `pick-winner.ts`       | `rng` trả 0 thì trúng ô đầu, trả 0.999 thì trúng ô cuối. Cho `rng` trả lần lượt các giá trị cách đều nhau thì mỗi ô trúng số lần bằng nhau                                                  |
| `palette.ts`           | Với 2–24 ô, không có hai ô kề nhau cùng màu, kể cả ô cuối với ô đầu                                                                                                                         |
| `segment.ts`           | Bỏ khoảng trắng thừa. Tên rỗng hoặc dài quá 30 ký tự bị từ chối                                                                                                                             |
| `wheel.store.ts`       | Không thêm quá 24 ô, không xóa xuống dưới 2 ô. Không sửa và không quay khi đang quay. Trạng thái chuyển đúng thứ tự `idle → spinning → result → idle`                                       |
| `wheel.persistence.ts` | JSON hỏng, sai kiểu, thiếu trường, sai số lượng ô đều bị bỏ qua                                                                                                                             |
| `easing.ts`            | `easeOutQuart(0) = 0`, `easeOutQuart(1) = 1`, giá trị tăng dần                                                                                                                              |

Kiểm tra bằng tay cho phần giao diện:

- [ ] Vẽ đúng với 2, 3, 5, 8, 16, 24 ô, với tên dài và tiếng Việt có dấu.
- [ ] Chữ nét khi zoom 200%.
- [ ] Giao diện ổn ở màn hình rộng 360px và màn hình máy tính.
- [ ] Dùng được hoàn toàn bằng bàn phím.
- [ ] Bật giả lập giảm chuyển động (Chrome DevTools → Rendering → Emulate CSS media feature `prefers-reduced-motion`) thì vòng quay quay ngắn lại.

## 9. Lỗi dễ mắc

| Lỗi                                                                                              | Cách tránh                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Mũi tên chỉ lệch 90° so với ô trúng                                                              | Góc 0 của canvas ở hướng 3 giờ, mũi tên ở 12 giờ. Theo đúng quy ước ở mục 6, mọi chỗ dùng chung `segmentIndexAtAngle()` |
| `%` của JS trả về số âm                                                                          | Dùng `mod()`                                                                                                            |
| Lần quay thứ hai bị giật                                                                         | Mỗi lần quay bắt đầu từ góc hiện tại, không đặt lại về 0                                                                |
| Dừng ngay trên vạch chia, không biết trúng ô nào                                                 | Chừa 10% độ rộng ô ở mỗi mép khi chọn điểm dừng                                                                         |
| Số ô lẻ thì ô đầu và ô cuối cùng màu, nằm sát nhau                                               | Ô cuối dùng màu thứ ba                                                                                                  |
| Chữ hiện bằng font mặc định                                                                      | Canvas không tự vẽ lại khi font tải xong. Chờ `document.fonts.load(...)` rồi mới vẽ                                     |
| Canvas bị mờ                                                                                     | Nhân kích thước canvas với `devicePixelRatio`                                                                           |
| Màn hình 144Hz quay nhanh hơn màn 60Hz                                                           | Tính tiến độ theo thời gian, không cộng góc theo từng frame                                                             |
| Ô nhập trong panel mất focus khi đang sửa                                                        | Render theo `id`, không vẽ lại cả danh sách                                                                             |
| Tên ô chứa mã HTML bị chạy (XSS)                                                                 | Hiển thị bằng `textContent` hoặc `value`, không dùng `innerHTML`                                                        |
| Bấm Esc đóng popup nhưng app vẫn kẹt ở `result`                                                  | Lắng nghe sự kiện `close` của `<dialog>`, không chỉ nút Đóng                                                            |
| `crypto.randomUUID` không tồn tại khi mở bằng `http://` qua địa chỉ IP (lúc thử trên điện thoại) | `createId()` có cách tạo id dự phòng                                                                                    |
| `localStorage` báo lỗi hoặc chứa dữ liệu hỏng                                                    | Bọc `try/catch`, kiểm tra dữ liệu, dùng danh sách mặc định                                                              |
| Đặt lại góc sau khi quay thì canvas quay ngược lại                                               | Không đặt CSS `transition` cho canvas, animation chỉ chạy bằng JS                                                       |

## 10. Hướng phát triển sau v1

- **Kết quả do server quyết định**, bắt buộc nếu có quà thật có giá trị. Khi bấm QUAY, vòng quay chạy đều trong lúc chờ API trả kết quả, có kết quả rồi mới giảm tốc về ô trúng. Server giữ danh sách ô và số lượng quà. Phía trình duyệt chỉ cần thay chỗ gọi `pickWinner()`, phần vẽ giữ nguyên.
- **Chế độ người tổ chức và người chơi:** người chơi chỉ được quay, người tổ chức mới được sửa danh sách.
- **Nhập nhanh** nhiều ô một lúc (mỗi dòng một ô) và chia sẻ danh sách qua link.
- **Test end-to-end** bằng Playwright, và CI bằng GitHub Actions để chạy `pnpm check` mỗi lần push.

## 11. Câu hỏi cần chốt

1. Ai dùng panel: người chơi tự sửa danh sách, hay chỉ người tổ chức?
2. Có quà thật có giá trị không? Nếu có thì cần làm server (ngoài phạm vi v1).
3. Có cần tỉ lệ trúng khác nhau giữa các ô không?
4. Bộ màu và font chính thức: giữ theo ảnh mẫu (đỏ, vàng, đen) hay dùng bộ riêng?
5. Host ở đâu: GitHub Pages, Vercel, Netlify hay Cloudflare Pages?

## 12. Quy ước làm việc

- Mỗi giai đoạn làm trên một branch riêng (ví dụ `feat/static-wheel`), xong thì merge vào `main`.
- Commit nhỏ, đặt tên theo Conventional Commits: `feat:`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`.
- Chạy `pnpm check` trước khi commit.
- Tên file `kebab-case`, toàn chữ thường. Import kèm đuôi `.ts`. File test đặt cạnh file được test.
- Mỗi phần giao diện viết theo mẫu `mountX(root, deps)` trả về `{ destroy }`. Mọi event listener gắn với một `AbortController` để `destroy()` gỡ hết một lần.
- Đánh dấu `[x]` vào checklist trong file này khi xong từng việc, và cập nhật cột "Trạng thái" ở mục 7.
