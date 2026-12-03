import { pool, query } from '../src/config/database.js';

const buildImageUrl = (searchQuery) =>
  `https://tse2.mm.bing.net/th?q=${encodeURIComponent(searchQuery)}&w=600&h=600&c=7&rs=1&p=0`;

/**
 * 50 sản phẩm demo chia đều 5 danh mục (10 SP / danh mục) với:
 * - Ảnh khớp từng tên sản phẩm (studio product photo)
 * - Đa dạng tình trạng hàng hóa:
 *   + 30 sản phẩm Còn hàng dồi dào (isActive: true, stock > reorderLevel)
 *   + 10 sản phẩm Sắp hết hàng     (isActive: true, 0 < stock <= reorderLevel)
 *   +  5 sản phẩm Hết hàng         (isActive: true, stock = 0)
 *   +  5 sản phẩm Ngừng kinh doanh (isActive: false, stock = 0)
 */
const DEMO_PRODUCTS = [
  // 1. Chăm sóc cá nhân (10)
  {
    sku: 'CS-DEMO-01',
    barcode: '8938599001001',
    category: 'Chăm sóc cá nhân',
    name: 'Sữa rửa mặt dịu nhẹ Ceramide 150ml',
    costPrice: 95000,
    salePrice: 149000,
    reorderLevel: 15,
    stock: 48,
    isActive: true,
    imageQuery: 'ceramide facial cleanser pump bottle skincare product photo',
    description: 'Sữa rửa mặt tạo bọt mịn chứa Ceramide và Vitamin B5 giúp làm sạch bụi bẩn, giữ ẩm tự nhiên và không gây khô căng da. Phù hợp mọi loại da, kể cả da nhạy cảm.',
  },
  {
    sku: 'CS-DEMO-02',
    barcode: '8938599001002',
    category: 'Chăm sóc cá nhân',
    name: 'Dầu gội thảo mộc bồ kết gừng 500ml',
    costPrice: 110000,
    salePrice: 175000,
    reorderLevel: 12,
    stock: 36,
    isActive: true,
    imageQuery: 'herbal ginger shampoo pump bottle 500ml product photo',
    description: 'Chiết xuất từ bồ kết, gừng tươi và tinh dầu vỏ bưởi giúp làm sạch da đầu, giảm gãy rụng và nuôi dưỡng mái tóc suôn mượt tự nhiên.',
  },
  {
    sku: 'CS-DEMO-03',
    barcode: '8938599001003',
    category: 'Chăm sóc cá nhân',
    name: 'Sữa tắm dưỡng ẩm hương hoa anh đào 650ml',
    costPrice: 88000,
    salePrice: 139000,
    reorderLevel: 15,
    stock: 52,
    isActive: true,
    imageQuery: 'cherry blossom body wash bottle pink 650ml product photo',
    description: 'Công thức bổ sung Glycerin và tinh chất hoa anh đào Nhật Bản giúp làm sạch nhẹ nhàng, lưu hương thơm dịu nhẹ suốt nhiều giờ.',
  },
  {
    sku: 'CS-DEMO-04',
    barcode: '8938599001004',
    category: 'Chăm sóc cá nhân',
    name: 'Kem chống nắng nâng tông SPF50+ PA++++ 50ml',
    costPrice: 145000,
    salePrice: 229000,
    reorderLevel: 12,
    stock: 6,
    isActive: true,
    imageQuery: 'sunscreen spf 50 pa++++ tube 50ml skincare product photo',
    description: 'Bảo vệ da toàn diện trước tia UVA/UVB với màng lọc quang phổ rộng, kết cấu mỏng nhẹ thấm nhanh, không bết rít và kháng nước nhẹ.',
  },
  {
    sku: 'CS-DEMO-05',
    barcode: '8938599001005',
    category: 'Chăm sóc cá nhân',
    name: 'Nước súc miệng bạc hà không cồn 500ml',
    costPrice: 52000,
    salePrice: 85000,
    reorderLevel: 20,
    stock: 65,
    isActive: true,
    imageQuery: 'mint mouthwash bottle 500ml oral care product photo',
    description: 'Loại bỏ mảng bám và vi khuẩn gây mùi hiệu quả mà không gây cay rát khoang miệng. Mang lại hơi thở thơm mát dài lâu.',
  },
  {
    sku: 'CS-DEMO-06',
    barcode: '8938599001006',
    category: 'Chăm sóc cá nhân',
    name: 'Lăn khử mùi khô thoáng hương gỗ 50ml',
    costPrice: 58000,
    salePrice: 92000,
    reorderLevel: 15,
    stock: 0,
    isActive: true,
    imageQuery: 'men roll on deodorant bottle 50ml product photo',
    description: 'Kiểm soát mồ hôi hiệu quả đến 48 giờ, không để lại vệt ố vàng trên áo trắng. Hương gỗ tuyết tùng nam tính, dễ chịu.',
  },
  {
    sku: 'CS-DEMO-07',
    barcode: '8938599001007',
    category: 'Chăm sóc cá nhân',
    name: 'Nước tẩy trang Micellar làm sạch sâu 400ml',
    costPrice: 105000,
    salePrice: 169000,
    reorderLevel: 12,
    stock: 8,
    isActive: true,
    imageQuery: 'micellar cleansing water bottle 400ml skincare product photo',
    description: 'Công nghệ hạt Micelles hút sạch lớp trang điểm, kem chống nắng và dầu thừa mà không cần rửa lại với nước. Không chứa paraben và hương liệu.',
  },
  {
    sku: 'CS-DEMO-08',
    barcode: '8938599001008',
    category: 'Chăm sóc cá nhân',
    name: 'Son dưỡng môi bơ hạt mỡ không màu 4.8g',
    costPrice: 45000,
    salePrice: 75000,
    reorderLevel: 20,
    stock: 72,
    isActive: true,
    imageQuery: 'shea butter lip balm stick tube product photo',
    description: 'Giàu vitamin E và bơ hạt mỡ hữu cơ giúp cấp ẩm tức thì, làm mềm môi nứt nẻ và bảo vệ môi trước thời tiết hanh khô.',
  },
  {
    sku: 'CS-DEMO-09',
    barcode: '8938599001009',
    category: 'Chăm sóc cá nhân',
    name: 'Bông tẩy trang 3 lớp 100% cotton hộp 222 miếng',
    costPrice: 28000,
    salePrice: 49000,
    reorderLevel: 25,
    stock: 90,
    isActive: true,
    imageQuery: 'cotton facial pads pack 222 skincare product photo',
    description: 'Sợi bông tự nhiên mềm mịn, dập viền chắc chắn không xơ bông khi lau. Đóng gói túi rút tiện lợi, hợp vệ sinh.',
  },
  {
    sku: 'CS-DEMO-10',
    barcode: '8938599001010',
    category: 'Chăm sóc cá nhân',
    name: 'Kem dưỡng thể trắng mịn Niacinamide 250ml',
    costPrice: 115000,
    salePrice: 185000,
    reorderLevel: 10,
    stock: 0,
    isActive: false,
    imageQuery: 'niacinamide body lotion bottle 250ml skincare product photo',
    description: 'Chứa 5% Niacinamide kết hợp Hyaluronic Acid giúp dưỡng ẩm sâu, cải thiện sắc tố da đều màu và mịn màng hơn sau 2 tuần.',
  },

  // 2. Đồ gia dụng (10)
  {
    sku: 'GD-DEMO-01',
    barcode: '8938599001011',
    category: 'Đồ gia dụng',
    name: 'Ấm đun siêu tốc inox 304 dung tích 1.8L',
    costPrice: 210000,
    salePrice: 329000,
    reorderLevel: 10,
    stock: 28,
    isActive: true,
    imageQuery: 'stainless steel electric kettle 1.8L kitchen product photo',
    description: 'Thân ấm 2 lớp cách nhiệt chống bỏng, ruột inox 304 an toàn thực phẩm. Công suất 1500W đun sôi nhanh và tự ngắt khi cạn nước.',
  },
  {
    sku: 'GD-DEMO-02',
    barcode: '8938599001012',
    category: 'Đồ gia dụng',
    name: 'Bộ 3 hộp thủy tinh chịu nhiệt nắp khóa 640ml',
    costPrice: 135000,
    salePrice: 215000,
    reorderLevel: 12,
    stock: 42,
    isActive: true,
    imageQuery: 'glass food storage containers set lock lid product photo',
    description: 'Thủy tinh Borosilicate chịu nhiệt đến 400°C, dùng được trong lò vi sóng và máy rửa chén. Nắp nhựa PP có ron silicon chống tràn.',
  },
  {
    sku: 'GD-DEMO-03',
    barcode: '8938599001013',
    category: 'Đồ gia dụng',
    name: 'Chảo chống dính vân đá đáy từ 26cm',
    costPrice: 185000,
    salePrice: 289000,
    reorderLevel: 10,
    stock: 5,
    isActive: true,
    imageQuery: 'nonstick granite stone frying pan 26cm product photo',
    description: 'Phủ 5 lớp chống dính vân đá siêu bền không chứa PFOA, dẫn nhiệt đều và tương thích mọi loại bếp kể cả bếp từ.',
  },
  {
    sku: 'GD-DEMO-04',
    barcode: '8938599001014',
    category: 'Đồ gia dụng',
    name: 'Đèn bàn học LED chống cận 3 chế độ sáng',
    costPrice: 140000,
    salePrice: 225000,
    reorderLevel: 12,
    stock: 39,
    isActive: true,
    imageQuery: 'modern foldable led desk lamp white product photo',
    description: 'Ánh sáng chuẩn CRI > 90 không nhấp nháy, bảo vệ mắt khi đọc sách hoặc làm việc ban đêm. Điều chỉnh độ sáng cảm ứng và cổ gập linh hoạt.',
  },
  {
    sku: 'GD-DEMO-05',
    barcode: '8938599001015',
    category: 'Đồ gia dụng',
    name: 'Bộ lau nhà xoay 360 độ thùng inox cao cấp',
    costPrice: 240000,
    salePrice: 379000,
    reorderLevel: 8,
    stock: 0,
    isActive: true,
    imageQuery: '360 spin mop stainless steel bucket set product photo',
    description: 'Cây lau thép không gỉ chắc chắn, lồng vắt ly tâm inox giúp vắt khô nhanh chóng. Kèm 2 bông lau sợi Microfiber thấm hút vượt trội.',
  },
  {
    sku: 'GD-DEMO-06',
    barcode: '8938599001016',
    category: 'Đồ gia dụng',
    name: 'Thớt kháng khuẩn 2 mặt inox 304 và nhựa PP',
    costPrice: 98000,
    salePrice: 159000,
    reorderLevel: 15,
    stock: 46,
    isActive: true,
    imageQuery: 'stainless steel double sided cutting board kitchen product photo',
    description: 'Thiết kế 2 mặt tiện lợi: mặt inox thái thịt cá không bám mùi, mặt nhựa PP dùng cho rau củ quả và đồ chín. Có rãnh chống tràn nước.',
  },
  {
    sku: 'GD-DEMO-07',
    barcode: '8938599001017',
    category: 'Đồ gia dụng',
    name: 'Máy xay sinh tố mini cầm tay sạc USB 400ml',
    costPrice: 165000,
    salePrice: 259000,
    reorderLevel: 10,
    stock: 7,
    isActive: true,
    imageQuery: 'portable usb mini smoothie blender cup 400ml product photo',
    description: '6 lưỡi dao thép không gỉ xoay 18.000 vòng/phút, xay nhuyễn đá viên nhỏ và trái cây trong 30 giây. Pin 2000mAh sạc cổng Type-C tiện lợi.',
  },
  {
    sku: 'GD-DEMO-08',
    barcode: '8938599001018',
    category: 'Đồ gia dụng',
    name: 'Kệ gia vị nhà bếp 2 tầng thép sơn tĩnh điện',
    costPrice: 125000,
    salePrice: 199000,
    reorderLevel: 10,
    stock: 33,
    isActive: true,
    imageQuery: '2 tier metal kitchen spice rack organizer black product photo',
    description: 'Khung thép carbon sơn tĩnh điện chống gỉ sét, chịu tải lên đến 20kg. Thiết kế gọn gàng giúp tối ưu không gian bàn bếp.',
  },
  {
    sku: 'GD-DEMO-09',
    barcode: '8938599001019',
    category: 'Đồ gia dụng',
    name: 'Bộ 10 móc treo quần áo hợp kim nhôm chống trượt',
    costPrice: 65000,
    salePrice: 109000,
    reorderLevel: 20,
    stock: 58,
    isActive: true,
    imageQuery: 'aluminum alloy clothes hangers set non slip product photo',
    description: 'Chất liệu hợp kim nhôm nguyên khối nhẹ nhưng cứng cáp, vai móc bo tròn không làm hằn nếp áo sơ mi và áo len.',
  },
  {
    sku: 'GD-DEMO-10',
    barcode: '8938599001020',
    category: 'Đồ gia dụng',
    name: 'Nồi chiên không dầu cơ 5.5L lòng phủ ceramic',
    costPrice: 780000,
    salePrice: 1190000,
    reorderLevel: 5,
    stock: 0,
    isActive: false,
    imageQuery: 'air fryer 5.5L black kitchen appliance product photo',
    description: 'Công nghệ khí nóng Rapid Air 360 độ giúp thực phẩm giòn rụm giảm đến 85% lượng dầu mỡ. Dung tích 5.5L phù hợp gia đình 3-5 người.',
  },

  // 3. Đồ uống (10)
  {
    sku: 'DU-DEMO-01',
    barcode: '8938599001021',
    category: 'Đồ uống',
    name: 'Cà phê sữa đá hòa tan 3in1 hộp 20 gói',
    costPrice: 48000,
    salePrice: 76000,
    reorderLevel: 20,
    stock: 80,
    isActive: true,
    imageQuery: 'vietnamese 3in1 instant iced milk coffee box product photo',
    description: 'Hương vị cà phê Robusta Buôn Ma Thuột đậm đà kết hợp sữa đặc béo ngậy, pha nóng hay đá đều thơm ngon chuẩn gu Việt.',
  },
  {
    sku: 'DU-DEMO-02',
    barcode: '8938599001022',
    category: 'Đồ uống',
    name: 'Trà ô long không đường chai 455ml (Lốc 6 chai)',
    costPrice: 42000,
    salePrice: 66000,
    reorderLevel: 20,
    stock: 75,
    isActive: true,
    imageQuery: 'oolong tea bottled drink 455ml tea plus product photo',
    description: 'Ủ từ lá trà ô long tuyển chọn, giữ trọn vị chát nhẹ thanh mát và hậu ngọt tự nhiên, 0 calo phù hợp người ăn kiêng.',
  },
  {
    sku: 'DU-DEMO-03',
    barcode: '8938599001023',
    category: 'Đồ uống',
    name: 'Nước ép táo nguyên chất 100% hộp 1 lít',
    costPrice: 46000,
    salePrice: 72000,
    reorderLevel: 15,
    stock: 9,
    isActive: true,
    imageQuery: '100 percent apple juice carton 1L box product photo',
    description: 'Ép từ táo tươi chín mọng không thêm đường tinh luyện và không chất bảo quản, giàu vitamin C và chất chống oxy hóa.',
  },
  {
    sku: 'DU-DEMO-04',
    barcode: '8938599001024',
    category: 'Đồ uống',
    name: 'Sữa hạt óc chó hạnh nhân ít đường (Lốc 4 hộp 180ml)',
    costPrice: 36000,
    salePrice: 55000,
    reorderLevel: 25,
    stock: 84,
    isActive: true,
    imageQuery: 'walnut almond nut milk carton drink 180ml product photo',
    description: 'Kết hợp hạt óc chó Mỹ và hạnh nhân giàu Omega-3, vị béo thanh tự nhiên, thích hợp cho bữa sáng nhanh gọn.',
  },
  {
    sku: 'DU-DEMO-05',
    barcode: '8938599001025',
    category: 'Đồ uống',
    name: 'Trà xanh Matcha Nhật Bản bột nguyên chất 100g',
    costPrice: 120000,
    salePrice: 189000,
    reorderLevel: 10,
    stock: 0,
    isActive: true,
    imageQuery: 'japanese uji matcha green tea powder pouch 100g product photo',
    description: 'Bột trà xanh nghiền mịn từ lá trà non Uji, màu xanh ngọc bích tự nhiên dùng pha Matcha Latte hoặc làm bánh.',
  },
  {
    sku: 'DU-DEMO-06',
    barcode: '8938599001026',
    category: 'Đồ uống',
    name: 'Nước khoáng có ga chanh muối lon 330ml (Lốc 6 lon)',
    costPrice: 38000,
    salePrice: 59000,
    reorderLevel: 20,
    stock: 68,
    isActive: true,
    imageQuery: 'salted lemon sparkling water can 330ml drink product photo',
    description: 'Bù nước và điện giải nhanh chóng sau vận động với vị chanh muối thanh mát sảng khoái.',
  },
  {
    sku: 'DU-DEMO-07',
    barcode: '8938599001027',
    category: 'Đồ uống',
    name: 'Cà phê hạt rang mộc Arabica Cầu Đất túi 250g',
    costPrice: 115000,
    salePrice: 179000,
    reorderLevel: 10,
    stock: 4,
    isActive: true,
    imageQuery: 'roasted arabica coffee beans bag 250g product photo',
    description: '100% hạt Arabica Cầu Đất rang vừa (Medium Roast), hương thơm hoa trái thanh tao, hậu vị chua dịu cân bằng cho pha máy và Pour Over.',
  },
  {
    sku: 'DU-DEMO-08',
    barcode: '8938599001028',
    category: 'Đồ uống',
    name: 'Ca cao nguyên chất không đường hộp 200g',
    costPrice: 68000,
    salePrice: 108000,
    reorderLevel: 15,
    stock: 45,
    isActive: true,
    imageQuery: 'pure unsweetened cocoa powder tin box 200g product photo',
    description: 'Bột ca cao nguyên chất từ Đắk Lắk rang xay mịn, hương vị đậm đà nguyên bản dùng pha nóng với sữa hoặc làm nguyên liệu bánh.',
  },
  {
    sku: 'DU-DEMO-09',
    barcode: '8938599001029',
    category: 'Đồ uống',
    name: 'Trà hoa cúc mật ong hòa tan hộp 15 gói',
    costPrice: 44000,
    salePrice: 69000,
    reorderLevel: 15,
    stock: 60,
    isActive: true,
    imageQuery: 'chamomile honey tea box sachets herbal tea product photo',
    description: 'Hòa quyện hoa cúc vàng dịu nhẹ và mật ong rừng giúp thanh nhiệt, thư giãn tinh thần và ngủ ngon hơn mỗi tối.',
  },
  {
    sku: 'DU-DEMO-10',
    barcode: '8938599001030',
    category: 'Đồ uống',
    name: 'Nước dừa tươi đóng hộp 330ml (Lốc 4 hộp)',
    costPrice: 40000,
    salePrice: 64000,
    reorderLevel: 20,
    stock: 0,
    isActive: false,
    imageQuery: 'fresh coconut water carton 330ml drink product photo',
    description: '100% nước dừa xiêm Bến Tre tiệt trùng UHT, giữ nguyên vị ngọt thanh tự nhiên và giàu khoáng chất Kali.',
  },

  // 4. Phụ kiện công nghệ (10)
  {
    sku: 'CN-DEMO-01',
    barcode: '8938599001031',
    category: 'Phụ kiện công nghệ',
    name: 'Củ sạc nhanh GaN 33W 2 cổng USB-C & USB-A',
    costPrice: 195000,
    salePrice: 299000,
    reorderLevel: 12,
    stock: 40,
    isActive: true,
    imageQuery: '33W GaN fast charger USB-C USB-A adapter product photo',
    description: 'Công nghệ bán dẫn GaN siêu nhỏ gọn, hỗ trợ PD 3.0 & QC 3.0 sạc nhanh cho điện thoại và máy tính bảng, tích hợp chip bảo vệ quá nhiệt.',
  },
  {
    sku: 'CN-DEMO-02',
    barcode: '8938599001032',
    category: 'Phụ kiện công nghệ',
    name: 'Pin sạc dự phòng 10.000mAh sạc nhanh 22.5W',
    costPrice: 260000,
    salePrice: 399000,
    reorderLevel: 10,
    stock: 34,
    isActive: true,
    imageQuery: '10000mAh power bank 22.5W portable charger LED display product photo',
    description: 'Dung lượng chuẩn 10.000mAh lõi pin Li-Polymer an toàn, màn hình LED hiển thị phần trăm pin, hỗ trợ sạc nhanh hai chiều USB-C.',
  },
  {
    sku: 'CN-DEMO-03',
    barcode: '8938599001033',
    category: 'Phụ kiện công nghệ',
    name: 'Chuột không dây Silent Bluetooth 5.1 & 2.4GHz',
    costPrice: 155000,
    salePrice: 249000,
    reorderLevel: 15,
    stock: 8,
    isActive: true,
    imageQuery: 'wireless silent bluetooth computer mouse modern product photo',
    description: 'Switch bấm êm giảm 90% tiếng ồn, kết nối kép Bluetooth và đầu thu USB 2.4GHz. Độ phân giải 1600 DPI mượt mà trên nhiều bề mặt.',
  },
  {
    sku: 'CN-DEMO-04',
    barcode: '8938599001034',
    category: 'Phụ kiện công nghệ',
    name: 'Tai nghe Bluetooth True Wireless chống ồn ENC',
    costPrice: 320000,
    salePrice: 499000,
    reorderLevel: 8,
    stock: 0,
    isActive: true,
    imageQuery: 'true wireless bluetooth earbuds charging case product photo',
    description: 'Bluetooth 5.3 kết nối ổn định, micro lọc ồn đàm thoại ENC, tổng thời lượng pin kèm hộp sạc lên tới 28 giờ và chuẩn kháng nước IPX4.',
  },
  {
    sku: 'CN-DEMO-05',
    barcode: '8938599001035',
    category: 'Phụ kiện công nghệ',
    name: 'Hub chuyển đổi USB-C 6 trong 1 HDMI 4K & LAN',
    costPrice: 280000,
    salePrice: 429000,
    reorderLevel: 10,
    stock: 29,
    isActive: true,
    imageQuery: 'usb c hub 6 in 1 aluminum hdmi adapter product photo',
    description: 'Vỏ hợp kim nhôm tản nhiệt tốt, mở rộng 1 cổng HDMI 4K@30Hz, 2 cổng USB 3.0, khe thẻ SD/TF và sạc truyền qua PD 100W.',
  },
  {
    sku: 'CN-DEMO-06',
    barcode: '8938599001036',
    category: 'Phụ kiện công nghệ',
    name: 'Giá đỡ Laptop hợp kim nhôm gập gọn 6 nấc',
    costPrice: 115000,
    salePrice: 189000,
    reorderLevel: 15,
    stock: 45,
    isActive: true,
    imageQuery: 'foldable aluminum laptop stand holder silver product photo',
    description: 'Nâng tầm màn hình chống mỏi cổ vai gáy, đệm silicon chống trượt và cấu trúc rỗng giúp tản nhiệt Laptop hiệu quả.',
  },
  {
    sku: 'CN-DEMO-07',
    barcode: '8938599001037',
    category: 'Phụ kiện công nghệ',
    name: 'Đèn LED kẹp màn hình bảo vệ mắt cảm ứng',
    costPrice: 230000,
    salePrice: 359000,
    reorderLevel: 8,
    stock: 3,
    isActive: true,
    imageQuery: 'computer monitor light bar led screen lamp product photo',
    description: 'Thiết kế chiếu sáng bất đối xứng không gây chói màn hình, điều chỉnh 3 mức nhiệt độ màu từ 3000K đến 6500K.',
  },
  {
    sku: 'CN-DEMO-08',
    barcode: '8938599001038',
    category: 'Phụ kiện công nghệ',
    name: 'Thẻ nhớ MicroSD 64GB Class 10 U3 đọc 100MB/s',
    costPrice: 95000,
    salePrice: 155000,
    reorderLevel: 15,
    stock: 55,
    isActive: true,
    imageQuery: 'microsd 64gb memory card u3 class 10 product photo',
    description: 'Tốc độ đọc lên đến 100MB/s, phù hợp cho camera an ninh, camera hành trình, điện thoại và máy chơi game cầm tay.',
  },
  {
    sku: 'CN-DEMO-09',
    barcode: '8938599001039',
    category: 'Phụ kiện công nghệ',
    name: 'Lót chuột cỡ lớn 80x30cm viền bo chống rách',
    costPrice: 55000,
    salePrice: 95000,
    reorderLevel: 20,
    stock: 64,
    isActive: true,
    imageQuery: 'extended desk mouse pad 80x30cm stitched edges black product photo',
    description: 'Bề mặt vải mịn tối ưu độ chính xác cho chuột, đáy cao su tự nhiên chống trượt và viền may bo mép bền bỉ.',
  },
  {
    sku: 'CN-DEMO-10',
    barcode: '8938599001040',
    category: 'Phụ kiện công nghệ',
    name: 'Túi chống sốc Laptop 14 inch vải Canvas kháng nước',
    costPrice: 145000,
    salePrice: 229000,
    reorderLevel: 12,
    stock: 0,
    isActive: false,
    imageQuery: '14 inch canvas laptop sleeve bag zipper gray product photo',
    description: 'Lớp lót lông nhung êm ái chống trầy xước, ngăn phụ đựng sạc và chuột tiện dụng, khóa kéo kim loại mượt mà.',
  },

  // 5. Thực phẩm đóng gói (10)
  {
    sku: 'TP-DEMO-01',
    barcode: '8938599001041',
    category: 'Thực phẩm đóng gói',
    name: 'Ngũ cốc Granola siêu hạt mật ong túi 500g',
    costPrice: 92000,
    salePrice: 145000,
    reorderLevel: 15,
    stock: 50,
    isActive: true,
    imageQuery: 'honey nuts granola cereal pouch 500g product photo',
    description: 'Yến mạch nướng giòn cùng hạnh nhân, óc chó, hạt bí, nho khô và mật ong nguyên chất. Không đường tinh luyện, giàu chất xơ.',
  },
  {
    sku: 'TP-DEMO-02',
    barcode: '8938599001042',
    category: 'Thực phẩm đóng gói',
    name: 'Hạt điều rang muối Bình Phước hộp 300g',
    costPrice: 85000,
    salePrice: 135000,
    reorderLevel: 15,
    stock: 46,
    isActive: true,
    imageQuery: 'roasted salted cashew nuts jar 300g vietnam product photo',
    description: 'Hạt điều loại A vỏ lụa giòn rụm, vị mặn nhẹ hài hòa, đóng hộp kín giữ độ giòn lâu và thích hợp làm quà biếu.',
  },
  {
    sku: 'TP-DEMO-03',
    barcode: '8938599001043',
    category: 'Thực phẩm đóng gói',
    name: 'Mì Ý Spaghetti nguyên cám Barilla gói 500g',
    costPrice: 45000,
    salePrice: 72000,
    reorderLevel: 20,
    stock: 10,
    isActive: true,
    imageQuery: 'Barilla whole grain spaghetti pasta 500g box product photo',
    description: 'Làm từ 100% lúa mì cứng nguyên cám nhập khẩu Ý, sợi mì dai ngon tự nhiên, giàu dinh dưỡng cho bữa ăn lành mạnh.',
  },
  {
    sku: 'TP-DEMO-04',
    barcode: '8938599001044',
    category: 'Thực phẩm đóng gói',
    name: 'Rong biển sấy giòn tẩm dầu ô liu (Lốc 12 gói)',
    costPrice: 52000,
    salePrice: 82000,
    reorderLevel: 20,
    stock: 74,
    isActive: true,
    imageQuery: 'korean roasted seaweed snack olive oil pack product photo',
    description: 'Lá rong biển Hàn Quốc giòn tan, tẩm dầu ô liu và muối biển dịu nhẹ, ăn kèm cơm nóng hoặc làm món ăn vặt ít calo.',
  },
  {
    sku: 'TP-DEMO-05',
    barcode: '8938599001045',
    category: 'Thực phẩm đóng gói',
    name: 'Xoài sấy dẻo không đường túi zip 250g',
    costPrice: 58000,
    salePrice: 95000,
    reorderLevel: 15,
    stock: 0,
    isActive: true,
    imageQuery: 'dried mango slices snack zip pouch 250g product photo',
    description: 'Chế biến từ xoài cát chín cây sấy lạnh giữ trọn vị chua ngọt tự nhiên, dẻo thơm và không phẩm màu.',
  },
  {
    sku: 'TP-DEMO-06',
    barcode: '8938599001046',
    category: 'Thực phẩm đóng gói',
    name: 'Mật ong hoa cà phê nguyên chất chai thủy tinh 500ml',
    costPrice: 110000,
    salePrice: 175000,
    reorderLevel: 10,
    stock: 36,
    isActive: true,
    imageQuery: 'pure raw honey glass bottle 500ml product photo',
    description: 'Thu hoạch từ vùng hoa cà phê Tây Nguyên, màu vàng hổ phách sánh mịn, hương thơm dịu ngọt tự nhiên dùng pha trà hoặc nấu ăn.',
  },
  {
    sku: 'TP-DEMO-07',
    barcode: '8938599001047',
    category: 'Thực phẩm đóng gói',
    name: 'Bánh gạo lứt huyết rồng ăn kiêng gói 200g',
    costPrice: 28000,
    salePrice: 45000,
    reorderLevel: 25,
    stock: 85,
    isActive: true,
    imageQuery: 'brown rice cakes healthy snack pack 200g product photo',
    description: 'Nướng giòn không chiên dầu, vị thanh nhẹ tự nhiên của gạo lứt đỏ, thích hợp cho người tập gym và kiểm soát cân nặng.',
  },
  {
    sku: 'TP-DEMO-08',
    barcode: '8938599001048',
    category: 'Thực phẩm đóng gói',
    name: 'Sốt cà chua húng quế nấu mì Ý hũ 350g',
    costPrice: 48000,
    salePrice: 78000,
    reorderLevel: 15,
    stock: 6,
    isActive: true,
    imageQuery: 'tomato basil pasta sauce glass jar 350g product photo',
    description: 'Nấu từ cà chua chín mọng, dầu ô liu nguyên chất và lá húng quế tươi, giúp chế biến món mì Ý chuẩn vị chỉ trong 5 phút.',
  },
  {
    sku: 'TP-DEMO-09',
    barcode: '8938599001049',
    category: 'Thực phẩm đóng gói',
    name: 'Yến mạch cán dẹt hữu cơ Úc hộp 800g',
    costPrice: 68000,
    salePrice: 109000,
    reorderLevel: 15,
    stock: 49,
    isActive: true,
    imageQuery: 'organic rolled oats canister 800g product photo',
    description: '100% yến mạch nguyên hạt cán dẹt không chất bảo quản, nấu cháo hoặc ngâm qua đêm (Overnight Oats) nhanh chóng và bổ dưỡng.',
  },
  {
    sku: 'TP-DEMO-10',
    barcode: '8938599001050',
    category: 'Thực phẩm đóng gói',
    name: 'Socola đen 70% Cacao nguyên chất thanh 100g',
    costPrice: 49000,
    salePrice: 79000,
    reorderLevel: 20,
    stock: 0,
    isActive: false,
    imageQuery: '70 percent dark chocolate bar 100g cacao product photo',
    description: 'Hàm lượng 70% cacao Bến Tre kết hợp bơ cacao nguyên chất, vị đắng thanh hậu ngọt mượt mà và giàu chất chống oxy hóa.',
  },
];

async function seedDemoProducts() {
  const categoriesRes = await query('SELECT id, name FROM categories');
  const categoryMap = new Map(categoriesRes.rows.map((c) => [c.name, c.id]));

  const whRes = await query('SELECT TOP 1 id, name FROM warehouses WHERE is_active = 1 ORDER BY created_at ASC');
  if (!whRes.rows.length) {
    throw new Error('Không tìm thấy kho đang hoạt động (warehouses.is_active = 1)');
  }
  const warehouseId = whRes.rows[0].id;

  let insertedCount = 0;
  let updatedCount = 0;
  const stats = { inStock: 0, lowStock: 0, outOfStock: 0, inactive: 0 };

  for (const item of DEMO_PRODUCTS) {
    const categoryId = categoryMap.get(item.category) || null;
    const imageUrl = buildImageUrl(item.imageQuery);
    const isActiveFlag = item.isActive ? 1 : 0;

    if (!item.isActive) {
      stats.inactive += 1;
    } else if (item.stock <= 0) {
      stats.outOfStock += 1;
    } else if (item.stock <= item.reorderLevel) {
      stats.lowStock += 1;
    } else {
      stats.inStock += 1;
    }

    const existing = await query('SELECT id FROM products WHERE sku = $1', [item.sku]);
    let productId;

    if (existing.rows.length > 0) {
      productId = existing.rows[0].id;
      await query(
        `UPDATE products
         SET name = $2, description = $3, category_id = $4, cost_price = $5, sale_price = $6,
             reorder_level = $7, image_url = $8, is_active = $9, updated_at = NOW()
         WHERE id = $1`,
        [
          productId,
          item.name,
          item.description,
          categoryId,
          item.costPrice,
          item.salePrice,
          item.reorderLevel,
          imageUrl,
          isActiveFlag,
        ]
      );
      updatedCount += 1;
    } else {
      const ins = await query(
        `INSERT INTO products (sku, barcode, name, description, category_id, cost_price, sale_price, reorder_level, image_url, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          item.sku,
          item.barcode,
          item.name,
          item.description,
          categoryId,
          item.costPrice,
          item.salePrice,
          item.reorderLevel,
          imageUrl,
          isActiveFlag,
        ]
      );
      productId = ins.rows[0].id;
      insertedCount += 1;
    }

    await query(
      `MERGE INTO inventory AS target
       USING (SELECT $1 AS warehouse_id, $2 AS product_id, $3 AS quantity) AS source
       ON target.warehouse_id = source.warehouse_id AND target.product_id = source.product_id
       WHEN MATCHED THEN UPDATE SET quantity = source.quantity, updated_at = NOW()
       WHEN NOT MATCHED THEN INSERT (warehouse_id, product_id, quantity, reserved_quantity)
         VALUES (source.warehouse_id, source.product_id, source.quantity, 0);`,
      [warehouseId, productId, item.stock]
    );
  }

  const totalRes = await query('SELECT COUNT(*)::int AS total FROM products');
  const activeRes = await query('SELECT COUNT(*)::int AS total FROM products WHERE is_active = 1');
  console.log(
    `Seeded 50 demo products into warehouse "${whRes.rows[0].name}" (${warehouseId}). Inserted: ${insertedCount}, Updated: ${updatedCount}.`
  );
  console.log(
    `Demo breakdown -> In stock: ${stats.inStock}, Low stock: ${stats.lowStock}, Out of stock: ${stats.outOfStock}, Inactive: ${stats.inactive}.`
  );
  console.log(
    `Total products in DB: ${totalRes.rows[0].total} (Active: ${activeRes.rows[0].total}, Inactive: ${totalRes.rows[0].total - activeRes.rows[0].total}).`
  );
}

seedDemoProducts()
  .catch((err) => {
    console.error('Seed demo products failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
