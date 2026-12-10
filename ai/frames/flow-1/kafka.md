# Phiếu khung flow số 1: Kafka, sự kiện "đơn 7 đã trả tiền"

> Theo [SPEC.md](SPEC.md). Đã dựng ở `apps/docs/src/visuals/kafka/order-paid.journey.ts`; câu 17–20 nằm trong `brief`, `tour`, `meter` và `profile` của file đó.
> **Khác với bảng bên dưới:** tin b ("đơn 7 đã tạo") đã nằm sẵn trong p1 ở cả 3 broker từ đầu cảnh, để trạm 2 và 3 chỉ kể về một tin. Partition được vẽ bằng nhà kho có ô đánh số.
> Nguồn là phần tìm được từ tài liệu chính thức của Kafka, chưa đọc trọn trang gốc và chưa chạy lab. Dữ liệu mẫu là `illustration`.
> `mode: stream` · Thế giới ẩn dụ: bưu điện.

## Câu 1–3: câu chuyện

- **Câu hỏi:** "Khách vừa trả tiền đơn 7. Nếu một máy chết ngay lúc đó, bộ phận giao hàng có còn nhận được tin không?"
- **Trả lời:** Có. Tin đã được chép sang máy khác trước khi được xác nhận.
- **Input:** 6 sự kiện từ ứng dụng bán hàng. **Output:** ứng dụng giao hàng đọc được sự kiện.
- **Nhân vật chính:** sự kiện "đơn 7 đã trả tiền". Nó phải đứng sau "đơn 7 đã tạo", được chép sang máy khác, và sống sót qua sự cố.

## Câu 4: đối tượng

| Đối tượng | Nhóm | Hình khối | Đặt ở | Trạm đầu |
|---|---|---|---|---|
| 6 sự kiện | A | Kiện hàng, ghi khóa và nội dung | | Mở đầu |
| Producer | D | Cửa xử lý | Ngoài cluster | Mở đầu |
| Partition p0, p1, p2 của topic `orders` | J | Thùng có số, loại có thứ tự | Trong nhà kho | 1 |
| Broker 1, 2, 3 | H | Sàn nhà | Cluster | 2 |
| Log trên đĩa của broker | C | Nhà kho | Mỗi broker | 2 |
| Replica của p1 | J | Thùng có số, cùng số 1 | Broker 1, 3 | 3 |
| Đường chép giữa các broker | G | Đường đi, xe tải | Giữa các sàn | 3 |
| Controller | E | Tháp điều khiển | Ngoài sàn | 5 |
| Trạng thái broker | I | Đèn báo | Mép sàn | 5 |
| Consumer của nhóm giao hàng | D | Cửa xử lý | Ngoài cluster | 6 |
| Committed offset | F | Bảng thông tin, dạng thẻ gắn | Trên thùng p1 | 7 |

Partition trong Kafka là **một log có thứ tự, nằm trên đĩa của broker**. Khác với partition của Spark.

## Câu 5 và 12: quan hệ, logical và physical

- **Logical:** topic có 3 partition. **Physical:** mỗi partition có 3 bản trên 3 broker, một bản là leader.
- Chỉ vẽ đủ 3 bản cho p1. Broker 2 giữ leader của p1; broker 1 và 3 giữ bản sao.

## Câu 6–8 và 14: các trạm

| Trạm | Kết luận (tiêu đề) | Chuyển động chính | Phụ | Nhân vật chính |
|---|---|---|---|---|
| Mở đầu | Máy chết thì tin có mất không? | | | Vừa được tạo |
| 1 | Cùng đơn thì vào cùng một thùng | `rẽ nhánh` | `đi` | Vào p1 theo khóa "đơn 7" |
| 2 | Tin mới luôn xếp vào cuối | `cất/lấy` | | Nằm ở ô số 1 |
| 3 | Chép sang hai máy khác | `nhân bản` | `đi`, `cất/lấy` | Có ở cả 3 broker |
| 4 | Đủ bản sao mới báo đã nhận | `phát lệnh` | `đổi mặt` | Có dấu "đã xác nhận" |
| 5 | Nếu máy chính chết, máy khác thay | `hỏng rồi làm lại` | `phát lệnh` | Còn nguyên ở broker 1 và 3 |
| 6 | Người nhận tự đến lấy | `cất/lấy` | `đi` | Bản sao tới ứng dụng giao hàng |
| 7 | Ghi nhớ đã đọc tới đâu | `đổi mặt` | `phát lệnh` | Vẫn còn trong thùng |
| Kết | Giao hàng đã nhận được tin | | | Trả lời câu hỏi |

### Dữ liệu trước và sau

Dữ liệu mẫu, theo thứ tự gửi. Partition được gán để minh họa, không phải kết quả hash thật.

| Sự kiện | Khóa | Nội dung | Partition | Offset |
|---|---|---|---|---|
| a | đơn 5 | đã tạo | p0 | 0 |
| b | đơn 7 | đã tạo | p1 | 0 |
| c | đơn 6 | đã tạo | p2 | 0 |
| **d** | **đơn 7** | **đã trả tiền** | **p1** | **1** |
| e | đơn 5 | đã trả tiền | p0 | 1 |
| f | đơn 8 | đã tạo | p2 | 1 |

| Trạm | Trước | Sau |
|---|---|---|
| 1 | 6 sự kiện một hàng | p0: a, e · p1: b, d · p2: c, f |
| 2 | p1 leader: b | p1 leader: b, **d** (offset 1) |
| 3 | d chỉ có ở broker 2 | d có ở broker 1, 2, 3 |
| 4 | Chưa xác nhận, consumer chưa thấy | Đã xác nhận, consumer thấy được |
| 5 | Leader của p1: broker 2 | Leader của p1: broker 3; còn 2 bản |
| 6 | Consumer chưa có d | Consumer có bản của b, d; p1 vẫn còn b, d |
| 7 | Committed offset của p1: 0 | Committed offset của p1: 2 (tin kế tiếp sẽ đọc) |

**Kiểm tra bảo toàn:** 6 sự kiện vào, 6 sự kiện trong topic ở mọi trạm. Đọc không làm giảm.

## Câu 9–11: nơi dừng, điều phối, sự cố

- **Đĩa:** log ở mỗi broker, giữ theo thời hạn của topic chứ không theo việc đã đọc hay chưa.
- **Điều phối:** controller phát hiện broker chết vì mất heartbeat và chọn leader mới. Tin nhắn không đi qua vai trò controller.
- **Sự cố chính:** trạm 5. Cấu hình giả định: 3 bản, `acks=all`, `min.insync.replicas=2`. Mất một broker thì còn đủ 2 bản để ghi tiếp.
- **Sự cố phụ, để trong "Đọc sâu hơn" trạm 7:** consumer xử lý xong rồi chết trước khi commit offset thì tin được đọc lại. Đó là at-least-once.

## Câu 13: nguồn

| Khẳng định | Nguồn | Mức |
|---|---|---|
| Cùng khóa vào cùng partition; chỉ bảo đảm thứ tự trong một partition | [Introduction 4.4](https://kafka.apache.org/44/getting-started/introduction/) | `background` |
| Tin không bị xóa khi đọc; giữ theo cấu hình của topic | [Introduction 4.4](https://kafka.apache.org/44/getting-started/introduction/) | `background` |
| Tin được xác nhận khi mọi bản trong ISR đã ghi; consumer chỉ thấy tin đã xác nhận | [Design 4.4](https://kafka.apache.org/44/design/design/) | `background` |
| `acks=all` chờ các bản đang trong ISR, không phải mọi bản | [Design 4.4](https://kafka.apache.org/44/design/design/) | `background` |
| Controller chọn leader mới từ ISR | [Design 4.4](https://kafka.apache.org/44/design/design/) | `background` |
| Mất heartbeat quá `broker.session.timeout.ms` thì coi là offline | [Broker Configs 4.4](https://kafka.apache.org/44/configuration/broker-configs/) | `background` |
| Commit sau khi xử lý cho at-least-once | [KafkaConsumer 4.3](https://kafka.apache.org/43/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html) | `background` |
| Committed offset là vị trí tin **kế tiếp** sẽ đọc | [KafkaConsumer 4.2](https://kafka.apache.org/42/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html) (`nextRecordToBeProcessed.offset()`) | `background` |

Cần kiểm tra lại trang chứa từng ý trước khi xuất bản.

## Câu 15: cố ý không vẽ

| Không vẽ | Vì sao |
|---|---|
| Bản sao của p0 và p2 | Cùng cơ chế với p1, vẽ thêm 6 thùng chỉ làm rối |
| Batch và nén ở producer | Tối ưu, không ảnh hưởng câu hỏi |
| Rebalance, nhiều consumer | Câu chuyện riêng |
| Vòng lặp lấy tin liên tục | Chỉ theo một tin nên có điểm kết; nhắc ở trạm 6 |
| Transaction, exactly-once | Câu chuyện riêng |

## Câu 16: chỗ ẩn dụ sai

- Nhận thư ở bưu điện thì thư rời đi. Ở Kafka, thư vẫn nằm lại và người khác vẫn đọc được.
- Hình vẽ chép sang từng máy như có người đẩy đi. Thật ra bản sao tự kéo dữ liệu từ leader.
- `acks=all` không có nghĩa là luôn đủ 3 bản: nó chờ những bản đang theo kịp.
