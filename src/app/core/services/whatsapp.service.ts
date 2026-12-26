import { Injectable } from '@angular/core';
import { CartItem, CustomerDetails } from '../models/menu.model';

const WHATSAPP_NUMBER = '212704884177';

@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  orderUrl(items: CartItem[], total: number, customer: CustomerDetails): string {
    const products = items
      .map(({ product, quantity, customization, unitPrice }) => {
        const lines = [`- ${product.name}`, `  Prix : ${unitPrice} MAD`, `  Quantité : ${quantity}`];
        if (customization) {
          lines.push(
            `  Sauces : ${customization.sauces.length ? customization.sauces.join(', ') : 'Sans sauce'}`,
          );
          if (customization.mozzarellaGratinee) {
            lines.push('  Option : Mozzarella gratinée sur le dessus (+10 MAD)');
          }
        }
        return lines.join('\n');
      })
      .join('\n\n');

    const message = [
      '🍔 Nouvelle commande ROSTO',
      `Nom : ${customer.fullName}`,
      'Téléphone :',
      customer.phone,
      'Adresse :',
      customer.address,
      '',
      'Produits :',
      '',
      products,
      '',
      'Livraison : GRATUITE',
      '',
      `Total : ${total} MAD`,
      '',
    ].join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  sendOrder(items: CartItem[], total: number, customer: CustomerDetails): void {
    window.location.assign(this.orderUrl(items, total, customer));
  }
}
