import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MENU_PRODUCTS } from '../../../core/constants/menu-data';
import { CartStore } from '../../../core/services/cart.store';
import { ProductCard } from './product-card';

describe('ProductCard', () => {
  let fixture: ComponentFixture<ProductCard>;

  beforeEach(async () => {
    localStorage.removeItem('rosto-cart');
    await TestBed.configureTestingModule({
      imports: [ProductCard],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', MENU_PRODUCTS[0]);
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('prevents a second add while the first cart animation is running', async () => {
    const card = fixture.componentInstance;
    card.changeQuantity(1);
    card.addToCart();

    expect(card.addState()).toBe('adding');
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('.add-button') as HTMLButtonElement).disabled,
    ).toBeTrue();

    card.addToCart();
    await fixture.whenStable();

    expect(TestBed.inject(CartStore).items()).toEqual([
      jasmine.objectContaining({ product: MENU_PRODUCTS[0], quantity: 2 }),
    ]);
    expect(card.addState()).toBe('added');
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('.add-button') as HTMLButtonElement).disabled,
    ).toBeFalse();
  });
});
