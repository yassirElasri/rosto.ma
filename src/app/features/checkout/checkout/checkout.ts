import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../../core/services/cart.store';
import { WhatsAppService } from '../../../core/services/whatsapp.service';

const MOROCCAN_PHONE =
  /^(?:0[5-7](?:[\s.-]?\d){8}|\+212[\s.-]?[5-7](?:[\s.-]?\d){8}|00212[\s.-]?[5-7](?:[\s.-]?\d){8})$/;

@Component({
  selector: 'rosto-checkout',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkout {
  readonly cart = inject(CartStore);
  private readonly whatsapp = inject(WhatsAppService);
  readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(MOROCCAN_PHONE)],
    }),
    address: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(4)],
    }),
  });

  placeOrder(): void {
    if (this.form.invalid || !this.cart.items().length) {
      this.form.markAllAsTouched();
      return;
    }

    const details = this.form.getRawValue();
    localStorage.removeItem('rosto-cart');
    this.whatsapp.sendOrder(this.cart.items(), this.cart.total(), {
      fullName: details.fullName.trim(),
      phone: details.phone.trim(),
      address: details.address.trim(),
    });
  }
}
