import 'package:equatable/equatable.dart';
import '../../data/models/product_model.dart';

abstract class ProductState extends Equatable {
  const ProductState();

  @override
  List<Object?> get props => [];
}

class ProductInitialState extends ProductState {
  const ProductInitialState();
}

class ProductLoadingState extends ProductState {
  const ProductLoadingState();
}

class ProductLoadedState extends ProductState {
  final List<ProductModel> products;
  final List<String> categories;
  final String selectedCategory;
  final String searchQuery;
  final bool isRefreshing;

  const ProductLoadedState({
    required this.products,
    required this.categories,
    this.selectedCategory = 'All',
    this.searchQuery = '',
    this.isRefreshing = false,
  });

  ProductLoadedState copyWith({
    List<ProductModel>? products,
    List<String>? categories,
    String? selectedCategory,
    String? searchQuery,
    bool? isRefreshing,
  }) {
    return ProductLoadedState(
      products: products ?? this.products,
      categories: categories ?? this.categories,
      selectedCategory: selectedCategory ?? this.selectedCategory,
      searchQuery: searchQuery ?? this.searchQuery,
      isRefreshing: isRefreshing ?? this.isRefreshing,
    );
  }

  @override
  List<Object?> get props => [
        products,
        categories,
        selectedCategory,
        searchQuery,
        isRefreshing,
      ];
}

class ProductErrorState extends ProductState {
  final String message;

  const ProductErrorState(this.message);

  @override
  List<Object?> get props => [message];
}
