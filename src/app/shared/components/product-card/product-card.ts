import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { MenuProduct } from '../../../core/models/menu.model';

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
  readonly add = output<{ product: MenuProduct; quantity: number }>();
  readonly quantity = signal(1);
  readonly added = signal(false);

  changeQuantity(amount: number): void {
    this.quantity.update((current) => Math.max(1, Math.min(20, current + amount)));
  }

  addToCart(): void {
    this.add.emit({ product: this.product(), quantity: this.quantity() });
    this.added.set(true);
    window.setTimeout(() => this.added.set(false), 1200);
  }
}
