import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BEST_SELLERS, MENU_CATEGORIES, MENU_PRODUCTS } from '../../../core/constants/menu-data';
import { MenuProduct } from '../../../core/models/menu.model';
import { CartStore } from '../../../core/services/cart.store';

@Component({
  selector: 'rosto-home',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  readonly categoryTabs = MENU_CATEGORIES;
  readonly activeCategory = signal<string>('bestsellers');
  readonly cart = inject(CartStore);
  readonly heroProduct =
    MENU_PRODUCTS.find((product) => product.id === 'pizza-fruits-de-mer') ?? BEST_SELLERS[0];
  readonly heroImage = this.heroProduct.image;
  readonly activeCategoryName = computed(
    () => this.categoryTabs.find((category) => category.id === this.activeCategory())?.name ?? 'Menu',
  );
  readonly visibleProducts = computed(() => {
    const categoryId = this.activeCategory();

    if (categoryId === 'bestsellers') return BEST_SELLERS;
    return MENU_PRODUCTS.filter((product) => product.categoryId === categoryId);
  });

  selectCategory(categoryId: string): void {
    this.activeCategory.set(categoryId);
  }

  addProduct(product: MenuProduct): void {
    this.cart.addToCart(product);
  }
}
