import { daysAgoISO, discountPercent, slugify } from '../utils/format';

const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

const IMAGE_POOLS = {
  'cat-mobiles': ['1511707171634-5f897ff02aa9', '1598327105666-5b89351aff97', '1610945415295-d9bbf067e59c', '1592750475338-74b7b21085ab', '1580910051074-3eb694886505', '1565849904461-04a58ad377e0', '1511385348-a52b4a160dc2', '1601784551446-20c9e07cdbdb', '1585060544812-6b45742d762f', '1556656793-08538906a9f8', '1574944985070-8f3ebc6b79d2', '1598327105854-c8674faddf79'].map(U),
  'cat-laptops': ['1496181133206-80ce9b88a853', '1517336714731-489689fd1ca8', '1525547719571-a2d4ac8945e2', '1593642632823-8f785ba67e45', '1603302576837-37561b2e2302', '1588872657578-7efd1f1555ed', '1531297484001-80022131f5a1', '1587614382346-4ec70e388b28', '1593305841991-05c297ba4575', '1581044777550-4cfa60707c03'].map(U),
  'cat-mens': ['1521572163474-6864f9cf17ab', '1596755094514-f87e34085b2c', '1583743814966-8936f5b7be1a', '1602810318383-e386cc2a3ccf', '1620799140408-edc6dcb6d633', '1594938298603-c8148c4dae35', '1591047139829-d91aecb6caea', '1489987707025-afc232f7ea0f', '1618354691373-d851c5c3a990', '1529139574466-a303027c1d8b', '1507679799987-c73779587ccf'].map(U),
  'cat-womens': ['1434389677669-e08b4cac3105', '1572804013309-59a88b7e92f1', '1595777457583-95e059d581b8', '1539109136881-3be0616acf4b', '1515886657613-9f3515b0c78f', '1496747611176-843222e1e57c', '1485968579580-b6d095142e6e', '1551028719-00167b16eac5', '1612423284934-2850a4ea6b0f', '1544441893-675973e31985', '1558769132-cb1aea458c5e'].map(U),
};

// Deterministic pseudo-random number so the seed data is identical on every load.
const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const unique = (arr) => [...new Set(arr)];

const stockFor = (key, mode) => {
  if (mode === 'out') return 0;
  const h = hash(key);
  if (mode === 'low') return h % 3 === 0 ? 0 : 1 + (h % 4);
  return h % 11 === 0 ? 0 : 6 + (h % 30);
};

const buildProduct = (n, categoryId, group, d) => {
  const id = `p-${String(n).padStart(3, '0')}`;
  const sizes = d.sizes;
  const variants = [];
  d.colors.forEach((color, ci) => {
    sizes.forEach((size, si) => {
      variants.push({ id: `${id}-v${variants.length + 1}`, sku: `LW-${n}-${ci + 1}${si + 1}`, color, size, stock: stockFor(`${id}${color}${size}`, d.stock) });
    });
  });
  const pool = IMAGE_POOLS[categoryId];
  const images = [0, 1, 2].map((k) => pool[(n * 3 + k * 4 + k) % pool.length]);
  const attributes = { ...d.attrs, color: unique(d.colors), [group === 'clothing' ? 'size' : 'storage']: unique(sizes) };
  return {
    id,
    slug: slugify(`${d.brand} ${d.name}`),
    name: d.name,
    brand: d.brand,
    categoryId,
    group,
    description: d.blurb,
    mrp: d.mrp,
    price: d.price,
    discount: discountPercent(d.mrp, d.price),
    rating: d.rating,
    reviewCount: d.reviews,
    sold: d.sold,
    featured: !!d.featured,
    active: true,
    images,
    variants,
    attributes,
    specifications: d.specs,
    tags: d.tags || [],
    createdAt: daysAgoISO(d.age),
  };
};

const phone = (o) => ({
  sizes: o.storages,
  colors: o.colors,
  attrs: { ram: o.ram, processor: o.processor, battery: o.battery, screenSize: o.screen, os: o.os },
  specs: { 'Display': `${o.screen} ${o.display}`, 'RAM': o.ram, 'Processor': o.processor, 'Rear Camera': o.camera, 'Front Camera': o.selfie, 'Battery': `${o.battery}, ${o.charging}`, 'Operating System': o.os, 'Network': '5G, 4G VoLTE, Wi-Fi 6, Bluetooth 5.3', 'SIM': 'Dual Nano SIM', 'Warranty': '1 year manufacturer warranty' },
  ...o,
});

const laptop = (o) => ({
  sizes: o.ssds,
  attrs: { ram: o.ram, processor: o.processor, graphics: o.graphics, screenSize: o.screen, os: o.os },
  specs: { 'Processor': o.processor, 'RAM': o.ram, 'Graphics': o.graphics, 'Display': `${o.screen} ${o.display}`, 'Operating System': o.os, 'Battery': o.battery, 'Weight': o.weight, 'Ports': o.ports, 'Warranty': '1 year onsite warranty' },
  ...o,
});

const cloth = (o) => ({
  attrs: { gender: o.gender, material: o.material, fit: o.fit },
  specs: { 'Gender': o.gender, 'Fabric': o.material, 'Fit': o.fit, 'Pattern': o.pattern, 'Sleeve': o.sleeve, 'Care': o.care || 'Machine wash cold, do not bleach', 'Country of Origin': 'India' },
  ...o,
});

const MEN = ['S', 'M', 'L', 'XL', 'XXL'];
const WOMEN = ['XS', 'S', 'M', 'L', 'XL'];
const WAIST = ['30', '32', '34', '36'];

const phones = [
  phone({ brand: 'Apple', name: 'iPhone 15', mrp: 79900, price: 71999, ram: '6 GB', storages: ['128 GB', '256 GB', '512 GB'], colors: ['Black', 'Blue', 'Pink'], processor: 'Apple A16 Bionic', battery: '3349 mAh', screen: '6.1 inch', display: 'Super Retina XDR OLED', os: 'iOS 17', camera: '48 MP + 12 MP', selfie: '12 MP', charging: '20W wired, MagSafe', rating: 4.6, reviews: 18420, sold: 9800, age: 40, featured: true, blurb: 'iPhone 15 brings the Dynamic Island, a 48 MP main camera and a durable colour-infused glass back, all powered by the A16 Bionic chip. USB-C finally replaces Lightning.', tags: ['iphone', 'apple', 'smartphone'] }),
  phone({ brand: 'Samsung', name: 'Galaxy S24 Ultra 5G', mrp: 134999, price: 109999, ram: '12 GB', storages: ['256 GB', '512 GB', '1 TB'], colors: ['Titanium Gray', 'Titanium Black', 'Titanium Violet'], processor: 'Snapdragon 8 Gen 3', battery: '5000 mAh', screen: '6.8 inch', display: 'Dynamic AMOLED 2X, 120 Hz', os: 'Android 14', camera: '200 MP + 50 MP + 12 MP + 10 MP', selfie: '12 MP', charging: '45W wired', rating: 4.7, reviews: 9650, sold: 5400, age: 25, featured: true, blurb: 'The Galaxy S24 Ultra pairs a titanium frame with a 200 MP camera system, built-in S Pen and Galaxy AI features for translation, search and photo editing.', tags: ['samsung', 'galaxy', 'flagship'] }),
  phone({ brand: 'OnePlus', name: '12 5G', mrp: 69999, price: 64999, ram: '12 GB', storages: ['256 GB', '512 GB'], colors: ['Silky Black', 'Flowy Emerald'], processor: 'Snapdragon 8 Gen 3', battery: '5400 mAh', screen: '6.82 inch', display: 'LTPO AMOLED, 120 Hz', os: 'Android 14', camera: '50 MP + 48 MP + 64 MP', selfie: '32 MP', charging: '100W SUPERVOOC', rating: 4.5, reviews: 7210, sold: 4100, age: 60, blurb: 'A Hasselblad-tuned triple camera, a 2K ProXDR display and 100W charging that fills the 5400 mAh battery in about 25 minutes.', tags: ['oneplus', 'flagship'] }),
  phone({ brand: 'Redmi', name: 'Note 13 Pro+ 5G', mrp: 33999, price: 29999, ram: '8 GB', storages: ['256 GB', '512 GB'], colors: ['Fusion Black', 'Fusion Purple', 'Arctic White'], processor: 'MediaTek Dimensity 7200 Ultra', battery: '5000 mAh', screen: '6.67 inch', display: 'Curved AMOLED, 120 Hz', os: 'Android 13', camera: '200 MP + 8 MP + 2 MP', selfie: '16 MP', charging: '120W HyperCharge', rating: 4.3, reviews: 22150, sold: 15200, age: 90, blurb: 'A 200 MP OIS camera, curved AMOLED display and IP68 rating make the Note 13 Pro+ the value pick of the mid-range.', tags: ['redmi', 'xiaomi', '5g'] }),
  phone({ brand: 'Realme', name: '12 Pro 5G', mrp: 29999, price: 25999, ram: '8 GB', storages: ['128 GB', '256 GB'], colors: ['Submarine Blue', 'Navigator Beige'], processor: 'Snapdragon 6 Gen 1', battery: '5000 mAh', screen: '6.7 inch', display: 'Curved AMOLED, 120 Hz', os: 'Android 14', camera: '50 MP + 32 MP periscope', selfie: '16 MP', charging: '67W SUPERVOOC', rating: 4.2, reviews: 11300, sold: 8700, age: 75, blurb: 'A luxury watch inspired design with a 32 MP periscope telephoto lens for sharp portraits at this price.', tags: ['realme', '5g'] }),
  phone({ brand: 'Google', name: 'Pixel 8a', mrp: 52999, price: 49999, ram: '8 GB', storages: ['128 GB', '256 GB'], colors: ['Obsidian', 'Bay', 'Porcelain'], processor: 'Google Tensor G3', battery: '4492 mAh', screen: '6.1 inch', display: 'Actua OLED, 120 Hz', os: 'Android 14', camera: '64 MP + 13 MP', selfie: '13 MP', charging: '18W wired, wireless', rating: 4.4, reviews: 3180, sold: 1900, age: 20, stock: 'out', blurb: 'Google AI, seven years of updates and an excellent camera in a compact body. Currently sold out.', tags: ['pixel', 'google'] }),
  phone({ brand: 'Vivo', name: 'V30 Pro 5G', mrp: 49999, price: 41999, ram: '12 GB', storages: ['256 GB', '512 GB'], colors: ['Andaman Blue', 'Classic Black'], processor: 'MediaTek Dimensity 8200', battery: '5000 mAh', screen: '6.78 inch', display: 'AMOLED, 120 Hz', os: 'Android 14', camera: '50 MP + 50 MP + 50 MP', selfie: '50 MP', charging: '80W FlashCharge', rating: 4.3, reviews: 5400, sold: 3300, age: 50, blurb: 'ZEISS-tuned portrait cameras front and back, with an Aura Light studio-style flash.', tags: ['vivo', 'camera phone'] }),
  phone({ brand: 'Motorola', name: 'Edge 50 Fusion', mrp: 24999, price: 21999, ram: '8 GB', storages: ['128 GB', '256 GB'], colors: ['Forest Blue', 'Marshmallow Blue', 'Hot Pink'], processor: 'Snapdragon 7s Gen 2', battery: '5000 mAh', screen: '6.7 inch', display: 'pOLED, 144 Hz', os: 'Android 14', camera: '50 MP + 13 MP', selfie: '32 MP', charging: '68W TurboPower', rating: 4.2, reviews: 6900, sold: 5200, age: 35, stock: 'low', blurb: 'Vegan leather back, near-stock Android and a bright 144 Hz pOLED display at an approachable price.', tags: ['motorola', 'moto'] }),
  phone({ brand: 'iQOO', name: 'Neo 9 Pro', mrp: 40999, price: 35999, ram: '8 GB', storages: ['128 GB', '256 GB'], colors: ['Fiery Red', 'Conqueror Black'], processor: 'Snapdragon 8 Gen 2', battery: '5160 mAh', screen: '6.78 inch', display: 'AMOLED, 144 Hz', os: 'Android 14', camera: '50 MP + 8 MP', selfie: '16 MP', charging: '120W FlashCharge', rating: 4.4, reviews: 4800, sold: 3900, age: 55, blurb: 'A gaming-first phone with a dedicated Q1 chip, 144 Hz display and flagship Snapdragon 8 Gen 2 performance.', tags: ['iqoo', 'gaming'] }),
  phone({ brand: 'Nothing', name: 'Phone (2a)', mrp: 25999, price: 23999, ram: '8 GB', storages: ['128 GB', '256 GB'], colors: ['White', 'Black'], processor: 'MediaTek Dimensity 7200 Pro', battery: '5000 mAh', screen: '6.7 inch', display: 'Flexible AMOLED, 120 Hz', os: 'Android 14', camera: '50 MP + 50 MP', selfie: '32 MP', charging: '45W wired', rating: 4.3, reviews: 8200, sold: 6100, age: 30, featured: true, blurb: 'A transparent design with the signature Glyph Interface and a clean, fast Nothing OS.', tags: ['nothing', 'glyph'] }),
  phone({ brand: 'Samsung', name: 'Galaxy M35 5G', mrp: 24999, price: 17999, ram: '6 GB', storages: ['128 GB', '256 GB'], colors: ['Moonlight Blue', 'Daybreak Blue', 'Thunder Grey'], processor: 'Exynos 1380', battery: '6000 mAh', screen: '6.6 inch', display: 'Super AMOLED, 120 Hz', os: 'Android 14', camera: '50 MP + 8 MP + 2 MP', selfie: '13 MP', charging: '25W wired', rating: 4.1, reviews: 14100, sold: 12800, age: 15, blurb: 'A huge 6000 mAh battery, Super AMOLED display and four generations of OS updates.', tags: ['samsung', 'galaxy m', 'battery'] }),
  phone({ brand: 'Poco', name: 'X6 Pro 5G', mrp: 31999, price: 24999, ram: '8 GB', storages: ['256 GB', '512 GB'], colors: ['Racing Grey', 'Spectre Black', 'Yellow'], processor: 'MediaTek Dimensity 8300 Ultra', battery: '5000 mAh', screen: '6.67 inch', display: 'AMOLED, 120 Hz', os: 'Android 14', camera: '64 MP + 8 MP + 2 MP', selfie: '16 MP', charging: '67W turbo charging', rating: 4.4, reviews: 19600, sold: 14300, age: 70, blurb: 'Flagship-class Dimensity 8300 Ultra performance with a 1.5K AMOLED display.', tags: ['poco', 'performance'] }),
];

const laptops = [
  laptop({ brand: 'Apple', name: 'MacBook Air 13 inch M2', mrp: 114900, price: 94990, ram: '8 GB', ssds: ['256 GB', '512 GB'], colors: ['Midnight', 'Starlight', 'Space Grey'], processor: 'Apple M2 (8-core)', graphics: 'Integrated 8-core GPU', screen: '13.6 inch', display: 'Liquid Retina', os: 'macOS', battery: 'Up to 18 hours', weight: '1.24 kg', ports: '2x Thunderbolt, MagSafe 3, 3.5 mm jack', rating: 4.7, reviews: 6240, sold: 3200, age: 80, featured: true, blurb: 'Fanless, wafer-thin and fast. The M2 MacBook Air handles everyday work and creative projects with all-day battery life.', tags: ['macbook', 'apple', 'ultrabook'] }),
  laptop({ brand: 'HP', name: 'Pavilion 15 (13th Gen Core i5)', mrp: 79999, price: 62990, ram: '16 GB', ssds: ['512 GB', '1 TB'], colors: ['Natural Silver', 'Warm Gold'], processor: 'Intel Core i5-1335U', graphics: 'Intel Iris Xe', screen: '15.6 inch', display: 'FHD IPS anti-glare', os: 'Windows 11', battery: 'Up to 9 hours', weight: '1.75 kg', ports: 'USB-C, 2x USB-A, HDMI 1.4, SD card', rating: 4.3, reviews: 4380, sold: 3600, age: 100, blurb: 'A balanced everyday laptop with a thin-bezel FHD display, fast 13th Gen Intel processor and 16 GB RAM.', tags: ['hp', 'pavilion', 'student'] }),
  laptop({ brand: 'Dell', name: 'Inspiron 15 3520', mrp: 54990, price: 38990, ram: '8 GB', ssds: ['512 GB'], colors: ['Carbon Black', 'Platinum Silver'], processor: 'Intel Core i3-1215U', graphics: 'Intel UHD', screen: '15.6 inch', display: 'FHD 120 Hz WVA', os: 'Windows 11', battery: 'Up to 8 hours', weight: '1.65 kg', ports: 'USB-C, 2x USB-A, HDMI 1.4, SD card', rating: 4.0, reviews: 9100, sold: 7400, age: 120, blurb: 'A dependable budget laptop with a smooth 120 Hz screen for studies and light office work.', tags: ['dell', 'inspiron', 'budget'] }),
  laptop({ brand: 'Lenovo', name: 'IdeaPad Slim 5 (Ryzen 7)', mrp: 89990, price: 64990, ram: '16 GB', ssds: ['512 GB', '1 TB'], colors: ['Cloud Grey', 'Abyss Blue'], processor: 'AMD Ryzen 7 7730U', graphics: 'AMD Radeon Graphics', screen: '14 inch', display: 'WUXGA OLED', os: 'Windows 11', battery: 'Up to 12 hours', weight: '1.46 kg', ports: '2x USB-C, 2x USB-A, HDMI 1.4, SD card', rating: 4.4, reviews: 2730, sold: 2100, age: 45, featured: true, blurb: 'A slim aluminium body with a vivid OLED display and an eight-core Ryzen 7 that stays quiet under load.', tags: ['lenovo', 'ideapad', 'oled'] }),
  laptop({ brand: 'ASUS', name: 'TUF Gaming F15 (RTX 3050)', mrp: 99990, price: 68990, ram: '16 GB', ssds: ['512 GB', '1 TB'], colors: ['Graphite Black', 'Mecha Gray'], processor: 'Intel Core i5-12500H', graphics: 'NVIDIA GeForce RTX 3050 (4 GB)', screen: '15.6 inch', display: 'FHD 144 Hz', os: 'Windows 11', battery: 'Up to 7 hours', weight: '2.2 kg', ports: 'USB-C, 3x USB-A, HDMI 2.0, RJ45', rating: 4.4, reviews: 8450, sold: 6200, age: 150, blurb: 'Military-grade durability with a 144 Hz display and RTX graphics for competitive gaming on a budget.', tags: ['asus', 'tuf', 'gaming'] }),
  laptop({ brand: 'Acer', name: 'Nitro V (RTX 4050)', mrp: 94999, price: 74990, ram: '16 GB', ssds: ['512 GB', '1 TB'], colors: ['Obsidian Black'], processor: 'Intel Core i5-13420H', graphics: 'NVIDIA GeForce RTX 4050 (6 GB)', screen: '15.6 inch', display: 'FHD 144 Hz IPS', os: 'Windows 11', battery: 'Up to 6 hours', weight: '2.1 kg', ports: 'USB-C, 3x USB-A, HDMI 2.1, RJ45', rating: 4.3, reviews: 3120, sold: 2800, age: 30, blurb: 'Ada Lovelace graphics, DLSS 3 and a vapour-cooled chassis keep frame rates high in the latest games.', tags: ['acer', 'nitro', 'gaming'] }),
  laptop({ brand: 'MSI', name: 'Thin GF63 12UC', mrp: 94990, price: 69990, ram: '16 GB', ssds: ['512 GB'], colors: ['Black'], processor: 'Intel Core i7-12650H', graphics: 'NVIDIA GeForce RTX 3050 (4 GB)', screen: '15.6 inch', display: 'FHD 144 Hz', os: 'Windows 11', battery: 'Up to 6 hours', weight: '1.86 kg', ports: 'USB-C, 3x USB-A, HDMI, RJ45', stock: 'low', rating: 4.2, reviews: 2010, sold: 1500, age: 200, blurb: 'One of the lighter gaming laptops, with a Core i7 H-series chip and dual-fan cooling.', tags: ['msi', 'gaming'] }),
  laptop({ brand: 'HP', name: 'Victus 16 (Ryzen 7, RTX 4060)', mrp: 119999, price: 96990, ram: '16 GB', ssds: ['1 TB'], colors: ['Mica Silver', 'Performance Blue'], processor: 'AMD Ryzen 7 7840HS', graphics: 'NVIDIA GeForce RTX 4060 (8 GB)', screen: '16.1 inch', display: 'FHD 144 Hz IPS', os: 'Windows 11', battery: 'Up to 8 hours', weight: '2.3 kg', ports: 'USB-C, 3x USB-A, HDMI 2.1, RJ45', rating: 4.5, reviews: 1640, sold: 980, age: 22, blurb: 'A large 16.1 inch display and Ryzen 7 8-core processor for serious gaming and content creation.', tags: ['hp', 'victus', 'gaming'] }),
  laptop({ brand: 'ASUS', name: 'Vivobook 14 (Ryzen 5)', mrp: 54990, price: 36990, ram: '8 GB', ssds: ['512 GB'], colors: ['Quiet Blue', 'Cool Silver'], processor: 'AMD Ryzen 5 7520U', graphics: 'AMD Radeon Graphics', screen: '14 inch', display: 'FHD IPS', os: 'Windows 11', battery: 'Up to 10 hours', weight: '1.4 kg', ports: 'USB-C, 2x USB-A, HDMI 1.4', rating: 4.1, reviews: 5200, sold: 4900, age: 110, blurb: 'A light 14 inch laptop with a fingerprint reader and a long-lasting battery for students.', tags: ['asus', 'vivobook', 'student'] }),
  laptop({ brand: 'Apple', name: 'MacBook Pro 14 inch M3 Pro', mrp: 199900, price: 184990, ram: '18 GB', ssds: ['512 GB', '1 TB'], colors: ['Space Black', 'Silver'], processor: 'Apple M3 Pro (11-core)', graphics: 'Integrated 14-core GPU', screen: '14.2 inch', display: 'Liquid Retina XDR, 120 Hz', os: 'macOS', battery: 'Up to 18 hours', weight: '1.61 kg', ports: '3x Thunderbolt 4, HDMI, SDXC, MagSafe 3', rating: 4.8, reviews: 1890, sold: 760, age: 18, featured: true, blurb: 'Pro performance with an XDR display, studio-quality speakers and a battery that lasts a full work day away from the desk.', tags: ['macbook pro', 'apple', 'creator'] }),
];

const mens = [
  cloth({ brand: 'Allen Solly', name: 'Men Regular Fit Cotton Formal Shirt', mrp: 1899, price: 999, gender: 'Men', material: 'Cotton', fit: 'Regular Fit', pattern: 'Solid', sleeve: 'Full sleeve', sizes: MEN, colors: ['White', 'Sky Blue', 'Navy'], rating: 4.2, reviews: 5400, sold: 8200, age: 60, blurb: 'A crisp, breathable cotton shirt with a spread collar. Pairs with trousers for office days or rolled sleeves for the weekend.', tags: ['shirt', 'formal'] }),
  cloth({ brand: "Levi's", name: '511 Slim Fit Stretch Jeans', mrp: 3999, price: 2399, gender: 'Men', material: 'Denim', fit: 'Slim Fit', pattern: 'Solid', sleeve: 'NA', sizes: WAIST, colors: ['Indigo', 'Black', 'Grey'], rating: 4.4, reviews: 12800, sold: 11000, age: 120, featured: true, blurb: 'The classic 511 cut sits slim from hip to ankle. Stretch denim moves with you through the day.', tags: ['jeans', 'denim'] }),
  cloth({ brand: 'U.S. Polo Assn.', name: 'Men Pique Polo T-Shirt', mrp: 1799, price: 899, gender: 'Men', material: 'Cotton', fit: 'Regular Fit', pattern: 'Solid', sleeve: 'Short sleeve', sizes: MEN, colors: ['Red', 'Navy', 'White', 'Olive'], rating: 4.3, reviews: 9700, sold: 13500, age: 30, blurb: 'Soft pique cotton polo with embroidered logo and ribbed collar.', tags: ['polo', 't-shirt'] }),
  cloth({ brand: 'Raymond', name: 'Men Wool Blend Slim Fit Blazer', mrp: 8999, price: 5399, gender: 'Men', material: 'Wool', fit: 'Slim Fit', pattern: 'Textured', sleeve: 'Full sleeve', care: 'Dry clean only', sizes: ['38', '40', '42', '44'], colors: ['Charcoal', 'Navy'], rating: 4.5, reviews: 1320, sold: 940, age: 45, featured: true, blurb: 'A tailored wool-blend blazer with a notch lapel and two-button front. Built for weddings and boardrooms.', tags: ['blazer', 'formal'] }),
  cloth({ brand: 'Peter England', name: 'Men Linen Blend Casual Shirt', mrp: 1999, price: 1199, gender: 'Men', material: 'Linen', fit: 'Regular Fit', pattern: 'Solid', sleeve: 'Full sleeve', sizes: MEN, colors: ['Beige', 'Mint', 'White'], rating: 4.1, reviews: 2100, sold: 3100, age: 20, blurb: 'Lightweight linen blend for summer. Breathes well and gets softer with every wash.', tags: ['linen', 'shirt', 'summer'] }),
  cloth({ brand: 'Roadster', name: 'Men Fleece Hooded Sweatshirt', mrp: 2299, price: 1149, gender: 'Men', material: 'Polyester', fit: 'Relaxed Fit', pattern: 'Solid', sleeve: 'Full sleeve', sizes: MEN, colors: ['Black', 'Maroon', 'Grey'], stock: 'low', rating: 4.0, reviews: 7600, sold: 9800, age: 85, blurb: 'A warm fleece hoodie with a kangaroo pocket and drawstring hood.', tags: ['hoodie', 'winter'] }),
  cloth({ brand: 'HRX', name: 'Men Rapid-Dry Track Pants', mrp: 1599, price: 719, gender: 'Men', material: 'Polyester', fit: 'Regular Fit', pattern: 'Solid', sleeve: 'NA', sizes: MEN, colors: ['Black', 'Navy', 'Charcoal'], rating: 4.2, reviews: 6200, sold: 10400, age: 25, blurb: 'Moisture-wicking track pants with zip pockets for gym sessions and runs.', tags: ['track pants', 'sports'] }),
  cloth({ brand: 'Wrangler', name: 'Men Denim Trucker Jacket', mrp: 4499, price: 2699, gender: 'Men', material: 'Denim', fit: 'Regular Fit', pattern: 'Washed', sleeve: 'Full sleeve', sizes: MEN, colors: ['Light Blue', 'Indigo'], rating: 4.3, reviews: 1980, sold: 1700, age: 55, blurb: 'A rugged trucker jacket with button front and chest flap pockets.', tags: ['jacket', 'denim'] }),
  cloth({ brand: 'Jack & Jones', name: 'Men Merino Wool Crew Neck Sweater', mrp: 3999, price: 2199, gender: 'Men', material: 'Wool', fit: 'Slim Fit', pattern: 'Knitted', sleeve: 'Full sleeve', care: 'Hand wash cold', sizes: MEN, colors: ['Grey', 'Navy', 'Wine'], rating: 4.4, reviews: 1450, sold: 2200, age: 70, blurb: 'Fine-gauge merino wool that keeps you warm without bulk.', tags: ['sweater', 'winter'] }),
  cloth({ brand: 'Puma', name: 'Men Dry Cell Round Neck T-Shirt', mrp: 1499, price: 749, gender: 'Men', material: 'Polyester', fit: 'Regular Fit', pattern: 'Printed', sleeve: 'Short sleeve', sizes: MEN, colors: ['Black', 'Red', 'Blue'], stock: 'out', rating: 4.1, reviews: 4300, sold: 6900, age: 95, blurb: 'Moisture-wicking dryCELL fabric with a Puma cat logo. Currently sold out.', tags: ['t-shirt', 'sports'] }),
  cloth({ brand: 'Van Heusen', name: 'Men Silk Blend Slim Fit Waistcoat', mrp: 3499, price: 1999, gender: 'Men', material: 'Silk', fit: 'Slim Fit', pattern: 'Jacquard', sleeve: 'Sleeveless', care: 'Dry clean only', sizes: ['38', '40', '42', '44'], colors: ['Maroon', 'Navy', 'Gold'], rating: 4.2, reviews: 640, sold: 580, age: 12, blurb: 'A festive silk-blend waistcoat with jacquard weave. Layer it over a kurta or shirt.', tags: ['waistcoat', 'festive'] }),
];

const womens = [
  cloth({ brand: 'Biba', name: 'Women Cotton Straight Kurta with Palazzo', mrp: 3299, price: 1649, gender: 'Women', material: 'Cotton', fit: 'Straight Fit', pattern: 'Printed', sleeve: 'Three-quarter sleeve', sizes: WOMEN, colors: ['Teal', 'Mustard', 'Maroon'], rating: 4.3, reviews: 6800, sold: 9100, age: 35, featured: true, blurb: 'A block-printed cotton kurta set with matching palazzo. Soft against the skin and easy to style.', tags: ['kurta', 'ethnic'] }),
  cloth({ brand: 'W', name: 'Women Printed A-Line Kurti', mrp: 2199, price: 1099, gender: 'Women', material: 'Cotton', fit: 'Regular Fit', pattern: 'Floral print', sleeve: 'Short sleeve', sizes: WOMEN, colors: ['Pink', 'Blue', 'Green'], rating: 4.1, reviews: 8400, sold: 12100, age: 15, blurb: 'A flared A-line kurti with a floral print. Great for work with leggings or casual outings with jeans.', tags: ['kurti', 'ethnic'] }),
  cloth({ brand: 'Kanchipuram Weaves', name: 'Women Pure Silk Zari Saree', mrp: 9999, price: 6499, gender: 'Women', material: 'Silk', fit: 'Regular Fit', pattern: 'Woven zari', sleeve: 'NA', care: 'Dry clean only', sizes: ['Free Size'], colors: ['Maroon', 'Emerald', 'Gold'], rating: 4.6, reviews: 890, sold: 620, age: 50, featured: true, blurb: 'A traditional silk saree with rich zari border and a contrast blouse piece.', tags: ['saree', 'wedding', 'festive'] }),
  cloth({ brand: 'Vero Moda', name: 'Women Denim Jacket', mrp: 3299, price: 1979, gender: 'Women', material: 'Denim', fit: 'Regular Fit', pattern: 'Washed', sleeve: 'Full sleeve', sizes: WOMEN, colors: ['Light Blue', 'Black'], rating: 4.2, reviews: 2300, sold: 3400, age: 65, blurb: 'A cropped denim jacket that layers over dresses and tees alike.', tags: ['jacket', 'denim'] }),
  cloth({ brand: "Levi's", name: 'Women High-Rise Skinny Jeans', mrp: 3999, price: 2599, gender: 'Women', material: 'Denim', fit: 'Skinny Fit', pattern: 'Solid', sleeve: 'NA', sizes: ['26', '28', '30', '32', '34'], colors: ['Indigo', 'Black'], rating: 4.4, reviews: 7100, sold: 6300, age: 100, blurb: 'High-rise skinny jeans with stretch for all-day comfort and a clean ankle length.', tags: ['jeans', 'denim'] }),
  cloth({ brand: 'AND', name: 'Women Linen Blend Midi Dress', mrp: 3999, price: 2399, gender: 'Women', material: 'Linen', fit: 'Relaxed Fit', pattern: 'Solid', sleeve: 'Sleeveless', sizes: WOMEN, colors: ['Beige', 'Sage', 'White'], rating: 4.3, reviews: 1100, sold: 1800, age: 10, blurb: 'An easy linen blend midi dress with a tie waist and side pockets.', tags: ['dress', 'summer'] }),
  cloth({ brand: 'Libas', name: 'Women Georgette Anarkali Gown', mrp: 4999, price: 2299, gender: 'Women', material: 'Polyester', fit: 'Regular Fit', pattern: 'Embroidered', sleeve: 'Three-quarter sleeve', sizes: WOMEN, colors: ['Wine', 'Navy', 'Peach'], rating: 4.2, reviews: 3300, sold: 4200, age: 28, blurb: 'A flowing georgette anarkali with embroidered yoke for festive evenings.', tags: ['anarkali', 'festive'] }),
  cloth({ brand: 'Aurelia', name: 'Women Solid Cotton Palazzo Pants', mrp: 1299, price: 649, gender: 'Women', material: 'Cotton', fit: 'Relaxed Fit', pattern: 'Solid', sleeve: 'NA', sizes: WOMEN, colors: ['Black', 'White', 'Mustard', 'Navy'], stock: 'low', rating: 4.0, reviews: 5600, sold: 8800, age: 90, blurb: 'Wide-leg cotton palazzo with an elasticated waist for a comfortable day-long fit.', tags: ['palazzo', 'ethnic'] }),
  cloth({ brand: 'Global Desi', name: 'Women Wool Blend Cardigan', mrp: 3499, price: 1749, gender: 'Women', material: 'Wool', fit: 'Relaxed Fit', pattern: 'Knitted', sleeve: 'Full sleeve', care: 'Hand wash cold', sizes: WOMEN, colors: ['Grey', 'Cream', 'Rose'], rating: 4.1, reviews: 960, sold: 1300, age: 75, blurb: 'A soft, open-front knit cardigan for cooler evenings.', tags: ['cardigan', 'winter'] }),
  cloth({ brand: 'Mast & Harbour', name: 'Women Satin Silk Blend Top', mrp: 1999, price: 899, gender: 'Women', material: 'Silk', fit: 'Regular Fit', pattern: 'Solid', sleeve: 'Puff sleeve', sizes: WOMEN, colors: ['Ivory', 'Wine', 'Teal'], rating: 4.0, reviews: 1500, sold: 2700, age: 8, blurb: 'A satin-finish top with puff sleeves that moves from the office to dinner.', tags: ['top', 'party'] }),
  cloth({ brand: 'Zivame', name: 'Women Polyester Active Leggings', mrp: 1199, price: 599, gender: 'Women', material: 'Polyester', fit: 'Skinny Fit', pattern: 'Solid', sleeve: 'NA', sizes: WOMEN, colors: ['Black', 'Charcoal', 'Navy'], stock: 'out', rating: 4.3, reviews: 3900, sold: 7300, age: 40, blurb: 'High-stretch, sweat-wicking leggings for yoga and training. Currently sold out.', tags: ['leggings', 'sports'] }),
];

let counter = 0;
const build = (list, categoryId, group) => list.map((d) => buildProduct(++counter, categoryId, group, d));

export const productsSeed = [
  ...build(phones, 'cat-mobiles', 'mobile'),
  ...build(laptops, 'cat-laptops', 'laptop'),
  ...build(mens, 'cat-mens', 'clothing'),
  ...build(womens, 'cat-womens', 'clothing'),
];
