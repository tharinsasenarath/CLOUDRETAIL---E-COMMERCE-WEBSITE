import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { endpoints } from "../api/endpoints";
import { saveAuth } from "../auth/auth";
import Banner from "../components/Banner";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [msg, setMsg] = useState({ type: "info", text: "" });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: "info", text: "" });

    try {
      const res = await api.post(endpoints.login, { email, password });
      saveAuth({ userId: res.userId, token: res.token });
      nav("/");
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="panel">
        <h2>Login</h2>
        <p className="muted">Login using User Service.</p>

        <Banner
          type={msg.type}
          message={msg.text}
          onClose={() => setMsg({ type: "info", text: "" })}
        />

        <form onSubmit={onSubmit} className="form">
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className="btn btn-dark" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="small muted">
          No account? <Link to="/register">Register</Link>
        </div>
      </div>
    </div>
  );
}
