import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BEST_SELLERS } from '../../../core/constants/menu-data';
import { Home } from './home';

describe('Home', () => {
  beforeEach(async () => {
    localStorage.removeItem('rosto-cart');
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  function createHome(): ComponentFixture<Home> {
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    return fixture;
  }

  it('shows top sellers with prices, add buttons, and the requested category tabs', () => {
    const fixture = createHome();
    const element = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.visibleProducts()).toEqual(BEST_SELLERS);
    expect(element.querySelectorAll('.home-product-order button').length).toBe(BEST_SELLERS.length);
    expect(element.querySelector('.home-product-order strong')?.textContent).toContain(
      `${BEST_SELLERS[0].price}`,
    );
    expect(
      Array.from(element.querySelectorAll('.home-category')).map((button) =>
        button.textContent?.trim(),
      ),
    ).toEqual([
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
  });

  it('filters the visible products when a category is selected', () => {
    const fixture = createHome();
    const home = fixture.componentInstance;

    home.selectCategory('salads');
    fixture.detectChanges();

    expect(home.visibleProducts().length).toBeGreaterThan(0);
    expect(home.visibleProducts().every((product) => product.categoryId === 'salads')).toBeTrue();
  });

  it('adds a product to the cart from its visible add button', () => {
    const fixture = createHome();
    const element = fixture.nativeElement as HTMLElement;
    const addButton = element.querySelector('.home-product-order button') as HTMLButtonElement;

    addButton.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.cart.itemCount()).toBe(1);
    expect(element.querySelector('.mobile-cart-button')?.textContent).toContain(
      'Voir mon panier (1)',
    );
  });
});
