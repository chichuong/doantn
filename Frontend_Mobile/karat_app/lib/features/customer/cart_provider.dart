import 'package:flutter/foundation.dart';
import 'customer_service.dart';

class CartItem {
  final String productId;
  final String productName;
  final String? sku;
  final String? imageUrl;
  final double price;
  final int? availableQuantity;
  int quantity;

  CartItem({
    required this.productId,
    required this.productName,
    this.sku,
    this.imageUrl,
    required this.price,
    this.availableQuantity,
    required this.quantity,
  });

  factory CartItem.fromJson(Map<String, dynamic> j) => CartItem(
        productId: j['product_id'] ?? j['productId'] ?? '',
        productName: j['product_name'] ?? j['productName'] ?? j['name'] ?? '',
        sku: j['sku'],
        imageUrl: j['image_url'] ?? j['imageUrl'],
        price: double.tryParse((j['sale_price'] ?? j['price'] ?? j['selling_price'])?.toString() ?? '0') ?? 0,
        availableQuantity: int.tryParse((j['available_quantity'] ?? j['available_stock'])?.toString() ?? ''),
        quantity: int.tryParse(j['quantity']?.toString() ?? '1') ?? 1,
      );

  double get subtotal => price * quantity;
}

class CartProvider extends ChangeNotifier {
  List<CartItem> _items = [];
  bool _loading = false;
  String? _error;

  List<CartItem> get items => _items;
  bool get loading => _loading;
  String? get error => _error;
  int get totalItems => _items.fold(0, (sum, i) => sum + i.quantity);
  double get totalAmount => _items.fold(0.0, (sum, i) => sum + i.subtotal);
  bool get hasOverStockItem =>
      _items.any((i) => i.availableQuantity != null && i.quantity > i.availableQuantity!);

  Future<void> fetchCart({bool silent = false}) async {
    if (!silent) {
      _loading = true;
      _error = null;
      notifyListeners();
    }
    try {
      final res = await CustomerService.getCart();
      final data = res['data'];
      final itemsJson = data is Map ? (data['items'] as List? ?? []) : [];
      _items = itemsJson.map((j) => CartItem.fromJson(j as Map<String, dynamic>)).toList();
    } catch (e) {
      _error = e.toString();
    }
    if (!silent) {
      _loading = false;
    }
    notifyListeners();
  }

  Future<void> upsert(
    String productId,
    int qty, {
    String? productName,
    double? price,
    String? imageUrl,
    String? sku,
    int? availableQuantity,
  }) async {
    final idx = _items.indexWhere((i) => i.productId == productId);
    final effectiveStock = availableQuantity ?? (idx >= 0 ? _items[idx].availableQuantity : null);
    if (effectiveStock != null && qty > effectiveStock) {
      throw Exception('Số lượng không được vượt quá tồn kho khả dụng (còn $effectiveStock)');
    }

    final prevQty = idx >= 0 ? _items[idx].quantity : null;
    bool insertedOptimistically = false;

    if (idx >= 0) {
      _items[idx].quantity = qty;
      notifyListeners();
    } else if (productName != null && price != null) {
      _items.add(CartItem(
        productId: productId,
        productName: productName,
        sku: sku,
        imageUrl: imageUrl,
        price: price,
        availableQuantity: availableQuantity,
        quantity: qty,
      ));
      insertedOptimistically = true;
      notifyListeners();
    }

    try {
      await CustomerService.upsertCartItem(productId, qty);
      if (idx < 0 && !insertedOptimistically) {
        await fetchCart(silent: true);
      }
    } catch (e) {
      if (idx >= 0 && prevQty != null) {
        _items[idx].quantity = prevQty;
        notifyListeners();
      } else if (insertedOptimistically) {
        _items.removeWhere((i) => i.productId == productId);
        notifyListeners();
      }
      rethrow;
    }
  }

  Future<void> remove(String productId) async {
    await CustomerService.removeCartItem(productId);
    _items.removeWhere((i) => i.productId == productId);
    notifyListeners();
  }

  Future<void> clearAll() async {
    final ids = _items.map((e) => e.productId).toList();
    _items = [];
    notifyListeners();
    if (ids.isEmpty) return;
    try {
      await Future.wait(ids.map((id) => CustomerService.removeCartItem(id)));
    } catch (_) {
      await fetchCart(silent: true);
    }
  }

  void clear() {
    _items = [];
    notifyListeners();
  }
}
