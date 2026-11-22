import 'package:flutter_bloc/flutter_bloc.dart';
import '../../data/repositories/product_repository.dart';
import 'product_event.dart';
import 'product_state.dart';

class ProductBloc extends Bloc<ProductEvent, ProductState> {
  final ProductRepository productRepository;

  ProductBloc({required this.productRepository}) : super(const ProductInitialState()) {
    on<LoadProductsEvent>(_onLoadProducts);
    on<CategorySelectedEvent>(_onCategorySelected);
    on<SearchQueryChangedEvent>(_onSearchQueryChanged);
    on<RefreshProductsEvent>(_onRefreshProducts);
  }

  Future<void> _onLoadProducts(
    LoadProductsEvent event,
    Emitter<ProductState> emit,
  ) async {
    emit(const ProductLoadingState());
    try {
      final categories = await productRepository.getCategories();
      final products = await productRepository.getProducts(
        category: event.category,
        query: event.query,
      );

      emit(ProductLoadedState(
        products: products,
        categories: categories,
        selectedCategory: event.category ?? 'All',
        searchQuery: event.query ?? '',
      ));
    } catch (e) {
      emit(ProductErrorState('Failed to load products: ${e.toString()}'));
    }
  }

  Future<void> _onCategorySelected(
    CategorySelectedEvent event,
    Emitter<ProductState> emit,
  ) async {
    final currentState = state;
    if (currentState is ProductLoadedState) {
      try {
        final products = await productRepository.getProducts(
          category: event.category,
          query: currentState.searchQuery,
        );

        emit(currentState.copyWith(
          products: products,
          selectedCategory: event.category,
        ));
      } catch (e) {
        emit(ProductErrorState('Failed to filter by category: ${e.toString()}'));
      }
    } else {
      add(LoadProductsEvent(category: event.category));
    }
  }

  Future<void> _onSearchQueryChanged(
    SearchQueryChangedEvent event,
    Emitter<ProductState> emit,
  ) async {
    final currentState = state;
    if (currentState is ProductLoadedState) {
      try {
        final products = await productRepository.getProducts(
          category: currentState.selectedCategory,
          query: event.query,
        );

        emit(currentState.copyWith(
          products: products,
          searchQuery: event.query,
        ));
      } catch (e) {
        emit(ProductErrorState('Search query failed: ${e.toString()}'));
      }
    } else {
      add(LoadProductsEvent(query: event.query));
    }
  }

  Future<void> _onRefreshProducts(
    RefreshProductsEvent event,
    Emitter<ProductState> emit,
  ) async {
    final currentState = state;
    String selectedCat = 'All';
    String query = '';
    if (currentState is ProductLoadedState) {
      selectedCat = currentState.selectedCategory;
      query = currentState.searchQuery;
      emit(currentState.copyWith(isRefreshing: true));
    }

    try {
      final categories = await productRepository.getCategories();
      final products = await productRepository.getProducts(
        category: selectedCat,
        query: query,
      );

      emit(ProductLoadedState(
        products: products,
        categories: categories,
        selectedCategory: selectedCat,
        searchQuery: query,
        isRefreshing: false,
      ));
    } catch (e) {
      emit(ProductErrorState('Refresh failed: ${e.toString()}'));
    }
  }
}
