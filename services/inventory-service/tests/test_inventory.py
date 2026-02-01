from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_seed_and_stock():
    r = client.post("/inventory/seed", json={"productId":"p1", "quantity":10})
    assert r.status_code == 200
    r2 = client.get("/inventory/stock/p1")
    assert r2.status_code == 200
    assert r2.json()["available"] >= 10

def test_reserve_and_release():
    client.post("/inventory/seed", json={"productId":"p2", "quantity":5})

    r = client.post("/inventory/reserve", json={"orderId":"o1","productId":"p2","quantity":1})
    assert r.status_code == 200

    r2 = client.post("/inventory/release", json={"orderId":"o1"})
    assert r2.status_code == 200
