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
  product: MenuProduct;
  quantity: number;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
}
