export interface MenuCategory {
  id: string;
  name: string;
  icon: string;
}

export interface MenuProduct {
  id: string;
  name: string;
  price: number;
  categoryId: string;
  description: string;
  image: string;
  bestSeller?: boolean;
  bestSellerRank?: number;
}

export interface CartItem {
  key: string;
  product: MenuProduct;
  quantity: number;
  customization?: ProductCustomization;
  unitPrice: number;
}

export interface ProductCustomization {
  sauces: string[];
  mozzarellaGratinee: boolean;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
}
