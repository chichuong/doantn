# Đặc tả Chi tiết Use Case — Phân hệ 05, 06, 07 & 08 (POS, Online, Giao nhận & AI)

---

## PHÂN HỆ 05: BÁN HÀNG TẠI QUẦY POS

### 5.1. UC33 — Mở ca bán hàng POS
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Khởi tạo phiên làm việc tại quầy thu ngân với số tiền mặt đầu ca để bắt đầu bán hàng. |
| **Tiền điều kiện** | Nhân viên chưa có ca làm việc nào đang mở và được phân công làm việc tại kho quầy. |
| **Hậu điều kiện** | Một phiên ca POS được mở và gắn với nhân viên thực hiện. |
| **Luồng chính** | 1. Thu ngân mở màn hình POS và nhập số tiền mặt đầu ca.<br>2. Hệ thống kiểm tra nhân viên chưa có ca mở và tạo phiên ca mới. |
| **Ngoại lệ** | Nhân viên đang có ca mở trước đó: hệ thống chặn mở ca thứ hai. |

### 5.2. UC34 — Chốt và đóng ca POS
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Kết thúc phiên làm việc tại quầy, khai báo tiền mặt thực tế cuối ca để đối soát doanh thu trong ca. |
| **Tiền điều kiện** | Ca POS đang mở và người đóng ca phải là chính người đã mở ca. |
| **Hậu điều kiện** | Phiên ca POS chuyển sang trạng thái đã đóng và lưu số liệu tổng kết ca. |
| **Luồng chính** | 1. Thu ngân chọn Đóng ca và nhập số tiền mặt thực tế kiểm đếm cuối ca.<br>2. Hệ thống tổng hợp doanh thu theo phương thức thanh toán và chốt phiên ca. |
| **Ngoại lệ** | Không phải chủ ca mở hoặc ca đã đóng: hệ thống từ chối. |

### 5.3. UC35 — Tra cứu và quét mã SKU sản phẩm POS
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Tìm kiếm nhanh sản phẩm theo tên hoặc quét mã SKU tại quầy để kiểm tra giá bán và lượng tồn khả dụng. |
| **Tiền điều kiện** | Ca POS đang mở. |
| **Hậu điều kiện** | Sản phẩm được tìm thấy và sẵn sàng thêm vào giỏ thanh toán. |
| **Luồng chính** | 1. Thu ngân quét mã vạch/SKU hoặc gõ từ khóa sản phẩm.<br>2. Hệ thống trả về thông tin sản phẩm, giá bán và tồn khả dụng tại kho quầy. |
| **Ngoại lệ** | Sản phẩm ngừng kinh doanh hoặc hết tồn khả dụng: hệ thống cảnh báo. |

### 5.4. UC36 — Lập đơn và thanh toán tại quầy POS
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Tạo đơn hàng bán trực tiếp, thu tiền (tiền mặt, thẻ, chuyển khoản) và hoàn tất giao dịch. (Bao gồm `<<include>>` **Trừ tồn kho trực tiếp tại kho quầy**, có thể mở rộng `<<extend>>` **Áp dụng chiết khấu đơn tại quầy**). |
| **Tiền điều kiện** | Ca POS đang mở; giỏ POS có sản phẩm đủ tồn khả dụng. |
| **Hậu điều kiện** | Đơn hàng được tạo ở trạng thái đã giao và đã thanh toán; tồn kho bị trừ trực tiếp; xuất hóa đơn điện tử. |
| **Luồng chính** | 1. Thu ngân thêm sản phẩm vào giỏ (có thể áp dụng chiết khấu nếu cần).<br>2. Chọn phương thức thanh toán và nhấn xác nhận thu tiền.<br>3. Hệ thống kiểm tra chống gửi lặp, thực hiện `<<include>>` **Trừ tồn kho trực tiếp tại kho quầy**, ghi nhận thanh toán và hiển thị hóa đơn. |
| **Ngoại lệ** | Tồn khả dụng không đủ tại thời điểm thanh toán: hủy giao dịch và báo lỗi. |

### 5.5. UC37 — Trừ tồn kho trực tiếp tại kho quầy
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | *(Được gọi `<<include>>` từ UC36 Lập đơn và thanh toán tại quầy POS)* |
| **Mô tả** | Khấu trừ trực tiếp số lượng bán khỏi tồn kho thực tế tại kho quầy ngay khi thanh toán POS thành công. |
| **Tiền điều kiện** | Đã khóa dòng tồn kho và lượng khả dụng đáp ứng đủ số lượng bán. |
| **Hậu điều kiện** | Tồn kho thực tế giảm tương ứng và phát sinh bản ghi lịch sử xuất kho POS. |
| **Luồng chính** | 1. Hệ thống khóa dòng tồn kho sản phẩm.<br>2. Trừ thẳng tồn thực tế và ghi nhật ký giao dịch xuất kho. |

### 5.6. UC38 — Áp dụng chiết khấu đơn tại quầy
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | *(Mở rộng `<<extend>>` cho UC36 Lập đơn và thanh toán tại quầy POS)* |
| **Mô tả** | Cho phép thu ngân nhập số tiền giảm giá cho đơn hàng tại quầy trước khi xác nhận thanh toán. |
| **Tiền điều kiện** | Giỏ hàng POS đang có sản phẩm; mức giảm giá không vượt quá tổng tiền hàng. |
| **Hậu điều kiện** | Tổng tiền khách phải thanh toán được cập nhật lại sau chiết khấu. |
| **Luồng chính** | 1. Thu ngân nhập giá trị chiết khấu tại khung giỏ hàng POS.<br>2. Hệ thống tính toán lại tổng tiền cần thu. |

### 5.7. UC39 — Xem lịch sử và phiếu hóa đơn điện tử POS
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Tra cứu các giao dịch đã bán tại quầy và xem/in lại phiếu hóa đơn điện tử. |
| **Tiền điều kiện** | Người dùng đã đăng nhập với quyền POS. |
| **Hậu điều kiện** | Hiển thị danh sách giao dịch và nội dung chi tiết hóa đơn. |
| **Luồng chính** | 1. Thu ngân mở danh sách lịch sử bán hàng POS.<br>2. Chọn một hóa đơn để xem chi tiết mặt hàng, thanh toán và in lại phiếu. |

### 5.8. UC40 — Hủy giao dịch POS và hoàn tồn kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Nhân viên bán hàng, Quản trị viên |
| **Mô tả** | Hủy một hóa đơn POS đã thanh toán khi có sai sót, ghi nhận hoàn tiền và cộng trả lại tồn kho. |
| **Tiền điều kiện** | Hóa đơn POS đang ở trạng thái đã hoàn tất; thu ngân xác nhận đã hoàn tiền cho khách. |
| **Hậu điều kiện** | Đơn chuyển sang trạng thái hoàn trả, thanh toán chuyển sang đã hoàn tiền và tồn kho được cộng hoàn lại. |
| **Luồng chính** | 1. Thu ngân chọn hóa đơn cần hủy, nhập lý do và xác nhận đã hoàn tiền (kèm mã tham chiếu nếu chuyển khoản/thẻ).<br>2. Hệ thống cộng trả tồn kho, cập nhật trạng thái hoàn tiền và trạng thái đơn. |
| **Ngoại lệ** | Thiếu xác nhận hoàn tiền hoặc đơn đã hủy trước đó: hệ thống từ chối. |

---

## PHÂN HỆ 06: MUA SẮM TRỰC TUYẾN, THANH TOÁN VÀ ĐỐI SOÁT

### 6.1. UC41 — Xem và tìm kiếm sản phẩm trực tuyến
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Duyệt danh mục, tìm kiếm sản phẩm và xem thông tin chi tiết, giá bán, tình trạng còn hàng trên Web/App. |
| **Tiền điều kiện** | Hệ thống có sản phẩm đang mở bán. |
| **Hậu điều kiện** | Hiển thị thông tin sản phẩm chính xác cho người mua. |
| **Luồng chính** | 1. Khách hàng truy cập cửa hàng trực tuyến, lọc theo danh mục hoặc từ khóa.<br>2. Chọn sản phẩm để xem chi tiết và lượng hàng khả dụng. |

### 6.2. UC42 — Quản lý giỏ hàng trực tuyến
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Thêm sản phẩm, thay đổi số lượng hoặc xóa mặt hàng khỏi giỏ hàng trước khi đặt mua. |
| **Tiền điều kiện** | Khách hàng đã đăng nhập. |
| **Hậu điều kiện** | Giỏ hàng được lưu đồng bộ giữa Web và Mobile App. |
| **Luồng chính** | 1. Khách hàng chọn thêm vào giỏ hoặc mở trang giỏ hàng.<br>2. Tăng/giảm số lượng hoặc xóa sản phẩm.<br>3. Hệ thống kiểm tra tồn khả dụng và lưu giỏ hàng. |

### 6.3. UC43 — Quản lý sổ địa chỉ nhận hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Thêm mới, chỉnh sửa, xóa hoặc đặt mặc định các địa chỉ giao hàng của khách hàng. |
| **Tiền điều kiện** | Khách hàng đã đăng nhập. |
| **Hậu điều kiện** | Sổ địa chỉ được cập nhật phục vụ quá trình đặt hàng. |
| **Luồng chính** | 1. Khách hàng mở mục sổ địa chỉ.<br>2. Nhập tên người nhận, số điện thoại, địa chỉ chi tiết và lưu.<br>3. Hệ thống lưu thông tin gắn với tài khoản khách hàng. |

### 6.4. UC44 — Theo dõi lịch sử và tiến trình đơn hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Xem danh sách các đơn hàng đã đặt, chi tiết sản phẩm, trạng thái thanh toán và tiến trình xử lý giao nhận. |
| **Tiền điều kiện** | Khách hàng đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị đầy đủ lịch sử và dòng thời gian trạng thái đơn hàng. |
| **Luồng chính** | 1. Khách hàng mở mục Đơn hàng của tôi.<br>2. Chọn một đơn hàng để xem chi tiết trạng thái hiện tại và lịch sử cập nhật. |

### 6.5. UC45 — Đặt hàng trực tuyến (COD / VietQR)
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Tạo đơn hàng trực tuyến từ giỏ hàng với địa chỉ giao hàng và phương thức thanh toán COD hoặc chuyển khoản VietQR. (Bao gồm `<<include>>` **Giữ chỗ tồn kho tạm thời**, có thể mở rộng `<<extend>>` **Xem hướng dẫn VietQR và gửi mã chuyển khoản**). |
| **Tiền điều kiện** | Giỏ hàng có ít nhất một sản phẩm đang bán; đã chọn địa chỉ giao hàng hợp lệ. |
| **Hậu điều kiện** | Đơn hàng được tạo ở trạng thái chờ xác nhận, làm trống giỏ hàng và giữ chỗ tồn kho thành công. |
| **Luồng chính** | 1. Khách hàng chọn địa chỉ nhận hàng và phương thức thanh toán (COD hoặc chuyển khoản).<br>2. Nhấn Đặt hàng.<br>3. Hệ thống kiểm tra khóa chống trùng lặp, tạo đơn hàng, sao chụp địa chỉ giao hàng, thực hiện `<<include>>` **Giữ chỗ tồn kho tạm thời** và xóa giỏ hàng. |
| **Ngoại lệ** | Tồn kho khả dụng không đủ cho sản phẩm trong giỏ: hệ thống hủy tạo đơn và báo lỗi. |

### 6.6. UC46 — Giữ chỗ tồn kho tạm thời
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng *(thực hiện đồng thời qua `<<include>>` từ UC45 Đặt hàng trực tuyến)* |
| **Mô tả** | Tăng lượng tồn kho giữ chỗ tương ứng với số lượng đặt mua để ngăn bán trùng cho đơn khác trong thời gian chờ xử lý. |
| **Tiền điều kiện** | Tồn kho khả dụng lớn hơn hoặc bằng số lượng đặt. |
| **Hậu điều kiện** | Lượng tồn khả dụng giảm xuống; bản ghi giữ chỗ được tạo kèm thời hạn hiệu lực nếu chưa thanh toán. |
| **Luồng chính** | 1. Hệ thống khóa dòng tồn kho sản phẩm.<br>2. Kiểm tra lượng khả dụng, tăng số lượng giữ chỗ và ghi nhận bản ghi giữ chỗ cho đơn hàng. |

### 6.7. UC47 — Xem hướng dẫn VietQR và gửi mã chuyển khoản
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản trị viên |
| **Mô tả** | Chức năng mở rộng (`<<extend>>` từ UC45) hiển thị mã QR chuyển khoản động VietQR theo số tiền đơn hàng và cho phép khách gửi mã tham chiếu giao dịch ngân hàng để đối soát. |
| **Tiền điều kiện** | Đơn hàng trực tuyến đang ở trạng thái chưa thanh toán. |
| **Hậu điều kiện** | Yêu cầu đối soát chuyển khoản được tạo ở trạng thái chờ Quản lý kiểm tra. |
| **Luồng chính** | 1. Khách hàng mở chi tiết thanh toán đơn hàng để xem mã VietQR động.<br>2. Sau khi chuyển khoản, khách nhập mã tham chiếu ngân hàng và gửi xác nhận.<br>3. Hệ thống lưu yêu cầu đối soát chuyển khoản. |
| **Ngoại lệ** | Mã tham chiếu đã được sử dụng cho đơn khác: hệ thống từ chối. |

### 6.8. UC48 — Hủy đơn đặt hàng và giải phóng tồn giữ chỗ
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Hủy đơn hàng khi chưa đóng gói xuất kho và tự động giải phóng lượng tồn kho đang giữ chỗ. |
| **Tiền điều kiện** | Đơn hàng đang ở trạng thái trước khi đóng gói (chờ xác nhận, đã xác nhận, sẵn sàng đóng gói). |
| **Hậu điều kiện** | Đơn hàng chuyển sang trạng thái đã hủy và tồn kho giữ chỗ được giải phóng trả về tồn khả dụng. |
| **Luồng chính** | 1. Tác nhân chọn hủy đơn hàng và nhập lý do.<br>2. Hệ thống kiểm tra điều kiện trạng thái hợp lệ, chuyển đơn sang đã hủy và giải phóng giữ chỗ tồn kho. |
| **Ngoại lệ** | Đơn đã đóng gói hoặc đang giao hàng: không cho phép hủy trực tiếp. |

### 6.9. UC49 — Đối soát và duyệt yêu cầu chuyển khoản ngân hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Kiểm tra sao kê ngân hàng thực tế để xác nhận hoặc từ chối yêu cầu chuyển khoản VietQR của khách hàng. |
| **Tiền điều kiện** | Có yêu cầu đối soát chuyển khoản đang chờ duyệt. |
| **Hậu điều kiện** | Nếu duyệt: đơn hàng cập nhật đã thanh toán và giữ chỗ vĩnh viễn; nếu từ chối: giữ nguyên chưa thanh toán. |
| **Luồng chính** | 1. Quản lý mở danh sách yêu cầu chuyển khoản chờ duyệt.<br>2. Đối chiếu số tiền thực nhận và mã giao dịch ngân hàng.<br>3. Nhấn xác nhận (hoặc từ chối kèm lý do); hệ thống ghi nhận thanh toán cho đơn hàng. |
| **Ngoại lệ** | Số tiền thực nhận không khớp tổng đơn hoặc trùng mã giao dịch: hệ thống chặn duyệt. |

### 6.10. UC50 — Xác nhận hoàn tiền thủ công
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Ghi nhận chứng từ đã hoàn trả tiền thủ công cho các đơn hàng đã thanh toán nhưng bị hủy hoặc hoàn trả hàng. |
| **Tiền điều kiện** | Đơn hàng đã thanh toán và ở trạng thái đã hủy hoặc hoàn trả (nếu hoàn trả phải có phiếu nhận hàng hoàn của kho). |
| **Hậu điều kiện** | Giao dịch hoàn tiền được lưu vết và cập nhật trạng thái thanh toán đã hoàn tiền. |
| **Luồng chính** | 1. Quản lý chọn đơn cần hoàn tiền, nhập số tiền hoàn, mã giao dịch hoàn và ghi chú.<br>2. Hệ thống kiểm tra điều kiện hợp lệ và lưu bản ghi hoàn tiền. |

---

## PHÂN HỆ 07: XỬ LÝ ĐƠN HÀNG, ĐÓNG GÓI VÀ GIAO NHẬN

### 7.1. UC51 — Xác nhận tiếp nhận đơn trực tuyến
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Kiểm tra và xác nhận đơn hàng mới đặt để chuyển vào quy trình chuẩn bị hàng hóa. |
| **Tiền điều kiện** | Đơn hàng đang ở trạng thái chờ xác nhận. |
| **Hậu điều kiện** | Đơn hàng chuyển sang trạng thái đã xác nhận và ghi lịch sử trạng thái. |
| **Luồng chính** | 1. Quản lý xem thông tin đơn chờ xác nhận.<br>2. Nhấn xác nhận tiếp nhận đơn; hệ thống kiểm tra máy trạng thái và cập nhật. |

### 7.2. UC52 — Phân công nhân viên xử lý đơn
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Giao nhiệm vụ lấy hàng và chuẩn bị đơn cho một Nhân viên xử lý đơn cụ thể. |
| **Tiền điều kiện** | Đơn hàng đã được xác nhận; nhân viên được phân công đang hoạt động. |
| **Hậu điều kiện** | Đơn hàng gắn với nhân viên xử lý được chỉ định. |
| **Luồng chính** | 1. Quản lý chọn đơn hàng cần xử lý và chọn nhân viên phụ trách.<br>2. Hệ thống lưu thông tin phân công. |

### 7.3. UC53 — Tạo vận đơn và bàn giao nhân viên giao
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Khởi tạo mã vận đơn cho kiện hàng đã đóng gói và phân công cho Nhân viên giao hàng. |
| **Tiền điều kiện** | Đơn hàng đang ở trạng thái đã đóng gói. |
| **Hậu điều kiện** | Vận đơn được tạo và đơn hàng chuyển sang trạng thái đã bàn giao vận chuyển. |
| **Luồng chính** | 1. Quản lý chọn đơn đã đóng gói và chỉ định nhân viên giao hàng.<br>2. Hệ thống sinh vận đơn và chuyển trạng thái đơn sang bàn giao. |

### 7.4. UC54 — Đóng gói kiện hàng và khấu trừ tồn giữ chỗ
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên kho |
| **Mô tả** | Hoàn tất đóng gói kiện hàng vật lý và chuyển đổi phần tồn kho đang giữ chỗ thành xuất kho thực tế. |
| **Tiền điều kiện** | Đơn hàng đang ở trạng thái sẵn sàng đóng gói. |
| **Hậu điều kiện** | Đơn chuyển sang trạng thái đã đóng gói; giảm đồng thời tồn kho thực tế và tồn giữ chỗ. |
| **Luồng chính** | 1. Tác nhân kiểm tra hàng đã lấy đủ và đóng gói kiện hàng.<br>2. Nhấn xác nhận đóng gói.<br>3. Hệ thống tiêu thụ phần giữ chỗ thành xuất kho thực tế trong giao dịch ACID và cập nhật trạng thái đơn. |

### 7.5. UC55 — Tiếp nhận hàng hoàn trả và nhập lại kho
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên kho |
| **Mô tả** | Lập phiếu tiếp nhận hàng hoàn trả từ đơn giao thất bại/hoàn trả và kiểm tra nhập lại tồn kho. |
| **Tiền điều kiện** | Đơn hàng ở trạng thái hoàn trả và chưa lập phiếu nhận hoàn trước đó. |
| **Hậu điều kiện** | Ghi nhận phiếu nhận hàng hoàn và cộng lại số lượng hàng đạt chất lượng vào tồn kho. |
| **Luồng chính** | 1. Nhân viên kho kiểm tra tình trạng hàng hoàn trả.<br>2. Xác nhận tiếp nhận hàng hoàn trên hệ thống để cộng lại tồn kho (nếu hàng còn tốt). |

### 7.6. UC56 — Tra cứu danh sách và tiến trình đơn hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên kho, Nhân viên xử lý đơn |
| **Mô tả** | Xem danh sách đơn hàng cần xử lý theo từng trạng thái vận hành và theo dõi lịch sử chuyển trạng thái. |
| **Tiền điều kiện** | Người dùng đã đăng nhập với quyền xử lý đơn hoặc kho. |
| **Hậu điều kiện** | Hiển thị danh sách và chi tiết đơn hàng đúng phạm vi kho phụ trách. |
| **Luồng chính** | 1. Tác nhân mở màn hình quản lý đơn hàng.<br>2. Lọc theo trạng thái hoặc mã đơn để xem chi tiết sản phẩm và tiến trình. |

### 7.7. UC57 — Cập nhật trạng thái lấy hàng và sẵn sàng đóng gói
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên xử lý đơn |
| **Mô tả** | Cập nhật tiến độ lấy hàng tại kệ và chuyển đơn sang trạng thái sẵn sàng đóng gói. |
| **Tiền điều kiện** | Đơn hàng đang ở trạng thái đã xác nhận. |
| **Hậu điều kiện** | Đơn hàng chuyển sang trạng thái sẵn sàng đóng gói để kho tiến hành đóng kiện. |
| **Luồng chính** | 1. Nhân viên xử lý đơn thực hiện lấy hàng theo danh sách sản phẩm.<br>2. Nhấn cập nhật hoàn tất lấy hàng; hệ thống chuyển trạng thái đơn sang sẵn sàng đóng gói. |

### 7.8. UC58 — Cập nhật trạng thái giao hàng (Nhận/Giao/Hoàn)
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên giao hàng |
| **Mô tả** | Cập nhật kết quả giao nhận thực tế của vận đơn: nhận hàng đi giao, giao thành công (kèm thu hộ COD nếu có) hoặc giao thất bại/hoàn trả. |
| **Tiền điều kiện** | Vận đơn đã được tạo và phân công cho nhân viên giao. |
| **Hậu điều kiện** | Trạng thái vận đơn và đơn hàng được cập nhật đồng bộ (giao thành công hoặc hoàn trả). |
| **Luồng chính** | 1. Nhân viên giao hàng xác nhận nhận kiện đi giao (chuyển sang đang giao).<br>2. Khi đến điểm giao, cập nhật kết quả giao thành công hoặc hoàn trả kèm lý do. |

### 7.9. UC59 — Quét mã vận đơn và xem chi tiết giao hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên giao hàng |
| **Mô tả** | Sử dụng camera ứng dụng di động quét mã trên kiện hàng để mở nhanh thông tin người nhận, địa chỉ và số tiền cần thu hộ. |
| **Tiền điều kiện** | Vận đơn đã tồn tại trong hệ thống. |
| **Hậu điều kiện** | Hiển thị chính xác thông tin chi tiết vận đơn trên ứng dụng giao hàng. |
| **Luồng chính** | 1. Nhân viên giao hàng mở chức năng quét vận đơn trên App.<br>2. Quét mã kiện hàng; hệ thống tra cứu và hiển thị thông tin giao nhận. |

---

## PHÂN HỆ 08: AI DỰ BÁO NHU CẦU, BÁO CÁO VÀ TRAO ĐỔI DỮ LIỆU

### 8.1. UC60 — Xem cảnh báo nguy cơ thiếu hàng theo dự báo
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem danh sách các sản phẩm có tồn kho hiện tại không đủ đáp ứng nhu cầu dự báo 7 ngày tới, kèm mức độ ưu tiên. (Có thể mở rộng `<<extend>>` **Lập phiếu nhập đề xuất tự động từ dự báo AI**). |
| **Tiền điều kiện** | Đã có kết quả từ một lần chạy dự báo nhu cầu. |
| **Hậu điều kiện** | Hiển thị danh sách cảnh báo thiếu hàng kèm số lượng đề xuất nhập thêm. |
| **Luồng chính** | 1. Quản lý mở trang Dự báo bán hàng.<br>2. Xem danh sách cảnh báo thiếu hàng được tính từ chênh lệch giữa nhu cầu dự báo và tồn khả dụng. |

### 8.2. UC61 — Khởi chạy mô hình dự báo nhu cầu AI
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Tác nhân phụ** | Dịch vụ AI Dự báo nhu cầu (`<<Hệ thống ngoài>>`) |
| **Mô tả** | Kích hoạt tổng hợp dữ liệu bán hàng lịch sử và gọi dịch vụ AI LightGBM để tính toán dự báo nhu cầu 7 ngày tiếp theo cho toàn bộ sản phẩm. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Lưu lại phiên dự báo mới, kết quả dự báo theo ngày và sinh các cảnh báo thiếu hàng tương ứng. |
| **Luồng chính** | 1. Quản lý nhấn nút Chạy dự báo AI.<br>2. Hệ thống tổng hợp chuỗi bán hàng lịch sử và gửi sang Dịch vụ AI.<br>3. Dịch vụ AI chạy mô hình LightGBM (hoặc tự động dùng trung bình động dự phòng nếu thiếu dữ liệu 29 ngày/lỗi dịch vụ) và trả kết quả.<br>4. Hệ thống lưu kết quả dự báo và cảnh báo mới. |

### 8.3. UC62 — Xem kết quả và chỉ số đánh giá dự báo (MAE/RMSE)
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem biểu đồ tổng lượng bán dự báo 7 ngày tới của từng sản phẩm và các chỉ số đánh giá độ chính xác mô hình (MAE, RMSE). |
| **Tiền điều kiện** | Hệ thống đã lưu thông tin phiên dự báo và metadata mô hình. |
| **Hậu điều kiện** | Hiển thị trực quan biểu đồ và thông số kỹ thuật mô hình. |
| **Luồng chính** | 1. Quản lý chọn phiên dự báo và sản phẩm cần xem.<br>2. Hệ thống hiển thị biểu đồ dự báo 7 ngày cùng thông số MAE, RMSE của mô hình. |

### 8.4. UC63 — Lập phiếu nhập đề xuất tự động từ dự báo AI
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Chức năng mở rộng (`<<extend>>` từ UC60) cho phép tạo nhanh phiếu yêu cầu nhập kho với danh sách và số lượng sản phẩm được AI gợi ý bù đắp thiếu hụt. |
| **Tiền điều kiện** | Có cảnh báo thiếu hàng từ kết quả dự báo AI. |
| **Hậu điều kiện** | Phiếu nhập kho đề xuất được tạo ở trạng thái chờ duyệt. |
| **Luồng chính** | 1. Từ danh sách cảnh báo thiếu hàng, Quản lý chọn các mặt hàng cần nhập và nhấn Lập phiếu nhập kho.<br>2. Hệ thống điền sẵn số lượng đề xuất và khởi tạo phiếu nhập kho chờ duyệt. |

### 8.5. UC64 — Xem bảng tổng quan kinh doanh
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Theo dõi các chỉ số KPI tổng hợp theo thời gian thực: doanh thu, số đơn hàng, cảnh báo tồn thấp và trạng thái vận hành. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị bảng tổng quan trực quan trên giao diện Web. |
| **Luồng chính** | 1. Quản lý truy cập trang Tổng quan (Dashboard).<br>2. Hệ thống tổng hợp số liệu từ các kênh bán và hiển thị các thẻ KPI, biểu đồ. |

### 8.6. UC65 — Xem báo cáo doanh thu đa kênh và theo ngày
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Thống kê doanh thu chi tiết theo từng kênh bán (POS, Web, Mobile) và theo khoảng thời gian tùy chọn. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị bảng và biểu đồ báo cáo doanh thu chính xác. |
| **Luồng chính** | 1. Quản lý mở trang Báo cáo, chọn khoảng ngày cần thống kê.<br>2. Hệ thống tổng hợp doanh thu theo ngày và theo kênh bán để hiển thị. |

### 8.7. UC66 — Nhập dữ liệu hàng loạt từ file Excel / CSV
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Tải lên tệp Excel/CSV theo biểu mẫu chuẩn để thêm hoặc cập nhật hàng loạt sản phẩm vào hệ thống. |
| **Tiền điều kiện** | Tệp tin đúng định dạng và cấu trúc cột quy định. |
| **Hậu điều kiện** | Dữ liệu hợp lệ được nhập vào hệ thống; các dòng lỗi được ghi nhận báo cáo chi tiết. |
| **Luồng chính** | 1. Quản lý tải file mẫu, điền dữ liệu và tải tệp lên hệ thống.<br>2. Hệ thống phân tích từng dòng, kiểm tra hợp lệ, nhập dữ liệu và lưu kết quả tác vụ. |
| **Ngoại lệ** | Sai định dạng tệp hoặc lỗi dữ liệu dòng: hệ thống ghi nhận chi tiết lỗi để người dùng tải về kiểm tra. |

### 8.8. UC67 — Xuất dữ liệu và báo cáo ra Excel / CSV
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Kết xuất danh mục sản phẩm, tồn kho hoặc báo cáo doanh thu ra tệp Excel/CSV phục vụ lưu trữ và báo cáo ngoài hệ thống. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Tệp Excel/CSV được tạo và tải về máy người dùng. |
| **Luồng chính** | 1. Quản lý chọn loại dữ liệu và định dạng cần xuất.<br>2. Hệ thống tổng hợp dữ liệu, sinh tệp và trả về cho trình duyệt tải xuống. |

### 8.9. UC68 — Tra cứu lịch sử tác vụ nhập xuất dữ liệu
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem lại lịch sử các lần nhập/xuất tệp Excel/CSV, trạng thái thành công/thất bại và thông tin lỗi chi tiết (nếu có). |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị danh sách lịch sử tác vụ trao đổi dữ liệu. |
| **Luồng chính** | 1. Quản lý mở danh sách lịch sử tác vụ trên trang Trao đổi dữ liệu.<br>2. Xem trạng thái xử lý, số dòng thành công/lỗi của từng tác vụ. |
