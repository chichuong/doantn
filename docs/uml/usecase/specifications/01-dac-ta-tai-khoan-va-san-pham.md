# Đặc tả Chi tiết Use Case — Phân hệ 01 & 02 (Tài khoản, Xác thực, Phân quyền, Sản phẩm & Kho)

---

## PHÂN HỆ 01: TÀI KHOẢN, XÁC THỰC VÀ PHÂN QUYỀN

### 1.1. UC01 — Đăng ký tài khoản khách hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng |
| **Tác nhân phụ** | Dịch vụ Email OTP (qua `<<include>>` Xác thực mã OTP qua Email) |
| **Mô tả** | Cho phép người mua mới tự đăng ký tài khoản vai trò Khách hàng có xác thực email bằng mã OTP. |
| **Tiền điều kiện** | Địa chỉ email chưa tồn tại trong hệ thống. |
| **Hậu điều kiện** | Tài khoản khách hàng mới được tạo ở trạng thái hoạt động. |
| **Luồng chính** | 1. Khách hàng nhập họ tên, email, mật khẩu, số điện thoại (tùy chọn).<br>2. Hệ thống kiểm tra tính hợp lệ và chưa trùng email.<br>3. Thực hiện `<<include>>` **Xác thực mã OTP qua Email**.<br>4. Khách hàng nhập mã OTP hợp lệ; hệ thống băm mật khẩu và lưu tài khoản mới. |
| **Ngoại lệ** | Email đã tồn tại hoặc mật khẩu không đạt chuẩn: hệ thống báo lỗi và từ chối đăng ký. |

### 1.2. UC02 — Đăng nhập hệ thống
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Người dùng hệ thống *(Khách hàng, Quản trị viên kế thừa)* |
| **Mô tả** | Xác thực danh tính người dùng bằng email và mật khẩu để cấp phiên làm việc (JWT). |
| **Tiền điều kiện** | Người dùng đã có tài khoản và tài khoản đang ở trạng thái hoạt động. |
| **Hậu điều kiện** | Hệ thống cấp mã phiên làm việc kèm quyền hạn, danh sách kho được phân công và điều hướng về trang chủ phù hợp. |
| **Luồng chính** | 1. Người dùng nhập email và mật khẩu.<br>2. Hệ thống kiểm tra tài khoản, đối chiếu mật khẩu đã băm và trạng thái hoạt động.<br>3. Hệ thống ghi nhận thời gian đăng nhập, cấp token và chuyển đến giao diện theo vai trò. |
| **Ngoại lệ** | Sai email/mật khẩu hoặc tài khoản đang bị khóa: hệ thống từ chối truy cập và hiển thị thông báo. |

### 1.3. UC03 — Khôi phục mật khẩu quên
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Người dùng hệ thống |
| **Tác nhân phụ** | Dịch vụ Email OTP (qua `<<include>>` Xác thực mã OTP qua Email) |
| **Mô tả** | Cho phép người dùng đặt lại mật khẩu mới khi quên thông qua xác thực OTP email. |
| **Tiền điều kiện** | Email đã được đăng ký trong hệ thống. |
| **Hậu điều kiện** | Mật khẩu mới được cập nhật an toàn vào hệ thống. |
| **Luồng chính** | 1. Người dùng chọn chức năng quên mật khẩu và nhập email.<br>2. Thực hiện `<<include>>` **Xác thực mã OTP qua Email**.<br>3. Người dùng nhập mã OTP và mật khẩu mới.<br>4. Hệ thống xác thực OTP, băm và cập nhật mật khẩu mới. |
| **Ngoại lệ** | Email không tồn tại hoặc mã OTP hết hạn/sai quá số lần quy định: yêu cầu thực hiện lại. |

### 1.4. UC04 — Xem thông tin tài khoản cá nhân
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Người dùng hệ thống |
| **Mô tả** | Hiển thị thông tin hồ sơ, vai trò và phạm vi quyền hạn của tài khoản đang đăng nhập. |
| **Tiền điều kiện** | Người dùng đã đăng nhập thành công. |
| **Hậu điều kiện** | Thông tin cá nhân được hiển thị chính xác. |
| **Luồng chính** | 1. Người dùng truy cập mục hồ sơ cá nhân.<br>2. Hệ thống xác thực phiên đăng nhập, truy xuất thông tin tài khoản và hiển thị lên giao diện. |
| **Ngoại lệ** | Phiên đăng nhập hết hạn: hệ thống yêu cầu đăng nhập lại. |

### 1.5. UC05 — Xác thực mã OTP qua Email
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | *(Được gọi `<<include>>` từ Đăng ký / Khôi phục mật khẩu)* |
| **Tác nhân phụ** | Dịch vụ Email OTP (`<<Hệ thống ngoài>>`) |
| **Mô tả** | Sinh mã OTP 6 chữ số có thời hạn hiệu lực, gửi qua email và kiểm tra đối chiếu khi người dùng nhập. |
| **Tiền điều kiện** | Dịch vụ gửi email hoạt động bình thường. |
| **Hậu điều kiện** | Mã OTP được xác thực thành công hoặc bị hủy nếu sai quá 5 lần / hết hạn. |
| **Luồng chính** | 1. Hệ thống sinh mã OTP 6 số, lưu bản băm kèm thời hạn hiệu lực.<br>2. Gửi mã OTP qua Dịch vụ Email OTP tới hộp thư người dùng.<br>3. Người dùng nhập mã; hệ thống đối chiếu và xóa OTP sau khi khớp. |
| **Ngoại lệ** | Nhập sai quá 5 lần hoặc quá hạn: hủy mã OTP hiện tại, yêu cầu gửi lại mã mới. |

### 1.6. UC06 — Quản lý tài khoản người dùng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản trị viên |
| **Mô tả** | Tạo mới, tìm kiếm, chỉnh sửa thông tin, gán vai trò và khóa/mở khóa tài khoản nhân sự hoặc khách hàng. |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập với quyền quản trị tài khoản. |
| **Hậu điều kiện** | Thông tin tài khoản được cập nhật và ghi nhận vào nhật ký kiểm toán. |
| **Luồng chính** | 1. Quản trị viên mở danh sách tài khoản, lọc theo từ khóa hoặc trạng thái.<br>2. Chọn thêm mới hoặc chỉnh sửa thông tin, vai trò, trạng thái.<br>3. Hệ thống kiểm tra hợp lệ, lưu thay đổi và ghi nhật ký hệ thống. |
| **Ngoại lệ** | Trùng email khi tạo mới hoặc tự khóa chính tài khoản đang đăng nhập: hệ thống chặn và báo lỗi. |

### 1.7. UC07 — Phân công kho làm việc cho nhân sự
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản trị viên |
| **Mô tả** | Gán danh sách kho hàng mà nhân sự (bán hàng, kho, xử lý đơn) được phép thao tác nghiệp vụ. |
| **Tiền điều kiện** | Tài khoản nhân sự và kho hàng đã tồn tại trong hệ thống. |
| **Hậu điều kiện** | Phạm vi kho làm việc của nhân sự được cập nhật. |
| **Luồng chính** | 1. Quản trị viên chọn nhân sự cần phân kho.<br>2. Tích chọn các kho được phép tác nghiệp và lưu.<br>3. Hệ thống cập nhật phân công kho và áp dụng ở phiên làm việc. |
| **Ngoại lệ** | Kho không tồn tại hoặc không hoạt động: hệ thống từ chối lưu. |

### 1.8. UC08 — Quản lý vai trò hệ thống
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản trị viên |
| **Mô tả** | Xem danh sách, tạo mới và cập nhật tên, mô tả các vai trò sử dụng trong hệ thống. |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập. |
| **Hậu điều kiện** | Danh mục vai trò được cập nhật nhất quán. |
| **Luồng chính** | 1. Quản trị viên truy cập tab Vai trò & Quyền.<br>2. Thêm mới hoặc chỉnh sửa thông tin vai trò.<br>3. Hệ thống lưu thông tin vai trò và ghi nhật ký. |
| **Ngoại lệ** | Trùng mã vai trò: hệ thống báo lỗi. |

### 1.9. UC09 — Thiết lập quyền hạn cho vai trò
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản trị viên |
| **Mô tả** | Bật hoặc tắt từng quyền nghiệp vụ chi tiết cho một vai trò cụ thể. |
| **Tiền điều kiện** | Vai trò và danh mục quyền hạn đã tồn tại. |
| **Hậu điều kiện** | Tập quyền hạn của vai trò được cập nhật và lưu nhật ký kiểm toán. |
| **Luồng chính** | 1. Quản trị viên chọn một vai trò.<br>2. Đánh dấu hoặc bỏ chọn các quyền theo từng phân hệ nghiệp vụ và nhấn lưu.<br>3. Hệ thống kiểm tra tính hợp lệ danh sách quyền và cập nhật. |
| **Ngoại lệ** | Danh sách quyền chứa mã không hợp lệ: hệ thống từ chối cập nhật. |

### 1.10. UC10 — Tra cứu danh mục quyền hạn
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản trị viên |
| **Mô tả** | Xem toàn bộ danh sách các quyền hạn hệ thống đang hỗ trợ theo từng nhóm chức năng. |
| **Tiền điều kiện** | Quản trị viên đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị đầy đủ danh mục quyền hạn. |
| **Luồng chính** | 1. Quản trị viên mở giao diện phân quyền.<br>2. Hệ thống truy xuất và hiển thị danh sách quyền được nhóm theo phân hệ. |

---

## PHÂN HỆ 02: SẢN PHẨM, DANH MỤC VÀ THIẾT LẬP KHO

### 2.1. UC11 — Tra cứu sản phẩm đang kinh doanh
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Khách hàng, Nhân viên kho |
| **Mô tả** | Tìm kiếm và xem danh sách các sản phẩm đang ở trạng thái kinh doanh cùng thông tin giá, danh mục. |
| **Tiền điều kiện** | Hệ thống có dữ liệu sản phẩm đang hoạt động. |
| **Hậu điều kiện** | Hiển thị danh sách sản phẩm phù hợp điều kiện lọc. |
| **Luồng chính** | 1. Tác nhân nhập từ khóa tìm kiếm hoặc chọn bộ lọc danh mục.<br>2. Hệ thống lọc các sản phẩm đang kinh doanh và hiển thị kết quả. |

### 2.2. UC12 — Thiết lập và cập nhật kho hàng
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)*, Nhân viên kho |
| **Mô tả** | Xem thông tin, tạo mới hoặc cập nhật thông tin địa chỉ, trạng thái vận hành của kho hàng. |
| **Tiền điều kiện** | Người dùng đã đăng nhập với quyền phù hợp. |
| **Hậu điều kiện** | Thông tin kho hàng được lưu hoặc cập nhật chính xác. |
| **Luồng chính** | 1. Tác nhân truy cập mục quản lý kho.<br>2. Thực hiện xem danh sách hoặc nhập thông tin tạo mới/cập nhật kho.<br>3. Hệ thống kiểm tra tính duy nhất mã kho và lưu dữ liệu. |
| **Ngoại lệ** | Trùng mã kho hoặc thiếu thông tin bắt buộc: hệ thống báo lỗi. |

### 2.3. UC13 — Tra cứu danh sách sản phẩm
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Tra cứu toàn bộ sản phẩm trong hệ thống (bao gồm cả sản phẩm đang bán và ngừng bán) để phục vụ quản trị. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Hiển thị danh sách sản phẩm theo bộ lọc. |
| **Luồng chính** | 1. Quản lý mở trang quản lý sản phẩm, chọn bộ lọc danh mục, trạng thái hoặc từ khóa.<br>2. Hệ thống trả về danh sách sản phẩm kèm giá vốn, giá bán và ngưỡng tồn. |

### 2.4. UC14 — Cập nhật giá, ngưỡng tồn và trạng thái bán
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Chỉnh sửa thông tin sản phẩm hiện có như giá bán, giá vốn, ngưỡng cảnh báo tồn thấp hoặc bật/tắt trạng thái kinh doanh. |
| **Tiền điều kiện** | Sản phẩm đã tồn tại trong hệ thống. |
| **Hậu điều kiện** | Thông tin sản phẩm mới được áp dụng ngay trên các kênh bán và cảnh báo tồn kho. |
| **Luồng chính** | 1. Quản lý chọn sản phẩm cần sửa.<br>2. Cập nhật giá, ngưỡng tồn tối thiểu hoặc trạng thái hoạt động và nhấn lưu.<br>3. Hệ thống kiểm tra giá trị hợp lệ (không âm) và cập nhật dữ liệu. |
| **Ngoại lệ** | Giá hoặc ngưỡng tồn không hợp lệ: hệ thống báo lỗi và giữ nguyên dữ liệu cũ. |

### 2.5. UC15 — Thêm mới sản phẩm và mã SKU
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Khai báo sản phẩm mới vào danh mục kinh doanh với mã SKU định danh duy nhất. |
| **Tiền điều kiện** | Danh mục sản phẩm đã tồn tại; mã SKU chưa trùng. |
| **Hậu điều kiện** | Sản phẩm mới được tạo và sẵn sàng nhập kho, kinh doanh. |
| **Luồng chính** | 1. Quản lý nhấn thêm sản phẩm, nhập tên, mã SKU, danh mục, giá vốn, giá bán, ngưỡng tồn.<br>2. Hệ thống kiểm tra trùng mã SKU và tính hợp lệ dữ liệu.<br>3. Lưu sản phẩm mới vào hệ thống. |
| **Ngoại lệ** | Mã SKU đã tồn tại hoặc thiếu trường bắt buộc: hệ thống từ chối tạo. |

### 2.6. UC16 — Quản lý danh mục sản phẩm
| Mục | Nội dung |
|---|---|
| **Tác nhân chính** | Quản lý *(Quản trị viên kế thừa)* |
| **Mô tả** | Xem, tạo mới và chỉnh sửa tên, mô tả, trạng thái các danh mục phân loại sản phẩm. |
| **Tiền điều kiện** | Quản lý đã đăng nhập. |
| **Hậu điều kiện** | Danh mục sản phẩm được cập nhật đồng bộ. |
| **Luồng chính** | 1. Quản lý mở mục quản lý danh mục.<br>2. Thêm mới hoặc cập nhật thông tin danh mục.<br>3. Hệ thống kiểm tra không trùng tên/mã và lưu thay đổi. |
| **Ngoại lệ** | Tên danh mục bị trùng: hệ thống báo lỗi. |
