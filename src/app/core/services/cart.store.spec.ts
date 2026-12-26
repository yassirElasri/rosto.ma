import { TestBed } from '@angular/core/testing';
import { MENU_PRODUCTS } from '../constants/menu-data';
import { CartStore } from './cart.store';

describe('CartStore', () => {
  let cart: CartStore;

  beforeEach(() => {
    localStorage.removeItem('rosto-cart');
    TestBed.configureTestingModule({ providers: [CartStore] });
    cart = TestBed.inject(CartStore);
  });

  it('adds products, calculates totals, and updates quantities', () => {
    const product = MENU_PRODUCTS[0];
    cart.addToCart(product, 2);
    cart.addToCart(product);

    expect(cart.itemCount()).toBe(3);
    expect(cart.subtotal()).toBe(product.price * 3);
    expect(cart.total()).toBe(product.price * 3);

    cart.updateQuantity(product.id, 1);
    expect(cart.itemCount()).toBe(1);
    expect(cart.subtotal()).toBe(product.price);
  });

  it('removes items when quantity reaches zero and clears the cart', () => {
    const product = MENU_PRODUCTS[0];
    cart.addToCart(product);
    cart.updateQuantity(product.id, 0);
    expect(cart.items()).toEqual([]);

    cart.addToCart(product);
    cart.clearCart();
    expect(cart.items()).toEqual([]);
    expect(cart.total()).toBe(0);
  });

  it('restores valid cart items from local storage with current menu prices', () => {
    const product = MENU_PRODUCTS[0];
    localStorage.setItem(
      'rosto-cart',
      JSON.stringify([{ product: { id: product.id, price: 1 }, quantity: 2 }]),
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [CartStore] });
    cart = TestBed.inject(CartStore);

    expect(cart.items()[0].product.price).toBe(product.price);
    expect(cart.itemCount()).toBe(2);
  });

  it('keeps taco customizations separate and includes the mozzarella price', () => {
    const taco = MENU_PRODUCTS.find((product) => product.categoryId === 'tacos');
    expect(taco).toBeDefined();
    if (!taco) {
      return;
    }

    cart.addToCart(taco, 1, {
      sauces: ['Algerian', 'Barbecue'],
      mozzarellaGratinee: true,
    });
    cart.addToCart(taco, 1, {
      sauces: ['Andalusian'],
      mozzarellaGratinee: false,
    });

    expect(cart.items().length).toBe(2);
    expect(cart.subtotal()).toBe(taco.price * 2 + 10);
  });
});
