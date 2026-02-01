import os
import uuid
from typing import Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="CloudRetail Order Service", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Service URLs (container DNS names, NOT localhost)
INVENTORY_URL = os.getenv("INVENTORY_URL", "http://inventory-service:8000")
PAYMENT_URL = os.getenv("PAYMENT_URL", "http://payment-service:8000")

ORDERS: Dict[str, dict] = {}  # orderId -> order


class OrderItem(BaseModel):
    productId: str
    quantity: int


class CreateOrderRequest(BaseModel):
    userId: str
    items: List[OrderItem]
    total: float
    method: Optional[str] = "card"


@app.get("/health")
def health():
    return {"service": "order-service", "status": "ok"}


@app.post("/orders")
async def create_order(req: CreateOrderRequest):
    """
    SAGA FLOW:
    1) Reserve inventory (per item)
    2) Charge payment
    3) If payment fails -> Release inventory (compensation)
    4) Confirm order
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

    charge_body = {
        "orderId": order_id,
        "amount": req.total,
        "method": req.method or "card",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        # 1) Reserve inventory (call once per item)
        for it in req.items:
            r1 = await client.post(
                f"{INVENTORY_URL}/inventory/reserve",
                json={
                    "orderId": order_id,
                    "productId": it.productId,
                    "quantity": it.quantity,
                },
            )
            if r1.status_code != 200:
                order["status"] = "FAILED"
                order["reason"] = "Inventory reserve failed"
                return {"message": "order failed", "order": order}

        # 2) Charge payment
        r2 = await client.post(f"{PAYMENT_URL}/payments/charge", json=charge_body)

        # 3) Compensation if payment fails
        if r2.status_code != 200:
            await client.post(
                f"{INVENTORY_URL}/inventory/release",
                json={"orderId": order_id},
            )
            order["status"] = "FAILED"
            order["reason"] = "Payment failed -> inventory released"
            return {"message": "order failed", "order": order}

        # 4) Confirm
        order["status"] = "CONFIRMED"
        order["payment"] = r2.json()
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
