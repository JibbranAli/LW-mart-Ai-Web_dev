import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
let page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`PAGEERROR ${page.url()} ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) problems.push(`CONSOLE ${page.url()} ${m.text()}`); });
let fails = 0;
const check = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) fails++; };
let go = async (p) => { await page.goto(BASE + p, { waitUntil: 'networkidle' }); await page.waitForTimeout(600); };
let text = () => page.locator('body').innerText();
const step = async (name, fn) => { try { await fn(); } catch (e) { fails++; console.log(`FAIL  ${name}: ${e.message.split('\n')[0]}`); } };

// ---------- CUSTOMER ----------
await step('search suggestions', async () => {
  await go('/');
  await page.getByLabel('Search products').fill('iphone');
  await page.waitForTimeout(700);
  check('suggestions show iPhone', (await page.locator('[role=listbox]').innerText()).includes('iPhone 15'));
  await page.getByLabel('Search products').press('Enter');
  await page.waitForURL(/\/search\?q=iphone/);
  await page.waitForTimeout(800);
  check('search results page', (await text()).includes('Results for "iphone"'));
});

await step('listing filters/sort', async () => {
  await go('/category/mobile-phones');
  check('12 phones', (await text()).includes('12 products found'));
  await page.getByRole('button', { name: /^RAM/ }).click();
  await page.getByLabel(/^12 GB/).click();
  await page.waitForTimeout(800);
  check('RAM 12GB filter narrows list', /[1-9] products found/.test(await text()) && !(await text()).includes('12 products found'));
  check('active chip shown', (await text()).includes('RAM: 12 GB'));
  await page.getByLabel(/^OnePlus/).click();
  await page.waitForTimeout(800);
  check('combined filter -> 1 product', (await text()).includes('1 product found'));
  await page.getByLabel('Remove filter OnePlus').or(page.getByLabel('Remove filter OnePlus')).click();
  await page.waitForTimeout(700);
  check('removing one chip keeps the other', (await text()).includes('RAM: 12 GB'));
  await page.getByRole('button', { name: 'Clear all' }).last().click();
  await page.waitForTimeout(800);
  check('clear all restores 12', (await text()).includes('12 products found'));
  await page.getByLabel('Sort products').selectOption('price-asc');
  await page.waitForTimeout(800);
  const prices = (await page.locator('article h3 + div, article .text-lg.font-bold').allInnerTexts()).map((t) => Number(t.replace(/[^\d]/g, ''))).filter(Boolean);
  check('sorted price asc', prices.length > 3 && prices.every((p, i) => i === 0 || p >= prices[i - 1]));
  await page.getByLabel('Search within products').fill('xyzzy');
  await page.waitForTimeout(1200);
  check('empty state', (await text()).includes('No products match'));
  await go('/products');
  await page.getByRole('button', { name: 'Next page' }).click();
  await page.waitForTimeout(800);
  check('pagination page 2', page.url().includes('page=2'));
});

await step('mobile filter drawer', async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const p = await m.newPage();
  await p.goto(BASE + '/category/laptops', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Filters' }).click();
  check('drawer opens', await p.getByRole('dialog', { name: 'Filters' }).isVisible());
  await m.close();
});

await step('out-of-stock product', async () => {
  await go('/product/google-pixel-8a');
  check('add to cart disabled', await page.getByRole('button', { name: 'Add to Cart' }).isDisabled());
  check('buy now disabled', await page.getByRole('button', { name: 'Buy Now' }).isDisabled());
});

await step('add to cart + wishlist', async () => {
  await go('/product/apple-iphone-15');
  await page.getByRole('button', { name: 'Add to Wishlist', exact: true }).click();
  await page.getByLabel('Increase quantity').click();
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await page.waitForTimeout(700);
  check('cart badge = 2', (await page.getByLabel(/^Cart, 2 items/).count()) === 1);
  check('wishlist badge = 1', (await page.getByLabel(/^Wishlist, 1 items/).count()) === 1);
  await go('/cart');
  check('cart shows item', (await text()).includes('iPhone 15'));
  check('free delivery', (await text()).includes('FREE'));
  const inc = page.getByLabel('Increase quantity').first();
  for (let i = 0; i < 12 && !(await inc.isDisabled()); i++) await inc.click();
  const qty = Number(await page.locator('li span[aria-live=polite]').first().innerText());
  check(`quantity capped (qty=${qty}, <=10)`, qty <= 10 && qty >= 2);
  await page.reload({ waitUntil: 'networkidle' });
  check('cart persisted after reload', (await text()).includes('iPhone 15'));
  while ((await page.locator('li span[aria-live=polite]').first().innerText()) !== '1') { await page.getByLabel('Decrease quantity').first().click(); await page.waitForTimeout(150); }
});

await step('checkout needs login then places order', async () => {
  await page.getByRole('button', { name: /Proceed to checkout/ }).click();
  await page.waitForURL(/\/login\?redirect/);
  await page.getByRole('button', { name: 'Sign in' }).click();
  check('validation errors', (await text()).includes('Email is required'));
  await page.getByLabel('Email').fill('demo@lwmart.in');
  await page.locator('#login-password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(900);
  check('wrong password error', (await text()).includes('Incorrect email or password'));
  await page.locator('#login-password').fill('Demo@123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/checkout/);
  await page.getByRole('button', { name: 'Continue to shipping' }).click();
  await page.waitForTimeout(300);
  check('step 2 shows saved address', (await text()).includes('Sea Breeze'));
  await page.getByRole('button', { name: 'Review order' }).click();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  check('COD offered', (await text()).includes('Cash on Delivery'));
  await page.getByRole('button', { name: /Place order/ }).click();
  await page.waitForURL(/\/order-success\/LW\d+/, { timeout: 8000 });
  const id = await page.getByTestId('order-id').innerText();
  check(`order confirmation ${id}`, /^LW\d+$/.test(id));
  await go('/account/orders');
  check('order in history', (await text()).includes(id));
  await page.getByRole('link', { name: /View details/ }).first().click();
  await page.waitForTimeout(700);
  check('tracking visible', (await text()).includes('Order tracking') && (await text()).includes('Pending'));
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('button', { name: 'Yes, cancel order' }).click();
  await page.waitForTimeout(900);
  check('order cancelled', (await text()).includes('This order was cancelled'));
});

await step('addresses + profile + logout', async () => {
  await go('/account/addresses');
  await page.getByRole('button', { name: /Add address/ }).click();
  await page.getByRole('button', { name: 'Save address' }).click();
  check('address validation', (await text()).includes('Enter your house number'));
  await page.getByLabel(/^House no/).fill('12 Park Street');
  await page.getByLabel(/^City/).fill('Pune');
  await page.getByLabel(/^State/).selectOption('Maharashtra');
  await page.getByLabel(/^PIN code/).fill('411001');
  await page.getByRole('button', { name: 'Save address' }).click();
  await page.waitForTimeout(800);
  check('address saved', (await text()).includes('12 Park Street'));
  await go('/account');
  check('profile page', (await text()).includes('Personal information'));
  await page.getByLabel('Account', { exact: false }).first().click().catch(() => {});
  await go('/account/settings');
  await page.getByRole('button', { name: /Logout/ }).first().click();
  await page.waitForTimeout(600);
  await go('/account');
  check('logout protects /account', page.url().includes('/login'));
});

await step('register + forgot password', async () => {
  await go('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  check('register validation', (await text()).includes('Enter your full name'));
  await page.getByLabel('Full name').fill('Test User');
  await page.getByLabel('Email').fill(`test${Date.now()}@example.com`);
  await page.getByLabel('Mobile number').fill('9812345678');
  await page.getByLabel('Password', { exact: true }).fill('Passw0rdX');
  await page.getByLabel('Confirm password').fill('Passw0rdX');
  await page.getByLabel(/I agree/).click();
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(/\/account/);
  await page.waitForTimeout(1200);
  check('registered and signed in', (await text()).includes('Hello, Test'));
  await page.getByRole('button', { name: /Logout/ }).first().click();
  await page.waitForTimeout(800);
  await go('/forgot-password');
  await page.getByLabel('Email').fill('demo@lwmart.in');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await page.waitForTimeout(900);
  check('reset link sent', (await text()).includes('Check your email'));
  await go('/login');
  await page.getByRole('button', { name: /Continue with Google/ }).click();
  await page.waitForURL(/\/account/, { timeout: 5000 });
  await page.waitForTimeout(800);
  check('google (mock) login', true);
});

await step('buy now', async () => {
  await go('/product/samsung-galaxy-m35-5g');
  await page.getByRole('button', { name: 'Buy Now' }).click();
  await page.waitForURL(/\/checkout/);
  await page.waitForTimeout(1000);
  check('buy now reaches checkout', (await text()).includes('Customer information'));
});

// ---------- ADMIN ----------
const admin = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const ap = await admin.newPage();
ap.on('pageerror', (e) => problems.push(`ADMIN PAGEERROR ${ap.url()} ${e.message}`));
ap.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) problems.push(`ADMIN CONSOLE ${ap.url()} ${m.text()}`); });
const ago = async (p) => { await ap.goto(BASE + p, { waitUntil: 'networkidle' }); await ap.waitForTimeout(700); };
const atext = () => ap.locator('body').innerText();
page = ap; go = ago; text = atext;

await step('admin login + dashboard', async () => {
  await ago('/admin/products');
  check('guard redirects to admin login', ap.url().includes('/admin/login'));
  await ap.getByLabel('Admin email').fill('demo@lwmart.in');
  await ap.getByLabel('Password').fill('Demo@123');
  await ap.getByRole('button', { name: 'Sign in' }).click();
  await ap.waitForTimeout(900);
  check('customer rejected from admin', (await atext()).includes('does not have admin access'));
  await ap.getByLabel('Admin email').fill('admin@lwmart.in');
  await ap.getByLabel('Password').fill('Admin@123');
  await ap.getByRole('button', { name: 'Sign in' }).click();
  await ap.waitForURL(/\/admin\/products/);
  await ago('/admin');
  const t = await atext();
  for (const l of ['Total products', 'Active products', 'Registered customers', 'Active customers', 'Total orders', 'Pending orders', 'Delivered orders', 'Out-of-stock products', 'Total order revenue']) check(`stat: ${l}`, t.includes(l));
});

let newId = '';
await step('admin create product', async () => {
  await ago('/admin/products/new');
  await ap.getByRole('button', { name: 'Create product' }).click();
  check('form validation', (await atext()).includes('Enter the product name'));
  await ap.getByLabel(/^Product name/).fill('Test Cotton Kurta QA');
  await ap.getByLabel(/^Brand/).fill('QA Brand');
  await ap.getByLabel(/^Category/).selectOption({ label: 'Clothing' });
  await ap.getByLabel(/^Subcategory/).selectOption({ label: "Women's Clothing" });
  await ap.getByLabel(/^Description/).fill('A test product created by the automated QA journey.');
  await ap.getByLabel(/^Original price/).fill('2000');
  await ap.getByLabel(/^Selling price/).fill('1500');
  await ap.getByLabel('Variant 1 colour').fill('Red');
  await ap.getByLabel('Variant 1 Size').fill('M');
  await ap.getByLabel('Variant 1 stock').fill('3');
  await ap.getByLabel('Image URL').fill('https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400');
  await ap.getByRole('button', { name: 'Add URL' }).click();
  // real file upload with preview
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await ap.getByLabel('Upload product images').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await ap.waitForTimeout(800);
  check('2 image previews', (await ap.getByAltText(/Product image \d/).count()) === 2);
  await ap.getByRole('button', { name: 'Create product' }).click();
  await ap.waitForURL(/\/admin\/products$/);
  await ap.getByLabel('Search by name, brand or slug').fill('Test Cotton Kurta QA');
  await ap.waitForTimeout(900);
  check('product listed in admin', (await atext()).includes('Test Cotton Kurta QA'));
  await go('/product/test-cotton-kurta-qa');
  check('product live on storefront', (await text()).includes('Test Cotton Kurta QA') && (await text()).includes('Only 3 left'));
});

await step('admin edit + deactivate + delete', async () => {
  await ago('/admin/products');
  await ap.getByLabel('Search by name, brand or slug').fill('QA Brand');
  await ap.waitForTimeout(900);
  await ap.getByLabel(/^Edit Test Cotton/).click();
  await ap.waitForTimeout(800);
  await ap.getByLabel(/^Selling price/).fill('1400');
  await ap.getByRole('button', { name: 'Save changes' }).click();
  await ap.waitForURL(/\/admin\/products$/);
  await go('/product/test-cotton-kurta-qa');
  check('edit reflected (price 1,400)', (await text()).includes('1,400'));
  await ago('/admin/products');
  await ap.getByLabel('Search by name, brand or slug').fill('QA Brand');
  await ap.waitForTimeout(900);
  await ap.getByLabel(/^Deactivate Test Cotton/).click();
  await ap.waitForTimeout(700);
  await go('/product/test-cotton-kurta-qa');
  // inactive product detail page still loads by direct URL but cannot be purchased
  check('inactive product not purchasable', await page.getByRole('button', { name: 'Add to Cart' }).isDisabled());
  await go('/search?q=QA Brand');
  check('inactive hidden from search', (await text()).includes('0 products found'));
  await ago('/admin/products');
  await ap.getByLabel('Search by name, brand or slug').fill('QA Brand');
  await ap.waitForTimeout(900);
  await ap.getByLabel(/^Delete Test Cotton/).click();
  await ap.getByRole('button', { name: 'Remove product' }).click();
  await ap.waitForTimeout(800);
  check('product deleted', !(await atext()).includes('Test Cotton Kurta QA') || (await atext()).includes('No products found'));
});

await step('admin inventory', async () => {
  await ago('/admin/inventory');
  check('low stock banner', (await atext()).includes('running low') || (await atext()).includes('Low stock'));
  const input = ap.locator('input[aria-label^="New stock for"]').first();
  await input.fill('77');
  await ap.getByRole('button', { name: 'Save' }).first().click();
  await ap.waitForTimeout(900);
  check('stock updated to 77', (await atext()).includes('77'));
  await ap.getByLabel('Filter by stock level').selectOption('out');
  await ap.waitForTimeout(400);
  check('out-of-stock filter', (await atext()).includes('Out'));
});

await step('admin orders', async () => {
  await ago('/admin/orders');
  await ap.getByLabel('Filter by order status').selectOption('Pending');
  await ap.waitForTimeout(800);
  const sel = ap.locator('select[aria-label^="Change status of"]').first();
  const oid = (await sel.getAttribute('aria-label')).replace('Change status of ', '');
  await sel.selectOption('Confirmed');
  await ap.waitForTimeout(900);
  await ago(`/admin/orders/${oid}`);
  check('status now Confirmed', (await atext()).includes('Current:') && (await atext()).includes('Confirmed'));
  await ap.getByLabel('New order status').selectOption('Shipped');
  await ap.getByRole('button', { name: 'Update status' }).click();
  await ap.waitForTimeout(900);
  check('status Shipped in history', (await atext()).includes('Order handed to the delivery partner'));
});

await step('admin customers, categories, settings', async () => {
  await ago('/admin/customers');
  await ap.getByLabel('Search by name, email or phone').fill('priya');
  await ap.waitForTimeout(400);
  check('customer search', (await atext()).includes('Priya Sharma') && !(await atext()).includes('Rohan'));
  await ap.getByRole('link', { name: 'Priya Sharma' }).first().click();
  await ap.waitForTimeout(800);
  check('customer details', (await atext()).includes('Order history') && (await atext()).includes('Total spending'));
  await ago('/admin/categories');
  await ap.getByRole('button', { name: /Add category/ }).click();
  await ap.getByLabel(/^Name/).fill('Accessories');
  await ap.getByRole('button', { name: 'Create category' }).click();
  await ap.waitForTimeout(800);
  check('category created', (await atext()).includes('Accessories'));
  await go('/');
  check('new category in storefront nav', (await page.locator('nav[aria-label=Categories]').innerText()).includes('Accessories'));
  await ago('/admin/categories');
  await ap.getByLabel('Delete Accessories').click();
  await ap.getByRole('button', { name: 'Delete', exact: true }).click();
  await ap.waitForTimeout(800);
  check('category deleted', !(await atext()).includes('Accessories'));
  await ago('/admin/settings');
  await ap.getByLabel(/^Delivery charge/).fill('99');
  await ap.getByRole('button', { name: 'Save settings' }).click();
  await ap.waitForTimeout(700);
  await ago('/admin/settings');
  check('settings persisted', (await ap.getByLabel(/^Delivery charge/).inputValue()) === '99');
  await ap.getByLabel(/^Delivery charge/).fill('49');
  await ap.getByRole('button', { name: 'Save settings' }).click();
  await ap.waitForTimeout(500);
});

console.log(problems.length ? `\nBROWSER ERRORS:\n${[...new Set(problems)].join('\n')}` : '\nNo browser errors.');
console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL CHECKS PASSED');
await browser.close();
