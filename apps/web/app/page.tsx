"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BriefcaseBusiness,
  Building2, CalendarDays, Check, CheckCircle2, ChevronDown,
  CircleHelp, Clock3, Command, Filter, LayoutDashboard, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, Sparkles, Target,
  TrendingUp, Users, Wallet, X, Zap, LoaderCircle, Pencil, Trash2,
  RefreshCw, Mail, LockKeyhole, UserRound, Phone, Globe, ListTodo
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis
} from "recharts";
import {
  apiRequest, CRMUser, CRMDeal, CRMTask, CRMCompany, CRMContact,
  DashboardData
} from "../lib/api";

type Section = "Overview" | "Contacts" | "Companies" | "Deals" | "Activities";
type RowData = Record<string, unknown>;
type FieldConfig = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  placeholder?: string;
};

const stages = [
  { label: "Lead", value: "LEAD" },
  { label: "Qualified", value: "QUALIFIED" },
  { label: "Proposal", value: "PROPOSAL" },
  { label: "Negotiation", value: "NEGOTIATION" },
  { label: "Won", value: "WON" },
  { label: "Lost", value: "LOST" },
];

const taskStatuses = [
  { label: "To do", value: "TODO" },
  { label: "In progress", value: "IN_PROGRESS" },
  { label: "Completed", value: "COMPLETED" },
];

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const stageLabel = (stage: string) =>
  stages.find((item) => item.value === stage)?.label || stage;

const dateLabel = (value: unknown) => {
  if (!value) return "Not scheduled";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "Not scheduled";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

const fieldMap: Record<Section, FieldConfig[]> = {
  Overview: [],
  Companies: [
    { name: "name", label: "Company name", required: true, placeholder: "e.g. Acme Technologies" },
    { name: "industry", label: "Industry", placeholder: "e.g. Technology" },
    { name: "website", label: "Website", placeholder: "https://example.com" },
    { name: "email", label: "Business email", type: "email", placeholder: "hello@example.com" },
    { name: "phone", label: "Phone", placeholder: "+91 98765 43210" },
  ],
  Contacts: [
    { name: "firstName", label: "First name", required: true, placeholder: "First name" },
    { name: "lastName", label: "Last name", required: true, placeholder: "Last name" },
    { name: "email", label: "Email", type: "email", placeholder: "name@example.com" },
    { name: "phone", label: "Phone", placeholder: "+91 98765 43210" },
    { name: "position", label: "Job title", placeholder: "e.g. Sales Manager" },
    { name: "companyId", label: "Company", type: "select", options: [] },
  ],
  Deals: [
    { name: "title", label: "Deal name", required: true, placeholder: "e.g. Enterprise CRM License" },
    { name: "value", label: "Deal value (₹)", type: "number", required: true, placeholder: "250000" },
    { name: "stage", label: "Pipeline stage", type: "select", options: stages },
    { name: "probability", label: "Win probability (%)", type: "number", placeholder: "50" },
    { name: "expectedAt", label: "Expected closing date", type: "date" },
    { name: "companyId", label: "Company", type: "select", options: [] },
  ],
  Activities: [
    { name: "title", label: "Task title", required: true, placeholder: "e.g. Follow up with client" },
    { name: "description", label: "Description", placeholder: "Add task details..." },
    { name: "dueDate", label: "Due date", type: "date" },
  ],
};

const endpoints: Record<Exclude<Section, "Overview">, string> = {
  Companies: "/companies",
  Contacts: "/contacts",
  Deals: "/deals",
  Activities: "/tasks",
};

export default function Home() {
  const [active, setActive] = useState<Section>("Overview");
  const [search, setSearch] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<CRMUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showAuth, setShowAuth] = useState(false);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [companies, setCompanies] = useState<CRMCompany[]>([]);
  const [contacts, setContacts] = useState<CRMContact[]>([]);
  const [deals, setDeals] = useState<CRMDeal[]>([]);
  const [tasks, setTasks] = useState<CRMTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [mobileNav, setMobileNav] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<RowData | null>(null);
  const [formData, setFormData] = useState<RowData>({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (activeToken: string) => {
    setLoading(true);
    setError("");
    try {
      const [dash, companyRows, contactRows, dealRows, taskRows] =
        await Promise.all([
          apiRequest<DashboardData>("/dashboard", { token: activeToken }),
          apiRequest<CRMCompany[]>("/companies", { token: activeToken }),
          apiRequest<CRMContact[]>("/contacts", { token: activeToken }),
          apiRequest<CRMDeal[]>("/deals", { token: activeToken }),
          apiRequest<CRMTask[]>("/tasks", { token: activeToken }),
        ]);

      setDashboard(dash);
      setCompanies(companyRows);
      setContacts(contactRows);
      setDeals(dealRows);
      setTasks(taskRows);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load CRM data.";
      if (message.toLowerCase().includes("token") ||
          message.toLowerCase().includes("authentication")) {
        localStorage.removeItem("clientsphere_token");
        setToken(null);
        setUser(null);
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem("clientsphere_token");
    if (savedToken) {
      setToken(savedToken);
      apiRequest<{ user: CRMUser }>("/auth/me", { token: savedToken })
        .then((result) => {
          setUser(result.user);
          return loadData(savedToken);
        })
        .catch(() => {
          localStorage.removeItem("clientsphere_token");
          setToken(null);
          setUser(null);
        })
        .finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, [loadData]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setError("");
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const body = authMode === "login"
        ? { email: authEmail, password: authPassword }
        : { name: authName, email: authEmail, password: authPassword };

      const result = await apiRequest<{ user: CRMUser; token: string }>(
        endpoint,
        { method: "POST", body }
      );

      localStorage.setItem("clientsphere_token", result.token);
      setToken(result.token);
      setUser(result.user);
      await loadData(result.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem("clientsphere_token");
    setToken(null);
    setUser(null);
    setDashboard(null);
    setCompanies([]);
    setContacts([]);
    setDeals([]);
    setTasks([]);
    setActive("Overview");
  }

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return [];
    const rows: RowData[] =
      active === "Companies" ? companies :
      active === "Contacts" ? contacts :
      active === "Deals" ? deals :
      active === "Activities" ? tasks : [];
    return rows.filter((row) =>
      Object.values(row).some((value) => {
        if (value === null || value === undefined) return false;
        if (typeof value === "object") return false;
        return String(value).toLowerCase().includes(term);
      })
    );
  }, [active, search, companies, contacts, deals, tasks]);

  const currentRows: RowData[] =
    active === "Companies" ? companies :
    active === "Contacts" ? contacts :
    active === "Deals" ? deals :
    active === "Activities" ? tasks : [];

  function openCreate() {
    setEditing(null);
    setFormData(
      active === "Deals" ? { stage: "LEAD", probability: 10 } :
      active === "Activities" ? { status: "TODO" } : {}
    );
    setShowModal(true);
  }

  function openEdit(row: RowData) {
    setEditing(row);
    const copy = { ...row };
    if (copy.expectedAt) copy.expectedAt = String(copy.expectedAt).slice(0, 10);
    if (copy.dueDate) copy.dueDate = String(copy.dueDate).slice(0, 10);
    setFormData(copy);
    setShowModal(true);
  }

  function updateField(name: string, value: string) {
    setFormData((previous) => ({ ...previous, [name]: value }));
  }

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || active === "Overview") return;
    setSaving(true);
    setError("");

    const payload: RowData = { ...formData };
    delete payload.id;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.owner;
    delete payload.company;

    if (active === "Deals") {
      payload.value = Number(payload.value || 0);
      payload.probability = Number(payload.probability || 10);
      if (!payload.companyId) payload.companyId = null;
      if (!payload.expectedAt) payload.expectedAt = null;
    }
    if (active === "Contacts" && !payload.companyId) payload.companyId = null;
    if (active === "Activities" && !payload.dueDate) payload.dueDate = null;

    try {
      const base = endpoints[active as Exclude<Section, "Overview">];
      if (editing?.id) {
        await apiRequest(`${base}/${editing.id}`, {
          method: "PATCH",
          body: payload,
          token,
        });
      } else {
        await apiRequest(base, { method: "POST", body: payload, token });
      }
      setShowModal(false);
      setEditing(null);
      await loadData(currentToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save record.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(row: RowData) {
    if (!token || !row.id) return;
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await apiRequest(`${endpoints[active as Exclude<Section, "Overview">]}/${row.id}`, {
        method: "DELETE",
        token,
      });
      await loadData(currentToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete record.");
    }
  }

  async function toggleTask(task: CRMTask) {
    if (!token) return;
    const nextStatus = task.status === "COMPLETED" ? "TODO" : "COMPLETED";
    try {
      await apiRequest(`/tasks/${task.id}`, {
        method: "PATCH",
        body: { status: nextStatus },
        token,
      });
      await loadData(currentToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task.");
    }
  }

  const navItems = [
    { label: "Overview" as Section, icon: LayoutDashboard },
    { label: "Contacts" as Section, icon: Users },
    { label: "Companies" as Section, icon: Building2 },
    { label: "Deals" as Section, icon: BriefcaseBusiness },
    { label: "Activities" as Section, icon: Activity },
  ];

  const stats = dashboard?.stats;
  const activePipeline = dashboard?.pipeline?.filter(
    (item) => !["WON", "LOST"].includes(item.stage)
  ) || [];

  if (!authReady) {
    return <div className="auth-loading"><LoaderCircle className="spin" size={28} /> Loading ClientSphere...</div>;
  }

  if (!user || !token) {
    if (!showAuth) {
      return (
        <main className="landing-page">
          <nav className="landing-nav">
            <a className="landing-brand" href="/">
              <span className="landing-brand-icon"><Command size={22} /></span>
              <span>client<span>sphere</span></span>
            </a>

            <div className="landing-nav-actions">
              <button className="landing-signin" onClick={() => { setAuthMode("login"); setShowAuth(true); setError(""); }}>
                Sign In
              </button>
              <button className="landing-register" onClick={() => { setAuthMode("register"); setShowAuth(true); setError(""); }}>
                Get Started <ArrowUpRight size={16} />
              </button>
            </div>
          </nav>

          <section className="landing-hero">
            <div className="landing-copy">
              <div className="landing-eyebrow">
                <span className="live-dot" /> THE SMARTER WAY TO GROW
              </div>

              <h1>
                Every customer.
                <br />
                Every opportunity.
                <br />
                <span>One workspace.</span>
              </h1>

              <p>
                Meet ClientSphere — your connected CRM platform to manage
                relationships, organize your sales pipeline and grow your business.
              </p>

              <div className="landing-hero-actions">
                <button className="landing-cta" onClick={() => { setAuthMode("register"); setShowAuth(true); }}>
                  Create your workspace <ArrowUpRight size={18} />
                </button>
                <button className="landing-secondary" onClick={() => { setAuthMode("login"); setShowAuth(true); }}>
                  Sign in to your account
                </button>
              </div>

              <div className="landing-trust">
                <span><CheckCircle2 size={15} /> Customer management</span>
                <span><CheckCircle2 size={15} /> Sales pipeline</span>
                <span><CheckCircle2 size={15} /> Task automation</span>
              </div>
            </div>

            <div className="landing-preview">
              <div className="preview-window">
                <div className="preview-top">
                  <div className="preview-dots"><i /><i /><i /></div>
                  <span>CLIENTSPHERE WORKSPACE</span>
                  <Sparkles size={16} />
                </div>

                <div className="preview-content">
                  <div className="preview-welcome">
                    <div>
                      <small>YOUR BUSINESS OVERVIEW</small>
                      <h2>Good things are growing.</h2>
                    </div>
                    <span className="preview-live">● LIVE</span>
                  </div>

                  <div className="preview-stats">
                    <div><small>Total Contacts</small><strong>2,450</strong><span>Customer relationships</span></div>
                    <div><small>Active Deals</small><strong>128</strong><span>Sales opportunities</span></div>
                  </div>

                  <div className="preview-chart">
                    <div className="preview-chart-heading">
                      <div><small>PERFORMANCE</small><strong>Revenue overview</strong></div>
                      <TrendingUp size={20} />
                    </div>
                    <div className="preview-bars">
                      {[35, 52, 43, 70, 58, 82, 68, 95, 75, 100, 86, 112].map((height, index) => (
                        <div key={index} style={{ height: `${height}px` }} />
                      ))}
                    </div>
                    <div className="preview-months"><span>JAN</span><span>MAR</span><span>MAY</span><span>JUL</span><span>SEP</span><span>DEC</span></div>
                  </div>

                  <div className="preview-bottom">
                    <div><Users size={18} /><span><strong>Contacts</strong><small>Manage relationships</small></span></div>
                    <div><Target size={18} /><span><strong>Sales pipeline</strong><small>Track opportunities</small></span></div>
                    <div><ListTodo size={18} /><span><strong>Activities</strong><small>Stay organized</small></span></div>
                  </div>
                </div>
              </div>
              <div className="preview-float"><Sparkles size={17} /> Everything connected.</div>
            </div>
          </section>

          <section className="landing-features">
            <div className="landing-section-heading">
              <span>ONE PLATFORM. MORE POSSIBILITIES.</span>
              <h2>Everything your team needs to move forward.</h2>
            </div>
            <div className="landing-feature-grid">
              <article><Users size={23} /><h3>Customer relationships</h3><p>Keep customer and contact information organized in one place.</p></article>
              <article><Target size={23} /><h3>Sales pipeline</h3><p>Track deals, monitor progress and manage opportunities.</p></article>
              <article><Activity size={23} /><h3>Business insights</h3><p>Understand your business with a connected dashboard.</p></article>
              <article><CalendarDays size={23} /><h3>Tasks & activities</h3><p>Organize follow-ups and keep important work on track.</p></article>
            </div>
          </section>

          <footer className="landing-footer">
            <a className="landing-brand" href="/">
              <span className="landing-brand-icon"><Command size={18} /></span>
              <span>client<span>sphere</span></span>
            </a>
            <span>© 2026 ClientSphere. Your business, connected.</span>
          </footer>
        </main>
      );
    }

    return (
      <main className="auth-screen">
        <div className="auth-decoration auth-decoration-one" />
        <div className="auth-decoration auth-decoration-two" />
        <section className="auth-card">
          <button className="auth-back" type="button" onClick={() => { setShowAuth(false); setError(""); }}>
            <ArrowDownRight size={15} /> Back to home
          </button>

          <div className="auth-brand">
            <div className="brand-mark"><Command size={22} /></div>
            <span>client<span className="brand-light">sphere</span></span>
          </div>

          <div className="auth-heading">
            <div className="eyebrow"><span className="live-dot" /> YOUR BUSINESS, CONNECTED</div>
            <h1>{authMode === "login" ? "Welcome back." : "Create your workspace."}</h1>
            <p>{authMode === "login" ? "Sign in to continue to your ClientSphere dashboard." : "Start managing your customers and sales pipeline."}</p>
          </div>

          <form onSubmit={handleAuth} className="auth-form">
            {authMode === "register" && (
              <label className="form-label">
                Full name
                <div className="input-with-icon"><UserRound size={17} /><input required value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Your name" /></div>
              </label>
            )}
            <label className="form-label">
              Email address
              <div className="input-with-icon"><Mail size={17} /><input required type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@company.com" /></div>
            </label>
            <label className="form-label">
              Password
              <div className="input-with-icon"><LockKeyhole size={17} /><input required minLength={8} type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 8 characters" /></div>
            </label>
            {error && <div className="error-message">{error}</div>}
            <button className="primary-button auth-submit" disabled={authBusy}>
              {authBusy ? <LoaderCircle className="spin" size={17} /> : null}
              {authMode === "login" ? "Sign in to workspace" : "Create account"}
              {!authBusy && <ArrowUpRight size={17} />}
            </button>
          </form>

          <div className="auth-switch">
            {authMode === "login" ? "New to ClientSphere?" : "Already have an account?"}
            <button onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setError(""); }}>
              {authMode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
          <div className="auth-foot"><span className="footer-status" /> Secure workspace access · ClientSphere 2026</div>
        </section>
      </main>
    );
  }
  const currentUser = user;
  const currentToken = token;

  const titleFor = (section: Section) =>
    section === "Activities" ? "Tasks & Activities" : section;

  function renderDashboard() {
    const totalRevenue = stats?.wonRevenue || 0;
    const pipelineValue = stats?.activePipelineValue || 0;
    const taskCount = stats?.pendingTasks || 0;

    return (
      <>
        <div className="welcome-row">
          <div>
            <div className="eyebrow"><span className="live-dot" /> YOUR BUSINESS AT A GLANCE</div>
            <h1>Good to see you, {currentUser.name.split(" ")[0]} <span className="wave">✦</span></h1>
            <p className="page-subtitle">Here&apos;s what&apos;s happening with your business today.</p>
          </div>
          <div className="welcome-actions">
            <button className="secondary-button" onClick={() => loadData(currentToken)}><RefreshCw size={15} /> Refresh data</button>
            <button className="primary-button" onClick={() => { setActive("Deals"); openCreate(); }}><Plus size={17} /> Create deal</button>
          </div>
        </div>

        <div className="stats-grid">
          <StatCard icon={<Wallet size={19} />} title="Won revenue" value={currency(totalRevenue)} note="Total closed-won deals" color="cyan" />
          <StatCard icon={<Target size={19} />} title="Active deals" value={String(stats?.activeDeals || 0)} note="Open opportunities" color="blue" />
          <StatCard icon={<Users size={19} />} title="Total contacts" value={String(stats?.contacts || 0)} note="People in your CRM" color="purple" />
          <StatCard icon={<Building2 size={19} />} title="Companies" value={String(stats?.companies || 0)} note="Organizations tracked" color="green" />
        </div>

        <div className="dashboard-grid">
          <section className="panel revenue-panel">
            <div className="panel-heading">
              <div><div className="panel-kicker">SALES PERFORMANCE</div><h2>Pipeline overview</h2><p className="panel-description">Value of your active opportunities.</p></div>
              <span className="live-data-pill">LIVE DATA</span>
            </div>
            <div className="revenue-summary"><strong>{currency(pipelineValue)}</strong><span className="muted">active pipeline value</span></div>
            <div className="pipeline-list dashboard-pipeline">
              {activePipeline.map((item) => {
                const amount = item._sum.value || 0;
                const max = Math.max(...activePipeline.map((stage) => stage._sum.value || 0), 1);
                const colors: Record<string, string> = {
                  LEAD: "var(--cyan)", QUALIFIED: "var(--blue)",
                  PROPOSAL: "var(--purple)", NEGOTIATION: "var(--green)",
                };
                return (
                  <div className="pipeline-item" key={item.stage}>
                    <div className="pipeline-meta"><span>{stageLabel(item.stage)}</span><strong>{currency(amount)}</strong></div>
                    <div className="pipeline-track"><div style={{ width: `${Math.max(4, amount / max * 100)}%`, background: colors[item.stage] || "var(--cyan)" }} /></div>
                    <div className="pipeline-foot"><span>{item._count.id} deals</span><span>{max ? Math.round(amount / max * 100) : 0}%</span></div>
                  </div>
                );
              })}
              {activePipeline.length === 0 && <div className="empty-state">No active pipeline data yet. Create your first deal.</div>}
            </div>
            <button className="text-link" onClick={() => setActive("Deals")}>Explore pipeline <ArrowUpRight size={14} /></button>
          </section>

          <section className="panel pipeline-panel">
            <div className="panel-heading">
              <div><div className="panel-kicker">WORKSPACE HEALTH</div><h2>CRM snapshot</h2><p className="panel-description">Your current workspace activity.</p></div>
              <Activity size={19} className="muted-icon" />
            </div>
            <div className="snapshot-list">
              <div><span><Building2 size={16} /> Companies</span><strong>{stats?.companies || 0}</strong></div>
              <div><span><Users size={16} /> Contacts</span><strong>{stats?.contacts || 0}</strong></div>
              <div><span><BriefcaseBusiness size={16} /> Won deals</span><strong>{stats?.wonDeals || 0}</strong></div>
              <div><span><ListTodo size={16} /> Pending tasks</span><strong>{taskCount}</strong></div>
            </div>
            <button className="text-link" onClick={() => setActive("Activities")}>Manage activities <ArrowUpRight size={14} /></button>
          </section>
        </div>

        <div className="lower-grid">
          <section className="panel deals-panel">
            <div className="panel-heading deals-heading">
              <div><div className="panel-kicker">YOUR OPPORTUNITIES</div><h2>Recent deals</h2><p className="panel-description">Latest opportunities from your CRM.</p></div>
              <button className="small-action" onClick={() => setActive("Deals")}>View all <ArrowUpRight size={14} /></button>
            </div>
            <div className="table-scroll">
              <table className="deals-table">
                <thead><tr><th>DEAL NAME</th><th>VALUE</th><th>STAGE</th><th>COMPANY</th></tr></thead>
                <tbody>
                  {(dashboard?.recentDeals || []).slice(0, 6).map((deal) => (
                    <tr key={deal.id}>
                      <td><div className="deal-name-cell"><div className="company-avatar teal">{deal.title.slice(0, 1).toUpperCase()}</div><div><strong>{deal.title}</strong><small>{deal.owner?.name || "Unassigned"}</small></div></div></td>
                      <td className="deal-value">{currency(deal.value)}</td>
                      <td><span className={`stage-badge ${deal.stage.toLowerCase()}`}>{stageLabel(deal.stage)}</span></td>
                      <td>{deal.company?.name || "—"}</td>
                    </tr>
                  ))}
                  {(!dashboard?.recentDeals || dashboard.recentDeals.length === 0) && <tr><td colSpan={4} className="empty-state">No deals yet. Create your first opportunity.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel tasks-panel">
            <div className="panel-heading">
              <div><div className="panel-kicker">STAY ON TRACK</div><h2>Upcoming tasks</h2><p className="panel-description">Your next actions.</p></div>
              <button className="more-button" onClick={() => setActive("Activities")}><MoreHorizontal size={20} /></button>
            </div>
            <div className="task-list">
              {(dashboard?.upcomingTasks || []).slice(0, 5).map((task) => (
                <div className={`task-item ${task.status === "COMPLETED" ? "task-done" : ""}`} key={task.id}>
                  <button className={`task-check ${task.status === "COMPLETED" ? "checked" : ""}`} onClick={() => toggleTask(task)} aria-label="Toggle task">
                    {task.status === "COMPLETED" && <Check size={13} />}
                  </button>
                  <div className="task-content"><strong>{task.title}</strong><small><Clock3 size={12} /> {dateLabel(task.dueDate)}</small></div>
                </div>
              ))}
              {(!dashboard?.upcomingTasks || dashboard.upcomingTasks.length === 0) && <div className="empty-state">No upcoming tasks.</div>}
            </div>
            <button className="text-link task-link" onClick={() => { setActive("Activities"); openCreate(); }}><Plus size={15} /> Add a task</button>
          </section>
        </div>
      </>
    );
  }

  function renderResource() {
    const rows = search.trim() ? filteredRows : currentRows;
    const columns: Record<Exclude<Section, "Overview">, { key: string; label: string; render?: (row: RowData) => ReactNode }[]> = {
      Companies: [
        { key: "name", label: "COMPANY" },
        { key: "industry", label: "INDUSTRY" },
        { key: "email", label: "EMAIL" },
        { key: "phone", label: "PHONE" },
        { key: "website", label: "WEBSITE" },
      ],
      Contacts: [
        { key: "firstName", label: "CONTACT", render: (row) => <div className="deal-name-cell"><div className="owner-avatar teal">{initials(`${row.firstName || ""} ${row.lastName || ""}`)}</div><div><strong>{String(row.firstName || "")} {String(row.lastName || "")}</strong><small>{String(row.position || "Contact")}</small></div></div> },
        { key: "email", label: "EMAIL" },
        { key: "phone", label: "PHONE" },
        { key: "company", label: "COMPANY", render: (row) => (row.company as { name?: string } | null)?.name || "—" },
      ],
      Deals: [
        { key: "title", label: "DEAL" },
        { key: "value", label: "VALUE", render: (row) => currency(Number(row.value || 0)) },
        { key: "stage", label: "STAGE", render: (row) => <span className={`stage-badge ${String(row.stage).toLowerCase()}`}>{stageLabel(String(row.stage || ""))}</span> },
        { key: "probability", label: "PROBABILITY", render: (row) => `${Number(row.probability || 0)}%` },
        { key: "company", label: "COMPANY", render: (row) => (row.company as { name?: string } | null)?.name || "—" },
      ],
      Activities: [
        { key: "title", label: "TASK" },
        { key: "description", label: "DESCRIPTION" },
        { key: "dueDate", label: "DUE DATE", render: (row) => dateLabel(row.dueDate) },
        { key: "status", label: "STATUS", render: (row) => <span className={`stage-badge ${String(row.status).toLowerCase()}`}>{String(row.status).replace("_", " ")}</span> },
      ],
    };

    const currentColumns = columns[active as Exclude<Section, "Overview">];

    return (
      <>
        <div className="welcome-row">
          <div>
            <div className="eyebrow"><span className="live-dot" /> WORKSPACE MANAGEMENT</div>
            <h1>{titleFor(active)}</h1>
            <p className="page-subtitle">Manage your {active === "Activities" ? "tasks and follow-ups" : active.toLowerCase()} in one place.</p>
          </div>
          <div className="welcome-actions">
            <button className="secondary-button" onClick={() => loadData(currentToken)}><RefreshCw size={15} /> Refresh</button>
            <button className="primary-button" onClick={openCreate}><Plus size={17} /> Add {active === "Activities" ? "task" : active.slice(0, -1)}</button>
          </div>
        </div>

        <div className="resource-summary">
          <div><span className="resource-summary-icon"><Activity size={18} /></span><div><strong>{currentRows.length}</strong><small>Total records</small></div></div>
          <div><span className="resource-summary-icon"><Search size={18} /></span><div><strong>{rows.length}</strong><small>{search.trim() ? "Matching records" : "Currently displayed"}</small></div></div>
          <div><span className="resource-summary-icon"><CheckCircle2 size={18} /></span><div><strong>{active === "Activities" ? tasks.filter((task) => task.status === "COMPLETED").length : active === "Deals" ? deals.filter((deal) => deal.stage === "WON").length : "—"}</strong><small>{active === "Activities" ? "Completed tasks" : active === "Deals" ? "Won deals" : "Workspace records"}</small></div></div>
        </div>

        <section className="panel resource-panel">
          <div className="resource-toolbar">
            <div><h2>{titleFor(active)} directory</h2><p className="panel-description">Search, update and organize your records.</p></div>
            <label className="resource-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${active.toLowerCase()}...`} /></label>
          </div>
          <div className="table-scroll">
            <table className="deals-table resource-table">
              <thead><tr>{currentColumns.map((column) => <th key={column.key}>{column.label}</th>)}<th>ACTIONS</th></tr></thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={String(row.id || index)}>
                    {currentColumns.map((column) => (
                      <td key={column.key}>
                        {column.render ? column.render(row) : String(row[column.key] ?? "—")}
                      </td>
                    ))}
                    <td>
                      <div className="row-actions">
                        {active === "Activities" && (
                          <button className="row-action-button" title="Toggle completion" onClick={() => toggleTask(row as unknown as CRMTask)}>
                            <CheckCircle2 size={15} />
                          </button>
                        )}
                        <button className="row-action-button" title="Edit" onClick={() => openEdit(row)}><Pencil size={15} /></button>
                        <button className="row-action-button danger" title="Delete" onClick={() => deleteRecord(row)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={currentColumns.length + 1} className="empty-state">
                    {search.trim() ? "No records match your search." : `No ${active.toLowerCase()} found. Add your first record to get started.`}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="table-footer"><span>Showing <strong>{rows.length}</strong> of <strong>{currentRows.length}</strong> records</span><span>Synced with your workspace</span></div>
        </section>
      </>
    );
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Command size={21} strokeWidth={2.6} /></div>
          <span>client<span className="brand-light">sphere</span></span>
          <button className="mobile-close" onClick={() => setMobileNav(false)}><X size={19} /></button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-icon">{initials(user.name).slice(0, 1)}</div>
          <div className="workspace-text"><strong>{user.name}</strong><small>{user.role.replace("_", " ")} workspace</small></div>
          <ChevronDown size={16} />
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          {navItems.map((item) => (
            <button key={item.label} onClick={() => { setActive(item.label); setSearch(""); setMobileNav(false); }} className={`nav-item ${active === item.label ? "active" : ""}`}>
              <item.icon size={18} /><span>{item.label === "Activities" ? "Tasks & Activities" : item.label}</span>
              {item.label === "Deals" && <span className="nav-count">{deals.length}</span>}
            </button>
          ))}
        </nav>

        <div className="nav-label nav-label-spaced">MANAGEMENT</div>
        <nav className="main-nav">
          <button className={`nav-item ${active === "Overview" ? "active" : ""}`} onClick={() => setActive("Overview")}><TrendingUp size={18} /><span>Reports & Analytics</span></button>
          <button className="nav-item" onClick={() => setError("Workflow automation is planned for the next module.")}><Zap size={18} /><span>Workflows</span><span className="new-pill">NEXT</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon"><Sparkles size={17} /></div>
            <strong>ClientSphere insights</strong>
            <p>Your customer relationships, organized in one workspace.</p>
            <button onClick={() => setActive("Overview")}>Explore dashboard <ArrowUpRight size={14} /></button>
          </div>
          <button className="nav-item" onClick={() => setError("Contact your workspace administrator for support.")}><CircleHelp size={18} /><span>Help & Support</span></button>
          <button className="nav-item" onClick={() => setError(`Signed in as ${user.email}`)}><Settings size={18} /><span>Account details</span></button>
          <div className="profile">
            <div className="profile-avatar">{initials(user.name)}</div>
            <div className="profile-info"><strong>{user.name}</strong><small>{user.role.replace("_", " ")}</small></div>
            <button className="icon-button" onClick={logout} title="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      {mobileNav && <button className="mobile-overlay" onClick={() => setMobileNav(false)} aria-label="Close menu" />}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" onClick={() => setMobileNav(true)}><Menu size={21} /></button>
            <div className="breadcrumb">Workspace <span>/</span> <strong>{titleFor(active)}</strong></div>
          </div>
          <div className="topbar-right">
            <label className="global-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records..." /><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" onClick={() => loadData(currentToken)} title="Refresh"><Bell size={19} /><i /></button>
            <button className="secondary-button" onClick={logout} title="Sign out"><LogOut size={16} /> Sign Out</button>
          </div>
        </header>

        <div className="content">
          {error && <div className="global-error"><span>{error}</span><button onClick={() => setError("")}><X size={16} /></button></div>}
          {loading && <div className="loading-strip"><LoaderCircle size={15} className="spin" /> Syncing workspace data...</div>}
          {active === "Overview" ? renderDashboard() : renderResource()}
          <footer className="footer"><span>© 2026 ClientSphere. All rights reserved.</span><span><span className="footer-status" /> Connected to your CRM API <span className="footer-divider">·</span> Built for better relationships.</span></footer>
        </div>
      </section>

      {showModal && (
        <div className="modal-backdrop" onClick={() => !saving && setShowModal(false)}>
          <form className="deal-modal resource-modal" onSubmit={saveRecord} onClick={(event) => event.stopPropagation()}>
            <div className="modal-top">
              <div className="modal-icon"><Plus size={20} /></div>
              <button type="button" className="icon-button" onClick={() => setShowModal(false)}><X size={19} /></button>
            </div>
            <div className="modal-title"><h2>{editing ? "Update" : "Create"} {active === "Activities" ? "task" : active.slice(0, -1)}</h2><p>Enter the details below to {editing ? "update this" : "add a new"} record.</p></div>
            <div className="modal-fields">
              {fieldMap[active].map((field) => {
                const options = field.name === "companyId"
                  ? companies.map((company) => ({ label: company.name, value: company.id }))
                  : field.options || [];
                return (
                  <label className="form-label" key={field.name}>
                    {field.label}
                    {field.type === "select" ? (
                      <select
                        value={String(formData[field.name] ?? "")}
                        onChange={(event) => updateField(field.name, event.target.value)}
                      >
                        <option value="">Select {field.label.toLowerCase()}</option>
                        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                    ) : (
                      <input
                        type={field.type || "text"}
                        required={field.required}
                        min={field.type === "number" ? "0" : undefined}
                        value={String(formData[field.name] ?? "")}
                        onChange={(event) => updateField(field.name, event.target.value)}
                        placeholder={field.placeholder}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />}
                {saving ? "Saving..." : editing ? "Save changes" : "Create record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function StatCard({
  icon, title, value, note, color
}: {
  icon: ReactNode;
  title: string;
  value: string;
  note: string;
  color: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top"><div className={`stat-icon ${color}`}>{icon}</div><MoreHorizontal size={18} className="muted-icon" /></div>
      <div className="stat-title">{title}</div>
      <div className="stat-bottom"><strong>{value}</strong></div>
      <div className="stat-note">{note}</div>
    </div>
  );
}
