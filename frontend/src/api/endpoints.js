export const endpoints = {
  // Users
  register: "/api/v1/users/auth/register",
  login: "/api/v1/users/auth/login",
  getUser: (userId) => `/api/v1/users/users/${userId}`,
  updateUser: (userId) => `/api/v1/users/users/${userId}`,


  // Catalog
  products: "/api/v1/catalog/products",
  createProduct: "/api/v1/catalog/products", // POST { name, price }

  // Inventory
  stock: (productId) => `/api/v1/inventory/inventory/stock/${productId}`,
  seedStock: "/api/v1/inventory/inventory/seed", // POST { productId, quantity }

  // Cart (requires userId)
  cartGet: (userId) => `/api/v1/cart/cart/${userId}`,
  cartAdd: (userId) => `/api/v1/cart/cart/${userId}/items`, // POST { productId, quantity }
  cartRemove: (userId, productId) =>
    `/api/v1/cart/cart/${userId}/items/${productId}`, // DELETE

  // Orders
  createOrder: "/api/v1/orders/orders", // POST { userId, items:[{productId,quantity}], total, method }
  ordersForUser: (userId) => `/api/v1/orders/orders/user/${userId}`, // GET
};
