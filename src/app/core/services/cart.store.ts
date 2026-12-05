import { computed, Injectable, signal } from '@angular/core';
import { CartItem, MenuProduct } from '../models/menu.model';
import { MENU_PRODUCTS } from '../constants/menu-data';

const STORAGE_KEY = 'rosto-cart';
const DELIVERY_FEE = 0;

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly cartItems = signal<CartItem[]>(this.restoreCart());

  readonly items = this.cartItems.asReadonly();
  readonly itemCount = computed(() =>
    this.cartItems().reduce((count, item) => count + item.quantity, 0),
  );
  readonly subtotal = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.product.price * item.quantity, 0),
  );
  readonly total = computed(() => this.subtotal() + DELIVERY_FEE);
  readonly deliveryFee = DELIVERY_FEE;

  addToCart(product: MenuProduct, quantity = 1): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      return;
    }

    this.setItems(
      this.cartItems().some((item) => item.product.id === product.id)
        ? this.cartItems().map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [...this.cartItems(), { product, quantity }],
    );
  }

  removeFromCart(productId: string): void {
    this.setItems(this.cartItems().filter((item) => item.product.id !== productId));
  }

  updateQuantity(productId: string, quantity: number): void {
    if (!Number.isInteger(quantity)) {
      return;
    }

    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.setItems(
      this.cartItems().map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    );
  }

  clearCart(): void {
    this.setItems([]);
  }

  private setItems(items: CartItem[]): void {
    this.cartItems.set(items);

    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to save the ROSTO cart in local storage.', error);
    }
  }

  private restoreCart(): CartItem[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (!Array.isArray(saved)) {
        return [];
      }

      const products = new Map(MENU_PRODUCTS.map((product) => [product.id, product]));
      return saved.flatMap((entry: unknown): CartItem[] => {
        if (typeof entry !== 'object' || entry === null || !('product' in entry) || !('quantity' in entry)) {
          return [];
        }

        const product = entry.product;
        const quantity = entry.quantity;
        if (
          typeof product !== 'object' ||
          product === null ||
          !('id' in product) ||
          typeof product.id !== 'string' ||
          typeof quantity !== 'number' ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          return [];
        }

        const currentProduct = products.get(product.id);
        return currentProduct ? [{ product: currentProduct, quantity }] : [];
      });
    } catch (error) {
      console.error('Unable to restore the saved ROSTO cart.', error);
      return [];
    }
  }
}
