import { TestBed } from '@angular/core/testing';
import { MENU_PRODUCTS } from '../constants/menu-data';
import { CartItem } from '../models/menu.model';
import { WhatsAppService } from './whatsapp.service';

describe('WhatsAppService', () => {
  it('builds an encoded order message with products, delivery, and customer details', () => {
    const service = TestBed.inject(WhatsAppService);
    const product = MENU_PRODUCTS[0];
    const items: CartItem[] = [
      { key: product.id, product, quantity: 2, unitPrice: product.price },
    ];

    const url = new URL(
      service.orderUrl(items, product.price * 2, {
        fullName: 'Yasmina El Idrissi',
        phone: '+212 6 12 34 56 78',
        address: 'Rue de Baghdad, Mohammédia',
      }),
    );
    const message = url.searchParams.get('text') ?? '';

    expect(url.origin + url.pathname).toBe('https://wa.me/212704884177');
    expect(message).toContain('🍔 Nouvelle commande ROSTO');
    expect(message).toContain(`- ${product.name}\n  Prix : ${product.price} MAD\n  Quantité : 2`);
    expect(message).toContain(`Total : ${product.price * 2} MAD`);
    expect(message).toContain('Livraison : GRATUITE');
    expect(message).toContain('Nom : Yasmina El Idrissi');
    expect(message).toContain('Téléphone :\n+212 6 12 34 56 78');
    expect(message).toContain('Adresse :\nRue de Baghdad, Mohammédia');
    expect(url.href).toContain(encodeURIComponent('Yasmina El Idrissi'));
  });
});
