import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenuSearchStore } from '../../core/services/menu-search.store';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar> | undefined;

  beforeEach(async () => {
    localStorage.removeItem('rosto-cart');
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    fixture?.nativeElement.remove();
    fixture = undefined;
  });

  function createNavbar(): ComponentFixture<Navbar> {
    fixture = TestBed.createComponent(Navbar);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    return fixture;
  }

  it('opens and focuses global search and publishes its query', async () => {
    const fixture = createNavbar();
    const toggle = fixture.nativeElement.querySelector('.nav-search-toggle') as HTMLButtonElement;

    toggle.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector('.nav-search-form input') as HTMLInputElement;
    expect(fixture.componentInstance.searchOpen()).toBeTrue();
    expect(document.activeElement).toBe(input);

    input.value = 'Tacos Poulet';
    input.dispatchEvent(new Event('input'));
    expect(TestBed.inject(MenuSearchStore).query()).toBe('Tacos Poulet');
  });

  it('closes global search on Escape and outside clicks', () => {
    const fixture = createNavbar();
    const toggle = fixture.nativeElement.querySelector('.nav-search-toggle') as HTMLButtonElement;

    toggle.click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.searchOpen()).toBeFalse();

    toggle.click();
    fixture.detectChanges();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.searchOpen()).toBeFalse();
  });
});
