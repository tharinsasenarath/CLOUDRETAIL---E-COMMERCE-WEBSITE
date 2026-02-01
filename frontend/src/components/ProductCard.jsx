import { useMemo } from "react";

const IMAGE_MAP = {
  
  "Wireless Earbuds":"earbuds.jfif",
  "Backpack":"download (1).jfif",
  "Smart Watch":
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=60",
  "Bluetooth Speaker":
    "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=60",
  "Laptop Stand":"laptop.jfif",
  "Phone Case":
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=60",

};

export default function ProductCard({ product, stock, onAdd }) {
  const available = stock?.available ?? 0;
  const inStock = available > 0;

  const imgUrl = useMemo(() => {
    return IMAGE_MAP[product?.name] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=60";
  }, [product?.name]);

  return (
    <div className="card">
      <div className="product-media">
        <img className="product-photo" src={imgUrl} alt={product?.name || "product"} />
      </div>

      <div className="card-top">
        <div>
          <div className="card-title">{product?.name}</div>
          <div className="muted small">SKU: {product?.id}</div>
        </div>
        <div className="price">Rs. {product?.price}</div>
      </div>

      <div className={`stock ${inStock ? "stock-in" : "stock-out"}`}>
        {inStock ? `In stock: ${available}` : "Out of stock"}
      </div>

      <button
        className={`btn ${inStock ? "btn-primary" : "btn-disabled"}`}
        disabled={!inStock}
        onClick={() => onAdd(product.id)}
      >
        {inStock ? "Add to cart" : "Unavailable"}
      </button>
    </div>
  );
}
