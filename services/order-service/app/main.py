import os
import uuid
from typing import Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="CloudRetail Order Service", version="1.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inventory-Lite: use Catalog Service to manage stock
CATALOG_URL = os.getenv("CATALOG_URL", "http://catalog-service:8000")

ORDERS: Dict[str, dict] = {}  # orderId -> order


class OrderItem(BaseModel):
    productId: str
    quantity: int


class CreateOrderRequest(BaseModel):
    userId: str
    items: List[OrderItem]
    total: float
    method: Optional[str] = "card"  # kept for compatibility with frontend


@app.get("/health")
def health():
    return {"service": "order-service", "status": "ok"}


@app.post("/orders")
async def create_order(req: CreateOrderRequest):
    """
    Inventory-Lite FLOW (assignment scope):
    1) Decrement stock in Catalog for each item (real-time sync)
    2) Confirm order (payment service not deployed for this scope)
    If stock decrement fails -> order fails.
    """
    if not req.items:
        raise HTTPException(status_code=400, detail="Order must have items")

    order_id = str(uuid.uuid4())
    order = {
        "orderId": order_id,
        "userId": req.userId,
        "items": [it.model_dump() for it in req.items],
        "total": req.total,
        "status": "PENDING",
    }
    ORDERS[order_id] = order

    async with httpx.AsyncClient(timeout=10.0) as client:
        # 1) Decrement stock for each item
        for it in req.items:
            r = await client.post(
                f"{CATALOG_URL}/products/{it.productId}/stock/decrement",
                json={"qty": it.quantity},
            )
            if r.status_code != 200:
                order["status"] = "FAILED"
                # Prefer catalog's message if present
                try:
                    detail = r.json().get("detail") or r.json()
                except Exception:
                    detail = r.text
                order["reason"] = f"Stock update failed: {detail}"
                return {"message": "order failed", "order": order}

        # 2) Confirm order (no payment in this assignment deployment)
        order["status"] = "CONFIRMED"
        order["payment"] = {"method": req.method or "N/A", "status": "SKIPPED_FOR_SCOPE"}
        return {"message": "order confirmed", "order": order}


@app.get("/orders/{order_id}")
def get_order(order_id: str):
    order = ORDERS.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@app.get("/orders/user/{user_id}")
def get_orders_for_user(user_id: str):
    results = [o for o in ORDERS.values() if o["userId"] == user_id]
    return {"userId": user_id, "orders": results}
