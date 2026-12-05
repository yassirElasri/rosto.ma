import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'menu',
  },
  {
    path: 'menu',
    loadComponent: () => import('./features/menu/menu/menu').then((module) => module.Menu),
    title: 'Menu ROSTO — Commander en ligne',
  },
  {
    path: 'panier',
    loadComponent: () => import('./features/cart/cart/cart').then((module) => module.Cart),
    title: 'Votre panier — ROSTO',
  },
  {
    path: 'commande',
    loadComponent: () =>
      import('./features/checkout/checkout/checkout').then((module) => module.Checkout),
    title: 'Finaliser votre commande — ROSTO',
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./features/contact/contact/contact').then((module) => module.Contact),
    title: 'Nous contacter — ROSTO',
  },
  { path: '**', redirectTo: '' },
];
