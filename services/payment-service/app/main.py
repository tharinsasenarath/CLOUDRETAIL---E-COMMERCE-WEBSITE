from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict
import uuid

app = FastAPI(title="CloudRetail Payment Service", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PAYMENTS: Dict[str, dict] = {}  # paymentId -> payment record

class ChargeRequest(BaseModel):
    orderId: str
    amount: float
    method: str = "card"   # demo field

@app.get("/health")
def health():
    return {"service": "payment-service", "status": "ok"}

@app.post("/payments/charge")
def charge(req: ChargeRequest):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be > 0")

    payment_id = str(uuid.uuid4())
    record = {
        "paymentId": payment_id,
        "orderId": req.orderId,
        "amount": req.amount,
        "method": req.method,
        "status": "PAID"
    }
    PAYMENTS[payment_id] = record
    return {"message": "charged", "payment": record}

@app.get("/payments/{payment_id}")
def get_payment(payment_id: str):
    p = PAYMENTS.get(payment_id)
    if not p:
        raise HTTPException(status_code=404, detail="Payment not found")
    return p
