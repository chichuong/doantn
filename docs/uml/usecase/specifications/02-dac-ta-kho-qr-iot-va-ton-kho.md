# Đặc tả Chi tiết Use Case — Phân hệ 03 & 04 (Nhập xuất kho, Đối soát QR/IoT & Tồn kho)

---

## PHÂN HỆ 03: NHẬP KHO, XUẤT KHO VÀ ĐỐI SOÁT QR/IOT

### 3.1. UC17 — Lập phiếu yêu cầu nhập kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Tạo chứng từ yêu cầu nhập hàng vào kho ở trạng thái chờ phê duyệt. |
| **Tiền điều kiện** | Sản phẩm trong phiếu tồn tại và kho trung tâm đang hoạt động. |
| **Hậu điều kiện** | Phiếu nhập kho được tạo ở trạng thái chờ duyệt; tồn kho chưa thay đổi. |
| **Luồng chính** | 1. Tác nhân chọn loại phiếu nhập kho, nhập nhà cung cấp/ghi chú.<br>2. Chọn danh sách sản phẩm và số lượng, đơn giá nhập.<br>3. Hệ thống sinh mã phiếu tự động và lưu chứng từ ở trạng thái chờ duyệt. |
| **Ngoại lệ** | Danh sách hàng rỗng, trùng sản phẩm trên cùng phiếu hoặc số lượng không hợp lệ: hệ thống báo lỗi. |

### 3.2. UC18 — Lập phiếu yêu cầu xuất kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Tạo chứng từ yêu cầu xuất hàng khỏi kho (xuất nội bộ/hủy hỏng) ở trạng thái chờ phê duyệt. |
| **Tiền điều kiện** | Sản phẩm và kho hàng tồn tại. |
| **Hậu điều kiện** | Phiếu xuất kho được tạo ở trạng thái chờ duyệt; tồn kho chưa bị trừ. |
| **Luồng chính** | 1. Tác nhân chọn loại phiếu xuất kho và nhập lý do/ghi chú.<br>2. Chọn danh sách sản phẩm kèm số lượng yêu cầu xuất.<br>3. Hệ thống sinh mã phiếu và lưu chứng từ chờ duyệt. |
| **Ngoại lệ** | Danh sách hàng rỗng hoặc số lượng nhỏ hơn 1: hệ thống từ chối tạo phiếu. |

### 3.3. UC19 — Từ chối yêu cầu nhập xuất kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Từ chối một phiếu yêu cầu nhập hoặc xuất kho đang chờ duyệt kèm lý do cụ thể. |
| **Tiền điều kiện** | Chứng từ đang ở trạng thái chờ duyệt. |
| **Hậu điều kiện** | Phiếu chuyển sang trạng thái bị từ chối và lưu lại lý do để nhân viên kho theo dõi. |
| **Luồng chính** | 1. Quản lý mở chi tiết phiếu chờ duyệt.<br>2. Nhấn Từ chối và nhập lý do bắt buộc.<br>3. Hệ thống cập nhật trạng thái từ chối và ghi nhận người từ chối. |
| **Ngoại lệ** | Không nhập lý do từ chối hoặc phiếu đã xử lý trước đó: hệ thống báo lỗi. |

### 3.4. UC20 — Phê duyệt phiếu và sinh mã QR đối soát
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Phê duyệt chứng từ nhập/xuất kho hợp lệ và tự động sinh mã định danh QR duy nhất phục vụ đối soát thực địa. |
| **Tiền điều kiện** | Chứng từ đang ở trạng thái chờ duyệt; người duyệt không phải người lập phiếu (trừ Quản trị viên). |
| **Hậu điều kiện** | Phiếu chuyển sang trạng thái đã duyệt và có mã QR duy nhất. |
| **Luồng chính** | 1. Quản lý kiểm tra thông tin mặt hàng và số lượng trên phiếu chờ duyệt.<br>2. Nhấn Phê duyệt.<br>3. Hệ thống kiểm tra nguyên tắc bất kiêm nhiệm, sinh mã QR chứng từ và hiển thị mã QR trên giao diện. |
| **Ngoại lệ** | Nhân viên tự duyệt phiếu do mình tạo (không phải Quản trị viên) hoặc phiếu đã duyệt trước đó: hệ thống từ chối. |

### 3.5. UC21 — Tra cứu và xem chi tiết chứng từ kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem danh sách các phiếu nhập/xuất kho theo trạng thái và kiểm tra chi tiết từng dòng hàng hóa. |
| **Tiền điều kiện** | Người dùng đã đăng nhập với quyền truy cập kho. |
| **Hậu điều kiện** | Hiển thị chính xác danh sách và chi tiết chứng từ. |
| **Luồng chính** | 1. Tác nhân mở màn hình chứng từ kho và chọn bộ lọc trạng thái/loại phiếu.<br>2. Chọn một phiếu để xem chi tiết mặt hàng, trạng thái duyệt và lịch sử quét QR. |

### 3.6. UC22 — Quét mã QR phiếu kho đối soát
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)*, Camera IoT ESP32-S3 (`<<Thiết bị>>`) |
| **Mô tả** | Quét mã QR của phiếu kho đã duyệt bằng thiết bị ESP32-S3 hoặc camera App/Web để xác thực chứng từ tại kho. |
| **Tiền điều kiện** | Chứng từ đã được phê duyệt và có mã QR; thiết bị ESP32-S3 đã kết nối mạng và cấu hình đúng token thiết bị. |
| **Hậu điều kiện** | Hệ thống đóng dấu thời gian và nguồn quét QR cho chứng từ, mở khóa bước xác nhận hoàn tất (không tự ý cộng/trừ tồn kho). |
| **Luồng chính** | 1. Đưa mã QR phiếu kho vào trước Camera IoT ESP32-S3 hoặc camera ứng dụng.<br>2. Thiết bị giải mã chuỗi định danh và gửi yêu cầu tra cứu về máy chủ.<br>3. Máy chủ kiểm tra trạng thái phiếu, đóng dấu đã quét QR, ghi nhật ký kiểm toán và trả kết quả hiển thị. |
| **Ngoại lệ** | Mã QR không tồn tại, phiếu chưa duyệt hoặc token thiết bị sai: hệ thống trả thông báo từ chối đối soát. |

### 3.7. UC23 — Xác nhận hoàn tất nhập xuất và cập nhật tồn
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Ghi nhận số lượng thực nhận/thực xuất sau khi kiểm đếm và cập nhật biến động tồn kho chính thức. (Bao gồm `<<include>>` **Quét mã QR phiếu kho đối soát**, có thể mở rộng `<<extend>>` **Quét mã SKU kiểm đếm dòng hàng trong phiếu**). |
| **Tiền điều kiện** | Chứng từ ở trạng thái đã duyệt và đã hoàn thành bước `<<include>>` Quét mã QR đối soát. |
| **Hậu điều kiện** | Tồn kho thực tế được cộng/trừ tương ứng, ghi nhận lịch sử giao dịch kho và chuyển phiếu sang trạng thái hoàn tất. |
| **Luồng chính** | 1. Thực hiện `<<include>>` **Quét mã QR phiếu kho đối soát**.<br>2. Nhân viên kho kiểm đếm hàng thực tế và nhập số lượng xác nhận (hoặc dùng nhánh mở rộng quét từng mã SKU).<br>3. Nhấn xác nhận hoàn tất.<br>4. Hệ thống khóa dữ liệu, cập nhật tồn kho trong giao dịch ACID và chuyển phiếu sang hoàn tất. |
| **Ngoại lệ** | Chưa quét QR đối soát, xuất vượt số lượng được duyệt hoặc tồn kho khả dụng không đủ để xuất: hệ thống chặn và hoàn tác giao dịch. |

### 3.8. UC24 — Quét mã SKU kiểm đếm dòng hàng trong phiếu
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Chức năng mở rộng (`<<extend>>` từ UC23) cho phép quét mã vạch/SKU từng sản phẩm vật lý để đối chiếu đủ số lượng trên phiếu trước khi hoàn tất. |
| **Tiền điều kiện** | Phiếu kho đã duyệt và đang trong quá trình kiểm đếm. |
| **Hậu điều kiện** | Ghi nhận số lượng đã quét khớp với từng dòng sản phẩm trong phiếu. |
| **Luồng chính** | 1. Nhân viên kho chọn quét kiểm đếm sản phẩm trong chi tiết phiếu.<br>2. Quét mã SKU từng kiện hàng.<br>3. Hệ thống cộng dồn số lượng đã quét và hiển thị tiến độ đối chiếu. |
| **Ngoại lệ** | Sản phẩm không nằm trong phiếu hoặc quét vượt số lượng yêu cầu: hệ thống cảnh báo. |

### 3.9. UC25 — Đồng bộ cấu hình Wi-Fi và trạng thái Camera IoT
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Camera IoT ESP32-S3 (`<<Thiết bị>>`) |
| **Mô tả** | Giám sát trạng thái trực tuyến (Heartbeat) của mạch ESP32-S3 và hỗ trợ đồng bộ thông tin Wi-Fi xuống thiết bị. |
| **Tiền điều kiện** | Thiết bị ESP32-S3 đã nạp firmware và kết nối mạng hoặc chế độ cấu hình. |
| **Hậu điều kiện** | Trạng thái hoạt động của camera hiển thị chính xác trên Web và thông số Wi-Fi được đồng bộ. |
| **Luồng chính** | 1. Thiết bị ESP32-S3 định kỳ gửi tín hiệu trạng thái về máy chủ.<br>2. Quản lý kiểm tra trạng thái kết nối hoặc thực hiện đồng bộ cấu hình Wi-Fi từ giao diện Web. |

---

## PHÂN HỆ 04: TỒN KHO, CẢNH BÁO TỒN THẤP VÀ ĐIỀU CHỈNH TỒN

### 4.1. UC26 — Quét mã SKU tra cứu nhanh tồn kho kệ
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho, Quản trị viên |
| **Mô tả** | Dùng camera ứng dụng di động quét mã SKU trên kệ để xem ngay số lượng tồn thực tế, giữ chỗ và khả dụng của sản phẩm. |
| **Tiền điều kiện** | Người dùng đã đăng nhập ứng dụng kho. |
| **Hậu điều kiện** | Hiển thị tức thời thông tin tồn kho của sản phẩm vừa quét. |
| **Luồng chính** | 1. Mở tính năng quét mã trên App Kho.<br>2. Đưa mã SKU vào khung ngắm.<br>3. Hệ thống truy vấn và hiển thị tồn kho chi tiết tại kho đang phụ trách. |
| **Ngoại lệ** | Mã SKU không tồn tại: hiển thị thông báo không tìm thấy sản phẩm. |

### 4.2. UC27 — Tra cứu tồn kho thực tế, giữ chỗ và khả dụng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên kho, Nhân viên bán hàng |
| **Mô tả** | Xem bảng tổng hợp số lượng tồn thực tế, lượng đang giữ chỗ cho đơn trực tuyến và lượng khả dụng của các sản phẩm. |
| **Tiền điều kiện** | Người dùng có quyền xem tồn kho. |
| **Hậu điều kiện** | Danh sách tồn kho được hiển thị chính xác theo thời gian thực. |
| **Luồng chính** | 1. Tác nhân mở màn hình tồn kho.<br>2. Tìm kiếm theo tên/SKU hoặc lọc theo trạng thái (có thể mở rộng `<<extend>>` Lọc cảnh báo sản phẩm sắp hết hàng).<br>3. Hệ thống hiển thị số liệu tồn kho chi tiết. |

### 4.3. UC28 — Lọc cảnh báo sản phẩm sắp hết hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên kho *(và Quản lý thông qua `<<extend>>` từ UC27)* |
| **Mô tả** | Lọc danh sách các sản phẩm có tồn kho khả dụng nhỏ hơn hoặc bằng ngưỡng đặt hàng lại để kịp thời lên kế hoạch nhập. |
| **Tiền điều kiện** | Sản phẩm đã được thiết lập ngưỡng tồn kho tối thiểu. |
| **Hậu điều kiện** | Hiển thị danh sách mặt hàng đang ở mức báo động thiếu hàng. |
| **Luồng chính** | 1. Tác nhân bật bộ lọc cảnh báo tồn thấp trên màn hình tồn kho.<br>2. Hệ thống so sánh lượng khả dụng với ngưỡng cảnh báo và trả về danh sách cần bổ sung. |

### 4.4. UC29 — Điều chỉnh tăng giảm tồn kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Điều chỉnh trực tiếp số lượng tồn kho thực tế khi kiểm kê phát hiện chênh lệch, hư hỏng hoặc thất thoát kèm lý do bắt buộc. |
| **Tiền điều kiện** | Quản lý đã đăng nhập; tồn kho sau điều chỉnh không được âm và không nhỏ hơn lượng đang giữ chỗ. |
| **Hậu điều kiện** | Tồn kho được cập nhật và ghi nhận giao dịch điều chỉnh vào lịch sử biến động. |
| **Luồng chính** | 1. Quản lý chọn sản phẩm cần điều chỉnh tồn.<br>2. Nhập số lượng chênh lệch (tăng hoặc giảm) và lý do điều chỉnh.<br>3. Hệ thống kiểm tra ràng buộc tồn khả dụng, cập nhật tồn kho và lưu lịch sử giao dịch. |
| **Ngoại lệ** | Điều chỉnh làm tồn kho thực tế thấp hơn lượng đang giữ chỗ: hệ thống từ chối và báo lỗi. |

### 4.5. UC30 — Xem lịch sử giao dịch biến động tồn kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Truy vết toàn bộ lịch sử nhập, xuất, bán hàng, điều chỉnh làm tăng/giảm tồn kho theo thời gian và chứng từ gốc. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị nhật ký biến động tồn kho đầy đủ (tồn trước, thay đổi, tồn sau). |
| **Luồng chính** | 1. Quản lý mở tab lịch sử giao dịch kho.<br>2. Lọc theo sản phẩm, loại giao dịch hoặc khoảng thời gian.<br>3. Hệ thống hiển thị danh sách biến động chi tiết. |

### 4.6. UC31 — Xem chi tiết lượng tồn giữ chỗ theo đơn hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem danh sách các đơn hàng trực tuyến cụ thể đang giữ chỗ tồn kho của một sản phẩm nhất định. |
| **Tiền điều kiện** | Sản phẩm có phát sinh giữ chỗ tồn kho. |
| **Hậu điều kiện** | Hiển thị danh sách đơn hàng, số lượng giữ chỗ và thời hạn giữ chỗ. |
| **Luồng chính** | 1. Quản lý nhấn xem chi tiết giữ chỗ tại dòng sản phẩm trong bảng tồn kho.<br>2. Hệ thống truy xuất và hiển thị các đơn hàng đang giữ chỗ tương ứng. |

### 4.7. UC32 — Đối soát sai lệch tồn giữ chỗ (Discrepancies)
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Kiểm tra và phát hiện sự chênh lệch (nếu có) giữa tổng lượng giữ chỗ ghi nhận trên sản phẩm với tổng chi tiết giữ chỗ theo từng đơn hàng. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị báo cáo đối soát sai lệch giúp đảm bảo tính toàn vẹn dữ liệu kho. |
| **Luồng chính** | 1. Quản lý mở chức năng kiểm tra sai lệch tồn giữ chỗ.<br>2. Hệ thống đối chiếu tổng hợp và liệt kê các bản ghi có chênh lệch (nếu phát sinh). |
