import { MenuCategory, MenuProduct } from '../models/menu.model';
import menu from '../../../assets/data/menu.json';

const categoryMap = new Map(menu.categories.map((category) => [category.name, category]));

export const MENU_CATEGORIES: MenuCategory[] = menu.categories.map(
  ({ id, name, icon }) => ({ id, name, icon }),
);

function getCategoryId(categoryName: string): string {
  const category = categoryMap.get(categoryName);
  if (!category) throw new Error(`Product refers to unknown Glovo category "${categoryName}".`);
  return category.id;
}

export const MENU_PRODUCTS: MenuProduct[] = menu.products.map((product) => ({
  id: product.slug,
  name: product.name,
  price: product.price,
  categoryId: getCategoryId(product.category),
  description: product.description,
  image: product.image,
  bestSeller: product.bestSeller,
  bestSellerRank: product.bestSellerRank,
}));

export const BEST_SELLERS = MENU_PRODUCTS.filter((product) => product.bestSeller).sort(
  (first, second) => (first.bestSellerRank ?? Infinity) - (second.bestSellerRank ?? Infinity),
);
