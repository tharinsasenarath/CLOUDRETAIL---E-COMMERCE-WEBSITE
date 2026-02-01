from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List
import uuid

app = FastAPI(title="CloudRetail Catalog Service", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory products
PRODUCTS: Dict[str, dict] = {}

class ProductCreate(BaseModel):
    name: str
    price: float
    stockKeepingUnit: str | None = None

@app.get("/health")
def health():
    return {"service": "catalog-service", "status": "ok"}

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
    }
    return {"message": "created", "product": PRODUCTS[product_id]}
