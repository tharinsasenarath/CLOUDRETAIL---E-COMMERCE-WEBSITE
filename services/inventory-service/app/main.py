# #from fastapi import FastAPI, HTTPException
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel
# from typing import Dict
# from app.subscriber import start_listener, EVENT_LOG

# app = FastAPI(title="CloudRetail Inventory Service", version="1.0")

# # ✅ startup must be AFTER app is defined
# @app.on_event("startup")
# async def startup():
#     await start_listener()

# # ✅ endpoint must be AFTER app is defined
# @app.get("/inventory/events")
# def get_events():
#     return {"count": len(EVENT_LOG), "events": EVENT_LOG[-50:]}


# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # productId -> available quantity
# STOCK: Dict[str, int] = {}

# # orderId -> {productId -> reserved qty}
# RESERVATIONS: Dict[str, Dict[str, int]] = {}


# class SeedRequest(BaseModel):
#     productId: str
#     quantity: int


# class ReserveRequest(BaseModel):
#     orderId: str
#     productId: str
#     quantity: int


# class ReleaseRequest(BaseModel):
#     orderId: str


# @app.get("/health")
# def health():
#     return {"service": "inventory-service", "status": "ok"}


# @app.post("/inventory/seed")
# def seed_stock(req: SeedRequest):
#     if req.quantity <= 0:
#         raise HTTPException(status_code=400, detail="quantity must be > 0")

#     STOCK[req.productId] = STOCK.get(req.productId, 0) + req.quantity
#     return {"ok": True, "productId": req.productId, "available": STOCK[req.productId]}


# @app.get("/inventory/stock/{product_id}")
# def get_stock(product_id: str):
#     return {"productId": product_id, "available": STOCK.get(product_id, 0)}


# @app.post("/inventory/reserve")
# def reserve(req: ReserveRequest):
#     available = STOCK.get(req.productId, 0)

#     if req.quantity <= 0:
#         raise HTTPException(status_code=400, detail="quantity must be > 0")

#     if available < req.quantity:
#         raise HTTPException(status_code=409, detail="Insufficient stock")

#     # subtract stock
#     STOCK[req.productId] = available - req.quantity

#     # record reservation under the orderId
#     if req.orderId not in RESERVATIONS:
#         RESERVATIONS[req.orderId] = {}
#     RESERVATIONS[req.orderId][req.productId] = RESERVATIONS[req.orderId].get(req.productId, 0) + req.quantity

#     return {
#         "ok": True,
#         "orderId": req.orderId,
#         "productId": req.productId,
#         "reserved": req.quantity,
#         "available": STOCK[req.productId],
#     }


# @app.post("/inventory/release")
# def release(req: ReleaseRequest):
#     # release all reservations for that orderId (compensation)
#     reserved_items = RESERVATIONS.pop(req.orderId, None)

#     if not reserved_items:
#         # nothing to release (idempotent)
#         return {"ok": True, "orderId": req.orderId, "released": 0}

#     total_released = 0
#     for product_id, qty in reserved_items.items():
#         STOCK[product_id] = STOCK.get(product_id, 0) + qty
#         total_released += qty

#     return {"ok": True, "orderId": req.orderId, "released": total_released}
# #