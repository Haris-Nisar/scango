import 'package:equatable/equatable.dart';

abstract class ProductEvent extends Equatable {
  const ProductEvent();

  @override
  List<Object?> get props => [];
}

/// Initial load or filter change
class LoadProductsEvent extends ProductEvent {
  final String? category;
  final String? query;

  const LoadProductsEvent({this.category, this.query});

  @override
  List<Object?> get props => [category, query];
}

/// User typed into the search bar
class SearchQueryChangedEvent extends ProductEvent {
  final String query;

  const SearchQueryChangedEvent(this.query);

  @override
  List<Object?> get props => [query];
}

/// User tapped on a category chip
class CategorySelectedEvent extends ProductEvent {
  final String category;

  const CategorySelectedEvent(this.category);

  @override
  List<Object?> get props => [category];
}

/// Pull-to-refresh
class RefreshProductsEvent extends ProductEvent {
  const RefreshProductsEvent();
}
