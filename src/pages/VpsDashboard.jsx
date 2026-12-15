import { useEffect, useState } from "react";
import {
  Activity,
  Cpu,
  RefreshCw,
  Globe,
  GitBranch,
  Clock,
  AlertTriangle,
  Server,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { useAuth } from "../context/AuthContext";
import cx from "../lib/cx";
import { currentIdToken } from "../lib/firebase";
import { useSeo } from "../lib/seo";

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 ? 0 : 1)} ${units[i]}`;
}

function formatUptime(seconds) {
  if (!seconds && seconds !== 0) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function Bar({ value, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
      <div
        className="h-full rounded-full bg-forest transition-[width] duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, note, tone = "forest" }) {
  return (
    <div className="rounded-[11px] border border-line bg-surface p-3.5">
      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
        <Icon size={12} className={tone === "terra" ? "text-terra" : "text-sage-strong"} />
        {label}
      </div>
      <p className="mt-1.5 text-[15px] leading-tight font-bold tracking-[-0.01em] text-ink sm:text-[17px]">
        {value}
      </p>
      {note ? <p className="mt-0.5 line-clamp-2 text-[10.5px] text-muted">{note}</p> : null}
    </div>
  );
}

export default function VpsDashboard() {
  useSeo({
    title: "Trip Dashboard and Planner Status",
    description: "The trip dashboard: schedule, budget, checklist and alerts in one place.",
    path: "/dashboard",
    private: true,
  });

  const { user } = useAuth();
  const ownerEmails = String(import.meta.env.VITE_OWNER_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const isOwner =
    ownerEmails.length === 0 ||
    ownerEmails.includes(String(user?.email || "").toLowerCase());
  const [health, setHealth] = useState(null);
  const [vps, setVps] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!isOwner) {
      setError("This dashboard is restricted to the site owner.");
      setLoading(false);
      return;
    }
    setRefreshing(true);
    setError(null);
    try {
      const token = await currentIdToken();
      const headers = token ? { authorization: `Bearer ${token}` } : {};
      const [hRes, vRes] = await Promise.all([
        fetch("/api/health", { headers }),
        fetch("/api/admin/vps", { headers }),
      ]);
      if (!hRes.ok) throw new Error(`health ${hRes.status}`);
      if (vRes.status === 403) throw new Error("This dashboard is restricted to the site owner.");
      if (!vRes.ok) throw new Error(`vps ${vRes.status}`);
      setHealth(await hRes.json());
      setVps(await vRes.json());
    } catch (e) {
      setError(e.message || "Failed to load");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const providers = health?.providers || {};

  if (!isOwner) {
    return (
      <section className="mx-auto max-w-[640px] px-5 py-16 text-center">
        <h1 className="text-[20px] font-bold text-ink">Access denied</h1>
        <p className="mt-2 text-[13px] text-muted">
          This dashboard is restricted to the site owner.
        </p>
      </section>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="VPS dashboard"
        title="Server status,"
        accent="usage and preview."
        description="Live view of the VPS: health, resources, deploy info, API usage and a preview of the site. Refreshes every 30 seconds."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "VPS dashboard" }]}
        action={
          <Button variant="secondary" size="sm" onClick={load} disabled={refreshing}>
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} /> Refresh
          </Button>
        }
      />

      <section className="mx-auto max-w-[1460px] px-5 py-6 lg:px-8">
        {error ? (
          <div className="mb-5 flex items-center gap-2 rounded-[10px] border border-terra/40 bg-terra-soft/40 px-3 py-2 text-[12px] text-terra">
            <AlertTriangle size={14} /> {error}
          </div>
        ) : null}

        {/* Health */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <StatCard
            icon={Activity}
            label="API health"
            value={health?.ok ? "Online" : loading ? "…" : "Offline"}
            note={health?.time ? new Date(health.time).toLocaleString() : "—"}
            tone={health?.ok ? "forest" : "terra"}
          />
          <StatCard
            icon={Server}
            label="Firestore"
            value={health?.firestore || "—"}
            note={health?.backend || "—"}
          />
          <StatCard
            icon={Globe}
            label="Auth"
            value={health?.auth || "—"}
            note={providers.places || "—"}
          />
          <StatCard
            icon={Activity}
            label="SerpApi hotels"
            value={providers?.hotels?.serpapi || "—"}
            note={`amadeus: ${providers?.hotels?.amadeus || "—"}`}
          />
        </div>

        {/* System metrics */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
            <h2 className="h-panel flex items-center gap-1.5">
              <Cpu size={14} className="text-sage-strong" /> System
            </h2>
            {vps ? (
              <div className="mt-3 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-muted">CPU load (1m)</span>
                    <span className="font-semibold text-ink">
                      {vps.cpu.load1.toFixed(2)} / {vps.cpu.cores} cores
                    </span>
                  </div>
                  <Bar value={vps.cpu.load1} max={vps.cpu.cores} />
                  <p className="mt-1 text-[10.5px] text-muted">
                    {vps.cpu.model} · {vps.cpu.cores} cores
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-muted">Memory</span>
                    <span className="font-semibold text-ink">
                      {formatBytes(vps.memory.usedBytes)} / {formatBytes(vps.memory.totalBytes)}
                    </span>
                  </div>
                  <Bar value={vps.memory.usedBytes} max={vps.memory.totalBytes} />
                </div>
                {vps.disk ? (
                  <div>
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-muted">Disk (/)</span>
                      <span className="font-semibold text-ink">
                        {formatBytes(vps.disk.usedBytes)} / {formatBytes(vps.disk.totalBytes)}
                      </span>
                    </div>
                    <Bar value={vps.disk.usedBytes} max={vps.disk.totalBytes} />
                    <p className="mt-1 text-[10.5px] text-muted">
                      {formatBytes(vps.disk.freeBytes)} free
                    </p>
                  </div>
                ) : null}
                <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                  <div>
                    <p className="text-muted">Host uptime</p>
                    <p className="font-semibold text-ink">{formatUptime(vps.host.uptimeSeconds)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Process uptime</p>
                    <p className="font-semibold text-ink">{formatUptime(vps.process.uptimeSeconds)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Node</p>
                    <p className="font-semibold text-ink">{vps.host.nodeVersion}</p>
                  </div>
                  <div>
                    <p className="text-muted">Platform</p>
                    <p className="font-semibold text-ink">{vps.host.platform}</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[12px] text-muted">Loading…</p>
            )}
          </div>

          {/* Deploy info */}
          <div className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
            <h2 className="h-panel flex items-center gap-1.5">
              <GitBranch size={14} className="text-sage-strong" /> Deploy
            </h2>
            {vps ? (
              <div className="mt-3 space-y-3 text-[12px]">
                <div>
                  <p className="text-muted">Commit</p>
                  <p className="font-mono text-[11.5px] font-semibold text-ink">
                    {vps.deploy.commit ? vps.deploy.commit.slice(0, 12) : "—"}
                  </p>
                  <p className="text-[11px] text-muted">{vps.deploy.commitMessage || ""}</p>
                </div>
                <div>
                  <p className="text-muted">Branch</p>
                  <p className="font-semibold text-ink">{vps.deploy.branch || "—"}</p>
                </div>
                <div>
                  <p className="text-muted">Committed</p>
                  <p className="font-semibold text-ink">
                    {vps.deploy.commitDate ? new Date(vps.deploy.commitDate).toLocaleString() : "—"}
                  </p>
                </div>
                {vps.pm2 ? (
                  <div className="rounded-[8px] border border-line bg-ground/50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ink">pm2: yathrao</span>
                      <Badge tone={vps.pm2.status === "online" ? "sage" : "terra"}>
                        {vps.pm2.status}
                      </Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[10.5px] text-muted">
                      <span>PID {vps.pm2.pid}</span>
                      <span>{vps.pm2.execMode}</span>
                      <span>restarts {vps.pm2.restarts}</span>
                      <span>{formatBytes(vps.pm2.memoryBytes)}</span>
                    </div>
                  </div>
                ) : null}
                <div>
                  <p className="text-muted">Process RSS</p>
                  <p className="font-semibold text-ink">{formatBytes(vps.process.rssBytes)}</p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[12px] text-muted">Loading…</p>
            )}
          </div>
        </div>

        {/* Website preview */}
        <div className="mt-5 rounded-[12px] border border-line bg-surface p-4 sm:p-5">
          <h2 className="h-panel flex items-center gap-1.5">
            <Globe size={14} className="text-sage-strong" /> Website preview
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            Live preview of the deployed site.
          </p>
          <div className="mt-3 overflow-hidden rounded-[10px] border border-line bg-ground">
            <iframe
              title="Yathrao site preview"
              src="https://yathrao.com"
              className="h-[420px] w-full sm:h-[560px]"
              loading="lazy"
            />
          </div>
        </div>

        {/* API usage */}
        <div className="mt-5 rounded-[12px] border border-line bg-surface p-4 sm:p-5">
          <h2 className="h-panel flex items-center gap-1.5">
            <Clock size={14} className="text-sage-strong" /> Recent API usage
          </h2>
          {vps?.usage?.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-3">Provider</th>
                    <th className="py-1 pr-3">Endpoint</th>
                    <th className="py-1 pr-3">Status</th>
                    <th className="py-1 pr-3">Latency</th>
                    <th className="py-1 pr-3">Cache</th>
                    <th className="py-1 pr-3">When</th>
                  </tr>
                </thead>
                <tbody>
                  {vps.usage.map((u, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="py-1 pr-3 font-semibold text-ink">{u.provider}</td>
                      <td className="py-1 pr-3 text-muted">{u.endpoint}</td>
                      <td className="py-1 pr-3">
                        <Badge tone={u.status >= 400 ? "terra" : "sage"}>{u.status}</Badge>
                      </td>
                      <td className="py-1 pr-3 text-muted">{u.latency_ms}ms</td>
                      <td className="py-1 pr-3 text-muted">{u.cache_hit ? "hit" : "—"}</td>
                      <td className="py-1 pr-3 text-muted">
                        {new Date(u.created_at).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-[11.5px] text-muted">No API calls recorded yet.</p>
          )}
        </div>

        <p className="mx-auto mt-6 max-w-3xl text-center text-[10.5px] leading-relaxed text-muted">
          {user ? `Signed in as ${user.name}.` : "Sign in to view."} Data comes from the live server; nothing here is billing-grade.
        </p>
      </section>
    </>
  );
}

