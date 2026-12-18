// Real-backend implementations of every frontend service.
// Each export has the same function names, arguments and return shapes as the mock in src/services/*.js.
// How to switch: see INTEGRATION_GUIDE.md.
export { getSupabase } from './client';
export { authService } from './authService';
export { categoryService } from './categoryService';
export { productService } from './productService';
export { cartService, makeCartItem } from './cartService';
export { orderService } from './orderService';
export { customerService } from './customerService';
export { adminService, uploadProductImage } from './adminService';
