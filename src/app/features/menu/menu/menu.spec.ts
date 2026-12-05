import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  BEST_SELLERS,
  MENU_CATEGORIES,
  MENU_PRODUCTS,
} from '../../../core/constants/menu-data';
import { MenuSearchStore } from '../../../core/services/menu-search.store';
import { Menu } from './menu';

describe('Menu', () => {
  beforeEach(async () => {
    localStorage.removeItem('rosto-cart');
    await TestBed.configureTestingModule({
      imports: [Menu],
      providers: [provideRouter([])],
    }).compileComponents();
    TestBed.inject(MenuSearchStore).setQuery('');
  });

  function createMenu(): ComponentFixture<Menu> {
    const fixture = TestBed.createComponent(Menu);
    fixture.detectChanges();
    return fixture;
  }

  it('uses the exact Glovo sections and keeps Top des ventes curated', () => {
    const menu = createMenu().componentInstance;

    expect(menu.categories.map((category) => category.name)).toEqual([
      'Top des ventes',
      'Nos Salades',
      'Pâtes',
      'Plats',
      'Boissons',
      'Nos Pizzas',
      'Nos Tacos',
      'Nos Chawarmas',
      'Sandwiches Pita',
      'Nos Desserts',
      'Nos Jus',
    ]);
    expect(menu.filteredProducts()).toEqual(BEST_SELLERS);
    expect(BEST_SELLERS.every((product) => product.categoryId !== 'bestsellers')).toBeTrue();
    expect(MENU_CATEGORIES.map((category) => category.id)).toEqual(
      menu.categories.map((category) => category.id),
    );
    const categoryIds = new Set(MENU_CATEGORIES.map((category) => category.id));
    expect(
      MENU_PRODUCTS.every(
        (product) => product.categoryId !== 'bestsellers' && categoryIds.has(product.categoryId),
      ),
    ).toBeTrue();
  });

  it('uses concise category navigation labels with Lucide icons', () => {
    const menu = createMenu().componentInstance;

    expect(menu.categoryNavigation.map((category) => category.label)).toEqual([
      'Top ventes',
      'Salades',
      'Pâtes',
      'Plats',
      'Boissons',
      'Pizzas',
      'Tacos',
      'Chawarmas',
      'Pita',
      'Desserts',
      'Jus',
    ]);
    expect(menu.categoryNavigation.map((category) => category.icon)).toEqual([
      'lucideStar',
      'lucideSalad',
      'lucideSoup',
      'lucideUtensilsCrossed',
      'lucideCupSoda',
      'lucidePizza',
      'lucideSandwich',
      'lucideSandwich',
      'lucideSandwich',
      'lucideCakeSlice',
      'lucideGlassWater',
    ]);
  });

  it('renders compact restaurant information without a duplicate title or payment note', () => {
    const fixture = createMenu();
    const banner = fixture.nativeElement.querySelector('.storefront-banner') as HTMLElement;

    expect(banner.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Mohammédia, Maroc 12h00–02h00 Livraison gratuite Paiement à la livraison',
    );
    expect(banner.querySelectorAll('ng-icon').length).toBe(3);
    expect(banner.querySelector('.payment-status i')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.menu-toolbar .toolbar-note')).toBeNull();
    expect(fixture.nativeElement.querySelector('.menu-landing-page h1')).toBeNull();
  });

  it('uses normalized slugs, primary categories, and local images', () => {
    expect(MENU_PRODUCTS.find((product) => product.name === 'Salade César')?.id).toBe(
      'salade-cesar',
    );
    expect(MENU_PRODUCTS.find((product) => product.name === 'Tacos Poulet')?.id).toBe(
      'tacos-poulet',
    );
    expect(MENU_PRODUCTS.every((product) => product.image.startsWith('assets/images/products/'))).toBeTrue();
    expect(MENU_PRODUCTS.find((product) => product.name === 'Salade César')?.categoryId).toBe(
      'salads',
    );
    expect(MENU_PRODUCTS.find((product) => product.name === 'Pizza Poulet')?.categoryId).toBe(
      'pizzas',
    );
    expect(MENU_PRODUCTS.find((product) => product.name === 'Tacos Poulet')?.categoryId).toBe(
      'tacos',
    );
    expect(MENU_PRODUCTS.find((product) => product.name === 'Chicken Crispy Plat')?.categoryId).toBe(
      'plats',
    );
    expect(MENU_PRODUCTS.find((product) => product.name === 'Tiramisu')?.categoryId).toBe(
      'desserts',
    );
  });

  it('includes the missing menu products with their official prices and categories', () => {
    const expectedProducts = [
      ['Pâtes Carbonara', 35, 'pastas', 'pates-carbonara.jpg'],
      ['Poulet Champignons', 40, 'pastas', 'poulet-champignons.jpg'],
      ['Pâtes au Thon', 40, 'pastas', 'pates-au-thon.jpg'],
      ['Pâtes Bolognaise', 43, 'pastas', 'pates-bolognaise.jpg'],
      ['Pâtes Gambas', 50, 'pastas', 'pates-gambas.jpg'],
      ['Pâtes Fruits de Mer', 60, 'pastas', 'pates-fruits-de-mer.jpg'],
      ['Plat Émincé Poulet', 50, 'plats', 'plat-emince-poulet.jpg'],
      ['Plat Cordon Bleu', 55, 'plats', 'plat-cordon-bleu.jpg'],
      ['Chawarma Sans Frites', 25, 'shawarma', 'chawarma-sans-frites.jpg'],
      ['Chawarma Fromage', 33, 'shawarma', 'chawarma-fromage.jpg'],
      ['Exotique', 20, 'juices', 'jus-exotique.jpg'],
      ['Avocat Royale', 25, 'juices', 'jus-avocat-royale.jpg'],
      ['Zaza3a', 30, 'juices', 'jus-zaza3a.jpg'],
    ] as const;

    for (const [name, price, categoryId, image] of expectedProducts) {
      expect(MENU_PRODUCTS.filter((product) => product.name === name).length).toBe(1);
      expect(MENU_PRODUCTS.find((product) => product.name === name)).toEqual(
        jasmine.objectContaining({
          price,
          categoryId,
          image: `assets/images/products/${image}`,
        }),
      );
    }
  });

  it('filters strictly by primary menu category', () => {
    const menu = createMenu().componentInstance;

    menu.selectCategory('pizzas');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Pizza Poulet');
    expect(menu.filteredProducts().map((product) => product.name)).not.toContain('Tacos Poulet');
    expect(menu.filteredProducts().every((product) => product.categoryId === 'pizzas')).toBeTrue();

    menu.selectCategory('tacos');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Tacos Poulet');
    expect(menu.filteredProducts().map((product) => product.name)).not.toContain('Pizza Poulet');
    expect(menu.filteredProducts().every((product) => product.categoryId === 'tacos')).toBeTrue();
  });

  it('searches globally by partial, case-insensitive names and descriptions', () => {
    const menu = createMenu().componentInstance;

    menu.selectCategory('pizzas');
    menu.updateSearch('tAcOs pOuLeT');
    expect(menu.activeCategory()).toBe('tacos');
    expect(menu.filteredProducts().map((product) => product.name)).toEqual(['Tacos Poulet']);

    menu.updateSearch('POULET');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Pizza Poulet');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Tacos Poulet');

    menu.updateSearch('PENNE');
    expect(menu.activeCategory()).toBe('plats');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Chicken Crispy Plat');

    menu.updateSearch('carbonara');
    expect(menu.activeCategory()).toBe('pastas');
    expect(menu.filteredProducts().map((product) => product.name)).toEqual(['Pâtes Carbonara']);

    menu.updateSearch('gambas');
    expect(menu.activeCategory()).toBe('pastas');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Pâtes Gambas');

    menu.updateSearch('thon');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Pâtes au Thon');

    menu.updateSearch('cordon');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Plat Cordon Bleu');

    menu.updateSearch('avocat');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Avocat Royale');

    menu.updateSearch('fromage');
    expect(menu.filteredProducts().map((product) => product.name)).toContain('Chawarma Fromage');
  });

  it('shows the requested empty state when a global search has no matches', () => {
    const fixture = createMenu();
    fixture.componentInstance.updateSearch('no matching product');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-menu h3')?.textContent?.trim()).toBe(
      'Aucun produit trouvé',
    );
    expect(fixture.componentInstance.filteredProducts()).toEqual([]);
  });
});
