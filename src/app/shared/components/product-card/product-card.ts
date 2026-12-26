import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MenuProduct } from '../../../core/models/menu.model';
import { CartStore } from '../../../core/services/cart.store';

@Component({
  selector: 'rosto-product-card',
  imports: [NgOptimizedImage],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<MenuProduct>();
  readonly priority = input(false);
  readonly quantity = signal(1);
  readonly addState = signal<'idle' | 'adding' | 'added'>('idle');
  readonly sauceOptions = ['Algerian', 'Andalusian', 'Barbecue', 'Biggy'];
  readonly selectedSauces = signal<string[]>([]);
  readonly mozzarellaGratinee = signal(false);
  readonly customizedUnitPrice = computed(
    () => this.product().price + (this.mozzarellaGratinee() ? 10 : 0),
  );
  readonly customizedTotal = computed(
    () => this.customizedUnitPrice() * this.quantity(),
  );
  private readonly customizationDialog =
    viewChild<ElementRef<HTMLDialogElement>>('customizationDialog');
  private readonly cart = inject(CartStore);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productImage = viewChild<ElementRef<HTMLImageElement>>('productImage');
  private addedResetTimer = 0;
  private flightAnimation: Animation | null = null;
  private flightImage: HTMLImageElement | null = null;
  private destroyed = false;

  constructor() {
    const view = this.document.defaultView;
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      if (view && this.addedResetTimer) {
        view.clearTimeout(this.addedResetTimer);
      }
      this.flightAnimation?.cancel();
      this.flightImage?.remove();
    });
  }

  changeQuantity(amount: number): void {
    this.quantity.update((current) => Math.max(1, Math.min(20, current + amount)));
  }

  addToCart(): void {
    if (this.addState() === 'adding') {
      return;
    }

    if (this.product().categoryId === 'tacos') {
      this.openCustomization();
      return;
    }

    this.addSimpleProductToCart();
  }

  openCustomization(): void {
    this.selectedSauces.set([]);
    this.mozzarellaGratinee.set(false);
    this.quantity.set(1);
    this.customizationDialog()?.nativeElement.showModal();
  }

  closeCustomization(): void {
    this.customizationDialog()?.nativeElement.close();
  }

  toggleSauce(sauce: string): void {
    this.selectedSauces.update((selected) =>
      selected.includes(sauce)
        ? selected.filter((item) => item !== sauce)
        : [...selected, sauce],
    );
  }

  toggleMozzarella(): void {
    this.mozzarellaGratinee.update((selected) => !selected);
  }

  addCustomizedToCart(): void {
    if (this.addState() === 'adding') {
      return;
    }

    this.closeCustomization();
    this.addToCartWithCustomization();
  }

  private addSimpleProductToCart(): void {
    const product = this.product();
    const quantity = this.quantity();
    this.startAddAnimation(() => this.cart.addToCart(product, quantity));
  }

  private addToCartWithCustomization(): void {
    const product = this.product();
    const quantity = this.quantity();
    const customization = {
      sauces: this.selectedSauces(),
      mozzarellaGratinee: this.mozzarellaGratinee(),
    };
    this.startAddAnimation(() => this.cart.addToCart(product, quantity, customization));
  }

  private startAddAnimation(add: () => void): void {
    const view = this.document.defaultView;

    if (view && this.addedResetTimer) {
      view.clearTimeout(this.addedResetTimer);
    }

    this.addState.set('adding');
    void this.animateToCart().then(() => {
      add();
      if (this.destroyed) {
        return;
      }

      this.addState.set('added');
      if (!view) {
        this.addState.set('idle');
        return;
      }

      this.addedResetTimer = view.setTimeout(() => {
        this.addState.set('idle');
        this.addedResetTimer = 0;
      }, 400);
    });
  }

  private animateToCart(): Promise<void> {
    const view = this.document.defaultView;
    const image = this.productImage()?.nativeElement;
    if (!view || !image || view.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return Promise.resolve();
    }

    const target = Array.from(
      this.document.querySelectorAll<HTMLElement>('[data-cart-target]'),
    ).find((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    if (!target || typeof image.animate !== 'function') {
      return Promise.resolve();
    }

    const start = image.getBoundingClientRect();
    const end = target.getBoundingClientRect();
    if (!start.width || !start.height || !end.width || !end.height) {
      return Promise.resolve();
    }

    const clone = image.cloneNode(false) as HTMLImageElement;
    clone.src = image.currentSrc || image.src;
    clone.removeAttribute('srcset');
    clone.removeAttribute('sizes');
    clone.alt = '';
    clone.setAttribute('aria-hidden', 'true');
    clone.className = 'cart-flight-image';
    Object.assign(clone.style, {
      position: 'fixed',
      top: `${start.top}px`,
      left: `${start.left}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
      margin: '0',
      pointerEvents: 'none',
      zIndex: '10000',
      objectFit: 'cover',
      willChange: 'transform, opacity',
      transformOrigin: 'center',
    });
    this.document.body.append(clone);

    const deltaX = end.left + end.width / 2 - (start.left + start.width / 2);
    const deltaY = end.top + end.height / 2 - (start.top + start.height / 2);
    let animation: Animation;
    try {
      animation = clone.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(.14)`, opacity: 0.25 },
        ],
        {
          duration: 600,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        },
      );
    } catch (error) {
      clone.remove();
      console.error('Unable to animate the product image to the cart.', error);
      return Promise.resolve();
    }

    this.flightAnimation = animation;
    this.flightImage = clone;

    return new Promise((resolve) => {
      let completed = false;
      let timeoutId = 0;
      const finish = () => {
        if (completed) {
          return;
        }

        completed = true;
        if (timeoutId) {
          view.clearTimeout(timeoutId);
        }
        animation.removeEventListener('finish', finish);
        animation.removeEventListener('cancel', finish);
        clone.remove();
        if (this.flightAnimation === animation) {
          this.flightAnimation = null;
        }
        if (this.flightImage === clone) {
          this.flightImage = null;
        }
        resolve();
      };

      animation.addEventListener('finish', finish, { once: true });
      animation.addEventListener('cancel', finish, { once: true });
      timeoutId = view.setTimeout(() => {
        animation.cancel();
        finish();
      }, 750);
    });
  }
}
