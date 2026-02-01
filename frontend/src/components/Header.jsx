import { Link, useNavigate } from "react-router-dom";
import { getAuth, logout } from "../auth/auth";

export default function Header({ cartCount = 0 }) {
  const nav = useNavigate();
  const auth = getAuth();

  function handleLogout() {
    logout();
    nav("/login");
  }

  return (
    <header className="header">
      <div className="brand">
        <div className="brand-title">CloudRetail</div>
        <div className="brand-sub">Microservices E-Commerce Demo</div>
      </div>

      <nav className="nav">
        <Link to="/" className="nav-link">Shop</Link>
        <Link to="/orders" className="nav-link">Orders</Link>
        <Link to="/profile" className="nav-link">Profile</Link>
        <span className="cart-pill">Cart: {cartCount}</span>

        {auth?.userId ? (
          <button className="btn btn-dark" onClick={handleLogout}>Logout</button>
        ) : (
          <Link className="btn btn-dark" to="/login">Login</Link>
        )}
      </nav>
    </header>
  );
}
