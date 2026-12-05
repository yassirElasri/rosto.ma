import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Checkout } from './checkout';

describe('Checkout', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Checkout],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('accepts Moroccan mobile numbers in local and international formats', () => {
    const fixture = TestBed.createComponent(Checkout);
    const checkout = fixture.componentInstance;

    checkout.form.setValue({
      fullName: 'Yasmina El Idrissi',
      phone: '+212 6 12 34 56 78',
      address: 'Rue de Baghdad, Mohammédia',
    });
    expect(checkout.form.valid).toBeTrue();

    checkout.form.controls.phone.setValue('0612345678');
    expect(checkout.form.controls.phone.valid).toBeTrue();
  });

  it('rejects invalid Moroccan phone numbers', () => {
    const fixture = TestBed.createComponent(Checkout);
    const checkout = fixture.componentInstance;

    checkout.form.controls.phone.setValue('12345');
    expect(checkout.form.controls.phone.hasError('pattern')).toBeTrue();
  });
});
