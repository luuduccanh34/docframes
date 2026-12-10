# Phiếu khung flow số 1: Spark, job SuperMart

> Theo [SPEC.md](SPEC.md) bản 0.2. Nguồn: `spark/docs/03-core-flow.md` (ghi là **CF**). Mức tin cậy theo `ai/AGENTS.md`.
> Đã dựng ở `apps/docs/src/visuals/spark/supermart.journey.ts`.
> `mode: batch` · Thế giới ẩn dụ: chuỗi cửa hàng và bãi phân loại hàng.

## Câu 1–3: câu chuyện

- **Câu hỏi:** "Quý 4/2026, hai món bán chạy nhất ở mỗi khu vực là gì?" (CF 0.2)
- **Trả lời:** Bắc: Sữa 33, Bánh 11. Nam: Bánh 20, Sữa 19. (CF 0.3, `measured`)
- **Input:** `orders`, 3 file Parquet, 12 dòng; `stores`, 1 file, 4 dòng. **Output:** 4 dòng, trong lab trả về driver.
- **Nhân vật chính:** đơn 7 (S4, Bánh, 9). Nó qua được bộ lọc, gặp đơn 12 đến từ máy khác, và nằm trong nhóm đứng đầu khu vực Nam.

## Câu 4: đối tượng

| Đối tượng | Nhóm | Hình khối | Đặt ở | Trạm đầu |
|---|---|---|---|---|
| 12 hóa đơn | A | Kiện hàng | Thùng P0–P2 | Mở đầu |
| Storage chứa `orders` (`source`) | C | Nhà kho | Ngoài cluster | Mở đầu |
| Partition vào P0, P1, P2 | J | Thùng có số | Trong nhà kho | Mở đầu |
| Driver | E | Tháp điều khiển | Ngoài sàn executor | 1 |
| Executor E0, E1 | D, H | Sàn nhà | Cluster | 1 |
| Task 1.x, 2.x, 3.x | D | Cửa xử lý | Trên sàn | 2 |
| Bảng `stores`, 4 dòng | A | Kiện hàng nhỏ | Khay tạm mỗi sàn | 3 |
| RAM giữ bản broadcast | C | Khay tạm | E0, E1 | 3 |
| Partition sau shuffle p0–p3 | J | Thùng có số | Trong đĩa cục bộ | 4 |
| Đĩa cục bộ của executor | C | Nhà kho, nhãn "đĩa cục bộ" | E0, E1 | 4 |
| Truyền giữa E0 và E1 | G | Đường đi, xe tải | Giữa hai sàn | 5 |
| `MapOutputTracker` | F | Bảng thông tin (bản dựng mới nói bằng chữ) | Cạnh tháp | 5 |

Partition trong Spark là **phần dữ liệu mà một task xử lý**, không phải nơi lưu trữ.

## Câu 5 và 12: quan hệ, logical và physical

- Driver *schedules* task; executor *executes* task; task *processes* đúng một partition.
- **Logical:** 3 partition → 4 partition → 4 partition. **Physical:** 2 executor, mỗi executor 2 core.
- Vị trí task theo lab (CF "Trạng thái trên từng executor", `measured`): **E1** chạy 1.0, 1.2, 2.0, 2.3, 3.2. **E0** chạy 1.1, 2.1, 2.2.
- Vì vậy làn xếp là **E0: P1 | E1: P0, P2**, không xếp P0, P1, P2.

## Câu 6–8 và 14: các trạm

| Trạm | Kết luận (tiêu đề) | Chuyển động chính | Phụ | Đơn 7 |
|---|---|---|---|---|
| Mở đầu | Hai món nào bán chạy nhất? | | | Nằm trong P2 |
| 1 | Ba thùng thì chia cho ba người | `phát lệnh` | | Chờ ở P2 |
| 2 | Sai quý thì dừng ở đây | `loại bỏ` | `cất/lấy`, `đi` | Qua cửa 1.2 |
| 3 | Mang sổ cửa hàng tới tận nơi | `nhân bản` | `đi`, `đổi mặt` | Được đóng dấu Nam |
| 4 | Chia ngăn rồi ghi xuống đĩa | `rẽ nhánh` | `đổi mặt`, `cất/lấy` | Vào ngăn p0 |
| 5 | Khác máy thì phải đi qua mạng | `đi` | `phát lệnh`, `cất/lấy` | Đọc từ đĩa cùng máy |
| 6 | Gặp nhau rồi mới cộng được | `nhập lại` | | 9 + 11 = 20 |
| 7 | Gom theo khu vực để xếp hạng | `xếp thứ tự` | `rẽ nhánh`, `loại bỏ` | Nhóm của nó đứng nhất ở Nam |
| Kết | Nam: Bánh. Bắc: Sữa. | | | Nằm trong con số 20 |

### Dữ liệu trước và sau

| Trạm | Trước | Sau | Nguồn |
|---|---|---|---|
| 1 | 3 partition chưa ai nhận | 1.0 và 1.2 ở E1, 1.1 ở E0 | CF "Trạng thái…", `measured` |
| 2 | 12 đơn | 10 đơn; loại đơn 3 (15/09) và 11 (01/08) | CF S1.a, `measured` |
| 3 | 10 đơn chỉ có mã cửa hàng | 10 đơn có khu vực; đơn 7: S4 → Nam | CF S1.b, `measured` |
| 4 | 10 đơn | 10 tổng tạm, ghi thành 3 file: 186, 186, 276 B | CF S1.c, S1.d, `measured` |
| 5 | Tổng tạm nằm ở đĩa E0 và E1 | Ngăn p0: 86 B từ E1 (cùng máy), 86 B từ E0 (qua mạng) | CF "Trạng thái…", `measured` |
| 6 | 10 tổng tạm | 5 nhóm: 20, 11, 33, 4, 19 | CF S2.a, `measured` |
| 7 | 5 nhóm ở 3 task | 4 dòng; loại (Nam, Nước, 4) vì hạng 3 | CF S3, `measured` |

**Kiểm tra bảo toàn:** 12 đơn tổng 110. Loại 20 + 3 = 23, còn 87. Trạm 6: 20 + 11 + 33 + 4 + 19 = 87. Trạm 7: loại 4, còn 83 = 33 + 11 + 20 + 19.

## Câu 9–11: nơi dừng, điều phối, sự cố

- **RAM:** bản `stores`, bảng băm khi cộng tạm (mất khi task xong). **Đĩa:** file shuffle, vẫn còn sau khi được đọc.
- **Điều phối:** driver giao task và nhớ file shuffle nằm ở đâu.
- **Dữ liệu qua tháp:** hóa đơn không đi qua driver. Nhưng `stores` được gom về driver rồi mới phát đi, và 4 dòng kết quả trong lab cũng về driver (CF 1.5). Phải vẽ đúng như vậy.
- **Sự cố, để trong "Đọc sâu hơn" trạm kết:** nếu executor giữ file shuffle chết, reduce task báo `FetchFailed` và driver chỉ chạy lại map task đã mất (CF 1.9).

## Câu 13: nguồn

Toàn bộ số liệu lấy từ CF, đo bằng lab trên Spark 4.0.0, AQE tắt, 4 shuffle partition.

## Câu 15: cố ý không vẽ

| Không vẽ | Vì sao |
|---|---|
| Logical plan, Catalyst, physical plan | Không có dữ liệu di chuyển; hợp với template khác |
| AQE | Làm đổi số partition giữa chừng, thành câu chuyện riêng |
| `partial_sum` thành trạm riêng | Với 12 đơn, mỗi nhóm trong một task chỉ có một đơn nên không gộp được gì. Nói trong "Đọc sâu hơn" trạm 4, kèm quy mô thật |
| Ghi đĩa của shuffle thứ hai | Cơ chế giống trạm 4; chỉ nhắc lại bằng một câu |
| File `.index`, checksum | Chi tiết, để trong "Đọc sâu hơn" trạm 4 |

## Câu 16: chỗ ẩn dụ sai

- Cửa đứng cố định, còn task chạy xong là hết.
- Thứ đi qua shuffle là tổng tạm của nhóm, không phải từng hóa đơn. Ở đây hai thứ trùng nhau vì mỗi nhóm chỉ có một đơn trong mỗi task.
- Hình vẽ lọc, gắn khu vực và cộng tạm như ba chỗ khác nhau. Thật ra cùng một task làm liền một mạch.

## Câu 17–18: bài toán và đoán thử

- **Vai:** người phụ trách dữ liệu của SuperMart, 4 cửa hàng, hai khu vực Bắc và Nam.
- **Dữ liệu thiếu gì:** hóa đơn chỉ có mã cửa hàng, không có khu vực; lẫn 2 đơn ngoài quý 4.
- **Vì sao Spark:** 12 đơn thì tính tay được. Quy mô thật trong CF 1.11 là 3 tỷ đơn, khoảng 300 GB, khoảng 2.400 partition (`illustration`, ước lượng).
- **Đoán thử:** "Khu vực Nam, món nào có doanh thu quý 4 cao nhất?" Sữa, Bánh hay Nước. Đáp án: Bánh 20, chỉ hơn Sữa 1.

## Câu 19: thành phần giới thiệu trước

| # | Thành phần | Là gì | Vai trò trong flow này | Vì sao cần |
|---|---|---|---|---|
| 1 | Hóa đơn | Một dòng trong bảng `orders` | Được lọc, đóng dấu, chia và cộng | Là thứ ta cần câu trả lời từ đó |
| 2 | Partition | Một phần của bảng | 3 file thành 3 partition | Có nhiều phần mới làm cùng lúc được |
| 3 | Driver | Chương trình lập kế hoạch và giao việc | Chia job thành task, nhớ dữ liệu ở đâu | Các máy không tự biết phải làm gì |
| 4 | Executor | Tiến trình làm việc, có CPU và RAM riêng | Chạy task, giữ file shuffle | Thêm executor thì thêm việc làm cùng lúc |
| 5 | Task | Việc nhỏ nhất, xử lý đúng một partition | Lọc, gắn khu vực, chia ngăn | Hỏng thì chỉ làm lại phần đó |
| 6 | RAM và đĩa | Hai chỗ để của mỗi executor | RAM giữ bản `stores`, đĩa giữ file shuffle | RAM nhanh nhưng ít, đĩa giữ được lâu hơn |
| 7 | Shuffle | Bước chia lại dữ liệu theo khóa | Đưa đơn cùng khu vực, cùng món về chung partition | Không ở chung thì không cộng được |

## Câu 20: thông số từng trạm

Nguồn: CF S1.a đến S3, "Trạng thái trên từng executor" (`measured`). Bản dựng: `/vi/journey/supermart`.

| Trạm | Giai đoạn | Nơi chạy | Số dòng | Partition | Shuffle | Dữ liệu nằm ở |
|---|---|---|---|---|---|---|
| Mở đầu | Chưa chạy | Chưa có | 12 | 3 | Chưa có | Storage |
| 1 | Stage 1 | 3 task, 2 executor | 12 | 3 | Chưa có | Storage |
| 2 | Stage 1 | E0: 1 task, E1: 2 task | 12 → 10 | 3 | Chưa có | RAM của task |
| 3 | Stage 1 | E0: 1 task, E1: 2 task | 10 → 10 | 3 | Chưa có | RAM của task |
| 4 | Cuối Stage 1 | E0: 1 task, E1: 2 task | 10 → 10 | 3 → 4 | Ghi 648 B | Đĩa executor |
| 5 | Đầu Stage 2 | E0: 2 task, E1: 2 task | 10 | 4 | Đọc 648 B, 358 B qua mạng | Đĩa → RAM |
| 6 | Stage 2 | E0: 2 task, E1: 2 task | 10 → 5 | 4 | Đã đọc xong | RAM của task |
| 7 | Stage 3 | Task 3.2 ở E1 | 5 → 4 | 4, trống 3 | Đọc 285 B, 86 B qua mạng | RAM của task |
| Kết | Xong | Driver nhận kết quả | 4 | Không còn | Đã xong | Driver |

358 B qua mạng = 86 (task 2.0) + 172 (2.1) + 100 (2.3). Phần còn lại, 290 B, đọc từ đĩa cùng máy.
Ở lần shuffle đầu, xe từ E0 sang E1 chở 186 B (86 + 100), xe từ E1 sang E0 chở 172 B.
