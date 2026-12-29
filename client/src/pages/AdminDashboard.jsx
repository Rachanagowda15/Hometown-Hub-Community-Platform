import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./AdminDashboard.css";

const API = "/api";
const token = () => localStorage.getItem("token");
const headers = (json = false) => ({
  Authorization: `Bearer ${token()}`,
  ...(json ? { "Content-Type": "application/json" } : {}),
});

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function AdminDashboard() {
  const [overview, setOverview] = useState({});
  const [communities, setCommunities] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [taxonomy, setTaxonomy] = useState({});

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [stats, communityData, membershipData, userData, reportData] = await Promise.all([
        request("/admin/overview", { headers: headers() }),
        request("/admin/communities", { headers: headers() }),
        request("/admin/memberships/pending", { headers: headers() }),
        request("/admin/users", { headers: headers() }),
        request("/reports", { headers: headers() }),
      ]);
      setOverview(stats.overview || {});
      setCommunities(communityData.communities || []);
      setMemberships(membershipData.memberships || []);
      setUsers(userData.users || []);
      setReports(reportData.reports || []);
      const nextTaxonomy = {};
      (communityData.communities || []).forEach(c => {
        nextTaxonomy[c._id] = { category: c.category || "General", tags: (c.tags || []).join(", "), rules: c.rules || "" };
      });
      setTaxonomy(nextTaxonomy);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (key, fn, successText) => {
    setBusy(key); setMessage(""); setError("");
    try { await fn(); setMessage(successText); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusy(""); }
  };

  const reviewCommunity = (id, action) => act(`community-${id}`, () => request(`/communities/admin/${id}/${action}`, { method: "PATCH", headers: headers(true), body: JSON.stringify({}) }), action === "approve" ? "Community approved successfully." : "Community rejected successfully.");
  const reviewMembership = (id, action) => act(`membership-${id}`, () => request(`/admin/memberships/${id}/${action}`, { method: "PATCH", headers: headers(true), body: JSON.stringify({}) }), action === "approve" ? "Membership approved successfully." : "Membership rejected successfully.");
  const updateUser = (id, payload) => act(`user-${id}`, () => request(`/admin/users/${id}/${"isActive" in payload ? "status" : "role"}`, { method: "PATCH", headers: headers(true), body: JSON.stringify(payload) }), "User account updated successfully.");
  const updateReport = (id, status) => act(`report-${id}`, () => request(`/reports/${id}/status`, { method: "PATCH", headers: headers(true), body: JSON.stringify({ status, resolutionNote: "Reviewed by platform administrator." }) }), "Report status updated.");
  const saveTaxonomy = (community) => {
    const value = taxonomy[community._id] || {};
    const tags = (value.tags || "").split(",").map(t => t.trim()).filter(Boolean);
    return act(`taxonomy-${community._id}`, () => request(`/admin/communities/${community._id}/taxonomy`, { method: "PATCH", headers: headers(true), body: JSON.stringify({ category: value.category, tags, rules: value.rules || "" }) }), "Community category, tags and guidelines saved.");
  };

  const visibleCommunities = useMemo(() => communities.filter(c => {
    const matchesStatus = statusFilter === "all" || c.approvalStatus === statusFilter;
    const q = search.toLowerCase();
    return matchesStatus && (!q || `${c.name} ${c.location} ${c.category}`.toLowerCase().includes(q));
  }), [communities, search, statusFilter]);

  const statCards = [
    ["Registered users", overview.totalUsers ?? 0, "👥"],
    ["Active users", overview.activeUsers ?? 0, "🟢"],
    ["Daily active users", overview.dailyActiveUsers ?? 0, "📈"],
    ["Approved communities", overview.approvedCommunities ?? 0, "🏘️"],
    ["Pending communities", overview.pendingCommunities ?? 0, "🕒"],
    ["Pending member requests", overview.pendingMemberships ?? 0, "🙋"],
    ["Posts published", overview.totalPosts ?? 0, "📝"],
    ["Community events", overview.totalEvents ?? 0, "📅"],
    ["Open abuse reports", overview.pendingReports ?? 0, "🚩"],
    ["Event participation", `${overview.eventParticipationRate ?? 0}%`, "🎟️"],
    ["Post interactions / post", overview.postEngagementRate ?? 0, "💬"],
    ["Community growth (30d)", `${overview.communityGrowthRate ?? 0}%`, "🌱"],
  ];

  if (loading) return <div className="admin-shell"><div className="admin-loading">Loading platform administration…</div></div>;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div><Link to="/dashboard" className="admin-back">← Back to dashboard</Link><p className="admin-eyebrow">HOMETOWN HUB · CONTROL CENTRE</p><h1>Platform administration</h1><p>Review communities, support local moderators and monitor platform activity.</p></div>
        <button className="admin-refresh" onClick={load}>↻ Refresh data</button>
      </header>
      <main className="admin-main">
        {message && <div className="admin-alert success">{message}</div>}
        {error && <div className="admin-alert error">{error}</div>}

        <section className="admin-section"><div className="admin-section-title"><div><span>PLATFORM HEALTH</span><h2>Community overview</h2></div><p>Live counts from the MongoDB database</p></div>
          <div className="admin-stats">{statCards.map(([label, value, icon]) => <article className="admin-stat" key={label}><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></article>)}</div>
        </section>

        <section className="admin-section"><div className="admin-section-title"><div><span>COMMUNITY GOVERNANCE</span><h2>Community creation requests</h2></div><p>Approve or reject new city and village communities.</p></div>
          <div className="admin-list">{communities.filter(c => c.approvalStatus === "pending").length === 0 ? <div className="admin-empty">No community requests are waiting for approval.</div> : communities.filter(c => c.approvalStatus === "pending").map(c => <article className="admin-row" key={c._id}><div className="admin-row-main"><h3>{c.name}</h3><p>📍 {c.location} · {c.locationType} · {c.category}</p><p>{c.description}</p><small>Submitted by {c.createdBy?.name || "Community creator"}</small></div><div className="admin-actions"><button disabled={busy === `community-${c._id}`} className="admin-btn approve" onClick={() => reviewCommunity(c._id, "approve")}>Approve</button><button disabled={busy === `community-${c._id}`} className="admin-btn danger" onClick={() => reviewCommunity(c._id, "reject")}>Reject</button></div></article>)}</div>
        </section>

        <section className="admin-section"><div className="admin-section-title"><div><span>MEMBERSHIP MANAGEMENT</span><h2>Pending member requests</h2></div><p>Review requests across all communities.</p></div>
          <div className="admin-list">{memberships.length === 0 ? <div className="admin-empty">No pending membership requests.</div> : memberships.map(m => <article className="admin-row" key={m._id}><div className="admin-row-main"><h3>{m.user?.name || "Community member"}</h3><p>{m.user?.email || ""} · 📍 {m.user?.hometown || "Hometown not provided"}</p><small>Request to join <b>{m.community?.name || "Community"}</b> · {m.community?.location || ""}</small></div><div className="admin-actions"><button disabled={busy === `membership-${m._id}`} className="admin-btn approve" onClick={() => reviewMembership(m._id, "approve")}>Approve</button><button disabled={busy === `membership-${m._id}`} className="admin-btn danger" onClick={() => reviewMembership(m._id, "reject")}>Reject</button></div></article>)}</div>
        </section>

        <section className="admin-section"><div className="admin-section-title"><div><span>DISCOVERY & TAXONOMY</span><h2>Manage categories and tags</h2></div><p>Keep community topics organised and searchable.</p></div>
          <div className="admin-toolbar"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search communities…"/><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select></div>
          <div className="admin-list">{visibleCommunities.map(c => <article className="admin-row taxonomy-row" key={c._id}><div className="admin-row-main"><h3>{c.name} <span className={`admin-status ${c.approvalStatus}`}>{c.approvalStatus}</span></h3><p>📍 {c.location} · {c.locationType} · {c.memberCount || 0} members</p><div className="taxonomy-fields"><label>Category<input value={taxonomy[c._id]?.category || ""} onChange={e => setTaxonomy(old => ({ ...old, [c._id]: { ...old[c._id], category: e.target.value } }))}/></label><label>Tags (comma-separated)<input value={taxonomy[c._id]?.tags || ""} onChange={e => setTaxonomy(old => ({ ...old, [c._id]: { ...old[c._id], tags: e.target.value } }))}/></label><label>Community rules / guidelines<input value={taxonomy[c._id]?.rules || ""} onChange={e => setTaxonomy(old => ({ ...old, [c._id]: { ...old[c._id], rules: e.target.value } }))}/></label></div></div><button className="admin-btn secondary" disabled={busy === `taxonomy-${c._id}`} onClick={() => saveTaxonomy(c)}>Save taxonomy</button></article>)}{visibleCommunities.length === 0 && <div className="admin-empty">No matching communities.</div>}</div>
        </section>

        <section className="admin-section"><div className="admin-section-title"><div><span>ACCOUNT & MODERATOR CONTROL</span><h2>Users and moderators</h2></div><p>Manage platform roles and account access.</p></div>
          <div className="admin-user-grid">{users.map(user => <article className="admin-user" key={user._id}><div><h3>{user.name}</h3><p>{user.email}</p><small>{user.hometown} · {user.hometownType}</small></div><div className="admin-user-controls"><span className={`admin-status ${user.isActive ? "approved" : "rejected"}`}>{user.isActive ? "Active" : "Inactive"}</span><select value={user.role} disabled={busy === `user-${user._id}`} onChange={e => updateUser(user._id, { role: e.target.value })}><option value="user">User</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select><button className="admin-btn secondary" disabled={busy === `user-${user._id}`} onClick={() => updateUser(user._id, { isActive: !user.isActive })}>{user.isActive ? "Deactivate" : "Activate"}</button></div></article>)}</div>
        </section>

        <section className="admin-section"><div className="admin-section-title"><div><span>TRUST & SAFETY</span><h2>Abuse reports and disputes</h2></div><p>Track reports and record moderation outcomes.</p></div>
          <div className="admin-list">{reports.length === 0 ? <div className="admin-empty">No abuse reports have been submitted.</div> : reports.map(r => <article className="admin-row" key={r._id}><div className="admin-row-main"><h3>{r.reason.replaceAll("_", " ")} <span className={`admin-status ${r.status === "resolved" ? "approved" : r.status === "dismissed" ? "rejected" : "pending"}`}>{r.status.replaceAll("_", " ")}</span></h3><p>Target: {r.targetType} · Reported by {r.reportedBy?.name || "User"}</p><p>{r.description || "No additional description."}</p><small>{new Date(r.createdAt).toLocaleString()}</small></div><div className="admin-actions report-actions"><button className="admin-btn secondary" disabled={busy === `report-${r._id}`} onClick={() => updateReport(r._id, "under_review")}>Review</button><button className="admin-btn approve" disabled={busy === `report-${r._id}`} onClick={() => updateReport(r._id, "resolved")}>Resolve</button><button className="admin-btn danger" disabled={busy === `report-${r._id}`} onClick={() => updateReport(r._id, "dismissed")}>Dismiss</button></div></article>)}</div>
        </section>
        <footer className="admin-footnote">Hometown Hub · Platform administration · Community activity metrics are calculated from stored application records.</footer>
      </main>
    </div>
  );
}

export default AdminDashboard;
