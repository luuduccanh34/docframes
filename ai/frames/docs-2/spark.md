# Phiếu khung số 2: Spark

> Điền theo [SPEC.md](SPEC.md) mục 8. Số liệu và cách nói lấy từ `docs/01-overview.md`, `docs/02-architecture.md`, `docs/03-core-flow.md` của repo `spark`.
> Số phút là ước lượng theo độ dài dự kiến, sẽ sửa khi có nội dung.

## Bìa và Giới thiệu (câu 1–5, 16)

| # | Trả lời |
|---|---|
| 1 | Làm sao để nhiều máy cùng trả lời một câu hỏi trên 3 tỷ hóa đơn? *(quy mô minh họa, `01-overview.md` 2.1)* |
| 2 | Người biết SQL cơ bản, chưa cần biết hệ phân tán |
| 3 | Spark làm gì và không làm gì · driver, executor, cluster manager khác nhau ra sao · vì sao shuffle tốn kém · 12 hóa đơn thành bảng báo cáo thế nào |
| 4 | SuperMart, 12 hóa đơn. Nhân vật chính: hóa đơn số 7, giống khung 1 |
| 5 | Văn phòng kế toán của SuperMart. Trên bìa: một thùng hóa đơn |
| 16 | Không nói cách cài đặt, tinh chỉnh cấu hình, streaming. Chỉ sang `docs/` của repo |

## Mục lục (câu 6, 7)

| Mục | Câu hỏi | Phút | Tóm tắt |
|---|---|---|---|
| Giới thiệu | Đọc cuốn sổ này thế nào? | 1 | Cuốn sổ đi theo một tờ hóa đơn từ đầu đến cuối. Bạn sẽ thử lật trang, kéo hình và chọn lối đọc hợp với mình. |
| Tổng quan | Spark là gì, vì sao cần nó? | 5 | Một người không thể lật hết 3 tỷ hóa đơn. Spark chia việc cho nhiều máy rồi gom kết quả lại. Có thể đọc bằng chữ hoặc xem dạng truyện. |
| Kiến trúc | Spark gồm những gì? | 5 | Tách Spark thành từng lớp: nơi bạn viết code, nơi lập kế hoạch, nơi cấp máy, nơi làm việc và kho dữ liệu. Xem mỗi phần làm gì và không làm gì. |
| Data flow | Hóa đơn số 7 đi đâu? | 8 | Đi theo hóa đơn số 7 trong cảnh 3D, qua lọc, gắn khu vực, chuyển máy, cộng và xếp hạng, tới khi nó nằm trong bảng báo cáo. |
| Ví dụ | Ngoài đời nó giống cái gì? | 5 | Kể lại đúng các bước đó bằng một văn phòng kế toán, rồi tăng lên 3 tỷ hóa đơn để thấy chỗ nào bắt đầu nghẽn. |
| Phiên bản | Spark đã thay đổi gì? | 5 | Từ 3.0 đến 4.3, mỗi bản sửa vấn đề gì và nằm ở bước nào trong đường đi của dữ liệu. Chọn một bản để thấy bước đó sáng lên. |

## Tổng quan dạng truyện (câu 8–10)

**Có**, vì văn phòng kế toán kể được trọn câu chuyện và đã là ẩn dụ của các phần khác.

| Trang | Hình | Lời kể |
|---|---|---|
| 1 | Một cửa hàng, một tờ hóa đơn | Cuối ngày, cửa hàng SuperMart gửi hóa đơn về văn phòng. |
| 2 | Văn phòng nhỏ, một người, một thùng | Lúc còn ít cửa hàng, một người ngồi cộng là xong. |
| 3 | 1.000 cửa hàng, thùng chất cao | Rồi SuperMart có 1.000 cửa hàng. Một năm có 3 tỷ hóa đơn. |
| 4 | Giám đốc ở cửa, cầm tờ câu hỏi | Giám đốc hỏi: "Quý này mỗi khu vực thu bao nhiêu, món nào bán chạy nhất?" |
| 5 | Một người giữa núi thùng | Một người lật từng tờ sẽ mất hàng chục năm. |
| 6 | Người đó, bàn to hơn, núi vẫn vậy | Thay người giỏi hơn, bàn rộng hơn cũng không kịp. |
| 7 | Nhiều bàn, mỗi bàn vài thùng | Vậy thì chia thùng cho nhiều người, ai cũng làm cùng lúc. Có thêm một người lo cấp bàn. |
| 8 | Trưởng phòng viết kế hoạch | Trưởng phòng viết kế hoạch trước: chỉ mở thùng của quý này. |
| 9 | Mỗi bàn một mẩu giấy cộng tạm | Mỗi người cộng tạm phần của mình trước. |
| 10 | Giấy chuyển giữa các bàn, vào hộp theo khu vực | Rồi gom giấy cùng khu vực về một bàn. Chuyển giấy qua lại là việc tốn công nhất. |
| 11 | Một bàn trống, người khác nhận thùng | Có người nghỉ giữa chừng? Giao lại đúng thùng đó cho người khác. |
| 12 | Bảng kết quả trước mặt giám đốc | Giám đốc có câu trả lời. |
| 13 | Các nhân vật đứng cạnh tên thật | Đổi tên: trưởng phòng là **driver**, nhân viên là **executor**, người cấp bàn là **cluster manager**, thùng là **partition**, gom giấy là **shuffle**. |

Người cấp bàn phải có mặt trong hình ở trang 7, để tới trang 13 người đọc đã gặp.

**Ẩn dụ sai ở đâu:** nhân viên thật nhớ việc mình làm; task của Spark chạy xong là hết, máy nào cũng làm lại được.

## Kiến trúc tách lớp (câu 11, 12)

| Lớp, từ trên xuống | Khối | Vai trò | Không làm |
|---|---|---|---|
| 1. Nơi viết code | Client | Gửi code DataFrame hoặc SQL | Không chạy phép tính trên dữ liệu lớn |
| 2. Nơi lập kế hoạch | **Driver** (xem bên trong) | Biến code thành plan, cắt stage, giao task | Không đọc dữ liệu đầu vào |
| 3. Nơi cấp máy | Cluster manager | Khởi động executor khi driver xin | Không biết gì về truy vấn |
| 4. Nơi làm việc | Executor 1, Executor 2 | Chạy task, giữ cache, ghi shuffle file | Không quyết định thứ tự việc |
| 5. Nơi chứa dữ liệu | Storage | Giữ dữ liệu đầu vào và kết quả | Không tính toán |

Năm đường nối: client → driver *code, plan* · driver → cluster manager *xin executor* · driver → executor *task* · storage → executor *đọc thẳng* · executor ↔ executor *shuffle*.

**Bên trong driver** (sáu khối của sơ đồ `spark-driver` đã có, chia ba lớp để không quá bốn khối một lớp): nhận và lập plan (SparkSession, Catalyst) · cắt và giao việc (DAGScheduler, TaskScheduler) · theo dõi và điều chỉnh (MapOutputTracker, AQE).

Ghi chú: ở chế độ Classic, client và driver chung một JVM; với Spark Connect thì tách rời. Bản vẽ vẽ tách, và nói điều này trong thẻ của Client.

## Data flow (câu 13)

**Đủ điều kiện.** Dùng lại hành trình `supermart` đã có, không làm mới.

## Trang đọc và hình (câu 14, 15)

| Trang | Ý chính | Hình | Câu hỏi của hình | Nguồn |
|---|---|---|---|---|
| Giới thiệu | Cuốn sổ này thử được, không chỉ đọc | `kéo`: số người làm từ 1 tới 4, ba thùng hóa đơn | Thêm người thứ tư có nhanh hơn không? | Minh họa; suy từ luật một task một partition |
| Tổng quan | Dữ liệu lớn thì chia việc | `bật/tắt`: một người, nhiều người | Vì sao một máy mạnh hơn không đủ? | `01-overview.md` 2.2, 2.3 |
| Kiến trúc | Mỗi phần một việc | Bản vẽ, rồi `đoán` | 300 GB có đi qua driver không? | Câu đố đã có ở trang `system-flow` |
| Data flow | Dữ liệu đổi chỗ và đổi dạng | Khung 1 | Đơn 7 đi đâu? | Đã đo trong lab |
| Ví dụ | Cùng các bước, khác quy mô | `bước`: flow văn phòng kế toán đã có | Chỗ nào nghẽn khi có 3 tỷ hóa đơn? | `03-core-flow.md` 1.11, minh họa |
| Phiên bản | Mỗi bản sửa một chỗ | `chạm`: sơ đồ phiên bản đã có | Bản này thay đổi bước nào? | `versions.changes.ts` |

**Đã có sẵn** khoảng một nửa: flow, sơ đồ, câu đố, hành trình 3D. **Phải làm mới:** Giới thiệu, truyện, bản vẽ tách lớp, hai hình `kéo` và `bật/tắt`.

## Lỗ hổng

- Giám đốc trong `docs/01-overview.md` hỏi 10 món bán chạy; site và lab dùng 2 món trên 12 hóa đơn. Truyện nói "món nào bán chạy nhất" để không mâu thuẫn.
- "Hàng chục năm" là ước lượng trong `docs/01-overview.md` 2.2, phải ghi là minh họa.
