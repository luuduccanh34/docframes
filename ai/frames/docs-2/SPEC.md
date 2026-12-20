# Khung số 2: cuốn sổ tay 3D

> **Trạng thái: bản 1.0, đã tách thành `@docframes/notebook` ngày 2026-12-10.** Ví dụ đủ: `apps/docs/src/visuals/spark/spark.notebook.ts`. Cách làm cuốn mới: [recipes/notebook.md](../../recipes/notebook.md). Bản thử cũ ở `prototypes/notebook`, giữ để so sánh.
> Phiếu mẫu: [spark.md](spark.md). Khung 1 (data flow 3D): [flow-1/SPEC.md](../flow-1/SPEC.md).

Khung số 2 là thứ người đọc thấy **đầu tiên** khi mở một bộ tài liệu. Cả bộ tài liệu là một cuốn sổ tay 3D: có bìa, có mục lục, lật được từng trang. Kiến thức kỹ thuật vốn khô, nên cuốn sổ phải làm cho việc bắt đầu đọc thấy nhẹ.

## 1. Khung này giải quyết gì

| Người đọc hỏi | Cuốn sổ trả lời ở |
|---|---|
| Tài liệu này nói về gì, có đáng đọc không? | Bìa |
| Có những phần nào, tôi nên vào đâu? | Mục lục |
| Đọc cuốn này thế nào? | Trang Giới thiệu |
| Công nghệ này là gì, vì sao cần? | Tổng quan |
| Nó gồm những gì? | Kiến trúc |
| Dữ liệu đi qua nó ra sao? | Data flow, tức khung 1 |

**Không dùng cho:** tài liệu tra cứu API, changelog, trang chỉ có một bài.

## 2. Mẫu tham khảo, lấy gì và bỏ gì

| Phần | Mẫu | Lấy | Bỏ |
|---|---|---|---|
| Cuốn sổ | [Stripe Press, Maintenance](https://stripe.press/book/maintenance-part-one) | Sách 3D đứng giữa màn hình, mở bìa, lật trang | Ảnh phong cảnh phía sau, bìa nhiều họa tiết, chữ chạy ngang, cột thông tin bán sách |
| Trang đọc | [Ciechanowski, Gears](https://ciechanow.ski/gears/) | Một cột, vài câu dẫn rồi tới hình người đọc điều khiển được | Bài rất dài, một trang nhiều ý |
| Tổng quan dạng truyện | [Gently Down the Stream](https://www.gentlydownthe.stream) | Mỗi trang một hình lớn và một, hai câu; đời thường trước, thuật ngữ sau | Nhân vật động vật vẽ tay riêng |
| Kiến trúc | [Making Software](https://www.makingsoftware.com) | Bản vẽ tách lớp, đường gióng, tên từng bộ phận | Chữ kiểu điểm ảnh, đánh số hình dày đặc |
| Data flow | Khung 1 | Nguyên khung | Không |

Chỉ học cách tổ chức. Không chép hình, chữ hay font của các trang này.

## 3. Cấu trúc cuốn sổ

| Thứ tự | Phần | Bắt buộc | Kiểu trang | Lấy từ phần bài học của Docframes |
|---|---|---|---|---|
| 0 | **Bìa** | Có | Sổ khép | |
| 1 | **Mục lục** | Có | Hai mặt giấy | |
| 2 | **Giới thiệu** (cách đọc) | Có | Trang đọc | Mới |
| 3 | **Tổng quan** | Có | Trang đọc, có thể kèm dạng truyện | `what` + `problem` |
| 4 | **Kiến trúc** | Có | Bản vẽ tách lớp | `system-flow` |
| 5 | **Data flow** | Khi bài đạt ba câu hỏi ở mục 1 của khung 1 | Khung 1 | `data-flow` |
| 6 | **Ví dụ** | Nên có | Trang đọc | `example` |
| 7 | **Phiên bản** | Nên có | Trang đọc | `versions` |

Đây là thứ tự thường dùng. Chỉ **Giới thiệu** bắt buộc đứng đầu; các mục sau xếp theo cách bài dễ hiểu nhất, ví dụ đưa Ví dụ lên trước Kiến trúc khi cả cuốn dùng chung một ví dụ.

Phần đọc sâu thêm thì đặt sau mục 7, hoặc là **trang đọc kỹ** của một mục (4.8). Cuốn sổ có tối đa **10 mục** trong mục lục; nhiều hơn thì tách thành cuốn khác.

## 4. Các màn hình

### 4.1 Bìa

- Sổ khép, đứng nghiêng nhẹ giữa nền một màu.
- Trên bìa chỉ có: tên công nghệ, **một câu hỏi** mà cuốn sổ sẽ trả lời, **một hình**. Câu hỏi bỏ được (`cover` không có `question`): bìa chỉ còn tên, in to hơn.
- Hình bìa là một đồ vật trong thế giới ẩn dụ của bài, cùng kiểu với khung 1.
- Bấm vào sổ, phím `Enter`, hoặc nút **Mở sổ** thì bìa mở ra.
- Người quay lại thấy thêm nút **Đọc tiếp: {tên trang}**.

### 4.2 Mục lục

Mặt trái là danh sách, mặt phải là tóm tắt của mục đang chọn.

| Mặt trái | Mặt phải |
|---|---|
| Danh sách mục: số thứ tự, tên, số phút | Tên mục |
| Dấu đã đọc, đang đọc dở | Một câu hỏi mà mục đó trả lời |
| Mục đang chọn có thẻ đánh dấu ở mép sổ | Tóm tắt 25–45 tiếng |
| Nút **Bắt đầu đọc**, luôn mở trang Giới thiệu | Một hình nhỏ của chính mục đó |
| | Nút **Mở trang này** |

Luật:

1. **Bấm vào một mục chỉ đổi mặt phải, không chuyển trang.** Người đọc xem thử trước khi đi.
2. Nút "Mở trang này" và phím `Enter` mới mở trang. Bấm đúp vào mục cũng mở.
3. Vừa mở sổ thì mục Giới thiệu được chọn sẵn. Người quay lại thì mục đang đọc dở được chọn sẵn.
4. Không khóa mục nào. Mục cần đọc mục khác trước thì ghi "Nên đọc trước: …" ở mặt phải.
5. Phím `↑` `↓` đổi mục.

### 4.3 Giới thiệu: cách đọc cuốn sổ

Trang đầu tiên khi bấm **Bắt đầu đọc**. Đọc xong trong một phút. Gồm đúng năm ý:

1. Cuốn sổ này dành cho ai, cần biết gì trước.
2. Đọc xong thì trả lời được những câu nào (2–5 câu).
3. Ví dụ xuyên suốt là gì, ai là nhân vật chính.
4. Cách điều khiển: lật trang, kéo thử, đọc dạng truyện, mở hành trình 3D. **Người đọc thử ngay trên trang**, không chỉ đọc chữ.
5. Các nhãn độ tin cậy nghĩa là gì: đã đo, theo release notes, minh họa, kiến thức nền.

Kèm hai lối đi gợi ý: *đọc từ đầu* và *chỉ có 10 phút*.

### 4.4 Trang đọc

Mẫu cho mọi trang thường của cuốn sổ. Một cột, nhịp lặp lại:

> **Dẫn** (1–3 câu) → **Hình điều khiển được** → **Nói ra điều vừa thấy** (1–3 câu)

| Giới hạn | Mức |
|---|---|
| Ý chính mỗi trang | 1 |
| Số nhịp mỗi trang | 2–5 |
| Chữ giữa hai hình | Tối đa 80 tiếng |
| Hình điều khiển được | Ít nhất 1 trang có nội dung cơ chế; hình đầu tiên nằm trong màn hình đầu |
| Nút, thanh kéo trên một hình | Tối đa 2 |
| Thuật ngữ mới mỗi nhịp | 1, đặt sau khi người đọc đã thấy hình |
| Bảng | Tối đa 1; không mở trang bằng bảng |

Phần chuyên sâu nằm trong "Đọc sâu hơn", đóng sẵn. Cuối trang có: một câu chốt, trang kế tiếp, nút về mục lục.

**Trang cuộn dọc, không chia chữ thành nhiều trang giấy.** Lật trang chỉ xảy ra khi sang bài khác.

### 4.5 Tổng quan

Tổng quan luôn có **bản chữ** là trang đọc thường. Người viết chọn thêm hay không thêm **dạng truyện**:

| | Bản chữ | Dạng truyện |
|---|---|---|
| Có khi nào | Luôn có | Khi bài có một thế giới đời thường kể được từ đầu đến cuối |
| Mở bằng | Mặc định | Nút **Đọc dạng truyện** ngay dưới tiêu đề |
| Dài | Theo mục 4.4 | 8–15 trang lật |

Dạng truyện là **một cách tiếp cận khác cho cùng nội dung**, không phải nội dung thêm. Ai chỉ đọc một trong hai vẫn hiểu đủ để sang phần Kiến trúc.

Luật của truyện:

1. Mỗi trang một hình lớn và tối đa 35 tiếng.
2. Đi theo thứ tự: cuộc sống bình thường → rắc rối → cách làm cũ không ổn → cách làm mới → **bảng đổi tên**: mỗi nhân vật ứng với thành phần nào.
3. Thuật ngữ chỉ xuất hiện từ trang đổi tên. Trước đó chỉ dùng từ đời thường.
4. Dùng **cùng thế giới ẩn dụ** với phần còn lại của cuốn sổ.
5. Nhân vật là người và đồ vật trong thế giới đó. Không dùng linh vật.
6. Trang cuối nói ẩn dụ sai ở đâu, và có nút sang Kiến trúc.
7. Lật bằng phím mũi tên, vuốt, hoặc nút. Thoát ra thì về đúng trang Tổng quan.

### 4.6 Kiến trúc: bản vẽ tách lớp

Vẽ hệ thống như một cỗ máy được nhấc rời từng lớp. Phần này trả lời **"gồm những gì, cái nào nằm trong cái nào"**, không trả lời "dữ liệu đi thế nào".

| Thành phần của bản vẽ | Nghĩa |
|---|---|
| Lớp | Một nơi chạy hoặc một nhóm trách nhiệm. Xếp dọc, lớp gần người dùng ở trên |
| Khối trên lớp | Một thành phần. Có sáu dáng: `screen` nơi gõ, `planner` nơi lập kế hoạch, `tower` nơi điều phối, `machine` máy làm việc, `drums` kho, `plain` còn lại |
| Đường gióng đứng, nét đứt | Các lớp lắp vào nhau theo phương này |
| Tên và đường chỉ | Tên thành phần, đặt ngoài bản vẽ |
| Đường nối giữa hai khối | Ai nói chuyện với ai. Tối đa 5 đường, có chữ nói nội dung |

Người đọc làm được:

1. Kéo thanh **Lắp lại – Tách ra** để thấy các lớp khớp với nhau.
2. Bấm một khối để xem thẻ: là gì, vai trò, không làm gì (cùng mục với thẻ thành phần ở khung 1, mục 10.2).
3. Bấm **Xem bên trong** với khối có lớp con. Sâu tối đa **2 cấp**.

| Giới hạn | Mức |
|---|---|
| Số lớp mỗi bản vẽ | 3–5 |
| Số khối mỗi lớp | Tối đa 4 |
| Tổng số tên hiện cùng lúc | Tối đa 10 |
| Màu | Nét một màu, cộng màu nhấn cho khối đang chọn |

Dưới bản vẽ là trang đọc thường: ai không làm gì, thứ tự hợp tác.

### 4.7 Data flow

Trang này là một trang đọc ngắn: câu hỏi, nhân vật chính, nút **Đi theo {nhân vật chính}**. Bấm vào thì trang giấy phẳng ra thành mặt đất và khung 1 mở. Thoát khỏi khung 1 thì về đúng trang này.

Bài không đủ điều kiện dùng khung 1 thì phần này là trang đọc thường có flow từng bước.

**Nhiều flow trong một mục.** Khi sổ có hơn một hành trình 3D, khai `journeys: ["id-1", "id-2"]` ở mục Data flow và đặt thẻ `{ flows: [{ journey, title, text }] }`. Địa chỉ mỗi hành trình là `/{mục}/{id}`. Mục khác cũng đặt được thẻ `flows` để dẫn người đọc sang xem cảnh 3D của đúng phần đang đọc; thoát ra thì về lại trang đã bấm.

### 4.8 Trang đọc kỹ

Một mục chứa được các trang MDX của site: `pages: ["flow/query-plan", "flow/shuffle"]`. Nhờ vậy cả bộ tài liệu nằm trong sổ mà nội dung vẫn ở `content/`, một nguồn duy nhất.

1. Trang hiện ở mặt phải của mục lục và cuối trang mở đầu của mục. Bấm một lần là mở.
2. Nút trang trước, trang sau đi lần lượt: trang mở đầu của mục, các trang đọc kỹ, rồi mục kế tiếp.
3. Địa chỉ là `/{mục}/{phần cuối của slug}`. Mỗi trang chỉ nằm ở một chỗ; hai trang cùng mục không trùng phần cuối.
4. Link trong MDX tới một trang có trong sổ, hoặc tới hành trình 3D của sổ, mở ngay trong sổ.
5. Luật về chữ và hình ở 4.4 áp dụng cho trang mở đầu. Mục có trang đọc kỹ không bắt buộc có hình trên trang mở đầu.

## 5. Hình điều khiển được

Chỉ có **sáu kiểu**. Không viết code riêng cho từng bài.

| Kiểu | `how` trong file | Người đọc làm | Dùng khi |
|---|---|---|---|
| `kéo` | `drag` | Kéo một thanh, hình đổi theo | Một con số làm kết quả thay đổi |
| `chạy` | `run` | Chạy, dừng, tua lại | Một việc diễn ra theo thời gian |
| `bước` | `steps` | Bấm từng bước | Thứ tự là điều cần hiểu |
| `bật/tắt` | `toggle` | Đổi giữa hai trạng thái | So sánh có và không có một thứ |
| `chạm` | `touch` | Bấm vào một phần để xem | Một hình có nhiều bộ phận |
| `đoán` | `guess` | Chọn đáp án rồi xem kết quả | Điều hay bị hiểu nhầm |

Luật:

1. **Mỗi hình trả lời một câu hỏi**, viết thành `asks` trong file dữ liệu. Không viết được câu hỏi thì bỏ hình.
2. Với `kéo`, người viết khai sẵn kết quả ở từng nấc (3–9 nấc). Khung không tự tính và không nội suy ra số không có nguồn.
3. Mọi con số theo quy tắc nguồn và nhãn tin cậy chung của Docframes.
4. Không hình nào tự chạy mãi. Hình chạy thì có nút dừng và dừng khi ra khỏi màn hình.
5. Mọi kiểu dùng được bằng bàn phím và có câu mô tả thay cho hình.

## 6. Chuyển động của cuốn sổ

| Chuyển động | Khi nào | Dài |
|---|---|---|
| Mở bìa | Từ bìa vào mục lục | 0,9 giây |
| Lật một tờ | Sang trang kế hoặc trang trước | 0,6 giây |
| Lật nhanh nhiều tờ | Nhảy từ mục lục tới trang xa | 0,8 giây, tối đa 4 tờ |
| Lại gần | Trang đã mở tiến lại gần và phẳng ra để đọc | 0,4 giây |
| Lùi ra | Về mục lục | 0,4 giây |

Luật:

1. **Cuốn sổ chỉ là 3D khi đang chuyển động và ở bìa.** Lúc đọc, trang là HTML phẳng: chữ nét, chọn được, tìm được, phóng to được.
2. Không chặn người đọc. Bấm hoặc gõ phím trong lúc lật thì tới thẳng đích.
3. Không cho kéo mép giấy bằng chuột. Dễ lật nhầm khi bôi đen chữ.
4. Bật giảm chuyển động thì đổi trang bằng mờ dần ngắn, không lật.
5. Mở bằng link thẳng tới một trang thì hiện trang đó ngay, không diễn lại cảnh mở sổ.

## 7. Vỏ: nhẹ và cân đối

| Phần | Quy định |
|---|---|
| Nền | Một màu phẳng, nhạt. Không ảnh, không chuyển sắc |
| Giấy | Trắng ngà, không vân. Chỉ bóng mỏng ở gáy và mép |
| Bìa | Một màu, một hình, hai dòng chữ |
| Màu | Một màu riêng cho mỗi cuốn, cộng **màu nhấn** chung với nhân vật chính của khung 1 |
| Thẻ đánh dấu | Mỗi phần một thẻ ở mép sổ, có **tên**, không chỉ có màu |
| Cỡ chữ | Theo thang sáu bậc của Docframes; cột chữ khoảng 70 ký tự |
| Khoảng trắng | Một trang đọc có ít nhất 1/3 bề ngang để trống trên màn hình rộng |

Luôn thấy được khi đọc: tên cuốn, tên mục, nút về mục lục, trang trước, trang sau. Không có cột danh sách bài thường trực; mục lục thay cho nó.

**Điện thoại (375px):** một mặt giấy. Ở mục lục, tóm tắt mở ra ngay dưới mục vừa bấm. Vuốt ngang để sang trang chỉ bật trong dạng truyện.

**Giao diện tối:** trang đọc, mục lục và bản vẽ phải có bản tối. Hình điều khiển được thì luôn vẽ trên nền giấy sáng, như tranh in dán vào trang: người, thùng và mẩu giấy phải rõ ở cả hai giao diện. Khung 1 vẫn luôn sáng như hiện nay.

## 8. Phiếu tiêu chí

Trả lời đủ 16 câu trước khi dựng. Không có nguồn thì **hỏi lại, không đoán**.

| # | Câu hỏi | Dùng để |
|---|---|---|
| 1 | Cuốn sổ trả lời một câu hỏi lớn nào? | Bìa |
| 2 | Dành cho ai, cần biết gì trước? | Giới thiệu |
| 3 | Đọc xong trả lời được 2–5 câu nào? | Giới thiệu |
| 4 | Ví dụ xuyên suốt và nhân vật chính là gì? | Cả cuốn |
| 5 | Thế giới đời thường nào? Đồ vật nào lên bìa? | Bìa, truyện |
| 6 | Có những mục nào, mỗi mục trả lời câu gì, mấy phút? | Mục lục |
| 7 | Tóm tắt 25–45 tiếng của từng mục? | Mục lục, mặt phải |
| 8 | Tổng quan có dạng truyện không, vì sao? | Tổng quan |
| 9 | Nếu có: 8–15 trang truyện, mỗi trang hình gì, câu gì? | Truyện |
| 10 | Nhân vật nào ứng với thành phần nào? Ẩn dụ sai ở đâu? | Trang đổi tên |
| 11 | Hệ thống có mấy lớp, mỗi lớp có gì? | Bản vẽ |
| 12 | Mỗi thành phần là gì, vai trò, không làm gì? | Thẻ |
| 13 | Data flow có đủ điều kiện dùng khung 1 không? | Phần 5 |
| 14 | Mỗi trang đọc: một ý chính và các nhịp? | Trang đọc |
| 15 | Mỗi hình điều khiển được: kiểu nào, trả lời câu gì, số từ đâu? | Hình |
| 16 | Cố ý không nói gì, và chỉ người đọc tới đâu? | Giới thiệu |

## 9. Máy kiểm gì

Chạy `pnpm docframes check`. Luật nằm ở `packages/notebook/src/validate.ts`.

| Luật | Kết quả |
|---|---|
| Có Giới thiệu (luôn đứng đầu), Tổng quan, Kiến trúc; tối đa 10 mục; `before` trỏ về mục đứng trước | Lỗi |
| Hành trình nào khai trong `journeys` cũng có thẻ `flows` mở được nó | Lỗi |
| Giới thiệu có câu hỏi trả lời được, hình để thử, nhãn tin cậy, lối đi | Lỗi |
| Kiến trúc có bản vẽ; data flow có khung 1 hoặc hình `steps`, `run` | Lỗi |
| Truyện: 8–15 trang, có trang đổi tên và chỗ ẩn dụ sai, thuật ngữ không xuất hiện sớm | Lỗi |
| Bản vẽ: 3–5 lớp, tối đa 4 khối mỗi lớp, 10 tên, 5 đường nối, 2 cấp | Lỗi |
| Mọi id trỏ tới thứ có thật, kể cả journey và changes | Lỗi |
| Tóm tắt 25–45 tiếng, chữ giữa hai hình tối đa 80, trang truyện tối đa 35 tiếng | Cảnh báo |
| Trang nào cũng có hình; tối đa một bảng, không mở trang bằng bảng | Cảnh báo |
| Số đã đo hoặc theo release notes có nguồn | Cảnh báo |

Người vẫn phải nhìn: bố cục có cân không, truyện có dễ hiểu không, hình có thật sự giúp không.

## 10. Nằm ở đâu trong Docframes

| Phần | Chỗ |
|---|---|
| Khung | `packages/notebook` (three.js chỉ tải khi cần) |
| Nội dung | `*.notebook.ts`, đăng ký trong `src/visuals/notebooks.ts` |
| Đường dẫn | `/{locale}/notebook/{id}/…`, mở từ thẻ `<Notebook id="…" />` |
| Chữ giao diện | `packages/i18n`, tên khóa bắt đầu bằng `notebook` |
| Tạo file mới | `pnpm docframes new notebook <id> <thư mục>` |

Hai quyết định khi tách:

- **Không thêm `intro` vào `PARTS` của `packages/content`.** Giới thiệu nằm trong file của cuốn sổ, nên các site cũ và `docframes new topic` không phải đổi gì.
- Site cũ giữ vỏ có cột trái. Cuốn sổ là lựa chọn, mở từ một thẻ trong bài học.
- Site chỉ có cuốn sổ: đưa hết trang vào `pages`, bỏ cột trái khỏi layout, không truyền `home` cho `<Notebook>`, và cho địa chỉ bài học cũ chuyển vào sổ bằng `addressOf()` của `@docframes/notebook/validate`.

## 11. Đã quyết và chưa quyết

Đã quyết khi duyệt bản 0.1:

1. Hình của truyện dựng từ khối 3D cùng kiểu khung 1, thêm dáng người đơn giản, **đứng trên hai trang sổ đang mở** như sách nổi.
2. Bản vẽ kiến trúc là nét phẳng, để khác rõ với data flow.
3. Ở mục lục và dạng truyện, hai bên sổ dày bằng nhau để bố cục cân. Độ dày chỉ đổi theo tiến độ khi lật trang.

Chưa quyết:

1. Có làm **giá sách** chứa nhiều cuốn (Spark, Kafka…) không. Để sau khi một cuốn đã ổn.
