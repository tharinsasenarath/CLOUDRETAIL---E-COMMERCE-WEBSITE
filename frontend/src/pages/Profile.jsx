import { useEffect, useState } from "react";
import { api } from "../api/client";
import { endpoints } from "../api/endpoints";
import { getAuth, isLoggedIn } from "../auth/auth";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Banner from "../components/Banner";

export default function Profile() {
  const nav = useNavigate();
  const auth = getAuth();

  const [user, setUser] = useState(null);
  const [draft, setDraft] = useState({ name: "", email: "" });

  const [msg, setMsg] = useState({ type: "info", text: "" });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) nav("/login");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadUser() {
    try {
      const u = await api.get(endpoints.getUser(auth.userId));
      setUser(u);
      setDraft({ name: u?.name || "", email: u?.email || "" });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  }

  useEffect(() => {
    loadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit() {
    if (!user) return;
    setDraft({ name: user?.name || "", email: user?.email || "" });
    setEditing(true);
    setMsg({ type: "info", text: "" });
  }

  function cancelEdit() {
    if (!user) return;
    setDraft({ name: user?.name || "", email: user?.email || "" });
    setEditing(false);
    setMsg({ type: "info", text: "" });
  }

  async function save() {
    setSaving(true);
    setMsg({ type: "info", text: "" });

    try {
      // ✅ Update via user-service through gateway
      const payload = {
        name: draft.name,
        email: draft.email,
      };

      await api.put(endpoints.updateUser(auth.userId), payload);

      setMsg({ type: "success", text: "Profile updated ✅" });
      setEditing(false);
      await loadUser();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Header />

      {/* ✅ PAGE-SPECIFIC CSS */}
      <style>{`
        .container { max-width: 980px; margin: 0 auto; padding: 24px; }

        .profile-wrap {
          display: grid;
          grid-template-columns: 520px 1fr;
          gap: 18px;
          align-items: start;
        }
        @media (max-width: 980px) {
          .profile-wrap { grid-template-columns: 1fr; }
        }

        .profile-card {
          background: #ffffff;
          border: 1px solid rgba(15,23,42,0.12);
          box-shadow: 0 10px 24px rgba(0,0,0,0.12);
          border-radius: 16px;
          padding: 22px;
        }

        .profile-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .avatar {
          width: 46px;
          height: 46px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          font-weight: 1000;
          color: #0f172a;
          background: rgba(99,102,241,0.12);
          border: 1px solid rgba(99,102,241,0.25);
        }

        .profile-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 0;
          border-bottom: 1px solid rgba(15,23,42,0.08);
          gap: 12px;
        }
        .profile-row:last-child { border-bottom: none; }

        .profile-row b { color: #0f172a; font-weight: 900; }
        .profile-row span {
          color: rgba(15,23,42,0.75);
          font-weight: 650;
          word-break: break-all;
          text-align: right;
        }

        .edit-form { display: grid; gap: 10px; margin-top: 10px; }
        .edit-actions { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; }

        .hint-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(255,255,255,0.18);
          border-radius: 16px;
          padding: 18px;
        }
        .hint-title { font-weight: 1000; margin: 0; }
        .hint-list { margin: 10px 0 0 18px; color: rgba(15,23,42,0.75); font-weight: 650; }
      `}</style>

      <main className="container">
        <h2 className="page-title">Profile</h2>

        <Banner
          type={msg.type}
          message={msg.text}
          onClose={() => setMsg({ type: "info", text: "" })}
        />

        {!user ? (
          <div className="profile-card">
            <div className="muted">Loading profile...</div>
          </div>
        ) : (
          <div className="profile-wrap">
            <div className="profile-card">
              <div className="profile-header">
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div className="avatar">
                    {(user?.name || "U").slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 1000, fontSize: 18 }}>
                      {user?.name || "User"}
                    </div>
                    <div className="muted small">
                      Loaded from <code>user-service</code> via gateway
                    </div>
                  </div>
                </div>

                {!editing ? (
                  <button className="btn btn-primary" onClick={startEdit}>
                    Edit
                  </button>
                ) : (
                  <span className="muted small">Editing…</span>
                )}
              </div>

              {/* View mode */}
              {!editing ? (
                <div>
                  <div className="profile-row">
                    <b>User ID</b>
                    <span>{user.id}</span>
                  </div>
                  <div className="profile-row">
                    <b>Name</b>
                    <span>{user.name}</span>
                  </div>
                  <div className="profile-row">
                    <b>Email</b>
                    <span>{user.email}</span>
                  </div>
                </div>
              ) : (
                /* Edit mode */
                <div>
                  <div className="profile-row">
                    <b>User ID</b>
                    <span>{user.id}</span>
                  </div>

                  <div className="edit-form">
                    <label>Name</label>
                    <input
                      value={draft.name}
                      onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                      placeholder="Your name"
                    />

                    <label>Email</label>
                    <input
                      value={draft.email}
                      onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                      placeholder="you@example.com"
                    />

                    <div className="edit-actions">
                      <button
                        className="btn btn-dark"
                        onClick={save}
                        disabled={saving}
                      >
                        {saving ? "Saving..." : "Save"}
                      </button>

                      <button
                        className="btn btn-outline"
                        onClick={cancelEdit}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="muted small">
                      Updates your profile via{" "}
                      <code>PUT /api/v1/users/users/{auth.userId}</code>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/*import { useEffect, useState } from "react";
import { api } from "../api/client";
import { endpoints } from "../api/endpoints";
import { getAuth, isLoggedIn } from "../auth/auth";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Banner from "../components/Banner";

export default function Profile() {
  const nav = useNavigate();
  const auth = getAuth();

  const [user, setUser] = useState(null);
  const [msg, setMsg] = useState({ type: "info", text: "" });

  useEffect(() => {
    if (!isLoggedIn()) nav("/login");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const u = await api.get(endpoints.getUser(auth.userId));
        setUser(u);
      } catch (err) {
        setMsg({ type: "error", text: err.message });
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <Header />

      
      <style>{`
        .profile-card {
          background: #ffffff;
          border: 1px solid rgba(15,23,42,0.12);
          box-shadow: 0 10px 24px rgba(0,0,0,0.12);
          border-radius: 16px;
          padding: 22px;
          max-width: 520px;
        }

        .profile-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 0;
          border-bottom: 1px solid rgba(15,23,42,0.08);
          gap: 12px;
        }

        .profile-row:last-child {
          border-bottom: none;
        }

        .profile-row b {
          color: #0f172a;
          font-weight: 800;
        }

        .profile-row span {
          color: rgba(15,23,42,0.75);
          font-weight: 600;
          word-break: break-all;
          text-align: right;
        }

        .container {
          max-width: 980px;
          margin: 0 auto;
          padding: 24px;
        }
      `}</style>

      <main className="container">
        <h2 className="page-title">Profile</h2>

        <Banner
          type={msg.type}
          message={msg.text}
          onClose={() => setMsg({ type: "info", text: "" })}
        />

        {user ? (
          <div className="panel profile-card">
            <div className="profile-row">
              <b>User ID</b>
              <span>{user.id}</span>
            </div>

            <div className="profile-row">
              <b>Name</b>
              <span>{user.name}</span>
            </div>

            <div className="profile-row">
              <b>Email</b>
              <span>{user.email}</span>
            </div>
          </div>
        ) : (
          <div className="muted">Loading profile...</div>
        )}
      </main>
    </div>
  );
}/*/
