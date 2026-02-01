import os
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

app = FastAPI(title="CloudRetail API Gateway", version="1.0.0")

client = httpx.AsyncClient(timeout=10.0)

USER_URL = os.getenv("USER_URL", "http://user-service:8000")
CATALOG_URL = os.getenv("CATALOG_URL", "http://catalog-service:8000")
CART_URL = os.getenv("CART_URL", "http://cart-service:8000")
ORDER_URL = os.getenv("ORDER_URL", "http://order-service:8000")
INVENTORY_URL = os.getenv("INVENTORY_URL", "http://inventory-service:8000")
PAYMENT_URL = os.getenv("PAYMENT_URL", "http://payment-service:8000")


@app.get("/health")
def health():
    return {"service": "gateway-service", "status": "ok"}


# This removes the noisy 404 you saw in logs.
@app.get("/meta.json")
def meta():
    return {
        "name": "cloudretail-gateway",
        "version": "1.0.0",
        "routes": [
            "/api/v1/users/*",
            "/api/v1/catalog/*",
            "/api/v1/cart/*",
            "/api/v1/orders/*",
            "/api/v1/inventory/*",
            "/api/v1/payments/*"
        ]
    }



async def forward(method: str, url: str, request: Request):
    headers = dict(request.headers)
    headers.pop("host", None)

    body = await request.body()
    params = dict(request.query_params)

    r = await client.request(
        method=method,
        url=url,
        content=body if body else None,
        params=params if params else None,
        headers=headers,
    )

    try:
        data = r.json()
        return JSONResponse(status_code=r.status_code, content=data)
    except Exception:
        return JSONResponse(status_code=r.status_code, content={"raw": r.text})


# ---------- USERS ----------
@app.api_route("/api/v1/users/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def users_proxy(path: str, request: Request):
    return await forward(request.method, f"{USER_URL}/{path}", request)


# ---------- CATALOG ----------
@app.api_route("/api/v1/catalog/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def catalog_proxy(path: str, request: Request):
    return await forward(request.method, f"{CATALOG_URL}/{path}", request)


# ---------- CART ----------
@app.api_route("/api/v1/cart/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def cart_proxy(path: str, request: Request):
    return await forward(request.method, f"{CART_URL}/{path}", request)


# ---------- ORDERS ----------
@app.api_route("/api/v1/orders/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def orders_proxy(path: str, request: Request):
    return await forward(request.method, f"{ORDER_URL}/{path}", request)

# ---------- INVENTORY ----------
@app.api_route("/api/v1/inventory/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def inventory_proxy(path: str, request: Request):
    return await forward(request.method, f"{INVENTORY_URL}/{path}", request)


# ---------- PAYMENTS ----------
@app.api_route("/api/v1/payments/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def payments_proxy(path: str, request: Request):
    return await forward(request.method, f"{PAYMENT_URL}/{path}", request)


