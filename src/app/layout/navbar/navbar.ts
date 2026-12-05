import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch, lucideShoppingCart } from '@ng-icons/lucide';
import { CartStore } from '../../core/services/cart.store';
import { MenuSearchStore } from '../../core/services/menu-search.store';

@Component({
  selector: 'rosto-navbar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  providers: [provideIcons({ lucideSearch, lucideShoppingCart })],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'handleScroll()',
    '(document:click)': 'closeSearchOnOutside($event)',
    '(document:keydown.escape)': 'closeSearch()',
  },
})
export class Navbar {
  private lastScrollY = 0;
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly searchControl = viewChild<ElementRef<HTMLElement>>('searchControl');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly isHidden = signal(false);
  readonly menuOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly cart = inject(CartStore);
  readonly cartBouncing = signal(false);
  readonly cartBadgeHighlighted = signal(false);
  readonly menuSearch = inject(MenuSearchStore);
  private previousCartCount = this.cart.itemCount();
  private feedbackFrame = 0;
  private feedbackTimer = 0;
  private readonly cartCountFeedback = effect(() => {
    const count = this.cart.itemCount();
    if (count === this.previousCartCount) return;

    this.previousCartCount = count;
    this.animateCartFeedback();
  });

  constructor() {
    const view = this.document.defaultView;
    this.destroyRef.onDestroy(() => {
      if (!view) return;
      if (this.feedbackFrame) view.cancelAnimationFrame(this.feedbackFrame);
      if (this.feedbackTimer) view.clearTimeout(this.feedbackTimer);
    });
  }

  handleScroll(): void {
    const scrollY = window.scrollY;
    this.isHidden.set(scrollY > 150 && scrollY > this.lastScrollY);
    this.lastScrollY = scrollY;
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(): void {
    this.searchOpen.set(false);
    this.menuOpen.update((open) => !open);
  }

  toggleSearch(): void {
    this.menuOpen.set(false);
    const shouldOpen = !this.searchOpen();
    this.searchOpen.set(shouldOpen);

    if (shouldOpen) {
      afterNextRender(
        () => this.searchInput()?.nativeElement.focus({ preventScroll: true }),
        { injector: this.injector },
      );
    }
  }

  updateSearch(value: string): void {
    this.menuSearch.setQuery(value);
  }

  submitSearch(event: SubmitEvent): void {
    event.preventDefault();
    if (!this.menuSearch.query().trim()) return;

    this.searchOpen.set(false);
    void this.router.navigateByUrl('/menu');
  }

  closeSearch(): void {
    this.searchOpen.set(false);
  }

  closeSearchOnOutside(event: MouseEvent): void {
    const control = this.searchControl()?.nativeElement;
    if (
      this.searchOpen() &&
      control &&
      event.target instanceof Node &&
      !control.contains(event.target)
    ) {
      this.closeSearch();
    }
  }

  private animateCartFeedback(): void {
    const view = this.document.defaultView;
    if (!view) return;

    if (this.feedbackFrame) view.cancelAnimationFrame(this.feedbackFrame);
    if (this.feedbackTimer) view.clearTimeout(this.feedbackTimer);
    this.cartBouncing.set(false);
    this.cartBadgeHighlighted.set(false);
    this.feedbackFrame = view.requestAnimationFrame(() => {
      this.feedbackFrame = 0;
      this.cartBouncing.set(true);
      this.cartBadgeHighlighted.set(true);
      this.feedbackTimer = view.setTimeout(() => {
        this.cartBouncing.set(false);
        this.cartBadgeHighlighted.set(false);
        this.feedbackTimer = 0;
      }, 520);
    });
  }
}
