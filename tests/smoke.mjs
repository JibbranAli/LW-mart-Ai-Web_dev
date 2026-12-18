// Smoke test: opens every route and reports console / page errors.
import { chromium } from 'playwright-core';

const BASE = process.env.BASE || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`PAGEERROR ${page.url()} ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) problems.push(`CONSOLE ${page.url()} ${m.text()}`);
});

const visit = async (path, expectText) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const body = await page.locator('body').innerText();
  const ok = !expectText || body.includes(expectText);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${path}${ok ? '' : `  (missing "${expectText}")`}`);
  if (!ok) problems.push(`MISSING ${path} ${expectText}`);
};

await visit('/', "Today's Deals");
await visit('/products', 'products found');
await visit('/category/mobile-phones', 'Mobile Phones');
await visit('/category/clothing', 'Clothing');
await visit('/category/mens-clothing', "Men's Clothing");
await visit('/category/womens-clothing', "Women's Clothing");
await visit('/category/laptops', 'Laptops');
await visit('/category/nope', 'Category not found');
await visit('/search?q=samsung', 'Results for');
await visit('/product/apple-iphone-15', 'Add to Cart');
await visit('/product/does-not-exist', 'Product not found');
await visit('/login', 'Sign in');
await visit('/register', 'Create your account');
await visit('/forgot-password', 'Forgot password');
await visit('/cart', 'Your cart is empty');
await visit('/wishlist', 'wishlist');
await visit('/checkout', 'Sign in');
await visit('/account', 'Sign in');
await visit('/admin/login', 'Admin portal');
await visit('/admin', 'Admin portal');
await visit('/random-page', 'could not find');
console.log(problems.length ? `\nPROBLEMS:\n${problems.join('\n')}` : '\nNo errors.');
await browser.close();
