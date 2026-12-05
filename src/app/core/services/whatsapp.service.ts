import { Injectable } from '@angular/core';
import { CartItem, CustomerDetails } from '../models/menu.model';

const WHATSAPP_NUMBER = '212661948746';

@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  orderUrl(items: CartItem[], total: number, customer: CustomerDetails): string {
    const products = items
      .map(
        ({ product, quantity }) =>
          `- ${product.name}\n  Prix : ${product.price} MAD\n  Quantité : ${quantity}`,
      )
      .join('\n\n');

    const message = [
      '🍔 Nouvelle commande ROSTO',
      '',
      'Produits :',
      '',
      products,
      '',
      `Total : ${total} MAD`,
      '',
      'Livraison : GRATUITE',
      '',
      `Nom : ${customer.fullName}`,
      '',
      'Téléphone :',
      customer.phone,
      '',
      'Adresse :',
      customer.address,
      '',
      'Merci.',
    ].join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  sendOrder(items: CartItem[], total: number, customer: CustomerDetails): void {
    window.location.assign(this.orderUrl(items, total, customer));
  }
}
