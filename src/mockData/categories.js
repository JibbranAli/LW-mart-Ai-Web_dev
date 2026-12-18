// Flat list. Nesting comes from `parentId`, so any depth can be added later.
// `filterGroup` selects the filter set from config/filterConfig.js (subcategories inherit it).
const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=70`;

export const categoriesSeed = [
  { id: 'cat-mobiles', slug: 'mobile-phones', name: 'Mobile Phones', parentId: null, filterGroup: 'mobile', icon: 'Smartphone', image: img('1511707171634-5f897ff02aa9'), description: 'Latest smartphones from top brands', active: true, order: 1 },
  { id: 'cat-laptops', slug: 'laptops', name: 'Laptops', parentId: null, filterGroup: 'laptop', icon: 'Laptop', image: img('1496181133206-80ce9b88a853'), description: 'Work, study and gaming laptops', active: true, order: 2 },
  { id: 'cat-clothing', slug: 'clothing', name: 'Clothing', parentId: null, filterGroup: 'clothing', icon: 'Shirt', image: img('1489987707025-afc232f7ea0f'), description: 'Fashion for everyone', active: true, order: 3 },
  { id: 'cat-mens', slug: 'mens-clothing', name: "Men's Clothing", parentId: 'cat-clothing', filterGroup: null, icon: 'Shirt', image: img('1521572163474-6864f9cf17ab'), description: 'Shirts, jeans, jackets and more', active: true, order: 1 },
  { id: 'cat-womens', slug: 'womens-clothing', name: "Women's Clothing", parentId: 'cat-clothing', filterGroup: null, icon: 'Shirt', image: img('1434389677669-e08b4cac3105'), description: 'Kurtas, dresses, denim and more', active: true, order: 2 },
];
