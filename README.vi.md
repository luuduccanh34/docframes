<p align="center"><img src="assets/icon.svg" width="120" alt="Icon Docframes: các khung thiết kế nhô lên từ một cuốn sổ mở"></p>

<h1 align="center">Docframes</h1>

<p align="center">Thư viện khung thiết kế tài liệu dành cho AI.<br>AI viết một file dữ liệu, Docframes dựng thành trang tài liệu tương tác hoàn chỉnh.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1f6b58" alt="Giấy phép: MIT"></a>
  <img src="https://img.shields.io/badge/Next.js-15-0f2e27" alt="Next.js 15">
  <img src="https://img.shields.io/badge/TypeScript-strict-2b5a8c" alt="TypeScript strict">
</p>

<p align="center"><a href="README.md">English</a> · <b>Tiếng Việt</b></p>

<p align="center"><img src="assets/notebook-story.webp" width="820" alt="Một trang truyện trong sổ tay Spark: cuốn sổ 3D mở ra với bốn nhân viên ngồi ở bàn"></p>

> [!NOTE]
> Bản npm sắp được phát hành. Trong lúc chờ, hãy dùng cách [chạy từ bản clone](#chạy-từ-bản-clone).

## Vì sao có Docframes

Nhờ AI làm trang tài liệu, bạn thường nhận về một bức tường chữ, hoặc một landing page giống mọi trang khác. Docframes chia việc theo cách khác:

- **Khung lo phần thiết kế.** Bố cục, cảnh 3D, chuyển động, nền tối, điện thoại và bàn phím đều đã làm sẵn.
- **AI lo phần nội dung.** AI trả lời một bộ câu hỏi cố định, rồi điền vào một file dữ liệu có kiểu rõ ràng. Không phải viết code 3D hay CSS.
- **Bộ kiểm tra giữ cho nội dung đúng.** `docframes check` từ chối link hỏng, id không tồn tại, số liệu cộng không khớp, TODO còn sót, và chỉ cách sửa từng lỗi. Thêm `--strict` thì từ chối cả con số không có nguồn.

## Các khung

| | Khung | Dùng khi |
|---|---|---|
| <img src="assets/notebook-cover.webp" width="320" alt="Bìa sổ tay Spark"> | **Sổ tay 3D**<br>`*.notebook.ts` | Mở đầu một bộ tài liệu: bìa, mục lục, các chương có hình để thao tác, truyện pop-up và bản vẽ tách lớp |
| <img src="assets/journey.webp" width="320" alt="Mở đầu hành trình SuperMart: một thị trấn 3D có đường và xe tải"> | **Hành trình 3D**<br>`*.journey.ts` | Đi theo một mẩu dữ liệu từ đầu đến cuối, qua một thế giới 3D thu nhỏ |
| <img src="assets/diagram.webp" width="320" alt="Sơ đồ kiến trúc Spark có dữ liệu chuyển động"> | **Sơ đồ và flow từng bước**<br>`*.diagram.ts`, `*.flow.ts` | Ai làm gì, và mỗi bước xảy ra chuyện gì, kèm các dòng dữ liệu thật |

Ngoài ra còn có lịch sử phiên bản (`*.changes.ts`), ví dụ đời sống, bảng so sánh, câu hỏi ôn tập và nhãn nguồn cho từng nhận định. Giao diện có tiếng Việt và tiếng Anh.

## Bắt đầu nhanh

Cần Node 22 trở lên và pnpm 10 (`corepack enable pnpm`). Trong repo của bạn:

```bash
pnpm dlx @docframes/cli init site
cd site && pnpm install && pnpm dev
```

Mở http://localhost:4310. Bạn có ngay một site Next.js với sơ đồ mẫu, tìm kiếm, hai ngôn ngữ và nền tối. Trang tiếng Việt nằm trong `content/vi`, trang tiếng Anh trong `content/en`.

### Chạy từ bản clone

```bash
git clone https://github.com/luuduccanh34/docframes
cd docframes && pnpm install
node packages/cli/bin/docframes.mjs init ../repo-cua-ban/site
```

Site mới trỏ thẳng về bản clone nên chỉ chạy trên máy bạn. Cách này hợp để dùng thử hoặc để sửa chính các khung.

## Dùng AI để làm tài liệu

Docframes dùng được với mọi AI lập trình đọc được file và chạy được lệnh, như Claude Code, Codex hay Cursor. Quy tắc thiết kế, công thức, schema và ví dụ hoàn chỉnh nằm ngay trong CLI, nên luôn khớp với phiên bản bạn đã cài:

```bash
pnpm docframes guide   # in ra thư mục AI cần đọc
```

Site tạo bằng `init` có sẵn `AGENTS.md` và `CLAUDE.md` dặn AI làm việc này trước tiên. Bạn chỉ cần mở AI trong repo và viết prompt.

### Một prompt tốt cần có gì

| Cần nói | Vì sao | Ví dụ |
|---|---|---|
| **Đọc hướng dẫn trước** | Nếu không, AI sẽ tự chế giao diện | "Chạy `pnpm docframes guide` trong ./site và đọc AGENTS.md ở đó" |
| **Dùng khung nào** | Mỗi khung có công thức riêng | "sổ tay 3D, theo recipes/notebook.md" |
| **Ai đọc** | Quyết định phải giải thích những gì | "lập trình viên backend chưa dùng Kafka bao giờ" |
| **Nguồn sự thật duy nhất** | Chặn số liệu bịa | "chỉ dùng docs/kafka/*.md" |
| **Một ví dụ xuyên suốt** | Nối các trang thành một câu chuyện | "đơn ORD-17, từ lúc đặt đến khi kho nhận" |
| **Dừng ở đâu** | Sửa dàn ý rẻ hơn sửa trang đã làm xong | "đưa tôi xem phiếu trả lời trước khi viết file dữ liệu" |
| **Thế nào là xong** | Buộc AI tự kiểm tra | "`docframes check --strict` sạch lỗi, đã xem ở 375px và nền tối" |

"Làm cho tôi tài liệu Kafka thật đẹp" không có ý nào ở trên, nên AI phải đoán cả sự thật, người đọc lẫn thiết kế.

### Prompt 1: mở đầu bộ tài liệu bằng sổ tay 3D

Thay các phần trong `<…>`.

```text
Dùng Docframes trong ./site. Chạy `pnpm docframes guide` ở đó để biết thư mục hướng dẫn.
Đọc AGENTS.md trong thư mục đó, rồi làm theo recipes/notebook.md.

Làm một sổ tay 3D giới thiệu <Kafka>.
Người đọc: <lập trình viên backend chưa dùng Kafka bao giờ>.
Nguồn sự thật: <docs/kafka/*.md>. Không dùng nguồn khác. Thiếu thông tin thì hỏi tôi.
Ví dụ xuyên suốt: <đơn ORD-17, từ lúc đặt đến khi kho nhận>.
Thế giới đời sống cho phần truyện: <bưu điện>.
Ngôn ngữ: <tiếng Việt, giữ nguyên thuật ngữ tiếng Anh>.

Trước hết, trả lời phiếu câu hỏi trong công thức và đưa tôi xem. Chờ tôi đồng ý.
Sau đó viết file dữ liệu, đăng ký và gắn vào trang chủ của site.

Chỉ coi là xong khi: `pnpm docframes check --strict` sạch lỗi, `pnpm typecheck` qua, và bạn
đã xem mọi trang, mọi hình, mọi trang truyện ở 1440px và 375px, nền sáng và nền tối.
```

### Prompt 2: đi theo dữ liệu bằng hành trình 3D

```text
Dùng Docframes trong ./site. Chạy `pnpm docframes guide` ở đó, đọc AGENTS.md trong thư mục
được in ra, rồi làm theo recipes/journey.md.

Làm một hành trình 3D đi theo <một sự kiện đơn hàng> qua <Kafka>,
từ <producer> đến <lúc consumer commit offset>.
Nguồn sự thật: <docs/kafka/02-flow.md>. Không dùng nguồn khác. Thiếu thông tin thì hỏi tôi.
Có một tình huống lỗi: <một broker chết sau khi ghi>.

Đưa tôi xem phiếu câu hỏi trước và chờ tôi đồng ý.
Chỉ coi là xong khi: `pnpm docframes check --strict` sạch lỗi và bạn đã xem mọi trạm
ở 1440px và 375px.
```

### Prompt 3: dạy trọn một công nghệ

```text
Dùng Docframes trong ./site. Chạy `pnpm docframes guide` ở đó, đọc AGENTS.md và SKILL.md
trong thư mục được in ra, rồi làm theo recipes/topic.md.

Tạo chủ đề "<kafka>" về <Kafka>, đủ sáu phần: là gì, bài toán, system flow, data flow,
ví dụ đời sống, các phiên bản.
Nguồn sự thật: <docs/kafka/*.md>. Không dùng nguồn khác.
Dùng một ví dụ xuyên suốt có 8 đến 15 dòng dữ liệu ở mọi trang. Hãy đề xuất và chờ tôi đồng ý.

Làm từng phần một và cho tôi xem từng trang. `pnpm docframes check` chỉ được báo lỗi ở
những phần chưa làm. Không được đoán để lấp TODO: hãy hỏi tôi.
```

### Prompt 4: chỉ một sơ đồ hoặc một flow

```text
Dùng Docframes trong ./site. Chạy `pnpm docframes guide` ở đó, đọc AGENTS.md và SKILL.md
trong thư mục được in ra.

Từ <docs/architecture.md, mục 2>, làm một sơ đồ trả lời đúng một câu hỏi:
<khi người dùng thanh toán, ai gọi ai?>
5 đến 10 khối, khối nào cũng có giải thích, không thêm thành phần không có trong nguồn.
Sau đó làm một flow từng bước trên chính sơ đồ đó, rồi gắn cả hai vào
content/vi/<thanh-toan>.mdx.
Chạy `pnpm docframes validate src/visuals` và sửa theo gợi ý.
```

### Khi kết quả chưa ổn

| Bạn thấy | Nói với AI |
|---|---|
| AI tự viết CSS, SVG hay three.js | "Hãy dùng khung. Mỗi trang là một file dữ liệu, đọc lại công thức." |
| Một con số lạ | "Số này nằm ở đâu trong nguồn? Không có thì bỏ đi." |
| `check` báo lỗi mãi | "Đưa tôi xem các lỗi còn lại kèm gợi ý. Không được sửa bộ kiểm tra." |
| Chữ đè nhau trong cảnh hoặc hình | "Mở <trang> ở 375px, xem từng trạng thái, rồi sửa vị trí trong file dữ liệu." |
| Truyện đầy thuật ngữ | "Kể cho người chưa từng nghe tới <Kafka>. Thuật ngữ chỉ xuất hiện ở trang cuối." |

Bộ kiểm tra tìm được tham chiếu sai và phép cộng sai. Nó không biết hình có dễ hiểu hay truyện có hợp lý không, nên bạn luôn cần tự xem lại các trang.

## Các lệnh

Chạy trong site bằng `pnpm docframes <lệnh>`.

| Lệnh | Tác dụng |
|---|---|
| `guide` | In ra thư mục chứa quy tắc, công thức, schema và ví dụ |
| `new topic <id>` | Tạo khung sáu phần của một chủ đề |
| `new notebook <id>`, `new journey <id>` | Tạo file sổ tay 3D hoặc hành trình 3D |
| `new diagram <id>`, `new flow <id> <diagram-id>` | Tạo file sơ đồ hoặc flow |
| `validate [thư mục]` | Kiểm tra các file dữ liệu |
| `check [site] [--strict]` | Kiểm tra file dữ liệu và các trang |

Flow còn xuất được thành video bằng gói tùy chọn `@docframes/video`. Xem [apps/docs/content/vi/visuals/video.mdx](apps/docs/content/vi/visuals/video.mdx).

## Các gói

Site tạo bằng `init` đã có đủ những gói cần thiết.

<details>
<summary>Toàn bộ 13 gói</summary>

| Gói | Nội dung |
|---|---|
| `@docframes/cli` | Các lệnh ở trên, site mẫu và hướng dẫn cho AI |
| `@docframes/notebook` | Sổ tay 3D |
| `@docframes/journey` | Hành trình 3D |
| `@docframes/diagram` | Định dạng, kiểm tra và hiển thị sơ đồ |
| `@docframes/flow` | Định dạng flow, `StepPlayer`, lịch sử phiên bản |
| `@docframes/learn` | Ghi chú, ví dụ đời sống, so sánh, câu hỏi, khối code, nhãn nguồn |
| `@docframes/content` | Trang MDX, điều hướng, tìm kiếm, kiểm tra trang |
| `@docframes/ui` | Thành phần shadcn/ui theo màu Docframes |
| `@docframes/tokens` | Màu, cỡ chữ, khoảng cách |
| `@docframes/motion` | Các chuyển động có tên, có bản giảm chuyển động |
| `@docframes/icons` | Icon kỹ thuật và icon đời sống |
| `@docframes/i18n` | Chữ giao diện tiếng Việt và tiếng Anh |
| `@docframes/video` | Xuất flow thành video bằng Remotion (tùy chọn) |

</details>

Xây bằng Next.js, Tailwind CSS, three.js, React Flow, Motion và shadcn/ui.

## Phát triển Docframes

```bash
pnpm install
pnpm dev          # tài liệu và bài mẫu Spark tại http://localhost:4300
pnpm typecheck && pnpm test && pnpm docframes check apps/docs --strict && pnpm registry:check
```

| Thư mục | Nội dung |
|---|---|
| `packages/` | 13 gói |
| `apps/docs/` | Tài liệu và bài mẫu Spark hoàn chỉnh |
| `templates/learning-site/` | Site mẫu, đồng bộ từ `apps/docs` |
| `ai/` | Hướng dẫn đi kèm CLI: quy tắc, công thức, schema, đặc tả từng khung |

Quy tắc cho người đóng góp và AI nằm trong [CLAUDE.md](CLAUDE.md). Cách phát hành nằm trong [RELEASING.md](RELEASING.md).

## Giấy phép

[MIT](LICENSE). Gói tùy chọn `@docframes/video` dùng Remotion: miễn phí cho cá nhân và công ty tối đa 3 người, công ty lớn hơn cần [giấy phép của Remotion](https://www.remotion.dev/docs/license). Mặc định không có gì cài gói này.
