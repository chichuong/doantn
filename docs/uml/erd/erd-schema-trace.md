# Bảng Đối Chiếu ERD Với Database Schema (`sqlserver_schema.sql`)

Tài liệu này xác minh toàn bộ **35 bảng**, khóa chính (`PK`), khóa ngoại (`FK`), khóa duy nhất (`UQ`) và bản số quan hệ trong bộ sơ đồ ERD (`docs/uml/erd/`) khớp 100% với `Backend/database/sqlserver_schema.sql` (và các migration `001`–`020`).

---

## 1. Danh sách 35 bảng & Khóa chính / Khóa ngoại

| STT | Bảng | Khóa chính (PK) | Khóa ngoại (FK) & Bảng tham chiếu | Xuất hiện ở sơ đồ |
|---|---|---|---|---|
| 1 | `roles` | `id` | — | `erd-00`, `erd-01` |
| 2 | `permissions` | `id` | — | `erd-00`, `erd-01` |
| 3 | `role_permissions` | `(role_id, permission_id)` | `role_id -> roles(id)`, `permission_id -> permissions(id)` | `erd-00`, `erd-01` |
| 4 | `users` | `id` | `role_id -> roles(id)` | `erd-00`, `erd-01..05` |
| 5 | `audit_logs` | `id` | `actor_user_id -> users(id)` (NULL) | `erd-00`, `erd-01` |
| 6 | `categories` | `id` | — | `erd-00`, `erd-02` |
| 7 | `products` | `id` | `category_id -> categories(id)` (NULL) | `erd-00`, `erd-02`, `erd-03`, `erd-05` |
| 8 | `warehouses` | `id` | — | `erd-00`, `erd-01`, `erd-02`, `erd-03`, `erd-05` |
| 9 | `user_warehouses` | `(user_id, warehouse_id)` | `user_id -> users(id)`, `warehouse_id -> warehouses(id)`, `assigned_by -> users(id)` (NULL) | `erd-00`, `erd-01` |
| 10 | `inventory` | `(warehouse_id, product_id)` | `warehouse_id -> warehouses(id)`, `product_id -> products(id)` | `erd-00`, `erd-02`, `erd-03` |
| 11 | `customer_addresses` | `id` | `user_id -> users(id)` | `erd-00`, `erd-03` |
| 12 | `carts` | `id` | `user_id -> users(id)` (UQ, 1-1) | `erd-00`, `erd-03` |
| 13 | `cart_items` | `id` | `cart_id -> carts(id)`, `product_id -> products(id)` | `erd-00`, `erd-03` |
| 14 | `pos_sessions` | `id` | `warehouse_id -> warehouses(id)`, `opened_by -> users(id)` | `erd-00`, `erd-03` |
| 15 | `warehouse_documents` | `id` | `warehouse_id -> warehouses(id)`, `created_by/approved_by/rejected_by/qr_scanned_by/completed_by -> users(id)` (NULL) | `erd-00`, `erd-02` |
| 16 | `warehouse_document_items` | `id` | `document_id -> warehouse_documents(id)`, `product_id -> products(id)` | `erd-00`, `erd-02` |
| 17 | `warehouse_document_scan_events` | `id` | `document_item_id -> warehouse_document_items(id)`, `scanned_by -> users(id)` | `erd-00`, `erd-02` |
| 18 | `orders` | `id` | `warehouse_id -> warehouses(id)`, `shipping_address_id -> customer_addresses(id)` (NULL), `pos_session_id -> pos_sessions(id)` (NULL), `created_by -> users(id)` (NULL) | `erd-00`, `erd-03`, `erd-04` |
| 19 | `order_items` | `id` | `order_id -> orders(id)`, `product_id -> products(id)` | `erd-00`, `erd-03`, `erd-04` |
| 20 | `inventory_reservations` | `id` | `order_item_id -> order_items(id)` (UQ, 1-1), `(warehouse_id, product_id) -> inventory(warehouse_id, product_id)` | `erd-00`, `erd-03` |
| 21 | `inventory_transactions` | `id` | `warehouse_id -> warehouses(id)`, `product_id -> products(id)`, `created_by -> users(id)` (NULL), `order_id -> orders(id)` (NULL), `pos_order_id -> orders(id)` (NULL), `order_item_id -> order_items(id)` (NULL), `document_id -> warehouse_documents(id)` (NULL) | `erd-00`, `erd-02` |
| 22 | `api_idempotency_keys` | `(user_id, operation, key)` | `user_id -> users(id)`, `order_id -> orders(id)` (NULL) | `erd-00`, `erd-03` |
| 23 | `order_status_history` | `id` | `order_id -> orders(id)`, `changed_by -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 24 | `bank_transfer_requests` | `id` | `order_id -> orders(id)`, `submitted_by -> users(id)`, `reviewed_by -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 25 | `payments` | `id` | `order_id -> orders(id)`, `transfer_request_id -> bank_transfer_requests(id)` (NULL, UQ), `received_by -> users(id)` (NULL), `refunded_by -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 26 | `manual_refunds` | `id` | `order_id -> orders(id)` (UQ, 1-1), `confirmed_by -> users(id)` | `erd-00`, `erd-04` |
| 27 | `shipments` | `id` | `order_id -> orders(id)` (UQ, 1-1), `assigned_to -> users(id)`, `created_by -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 28 | `shipment_status_history` | `id` | `shipment_id -> shipments(id)`, `changed_by -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 29 | `order_processing_tasks` | `id` | `order_id -> orders(id)` (UQ, 1-1), `assigned_to -> users(id)` (NULL) | `erd-00`, `erd-04` |
| 30 | `order_scan_events` | `id` | `order_item_id -> order_items(id)`, `scanned_by -> users(id)` | `erd-00`, `erd-04` |
| 31 | `order_return_receipts` | `id` | `order_id -> orders(id)` (UQ, 1-1), `warehouse_id -> warehouses(id)`, `received_by -> users(id)` | `erd-00`, `erd-04` |
| 32 | `order_return_receipt_items` | `(receipt_id, order_item_id)` | `receipt_id -> order_return_receipts(id)`, `order_item_id -> order_items(id)` | `erd-00`, `erd-04` |
| 33 | `forecast_runs` | `id` | `created_by -> users(id)` (NULL), `warehouse_id -> warehouses(id)` (NULL) | `erd-00`, `erd-05` |
| 34 | `forecast_values` | `id` | `run_id -> forecast_runs(id)`, `product_id -> products(id)`, `warehouse_id -> warehouses(id)` (NULL) | `erd-00`, `erd-05` |
| 35 | `data_exchange_jobs` | `id` | `created_by -> users(id)` (NULL) | `erd-00`, `erd-05` |
