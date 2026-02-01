from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List

app = FastAPI(title="CloudRetail Cart Service", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory carts: userId -> list of items
CARTS: Dict[str, List[dict]] = {}

class AddCartItem(BaseModel):
    productId: str
    quantity: int = 1

@app.get("/health")
def health():
    return {"service": "cart-service", "status": "ok"}

@app.get("/cart/{user_id}")
def get_cart(user_id: str):
    return {"userId": user_id, "items": CARTS.get(user_id, [])}

@app.post("/cart/{user_id}/items")
def add_item(user_id: str, req: AddCartItem):
    if req.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be > 0")

    items = CARTS.setdefault(user_id, [])
    # If product already exists, increase quantity
    for it in items:
        if it["productId"] == req.productId:
            it["quantity"] += req.quantity
            return {"message": "updated", "cart": {"userId": user_id, "items": items}}

    items.append({"productId": req.productId, "quantity": req.quantity})
    return {"message": "added", "cart": {"userId": user_id, "items": items}}

@app.delete("/cart/{user_id}/items/{product_id}")
def remove_item(user_id: str, product_id: str):
    items = CARTS.get(user_id, [])
    new_items = [it for it in items if it["productId"] != product_id]
    CARTS[user_id] = new_items
    return {"message": "removed", "cart": {"userId": user_id, "items": new_items}}
