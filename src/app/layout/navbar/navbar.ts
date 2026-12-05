import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { CartStore } from '../../core/services/cart.store';
import { MenuSearchStore } from '../../core/services/menu-search.store';

@Component({
  selector: 'rosto-navbar',
  imports: [RouterLink, RouterLinkActive, NgIcon],
  providers: [provideIcons({ lucideSearch })],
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
  private readonly router = inject(Router);
  private readonly searchControl = viewChild<ElementRef<HTMLElement>>('searchControl');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly isHidden = signal(false);
  readonly menuOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly cart = inject(CartStore);
  readonly menuSearch = inject(MenuSearchStore);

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
}
