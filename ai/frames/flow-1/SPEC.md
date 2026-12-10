# Khung flow số 1: đặc tả

> **Trạng thái: bản 0.3, đã có trong framework** là package `@docframes/journey`. Mỗi flow là một file dữ liệu `*.journey.ts`. Cách viết: [recipes/journey.md](../../recipes/journey.md).
> Đã dựng: `/vi/journey/supermart` (Spark) và `/vi/journey/order-paid` (Kafka). `prototypes/journey` là bản thử ban đầu, giữ lại để đối chiếu.
> Phiếu mẫu: [spark.md](spark.md), [kafka.md](kafka.md).

Khung flow số 1 kể một **data flow** bằng cảnh 3D liền mạch. Người đọc cuộn trang để đi theo một món dữ liệu từ câu hỏi mở đầu tới câu trả lời cuối. Cuộn lui thì mọi thứ chạy ngược.

Trước khi đi theo dữ liệu, người đọc được biết **bài toán** và làm quen **các thành phần** (mục 10). Trong lúc đi, họ luôn xem được **thông số** của flow (mục 11).

## 1. Khi nào dùng

**Dùng khi trả lời được cả ba câu:**

1. Có một đơn vị dữ liệu cụ thể để đi theo không?
2. Có điểm bắt đầu và điểm kết thúc không?
3. Dữ liệu có đổi chỗ hoặc đổi dạng ở từng bước không?

**Không dùng cho:** kiến trúc tổng quan, cơ chế bên trong một thuật toán, so sánh hay chọn cấu hình, danh sách tính năng. Những loại này cần template khác.

## 2. Hai lớp

| Lớp | Trả lời | Ai dùng | Kích thước |
|---|---|---|---|
| **Kiến thức** | Hệ thống có gì, quan hệ ra sao, làm gì với dữ liệu | Người viết, AI | Mở rộng được |
| **Hình ảnh** | Người đọc nhìn thấy gì | Người đọc | Cố định: 10 hình khối, 12 chuyển động |

Luôn đi từ lớp kiến thức sang lớp hình ảnh. Không chọn hình trước rồi tìm nghĩa cho nó.

**Luật gốc: một hình khối hoặc chuyển động chỉ mang một nghĩa, trong mọi bài.**

## 3. Lớp kiến thức: đối tượng

### 3.1 Các nhóm

| Nhóm | Tên | Gồm | Hình khối |
|---|---|---|---|
| A | Data Entity | record, message/event, file/object, dataset, batch, transaction, state | Kiện hàng |
| B | Data Endpoint | *Không phải loại đối tượng, mà là vai trò* `source`, `sink`, `both` gắn lên nhóm C hoặc lên hệ thống ngoài | Theo đối tượng gốc |
| C | Storage & Buffer | **Bền:** database, object storage, file system, log, WAL, checkpoint storage, warehouse, lake. **Tạm:** RAM buffer, cache, queue trong RAM, file tạm | Nhà kho (bền), khay tạm (tạm) |
| D | Compute & Processing | **Execution unit:** task, consumer, producer. **Worker:** executor, Trino worker | Cửa xử lý (unit), sàn nhà (worker) |
| E | Control & Orchestration | driver, scheduler, controller, coordinator, resource manager, orchestrator | Tháp điều khiển |
| F | Metadata & State | schema, catalog, manifest, offset, partition metadata, execution state, configuration | Bảng thông tin |
| G | Communication & Transport | truyền trong cùng máy, truyền qua mạng, replication link, RPC | Đường đi |
| H | Runtime & Infrastructure | process, container, pod, node, cluster, zone | Sàn nhà |
| I | Observability & Reliability | failure event, alert, health check, metric | Đèn báo |
| J | Organization & Routing | partition, shard, bucket, segment, replica | Thùng có số |

File tạm trên đĩa (spill, shuffle file) vẫn vẽ bằng **nhà kho** vì tốn chi phí ghi đĩa, kèm nhãn "đĩa cục bộ" để phân biệt với lưu trữ bền.

### 3.2 Luật xếp nhóm

Để mỗi thứ chỉ có một chỗ:

1. **Nguồn và đích là vai trò.** S3 thuộc nhóm C, gắn `role: source`.
2. **Phép xử lý là hành động, không phải đối tượng.** Filter, Join, Aggregate nằm ở mục 5.
3. **Batch hay stream là thuộc tính của cả flow** (`mode`). Chỉ khi "batch" là một nhóm dữ liệu cụ thể đang di chuyển thì nó mới thuộc nhóm A.
4. **CPU, RAM còn trống, băng thông, giao thức là thuộc tính.** Chỉ thành đối tượng khi bài nói chính về nó.
5. **Khóa (partition key, routing key) là thuộc tính ghi trên mặt kiện hàng.**
6. **Giao thức (Raft, gRPC) không vẽ.** Vẽ thành phần chạy giao thức đó.
7. **Checkpoint:** nơi lưu thuộc C; thông tin vị trí thuộc F; hành động lưu nằm ở mục 5.
8. **Cùng tên chưa chắc cùng nghĩa.** Với partition, bucket, replica, phiếu phải ghi rõ nghĩa trong công nghệ đang nói. Ví dụ: S3 bucket là nơi chứa object (C), Hive bucket là cách chia theo hash (J).
9. **Một đối tượng thuộc hai nhóm thì lấy nhóm mà câu chuyện cần, phần còn lại thành vị trí đặt.** Kafka partition là thùng có số (J), đặt trong nhà kho (C) trên sàn broker (H).

### 3.3 Mỗi đối tượng cần khai báo

| Trường | Bắt buộc | Nghĩa |
|---|---|---|
| `id`, `name` | Có | Tên hiện trên nhãn giữ đúng thuật ngữ gốc |
| `group`, `kind` | Có | Nhóm A–J và loại cụ thể |
| `on` | Trừ A | Nằm trên sàn nào, trong kho nào |
| `role` | Khi là nguồn/đích | `source`, `sink`, `both` |
| `firstSeen` | Có | Trạm đầu tiên nó xuất hiện |
| `notIts` | Với E, F | Việc nó **không** làm, để tránh hiểu nhầm |

## 4. Lớp kiến thức: quan hệ

| Quan hệ | Cách thể hiện |
|---|---|
| contains, belongs to, stores, runs on | **Vị trí:** đặt vật này trong hoặc trên vật kia |
| reads, writes, transfers to, replicates to | **Kiện hàng di chuyển** |
| processes, executes | **Kiện hàng đi qua cửa** |
| schedules, controls, manages, monitors, communicates with | **Chấm sáng** (chuyển động `phát lệnh`) |
| depends on, references | Không vẽ. Để trong "Đọc sâu hơn" |

Quan hệ lồng nhau sâu tối đa **3 cấp** (sàn → kho → thùng).

## 5. Lớp hình ảnh: 10 hình khối

| # | Hình khối | Nghĩa | Phải có | Trạng thái | Không được |
|---|---|---|---|---|---|
| 1 | **Kiện hàng** | Dữ liệu | Mặt trên ghi 2–3 giá trị thật; màu theo một trường phân loại | bình thường, có dấu, bản sao (nhạt hơn), bị loại (xám) | Trống trơn, không ghi gì |
| 2 | **Thùng có số** | Partition, shard, bucket | Số thứ tự; số kiện bên trong | rỗng, có hàng, đầy; loại *có thứ tự* thì có ô đánh số | Dùng cho kho lưu trữ |
| 3 | **Nhà kho** | Dữ liệu nằm trên đĩa | Nhãn nói loại lưu trữ và vai trò | mở, đóng, mất | Dùng cho RAM |
| 4 | **Khay tạm** | Dữ liệu nằm trong RAM | Nhãn; sức chứa nhìn thấy được | trống, đầy, tràn | Vẽ như thứ bền |
| 5 | **Cửa xử lý** | Một đơn vị thực thi | Tên; đầu vào; đầu ra | chờ, đang chạy, xong, hỏng | Một cửa xử lý hai thùng cùng lúc |
| 6 | **Tháp điều khiển** | Thành phần ra lệnh | Nhãn nói rõ việc nó không làm | đang theo dõi, đang phát lệnh | Đứng trên đường đi của dữ liệu chính |
| 7 | **Bảng thông tin** | Metadata, vị trí đọc | Nội dung thật, đổi theo câu chuyện | cũ, vừa cập nhật | Chứa dữ liệu nghiệp vụ |
| 8 | **Đường đi** | Truyền dữ liệu | **Băng chuyền** = cùng máy; **xe tải** = qua mạng | chạy, nghẽn, đứt | Dùng băng chuyền nối hai sàn khác nhau |
| 9 | **Sàn nhà** | Worker, node, broker, cluster | Tên máy ở mép sàn | sáng, tối (chết) | Dùng để trang trí |
| 10 | **Đèn báo** | Lỗi, cảnh báo, tải cao | Màu **và** hình khác nhau | tắt, cảnh báo, lỗi | Nhấp nháy trang trí |

**Biến thể được phép:** bảng thông tin có hai dạng là *bảng đứng* và *thẻ gắn* vào thùng (ví dụ vị trí đọc).

**Chỉ ở trạm kết:** *bảng báo cáo* giữ câu trả lời. Nó là đích của kiện hàng, không phải hình khối thứ 11 để dùng giữa đường. *Ô xếp hạng* là thùng có số vẽ phẳng trên nền.

Cây, nhà dân, biển hiệu là **cảnh nền**: không nhãn, không chuyển động có nghĩa, không dùng hình dáng giống 10 hình khối trên.

## 6. Lớp hình ảnh: 12 chuyển động

| # | Chuyển động | Nhìn thấy | Dữ liệu trước → sau |
|---|---|---|---|
| 1 | `đi` | Kiện hàng chạy trên băng chuyền hoặc xe tải | Giữ nguyên, đổi chỗ |
| 2 | `rẽ nhánh` | Cùng làn vào, tách ra theo khóa | Giữ nguyên, chia nhóm |
| 3 | `nhân bản` | Một kiện thành nhiều bản nhạt hơn | 1 → n giống hệt |
| 4 | `loại bỏ` | Kiện xám đi, rời đường, rơi vào khay loại | n → ít hơn |
| 5 | `đổi mặt` | Mặt kiện được đóng dấu hoặc in lại | Cùng số kiện, khác nội dung |
| 6 | `nhập lại` | Nhiều kiện chập thành một, số cộng lên | n → 1 |
| 7 | `tách ra` | Một kiện mở thành nhiều kiện khác nhau | 1 → n khác nhau |
| 8 | `xếp thứ tự` | Các kiện đổi chỗ cho nhau rồi đứng yên | Cùng kiện, khác thứ tự |
| 9 | `cất/lấy` | Kiện hạ vào kho hoặc khay, hoặc được lấy ra | Xem luật 7.2 |
| 10 | `chờ` | Kiện dồn hàng trước cửa hoặc trong khay | Giữ nguyên |
| 11 | `phát lệnh` | Chấm sáng chạy giữa tháp, cửa, bảng | Không đổi dữ liệu |
| 12 | `hỏng rồi làm lại` | Đèn lỗi, vật tối đi, phần việc mất được làm lại | Quay về trạng thái trước |

### 6.1 Từ hành động sang chuyển động

| Nhóm | Hành động → chuyển động |
|---|---|
| **Movement & Routing** | transfer, dequeue → `đi` · partition, route → `rẽ nhánh` · broadcast → `nhân bản` + `đi` · replicate → `nhân bản` + `đi` + `cất/lấy` · queue, buffer → `chờ` · rebalance → `phát lệnh` (đổi phân công) hoặc `rẽ nhánh` (chia lại dữ liệu) · loop → `đi` trên đường vòng |
| **Transformation** | filter, deduplicate → `loại bỏ` · map, enrich, project, serialize, deserialize, compress, decompress → `đổi mặt` · aggregate → `nhập lại` · join → `đổi mặt` (bảng nhỏ có sẵn tại chỗ) hoặc `rẽ nhánh` + `nhập lại` (hai bên cùng chia lại) · union → `đi` vào chung làn · group → `rẽ nhánh` · sort → `xếp thứ tự` · split → `tách ra` |
| **Persistence** | write, flush, read, cache, checkpoint, restore → `cất/lấy` · commit → `phát lệnh` + `đổi mặt` · compact → `nhập lại` · evict, expire, delete, vacuum → `loại bỏ` |
| **Control** | schedule, dispatch, assign, start, resume, cancel, coordinate, elect leader, acquire lock → `phát lệnh` · pause → `chờ` · scale up, scale down → `phát lệnh` + thêm hoặc bớt sàn |
| **State** | update state, commit offset → `đổi mặt` trên bảng thông tin · replicate state, synchronize → `nhân bản` · lock, unlock → `phát lệnh` · validate → `loại bỏ` nếu sai, `đi` nếu đúng · resolve conflict → `nhập lại` |
| **Failure & Recovery** | fail, timeout, retry, rollback, recover → `hỏng rồi làm lại` · drop → `loại bỏ` · dead letter → `rẽ nhánh` · replay → `cất/lấy` lại từ kho · failover, reassign → `phát lệnh` · skip → `đi` |
| **Monitoring** | Tất cả → đèn báo, hoặc `phát lệnh` đi về tháp |
| **Security & Governance** | Chưa có trong phiên bản 1 |

Hành động phức tạp thì ghép, không tạo chuyển động mới. **Shuffle = `rẽ nhánh` + `cất/lấy` trên đĩa + `đi` bằng xe tải.**

## 7. Luật để hình không nói sai

1. **Bảo toàn.** Số kiện và tổng giá trị trước, sau mỗi trạm phải khớp. Kiện biến mất thì phải thấy nó bị `loại bỏ` hoặc được `nhập lại`.
2. **Đọc không làm mất.** Lấy dữ liệu từ kho là lấy **bản sao**, bản gốc ở lại. Chỉ `loại bỏ` mới làm kho vơi đi.
3. **Nối vai nhân vật chính.** Nhân vật chính luôn mang màu riêng. Khi nó bị `nhập lại` hoặc `đổi mặt`, kiện kết quả nhận màu đó và nhãn ghi "có đơn 7". Khi nó được `nhân bản`, chỉ bản đang được kể mang màu.
4. **Khác sàn thì đi xe tải.** Cùng sàn thì đi băng chuyền. Nhờ vậy chi phí mạng nhìn là thấy.
5. **Dữ liệu qua tháp phải nói ra.** Dữ liệu chính không đi qua tháp. Nếu công nghệ thật sự có lúc gom dữ liệu về thành phần điều phối thì vẽ đúng như vậy và giải thích.
6. **Song song thì chạy cùng lúc.** Không vẽ lần lượt những việc xảy ra đồng thời.
7. **Làn xếp theo sàn, không xếp theo số thứ tự.** Các làn cùng máy phải nằm cạnh nhau.
8. **Sự cố phải ghi chữ "Nếu".** Trạm sự cố là tình huống giả định và phải phục hồi xong trong trạm đó hoặc trạm kế tiếp.
9. **Ẩn dụ phải khai chỗ sai** trong "Đọc sâu hơn".

## 8. Tín hiệu nhìn là hiểu

| Tín hiệu | Cách thể hiện |
|---|---|
| Nhân vật chính | Một màu dành riêng. **Không vật nào khác, kể cả cảnh nền, được dùng màu này** |
| Song song | Nhiều làn chạy cùng lúc |
| Lệch tải | Một thùng đầy, các thùng khác vơi; kèm số |
| Tốn kém | Đi bằng xe tải, hạ xuống kho; kèm số đo nếu có |
| Nghẽn | Kiện dồn hàng (`chờ`) |
| Lệnh khác dữ liệu | Lệnh là chấm sáng, dữ liệu luôn có hình khối |

Không truyền đạt điều gì chỉ bằng màu: luôn kèm nhãn, hình hoặc số.

## 9. Bố cục và giới hạn

**Đường đi là phần logical, sàn nhà là phần physical.** Đường đi cho biết dữ liệu qua những bước nào. Sàn cho biết việc đó diễn ra trên máy nào. Nếu hai phần xung đột, ưu tiên đường đi dễ theo dõi, rồi tô tên máy ở mép sàn.

| Giới hạn | Mức |
|---|---|
| Số trạm, không tính mở đầu và kết | 4–8 |
| Chuyển động chính mỗi trạm | 1 (thêm tối đa 2 chuyển động phụ) |
| Loại đối tượng mới mỗi trạm | Tối đa 2 (mở đầu tối đa 3) |
| Số kiện hàng trong cảnh | 6–15 |
| Tiêu đề trạm | Tối đa 10 tiếng |
| Lời kể mỗi trạm | Tối đa 45 tiếng |
| Thuật ngữ mới mỗi trạm | 1, đặt sau khi người đọc đã thấy hình |

**Mỗi trạm gồm:** tiêu đề nói kết luận, lời kể, thuật ngữ, tối đa một con số lớn, và "Đọc sâu hơn" (cơ chế, số liệu, chỗ ẩn dụ sai, nguồn).

**Bốn kiểu máy quay:** `toàn cảnh` (mở đầu, kết), `cận cảnh` (tại trạm), `đi theo` (giữa hai trạm, bám nhân vật chính), `so sánh` (thấy hai máy cùng lúc). Không dùng kiểu khác.

**Bắt buộc về tiếp cận:** cuộn lui được; đi được bằng bàn phím; có thanh trạm; dùng được ở 375px; khi người đọc bật giảm chuyển động thì mỗi trạm là một cảnh tĩnh đã xong việc; chữ kể đủ ý khi không có cảnh 3D.

## 10. Ba chặng của một bài

| Chặng | Trả lời | Người đọc làm gì | Dài |
|---|---|---|---|
| **1. Bài toán** | Tôi là ai, cần giải quyết gì, có dữ liệu gì, vì sao dùng công nghệ này? | Bấm từng bước, đoán thử kết quả | 3–4 bước |
| **2. Thành phần** | Trong cảnh có những gì, mỗi thứ để làm gì? | Máy quay bay tới từng thành phần; tự bấm hoặc để tự chạy | 5–7 bước |
| **3. Dòng dữ liệu** | Dữ liệu đi qua chúng thế nào? | Cuộn theo nhân vật chính | 4–8 trạm |

Cả ba chặng dùng **cùng một cảnh 3D**, không chuyển trang. Người đọc luôn thấy mình ở chặng nào, và nhảy sang chặng khác lúc nào cũng được. Người đã biết bài toán có thể vào thẳng chặng 3.

### 10.1 Bài toán

| Bước | Nội dung | Giới hạn |
|---|---|---|
| Tình huống | Vai của người đọc và câu hỏi cần trả lời | Một câu hỏi |
| Dữ liệu | Vài dòng thật trong dữ liệu mẫu; nói rõ dữ liệu **thiếu** gì hoặc lẫn gì | 3–5 dòng, phải có nhân vật chính |
| Công cụ | Vì sao cần công nghệ này. Nếu dữ liệu mẫu nhỏ đến mức không cần nó thì phải nói thẳng, rồi đặt cạnh quy mô thật | 2 cột so sánh |
| Đoán thử | Người đọc chọn một đáp án; trạm kết nhắc lại và so với kết quả | 2–4 lựa chọn, được bỏ qua |

### 10.2 Thành phần

Mỗi thành phần là một thẻ, cùng thứ tự mục:

| Mục | Nghĩa | Bắt buộc |
|---|---|---|
| Tên | Thuật ngữ gốc, kèm hình ảnh đại diện trong cảnh | Có |
| Là gì | Khái niệm, một câu, không dùng thuật ngữ chưa giới thiệu | Có |
| Vai trò | Nó làm gì **trong flow này** | Có |
| Vì sao cần | Thiếu nó thì sao | Có |
| Không làm | Điều hay bị hiểu nhầm | Với nhóm E, F |
| Thông số | Số lượng, cấu hình, vị trí trong flow này | 2–3 dòng |

Luật:

1. **Thứ tự từ dễ thấy đến trừu tượng:** dữ liệu → nơi chứa → ai ra lệnh → chạy ở đâu → ai xử lý → cách trao đổi.
2. Máy quay bay tới, vật đang nói được khoanh trên mặt đất, nhãn của vật khác tắt đi.
3. Cảnh phải đang ở lúc thành phần đó làm việc, không đứng yên.
4. Trong chặng 3, bấm vào nhãn của một vật thì mở thẻ của nó, và **quay lại đúng chỗ đang cuộn**.
5. Chỉ giới thiệu thứ xuất hiện trong chặng 3. Thành phần chưa giới thiệu thì không được dùng ở chặng 3.

## 11. Thông số của flow

Ba mức, từ gần tới xa:

| Mức | Hiện ở đâu | Gồm | Khi nào đổi |
|---|---|---|---|
| **Trạm** | Thanh thông số, luôn cùng một chỗ, tắt được | Giai đoạn, nơi chạy, số dòng vào → ra, số phần, dữ liệu đi qua mạng, dữ liệu nằm ở đâu | Theo trạm |
| **Thành phần** | Trong thẻ thành phần | Số lượng, cấu hình, vị trí | Theo thành phần |
| **Cả flow** | Hồ sơ flow, mở khi cần | Bảng dưới | Không đổi |

**Hồ sơ flow gồm:** câu hỏi; input (định dạng, số file, số dòng); output; công nghệ và phiên bản; kiểu chạy (`batch`, `stream`); cụm máy; cấu hình khác mặc định; số giai đoạn và đơn vị xử lý; số dòng qua từng chặng; nơi và cách đo; mức tin cậy; nguồn; phần chưa thể hiện.

Luật:

1. Cùng một trường thì cùng tên và cùng vị trí ở mọi trạm. Không có giá trị thì ghi "chưa có", không ẩn trường.
2. Tối đa 6 trường trên thanh thông số.
3. Không có nguồn thì không ghi số. Số minh họa phải ghi rõ là minh họa.
4. Thanh thông số không được chứa điều kiện bắt buộc để hiểu câu chuyện. Tắt nó đi vẫn hiểu.

## 12. Vỏ: những gì đổi theo chủ đề

| Cố định | Đổi được |
|---|---|
| Dáng của 10 hình khối, cách chạy của 12 chuyển động, luật mục 7, giới hạn mục 9 | Bảng màu, vật liệu, cảnh nền, thế giới ẩn dụ (cửa hàng, bưu điện…), chi tiết trên mặt kiện hàng |

Một bài chỉ dùng **một** thế giới ẩn dụ.

## 13. Phiếu tiêu chí

AI hoặc người viết trả lời đủ 20 câu trước khi vẽ. Không có nguồn cho câu nào thì **hỏi lại, không đoán**.

| # | Câu hỏi | Dùng để |
|---|---|---|
| 1 | Bài toán là gì? Viết thành một câu hỏi và câu trả lời cuối | Mở đầu, kết |
| 2 | Input và output là gì? | Nguồn, đích |
| 3 | Đi theo đơn vị dữ liệu nào, vì sao chọn nó? | Nhân vật chính |
| 4 | Có những đối tượng nào thuộc nhóm A–J? | Hình khối |
| 5 | Chúng quan hệ thế nào? | Vị trí, lệnh |
| 6 | Có những hành động nào? | Chuyển động |
| 7 | Mỗi hành động đổi dữ liệu ra sao? | Trước/sau |
| 8 | Có mấy trạm, mỗi trạm kết luận gì? | Nhịp kể |
| 9 | Dữ liệu dừng ở đâu giữa đường, RAM hay đĩa? | Kho, khay |
| 10 | Ai điều phối, ai giữ trạng thái? | Tháp, bảng |
| 11 | Nghẽn hoặc hỏng ở đâu? | Đèn, trạm sự cố |
| 12 | Logical và physical khác nhau ở đâu? | Đường đi, sàn |
| 13 | Số liệu và hành vi lấy từ nguồn nào? | Nguồn, mức tin cậy |
| 14 | Dữ liệu mẫu cụ thể trước và sau **mỗi** trạm? | Mặt kiện hàng |
| 15 | Cố ý không vẽ gì, vì sao? | Giữ cảnh gọn |
| 16 | Ẩn dụ sai với thực tế ở đâu? | "Đọc sâu hơn" |
| 17 | Người đọc đóng vai ai, trong tình huống nào? Vì sao cần công nghệ này? | Chặng Bài toán |
| 18 | Cho người đọc đoán điều gì? | Đoán thử, trạm kết |
| 19 | 5–7 thành phần nào cần giới thiệu trước? Mỗi cái là gì, vai trò, vì sao cần? | Chặng Thành phần |
| 20 | Thông số từng trạm và hồ sơ flow gồm gì? | Thanh thông số, hồ sơ |

**Nhân vật chính tốt** đi qua hết các trạm, không bị loại giữa đường, và có ít nhất một lần gặp dữ liệu khác hoặc đổi máy.

### 13.1 Kiểm tra phiếu

- [ ] Trả lời đủ ba câu ở mục 1.
- [ ] Mọi đối tượng ánh xạ được vào 10 hình khối, mọi hành động vào 12 chuyển động.
- [ ] Số kiện và tổng giá trị khớp qua từng trạm.
- [ ] Không vượt giới hạn mục 9.
- [ ] Câu hỏi ở mở đầu được trả lời ở kết bằng chính nhân vật chính.
- [ ] Mỗi con số có nguồn và mức tin cậy: `measured`, `release-notes`, `illustration`, `background`.
- [ ] Câu 15 và 16 không để trống.
- [ ] Mọi thành phần có nhãn ở chặng 3 đều có thẻ ở chặng 2.
- [ ] Thanh thông số có đủ các trường ở mọi trạm.

## 14. Máy kiểm được gì, còn lệch gì

`docframes check` tự chặn những lỗi làm hình nói sai:

| Luật | Máy kiểm |
|---|---|
| 7.1 Bảo toàn | `nhập lại` mà tổng không khớp; kiện đã mất mà vẫn dùng; thùng không đủ chỗ |
| 7.2 Đọc không làm mất | Tự để lại bản mờ trong nhà kho |
| 7.3 Nối vai | Tự chuyển màu cam sang kiện kết quả khi `nhập lại` |
| 7.4 Khác sàn đi xe tải | Kiện đổi sàn mà không có xe; băng chuyền chạy qua hai sàn |
| 7.8 Sự cố ghi "Nếu" | Trạm có `fail` mà tiêu đề không mở đầu bằng "Nếu" |
| 9 Giới hạn | Số trạm, số kiện, độ dài tiêu đề và lời kể (cảnh báo) |
| 10.2, 11 | Nhãn không có thẻ giải thích; trạm thiếu thông số |

**Người vẫn phải kiểm:** 7.5 (dữ liệu qua tháp), 7.6 (song song), 7.7 (thứ tự làn), chữ có đúng với nguồn không, và nhìn từng trạm trên trình duyệt.

Còn lệch với đặc tả:

| Hiện tại | Đặc tả | Mục |
|---|---|---|
| Thùng file và thùng sau shuffle khác dáng nhau | Cùng là partition nên cùng dáng | 2 |
| Nơi driver nhớ vị trí file shuffle (`MapOutputTracker`) chỉ nói bằng chữ | Bảng thông tin cạnh tháp | 2 |

Rút ra khi dựng:

- **Đặt sàn máy trước, đặt trạm sau.** Một máy giữ nguyên một sàn từ đầu đến cuối flow. Khoảng trống giữa hai sàn là mạng, chỉ xe tải được qua.
- **Ghim nhân vật chính nhường chỗ ở trạm kết.** Trên bảng báo cáo chỉ giữ viền màu, vì ghim che mất con số.
- **Khung dùng lại được cho loại flow khác.** Kafka có máy chết, đổi leader và đọc lại mà không cần thêm hình khối hay chuyển động nào.

## 15. Chưa quyết

1. Giao diện tối của cảnh 3D. Hiện khung luôn sáng.
2. Bản tiếng Anh của hai bài đã dựng. File dữ liệu nhận cả vi và en, nhưng nội dung mới có tiếng Việt.
3. Streaming dài hạn: đường vòng có đủ không, hay cần khung riêng.
4. Nhóm Security & Governance.
