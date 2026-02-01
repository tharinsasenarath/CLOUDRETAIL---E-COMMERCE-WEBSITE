import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import { endpoints } from "../api/endpoints";
import { getAuth, isLoggedIn } from "../auth/auth";
import { useNavigate } from "react-router-dom";

import Header from "../components/Header";
import Banner from "../components/Banner";
import ProductCard from "../components/ProductCard";

const DEMO_PRODUCTS = [
  { name: "Wireless Earbuds", price: 4500, category: "Electronics", qty: 25 },
  { name: "Smart Watch", price: 8900, category: "Electronics", qty: 15 },
  { name: "Bluetooth Speaker", price: 6200, category: "Electronics", qty: 20 },
  { name: "Laptop Stand", price: 3200, category: "Accessories", qty: 30 },
  { name: "USB-C Cable", price: 900, category: "Accessories", qty: 60 },
  { name: "Phone Case", price: 1100, category: "Accessories", qty: 50 },
  { name: "Backpack", price: 5400, category: "Lifestyle", qty: 18 },
  { name: "Water Bottle", price: 1200, category: "Lifestyle", qty: 40 },
];

export default function Shop() {
  const nav = useNavigate();
  const auth = getAuth();

  const [products, setProducts] = useState([]);
  const [stockMap, setStockMap] = useState({});
  const [cart, setCart] = useState({ items: [] });

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: "info", text: "" });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const cartCount = useMemo(
    () => (cart.items || []).reduce((s, it) => s + (it.quantity || 0), 0),
    [cart]
  );

  const categories = useMemo(() => {
    const set = new Set(["All"]);
    DEMO_PRODUCTS.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) nav("/login");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadProductsAndStock(passedProducts = null) {
    setLoading(true);
    setMsg({ type: "info", text: "" });

    try {
      const p = passedProducts || (await api.get(endpoints.products));
      setProducts(p);

      const pairs = await Promise.all(
        p.map(async (prod) => {
          const s = await api.get(endpoints.stock(prod.id));
          return [prod.id, s];
        })
      );

      const m = {};
      for (const [id, s] of pairs) m[id] = s;
      setStockMap(m);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function loadCart() {
    try {
      const c = await api.get(endpoints.cartGet(auth.userId));
      setCart(c);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  async function refreshAll() {
    const p = await api.get(endpoints.products);
    await loadProductsAndStock(p);
    await loadCart();
  }

  useEffect(() => {
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addToCart(productId) {
    try {
      await api.post(endpoints.cartAdd(auth.userId), { productId, quantity: 1 });
      setMsg({ type: "success", text: "Added to cart " });
      await loadCart();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  async function removeFromCart(productId) {
    try {
      await api.del(endpoints.cartRemove(auth.userId, productId));
      setMsg({ type: "info", text: "Removed from cart." });
      await loadCart();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  async function checkout() {
    try {
      const items = (cart.items || []).map((it) => ({
        productId: it.productId,
        quantity: it.quantity,
      }));

      if (items.length === 0) {
        setMsg({ type: "error", text: "Cart is empty." });
        return;
      }

      const priceById = Object.fromEntries(products.map((p) => [p.id, p.price]));
      const total = items.reduce(
        (sum, it) => sum + (priceById[it.productId] || 0) * it.quantity,
        0
      );

      const res = await api.post(endpoints.createOrder, {
        userId: auth.userId,
        items,
        total,
        method: "card",
      });

      const status = res?.order?.status || "UNKNOWN";
      const orderId = res?.order?.orderId;

      if (status === "CONFIRMED") {
        setMsg({ type: "success", text: `Order CONFIRMED  (Order ID: ${orderId})` });
      } else {
        setMsg({
          type: "error",
          text: `Order FAILED  (Order ID: ${orderId}) — ${res?.order?.reason || "Unknown reason"}`,
        });
      }

      await refreshAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  // KEY FIX: Seed stock for ALL IDs (duplicates) + show unique products
  async function seedDemoItems() {
    setLoading(true);
    setMsg({ type: "info", text: "Seeding demo products + stock..." });

    try {
      // Create products (duplicates may happen)
      for (const item of DEMO_PRODUCTS) {
        try {
          await api.post(endpoints.createProduct, { name: item.name, price: item.price });
        } catch {
          // ignore errors, continue
        }
      }

      // Get updated products
      const all = await api.get(endpoints.products);

      // Build latest product per name (so UI & seeding use the same IDs)
const latestByName = new Map();
for (const p of all) {
  latestByName.set(p.name, p); // last one wins
}

    // Seed inventory for the latest product ID of each demo item
for (const item of DEMO_PRODUCTS) {
  const prod = latestByName.get(item.name);
  if (!prod) continue;

  await api.post(endpoints.seedStock, {
    productId: prod.id,
    quantity: item.qty,
  });
}


      setMsg({ type: "success", text: "Demo items seeded  Refreshing..." });
      await refreshAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  // UI: show unique products by name (latest one)
  const uniqueProducts = useMemo(() => {
    const map = new Map();
    for (const p of products) map.set(p.name, p); // last one wins
    return Array.from(map.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cat = category;

    return uniqueProducts.filter((p) => {
      const nameOk = !q || p.name?.toLowerCase().includes(q);
      const catOk =
        cat === "All" ||
        DEMO_PRODUCTS.find((d) => d.name === p.name)?.category === cat;
      return nameOk && catOk;
    });
  }, [uniqueProducts, search, category]);

  const cartWithDetails = useMemo(() => {
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    const items = (cart.items || []).map((it) => ({
      ...it,
      name: byId[it.productId]?.name || it.productId,
      price: byId[it.productId]?.price || 0,
    }));
    const total = items.reduce((s, it) => s + it.price * it.quantity, 0);
    return { items, total };
  }, [cart, products]);

  return (
    <div>
      <Header cartCount={cartCount} />

      <main className="container-wide">
        <section className="glass hero">
          <div>
            <h1>Shop smarter with CloudRetail </h1>
            <p>
              Smart deals. Secure payments.
                      </p>

            <div className="toprow" style={{ marginTop: 19 }}>
              <div className="toolbar">
                <input
                  className="search"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button className="btn btn-outline" onClick={refreshAll} disabled={loading}>
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
                <button className="btn btn-primary" onClick={seedDemoItems} disabled={loading}>
                  Seed Demo Items
                </button>
              </div>
            </div>

            <div className="chips" style={{ marginTop: 23 }}>
              {categories.map((c) => (
                <button
                  key={c}
                  className={`chip ${category === c ? "active" : ""}`}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="kpis">
            <div className="kpi">
              <div className="kpi-title">Products </div>
              <div className="kpi-value">{uniqueProducts.length}</div>
            </div>
            <div className="kpi">
              <div className="kpi-title">Cart Items</div>
              <div className="kpi-value">{cartCount}</div>
            </div>
          </div>
        </section>

        <Banner
          type={msg.type}
          message={msg.text}
          onClose={() => setMsg({ type: "info", text: "" })}
        />

        <div className="layout">
          <section className="grid">
            {filteredProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                stock={stockMap[p.id]}
                onAdd={addToCart}
              />
            ))}
          </section>

          <aside className="cart-panel">
            <div className="cart-title-row">
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Your Cart</h3>
              <span className="muted small">{cartCount} items</span>
            </div>

            {cartWithDetails.items.length === 0 ? (
              <div className="muted">Add some items to checkout.</div>
            ) : (
              <div className="cart-items">
                {cartWithDetails.items.map((it) => (
                  <div className="cart-item" key={it.productId}>
                    <div>
                      <div className="cart-item-name">{it.name}</div>
                      <div className="muted small">
                        Qty: {it.quantity} • Rs. {it.price}
                      </div>
                    </div>
                    <button className="btn btn-danger" onClick={() => removeFromCart(it.productId)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="cart-footer">
              <div className="total-row">
                <span>Total</span>
                <b>Rs. {cartWithDetails.total}</b>
              </div>

              <button
                className={`btn ${cartWithDetails.items.length ? "btn-dark" : "btn-disabled"}`}
                disabled={!cartWithDetails.items.length}
                onClick={checkout}
              >
                Checkout
              </button>

              <div className="muted small">
                Uses <code>POST /api/v1/orders/orders</code> → CONFIRMED/FAILED + compensation.
              </div>
            </div>
          </aside>
        </div>

        <div className="footer">CloudRetail • Vite + React • Microservices Demo</div>
      </main>
    </div>
  );
}
