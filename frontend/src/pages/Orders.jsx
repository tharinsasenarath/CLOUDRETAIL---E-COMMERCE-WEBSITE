import { useEffect, useState } from "react";
import { api } from "../api/client";
import { endpoints } from "../api/endpoints";
import { getAuth, isLoggedIn } from "../auth/auth";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Banner from "../components/Banner";

export default function Orders() {
  const nav = useNavigate();
  const auth = getAuth();

  const [data, setData] = useState({ orders: [] });
  const [msg, setMsg] = useState({ type: "info", text: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) nav("/login");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load() {
    setLoading(true);
    setMsg({ type: "info", text: "" });

    try {
      const res = await api.get(endpoints.ordersForUser(auth.userId));
      setData(res);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <Header />

      {/* ✅ PAGE-SPECIFIC CSS */}
      <style>{`
        .orders {
          display: grid;
          gap: 18px;
          margin-top: 16px;
        }

        .order-card {
          background: #ffffff;
          border: 1px solid rgba(15,23,42,0.12);
          box-shadow: 0 10px 24px rgba(0,0,0,0.12);
          padding: 18px;
          border-radius: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .order-row {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
        }

        .order-row b {
          min-width: 80px;
        }

        .ok {
          color: #166534;
          background: rgba(34,197,94,0.15);
          padding: 4px 10px;
          border-radius: 999px;
          font-weight: 800;
          font-size: 13px;
        }

        .bad {
          color: #7f1d1d;
          background: rgba(239,68,68,0.15);
          padding: 4px 10px;
          border-radius: 999px;
          font-weight: 800;
          font-size: 13px;
        }

        .container {
          max-width: 980px;
          margin: 0 auto;
          padding: 24px;
        }

        .toprow {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
          gap: 12px;
          flex-wrap: wrap;
        }
      `}</style>

      <main className="container">
        <div className="toprow">
          <h2 className="page-title">My Orders</h2>
          <button className="btn btn-outline" onClick={load} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <Banner
          type={msg.type}
          message={msg.text}
          onClose={() => setMsg({ type: "info", text: "" })}
        />

        {data.orders?.length ? (
          <div className="orders">
            {data.orders.map((o) => (
              <div className="order-card" key={o.orderId}>
                <div className="order-row">
                  <b>Order ID:</b>
                  <span>{o.orderId}</span>
                </div>

                <div className="order-row">
                  <b>Status:</b>
                  <span className={o.status === "CONFIRMED" ? "ok" : "bad"}>
                    {o.status}
                  </span>
                </div>

                <div className="order-row">
                  <b>Total:</b>
                  <span>Rs. {o.total}</span>
                </div>

                {o.reason && (
                  <div className="order-row muted">
                    <b>Reason:</b> {o.reason}
                  </div>
                )}

                <div className="muted small">
                  Items:{" "}
                  {o.items
                    .map((it) => `${it.productId} (x${it.quantity})`)
                    .join(", ")}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">No orders yet. Go to Shop and Checkout.</div>
        )}
      </main>
    </div>
  );
}
