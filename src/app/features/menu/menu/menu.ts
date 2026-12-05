import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCakeSlice,
  lucideClock,
  lucideCupSoda,
  lucideGlassWater,
  lucideMapPin,
  lucidePizza,
  lucideSalad,
  lucideSandwich,
  lucideSoup,
  lucideStar,
  lucideTruck,
  lucideUtensilsCrossed,
} from '@ng-icons/lucide';
import { MenuCategory, MenuProduct } from '../../../core/models/menu.model';
import { BEST_SELLERS, MENU_CATEGORIES, MENU_PRODUCTS } from '../../../core/constants/menu-data';
import { CartStore } from '../../../core/services/cart.store';
import { MenuSearchStore } from '../../../core/services/menu-search.store';
import { ProductCard } from '../../../shared/components/product-card/product-card';

const CATEGORY_NAVIGATION: Record<string, { label: string; icon: string }> = {
  bestsellers: { label: 'Top ventes', icon: 'lucideStar' },
  salads: { label: 'Salades', icon: 'lucideSalad' },
  pastas: { label: 'Pâtes', icon: 'lucideSoup' },
  plats: { label: 'Plats', icon: 'lucideUtensilsCrossed' },
  drinks: { label: 'Boissons', icon: 'lucideCupSoda' },
  pizzas: { label: 'Pizzas', icon: 'lucidePizza' },
  tacos: { label: 'Tacos', icon: 'lucideSandwich' },
  shawarma: { label: 'Chawarmas', icon: 'lucideSandwich' },
  pita: { label: 'Pita', icon: 'lucideSandwich' },
  desserts: { label: 'Desserts', icon: 'lucideCakeSlice' },
  juices: { label: 'Jus', icon: 'lucideGlassWater' },
};

@Component({
  selector: 'rosto-menu',
  imports: [RouterLink, ProductCard, NgIcon],
  providers: [
    provideIcons({
      lucideCakeSlice,
      lucideClock,
      lucideCupSoda,
      lucideGlassWater,
      lucideMapPin,
      lucidePizza,
      lucideSalad,
      lucideSandwich,
      lucideSoup,
      lucideStar,
      lucideTruck,
      lucideUtensilsCrossed,
    }),
  ],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Menu {
  private readonly menuSearch = inject(MenuSearchStore);
  private readonly resultsHeading = viewChild<ElementRef<HTMLElement>>('resultsHeading');
  readonly categories: MenuCategory[] = MENU_CATEGORIES;
  readonly categoryNavigation = this.categories.map(({ id }) => ({
    id,
    ...CATEGORY_NAVIGATION[id],
  }));
  readonly selectedCategory = signal('bestsellers');
  readonly search = this.menuSearch.query;
  readonly cart = inject(CartStore);
  readonly searchMatches = computed(() => {
    const query = this.normalize(this.search().trim());
    return query ? MENU_PRODUCTS.filter((product) => this.matchesSearch(product, query)) : [];
  });
  readonly activeCategory = computed(
    () => this.searchMatches()[0]?.categoryId ?? this.selectedCategory(),
  );
  readonly activeCategoryName = computed(
    () =>
      this.search().trim()
        ? 'Résultats de recherche'
        : this.categories.find((category) => category.id === this.activeCategory())?.name ??
          'La carte',
  );
  readonly filteredProducts = computed(() => {
    return this.search().trim()
      ? this.searchMatches()
      : this.productsForCategory(this.selectedCategory());
  });
  readonly scrollSearchResultsIntoView = afterRenderEffect(() => {
    if (!this.search().trim() || !this.filteredProducts().length) return;

    const heading = this.resultsHeading()?.nativeElement;
    if (!heading) return;

    const top = heading.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight) {
      heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  selectCategory(categoryId: string): void {
    this.menuSearch.setQuery('');
    this.selectedCategory.set(categoryId);
  }

  updateSearch(value: string): void {
    this.menuSearch.setQuery(value);
  }

  addProduct(event: { product: MenuProduct; quantity: number }): void {
    this.cart.addToCart(event.product, event.quantity);
  }

  private normalize(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
  }

  private matchesSearch(product: MenuProduct, query: string): boolean {
    return this.normalize(`${product.name} ${product.description}`).includes(query);
  }

  private productsForCategory(categoryId: string): MenuProduct[] {
    if (categoryId === 'bestsellers') {
      return BEST_SELLERS;
    }

    return MENU_PRODUCTS.filter((product) => product.categoryId === categoryId);
  }
}
