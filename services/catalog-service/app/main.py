from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, List, Optional
import uuid

app = FastAPI(title="CloudRetail Catalog Service", version="1.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory products (for assignment demo)
PRODUCTS: Dict[str, dict] = {}

# -------------------- Models --------------------
class ProductCreate(BaseModel):
    name: str
    price: float
    stockQty: int
    stockKeepingUnit: str
    imageUrl: str | None = None

class StockAdjust(BaseModel):
    qty: int = Field(ge=0)

# -------------------- Health --------------------
@app.get("/health")
def health():
    return {"service": "catalog-service", "status": "ok"}

# -------------------- Products --------------------
@app.get("/products")
def list_products() -> List[dict]:
    return list(PRODUCTS.values())

@app.get("/products/{product_id}")
def get_product(product_id: str):
    p = PRODUCTS.get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return p

@app.post("/products")
def create_product(req: ProductCreate):
    product_id = str(uuid.uuid4())
    PRODUCTS[product_id] = {
        "id": product_id,
        "name": req.name,
        "price": req.price,
        "stockKeepingUnit": req.stockKeepingUnit,
        "stockQty": int(req.stockQty),
    }
    return {"message": "created", "product": PRODUCTS[product_id]}

# -------------------- Inventory-Lite (inside Catalog) --------------------
@app.get("/products/{product_id}/stock")
def get_stock(product_id: str):
    p = PRODUCTS.get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"productId": product_id, "stockQty": p.get("stockQty", 0)}

@app.post("/products/{product_id}/stock")
def set_stock(product_id: str, body: StockAdjust):
    p = PRODUCTS.get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    p["stockQty"] = int(body.qty)
    return {"message": "stock updated", "productId": product_id, "stockQty": p["stockQty"]}

@app.post("/products/{product_id}/stock/decrement")
def decrement_stock(product_id: str, body: StockAdjust):
    p = PRODUCTS.get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    qty = int(body.qty)
    if qty <= 0:
        return {"message": "no change", "productId": product_id, "stockQty": p.get("stockQty", 0)}
    current = int(p.get("stockQty", 0))
    if current < qty:
        raise HTTPException(status_code=409, detail="Insufficient stock")
    p["stockQty"] = current - qty
    return {"message": "stock decremented", "productId": product_id, "stockQty": p["stockQty"]}

@app.post("/products/{product_id}/stock/increment")
def increment_stock(product_id: str, body: StockAdjust):
    p = PRODUCTS.get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    qty = int(body.qty)
    if qty <= 0:
        return {"message": "no change", "productId": product_id, "stockQty": p.get("stockQty", 0)}
    current = int(p.get("stockQty", 0))
    p["stockQty"] = current + qty
    return {"message": "stock incremented", "productId": product_id, "stockQty": p["stockQty"]}

# -------------------- Demo seed (replaces inventory-service seed) --------------------
@app.post("/seed")
def seed_demo_products():
    """Seed demo products WITH stockQty + imageUrl (non-food eCommerce items)."""
    demo = [
        {
            "name": "Bluetooth Headphones",
            "price": 29.99,
            "stockQty": 75,
            "stockKeepingUnit": "ELEC-BTHEAD-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+01+Headphones"
        },
        {
            "name": "Smart Watch",
            "price": 49.50,
            "stockQty": 40,
            "stockKeepingUnit": "ELEC-SWATCH-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+02+Smart+Watch"
        },
        {
            "name": "Wireless Mouse",
            "price": 12.99,
            "stockQty": 180,
            "stockKeepingUnit": "COMP-MOUSE-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+03+Wireless+Mouse"
        },
        {
            "name": "Mechanical Keyboard",
            "price": 39.99,
            "stockQty": 55,
            "stockKeepingUnit": "COMP-KEYB-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+04+Keyboard"
        },
        {
            "name": "USB-C Fast Charger (65W)",
            "price": 18.75,
            "stockQty": 130,
            "stockKeepingUnit": "MOB-CHARG-65W",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+05+Charger"
        },
        {
            "name": "Phone Case (Shockproof)",
            "price": 6.99,
            "stockQty": 300,
            "stockKeepingUnit": "MOB-CASE-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+06+Phone+Case"
        },
        {
            "name": "LED Desk Lamp",
            "price": 14.25,
            "stockQty": 90,
            "stockKeepingUnit": "HOME-LAMP-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+07+Desk+Lamp"
        },
        {
            "name": "Office Chair (Ergonomic)",
            "price": 89.00,
            "stockQty": 15,
            "stockKeepingUnit": "FURN-CHAIR-ERG",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+08+Office+Chair"
        },
        {
            "name": "Backpack (Water Resistant)",
            "price": 24.99,
            "stockQty": 65,
            "stockKeepingUnit": "BAG-BPACK-01",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+09+Backpack"
        },
        {
            "name": "Stainless Steel Water Bottle",
            "price": 9.49,
            "stockQty": 110,
            "stockKeepingUnit": "LIFE-BOTTLE-SS",
            "imageUrl": "https://via.placeholder.com/600x600.png?text=Box+10+Water+Bottle"
        },
    ]

    PRODUCTS.clear()
    created = []
    for d in demo:
        pid = str(uuid.uuid4())
        PRODUCTS[pid] = {"id": pid, **d}
        created.append(PRODUCTS[pid])

    return {"message": "seeded", "count": len(created), "products": created}
