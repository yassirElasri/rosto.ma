import { computed, Injectable, signal } from '@angular/core';
import { CartItem, MenuProduct, ProductCustomization } from '../models/menu.model';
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
    this.cartItems().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );
  readonly total = computed(() => this.subtotal() + DELIVERY_FEE);
  readonly deliveryFee = DELIVERY_FEE;

  addToCart(
    product: MenuProduct,
    quantity = 1,
    customization?: ProductCustomization,
  ): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      return;
    }

    const normalizedCustomization = customization
      ? {
          sauces: [...customization.sauces].sort(),
          mozzarellaGratinee: customization.mozzarellaGratinee,
        }
      : undefined;
    const unitPrice =
      product.price + (normalizedCustomization?.mozzarellaGratinee ? 10 : 0);
    const key = this.cartKey(product.id, normalizedCustomization);

    this.setItems(
      this.cartItems().some((item) => item.key === key)
        ? this.cartItems().map((item) =>
            item.key === key
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [
            ...this.cartItems(),
            { key, product, quantity, customization: normalizedCustomization, unitPrice },
          ],
    );
  }

  removeFromCart(key: string): void {
    this.setItems(
      this.cartItems().filter((item) => item.key !== key && item.product.id !== key),
    );
  }

  updateQuantity(key: string, quantity: number): void {
    if (!Number.isInteger(quantity)) {
      return;
    }

    if (quantity <= 0) {
      this.removeFromCart(key);
      return;
    }

    this.setItems(
      this.cartItems().map((item) =>
        item.key === key || item.product.id === key ? { ...item, quantity } : item,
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
        const customization =
          'customization' in entry &&
          typeof entry.customization === 'object' &&
          entry.customization !== null
            ? entry.customization
            : undefined;
        let normalizedCustomization: ProductCustomization | undefined;
        if (
          customization &&
          'sauces' in customization &&
          Array.isArray(customization.sauces) &&
          customization.sauces.every((sauce) => typeof sauce === 'string') &&
          'mozzarellaGratinee' in customization &&
          typeof customization.mozzarellaGratinee === 'boolean'
        ) {
          normalizedCustomization = {
            sauces: [...customization.sauces].sort(),
            mozzarellaGratinee: customization.mozzarellaGratinee,
          };
        }

        if (!currentProduct) {
          return [];
        }

        const unitPrice =
          currentProduct.price +
          (normalizedCustomization?.mozzarellaGratinee ? 10 : 0);
        return [
          {
            key: this.cartKey(currentProduct.id, normalizedCustomization),
            product: currentProduct,
            quantity,
            customization: normalizedCustomization,
            unitPrice,
          },
        ];
      });
    } catch (error) {
      console.error('Unable to restore the saved ROSTO cart.', error);
      return [];
    }
  }

  private cartKey(productId: string, customization?: ProductCustomization): string {
    if (!customization) {
      return productId;
    }

    const sauces = customization.sauces.join('|');
    return `${productId}::${sauces}::${customization.mozzarellaGratinee ? 'mozzarella' : 'sans-mozzarella'}`;
  }
}
