import { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const API = 'http://localhost:8000';

const RISK_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e', unknown: '#9ca3af' };
const PIE_COLORS = ['#0ea5e9', '#14b8a6', '#6366f1', '#8b5cf6', '#64748b', '#06b6d4'];
const MITRE_COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#10b981', '#3b82f6'];

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-200/60 dark:bg-white/5 rounded-2xl ${className}`} />;
}

function KpiCard({ value, label, color, loading }) {
  const colorMap = {
    blue: 'from-blue-500/10 to-blue-400/5 dark:from-white/5 dark:to-white/[0.02] border-blue-500/20 dark:border-white/10 shadow-[0_0_15px_rgba(59,130,246,0.05)] dark:shadow-[0_0_15px_rgba(255,255,255,0.03)]',
    green: 'from-green-500/10 to-green-400/5 dark:from-green-500/20 dark:to-green-600/5 border-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.05)] dark:shadow-[0_0_15px_rgba(34,197,94,0.15)]',
    red: 'from-red-500/10 to-red-400/5 dark:from-red-500/20 dark:to-red-600/5 border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.05)] dark:shadow-[0_0_15px_rgba(239,68,68,0.15)]',
    amber: 'from-amber-500/10 to-amber-400/5 dark:from-amber-500/20 dark:to-amber-600/5 border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.05)] dark:shadow-[0_0_15px_rgba(245,158,11,0.15)]',
  };
  const textColor = {
    blue: 'text-blue-600 dark:text-gray-200', green: 'text-green-600 dark:text-green-400', red: 'text-red-600 dark:text-red-400', amber: 'text-amber-600 dark:text-amber-400',
  };

  if (loading) {
    return (
      <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl">
        <Skeleton className="h-10 w-20 mb-3" />
        <Skeleton className="h-4 w-28" />
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} bg-white/40 dark:bg-black/20 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-lg relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl group`}>
      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/40 dark:via-white/5 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <p className={`text-4xl font-extrabold ${textColor[color]} tracking-tight drop-shadow-sm`}>{value ?? '—'}</p>
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 font-bold">{label}</p>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 shadow-2xl">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wider font-bold">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-bold" style={{ color: p.fill || p.color || '#3b82f6' }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { selectedCompany } = useOutletContext();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('threats'); // threats, patch, phishing, backups
  
  // Local search inputs for tables
  const [patchSearch, setPatchSearch] = useState('');
  const [phishSearch, setPhishSearch] = useState('');
  const [saasSearch, setSaasSearch] = useState('');
  const [backupSearch, setBackupSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    setError(null);
    const url = selectedCompany
      ? `${API}/api/analysis?company=${encodeURIComponent(selectedCompany)}`
      : `${API}/api/analysis`;

    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedCompany]);

  // Tab change animation classes
  const tabContentClass = "space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500";

  // Check if advanced security & operations reports are present
  const hasReports = data?.reports && Object.keys(data.reports).length > 0;

  // Fallback simple calculations
  const pieData = useMemo(() => {
    return data && data.assets?.by_type
      ? Object.entries(data.assets.by_type).map(([name, value]) => ({ name, value }))
      : [];
  }, [data]);

  const riskData = useMemo(() => {
    return data && data.assets?.eol_risk_counts
      ? Object.entries(data.assets.eol_risk_counts).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value,
          fill: RISK_COLORS[name] || '#9ca3af',
        }))
      : [];
  }, [data]);

  const highRisk = data?.assets?.high_risk_assets ?? [];

  // --- REPORT SPECIFIC DATA PREP ---
  const edr = data?.reports?.edr || {};
  const patch = data?.reports?.patch || {};
  const phishing = data?.reports?.phishing || {};
  const backupFiles = data?.reports?.backup_files || {};
  const backupSaas = data?.reports?.backup_saas || {};
  const monitoring = data?.reports?.monitoring || {};


  // Filtering detailed tables
  const filteredPatchDetails = useMemo(() => {
    const list = patch.device_details || [];
    if (!patchSearch) return list;
    const q = patchSearch.toLowerCase();
    return list.filter(d => 
      (d["Device Name"] || "").toLowerCase().includes(q) ||
      (d["Description"] || "").toLowerCase().includes(q) ||
      (d["Status"] || "").toLowerCase().includes(q)
    );
  }, [patch.device_details, patchSearch]);

  const filteredPhishResults = useMemo(() => {
    const list = phishing.employee_results || [];
    if (!phishSearch) return list;
    const q = phishSearch.toLowerCase();
    return list.filter(e => 
      (e["Employee Name"] || "").toLowerCase().includes(q) ||
      (e["Email"] || "").toLowerCase().includes(q) ||
      (e["Scenario Name"] || "").toLowerCase().includes(q) ||
      (e["Result"] || "").toLowerCase().includes(q)
    );
  }, [phishing.employee_results, phishSearch]);

  const filteredSaasSeats = useMemo(() => {
    const list = backupSaas.seat_details || [];
    if (!saasSearch) return list;
    const q = saasSearch.toLowerCase();
    return list.filter(s => 
      (s["Seat Name"] || "").toLowerCase().includes(q) ||
      (s["Seat ID"] || "").toLowerCase().includes(q) ||
      (s["Type"] || "").toLowerCase().includes(q) ||
      (s["Status"] || "").toLowerCase().includes(q)
    );
  }, [backupSaas.seat_details, saasSearch]);

  const filteredBackupDevices = useMemo(() => {
    const list = backupFiles.device_backup_details || [];
    if (!backupSearch) return list;
    const q = backupSearch.toLowerCase();
    return list.filter(d => 
      (d["Device Name"] || "").toLowerCase().includes(q) ||
      (d["Computer Name"] || "").toLowerCase().includes(q) ||
      (d["Type"] || "").toLowerCase().includes(q) ||
      (d["Status"] || "").toLowerCase().includes(q)
    );
  }, [backupFiles.device_backup_details, backupSearch]);

  if (error) {
    return (
      <div className="bg-red-500/10 backdrop-blur-xl border border-red-500/20 rounded-3xl p-8 shadow-lg max-w-2xl mx-auto mt-10">
        <h2 className="text-red-600 dark:text-red-400 font-bold text-lg mb-2">Unable to load dashboard</h2>
        <p className="text-red-500/90 font-medium">{error}</p>
      </div>
    );
  }

  // RENDERING MAIN CONTAINER
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4 border-b border-gray-200/50 dark:border-white/5 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 tracking-tight">
            {selectedCompany || 'Corporate Dashboard'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 font-bold">
            {hasReports ? 'Detailed Operations & Security Monitoring Package' : 'Real-time asset and threat analytics'}
          </p>
        </div>
      </div>

      {/* CASE 1: Standard Dashboard fall back (No advanced reports) */}
      {!hasReports ? (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <KpiCard loading={loading} value={data?.assets?.total} label="Total Assets" color="blue" />
            <KpiCard loading={loading} value={data?.users?.active} label="Active Users" color="green" />
            <KpiCard loading={loading} value={data?.assets?.eol_risk_counts?.high} label="High EOL Risk" color="red" />
            <KpiCard loading={loading} value={data?.anomalies?.length} label="Anomalies" color="amber" />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Pie Chart — Asset Distribution */}
            <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl transition-all hover:shadow-2xl">
              <h3 className="text-sm font-extrabold text-gray-800 dark:text-gray-200 mb-6 uppercase tracking-wider">Asset Distribution</h3>
              {loading ? (
                <Skeleton className="h-64" />
              ) : pieData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-400 text-sm font-bold bg-black/5 dark:bg-black/20 rounded-2xl">No type data available</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} className="drop-shadow-sm hover:opacity-80 transition-opacity" />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              )}
              {/* Legend */}
              {!loading && pieData.length > 0 && (
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2 bg-white/80 dark:bg-gray-800/80 px-3 py-1.5 rounded-xl border border-gray-100 dark:border-white/5 shadow-sm">
                      <div className="w-3 h-3 rounded-full shadow-inner" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{d.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bar Chart — EOL Risk */}
            <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl transition-all hover:shadow-2xl">
              <h3 className="text-sm font-extrabold text-gray-800 dark:text-gray-200 mb-6 uppercase tracking-wider">EOL Risk Breakdown</h3>
              {loading ? (
                <Skeleton className="h-64" />
              ) : riskData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-400 text-sm font-bold bg-black/5 dark:bg-black/20 rounded-2xl">No risk data available</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={riskData} barCategoryGap="30%" margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#6b7280', fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(100,116,139,0.05)' }} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {riskData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} className="hover:opacity-80 transition-opacity drop-shadow-sm" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* High Risk Assets Table */}
          <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200/60 dark:border-white/5 bg-white/40 dark:bg-black/20">
              <h3 className="text-sm font-extrabold text-gray-800 dark:text-gray-200 uppercase tracking-wider">High Risk Assets</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-bold">Devices critically approaching or past end-of-life</p>
            </div>
            {loading ? (
              <div className="p-6 space-y-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : highRisk.length === 0 ? (
              <div className="p-12 text-center text-gray-400 font-bold">No high-risk assets detected</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                      <th className="px-6 py-4 font-extrabold">Device</th>
                      <th className="px-6 py-4 font-extrabold">Assigned User</th>
                      <th className="px-6 py-4 font-extrabold">EOL Date</th>
                      <th className="px-6 py-4 font-extrabold text-right">Days Left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                    {highRisk.map((row, i) => (
                      <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors group">
                        <td className="px-6 py-4 text-red-600 dark:text-red-400 font-extrabold">{row.device_name || '—'}</td>
                        <td className="px-6 py-4 text-gray-700 dark:text-gray-300 font-bold">{row.assigned_user || '—'}</td>
                        <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-semibold">{row.eol_date || '—'}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20 group-hover:bg-red-200 dark:group-hover:bg-red-500/20 transition-colors shadow-sm">
                            {row.days_until_eol != null ? `${Math.round(row.days_until_eol)}d` : '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CASE 2: Advanced Dashboard (Multiple report tabs) */
        <div className="space-y-8">
          {/* Navigation Tabs */}
          <div className="flex border-b border-gray-200/50 dark:border-white/5 p-1 bg-black/5 dark:bg-white/5 rounded-2xl max-w-2xl">
            {[
              { id: 'threats', label: 'Threats & SOC' },
              { id: 'patch', label: 'Patch Management' },
              { id: 'phishing', label: 'Phishing Training' },
              { id: 'backups', label: 'Backups (Files & SaaS)' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-white shadow-md'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: THREATS & SOC */}
          {activeTab === 'threats' && (
            <div className={tabContentClass}>
              {/* EDR KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                <KpiCard loading={loading} value={edr.events_captured?.toLocaleString()} label="Events Captured" color="blue" />
                <KpiCard loading={loading} value={edr.events_analyzed?.toLocaleString()} label="Events Analyzed" color="green" />
                <KpiCard loading={loading} value={edr.total_alerts} label="Total Alerts" color="amber" />
                <KpiCard loading={loading} value={edr.critical_alerts} label="Critical Alerts" color="red" />
              </div>

              {/* Monitored Hosts & SOC Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Monitored OS counts */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl">
                  <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-6">Hosts Monitored</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                      <span className="font-extrabold text-gray-700 dark:text-gray-300 text-sm">Total Hosts</span>
                      <span className="text-lg font-black text-blue-500">{edr.total_hosts}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                      <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">Windows</span>
                      <span className="font-extrabold text-gray-800 dark:text-gray-200">{edr.windows_hosts}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">macOS</span>
                      <span className="font-extrabold text-gray-800 dark:text-gray-200">{edr.macos_hosts}</span>
                    </div>
                  </div>
                </div>

                {/* SOC findings */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl">
                  <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-6">SOC Activity</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                      <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">SOC Monitored Agents</span>
                      <span className="font-extrabold text-gray-800 dark:text-gray-200">{monitoring.agents}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-white/5 pb-2">
                      <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">Analyzed Log Events</span>
                      <span className="font-extrabold text-gray-800 dark:text-gray-200">{monitoring.total_events_analyzed?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">SOC Security Incidents</span>
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-black ${monitoring.security_incidents > 0 ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>{monitoring.security_incidents}</span>
                    </div>
                  </div>
                </div>

                {/* MITRE ATT&CK radar */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl flex flex-col justify-between">
                  <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">MITRE ATT&CK Summary</h3>
                  <div className="h-44 flex items-center justify-center">
                    {edr.mitre_summary?.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={edr.mitre_summary}>
                          <PolarGrid stroke="rgba(100,116,139,0.1)" />
                          <PolarAngleAxis dataKey="category" tick={{ fill: '#8b949e', fontSize: 9, fontWeight: 700 }} />
                          <Radar name="Count" dataKey="count" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : (
                      <span className="text-xs text-gray-400">No telemetry recorded</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Alerts Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10">
                    <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Top Alerts by Severity</h4>
                  </div>
                  <div className="overflow-x-auto text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                          <th className="px-4 py-3 font-extrabold">Alert</th>
                          <th className="px-4 py-3 font-extrabold">Severity</th>
                          <th className="px-4 py-3 font-extrabold text-right">Hosts</th>
                          <th className="px-4 py-3 font-extrabold text-right">Alert Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {edr.top_alerts?.map((a, i) => (
                          <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 font-bold text-gray-800 dark:text-gray-200">{a["Alert Name"]}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] uppercase ${
                                a.Severity === 'high' ? 'bg-red-500/10 text-red-500' : (a.Severity === 'medium' ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500')
                              }`}>{a.Severity}</span>
                            </td>
                            <td className="px-4 py-3 text-right font-extrabold">{a.Hosts}</td>
                            <td className="px-4 py-3 text-right font-black text-gray-700 dark:text-gray-300">{a["Alert Count"]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10">
                    <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Top 5 Hosts by Alert Count</h4>
                  </div>
                  <div className="overflow-x-auto text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                          <th className="px-4 py-3 font-extrabold">Host Name</th>
                          <th className="px-4 py-3 font-extrabold text-right">Alert Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {edr.top_hosts?.map((h, i) => (
                          <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 font-extrabold text-red-500 dark:text-red-400">{h["Host Name"]}</td>
                            <td className="px-4 py-3 text-right font-black text-gray-700 dark:text-gray-300">{h["Alert Count"]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PATCH MANAGEMENT */}
          {activeTab === 'patch' && (
            <div className={tabContentClass}>
              {/* Patch KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                <KpiCard loading={loading} value={patch.fully_patched} label="Fully Patched" color="green" />
                <KpiCard loading={loading} value={patch.approved_pending} label="Approved Pending" color="blue" />
                <KpiCard loading={loading} value={patch.install_error} label="Install Error" color="red" />
                <KpiCard loading={loading} value={patch.reboot_required} label="Reboot Required" color="amber" />
                <KpiCard loading={loading} value={patch.no_data} label="No Data" color="blue" />
                <KpiCard loading={loading} value={patch.no_policy} label="No Policy" color="blue" />
              </div>

              {/* Patch Distribution Chart & Table */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Visual */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl flex flex-col justify-between">
                  <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-6">Patch Status Distribution</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Fully Patched', value: patch.fully_patched, fill: '#22c55e' },
                            { name: 'Approved Pending', value: patch.approved_pending, fill: '#3b82f6' },
                            { name: 'Install Error', value: patch.install_error, fill: '#ef4444' },
                            { name: 'Reboot Required', value: patch.reboot_required, fill: '#f59e0b' },
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={85}
                          paddingAngle={4}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          <Cell />
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Searchable Details Table */}
                <div className="lg:col-span-2 bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10 flex justify-between items-center flex-wrap gap-4">
                    <div>
                      <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Device Patch Details</h4>
                    </div>
                    <input
                      type="text"
                      placeholder="Search devices..."
                      value={patchSearch}
                      onChange={(e) => setPatchSearch(e.target.value)}
                      className="bg-white/80 dark:bg-gray-850 border border-gray-250 dark:border-white/5 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-44 font-bold"
                    />
                  </div>
                  <div className="overflow-y-auto max-h-[300px] text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20 sticky top-0 backdrop-blur-md">
                          <th className="px-4 py-3 font-extrabold">Device Name</th>
                          <th className="px-4 py-3 font-extrabold">User</th>
                          <th className="px-4 py-3 font-extrabold">Last Reboot</th>
                          <th className="px-4 py-3 text-center font-extrabold">Installed</th>
                          <th className="px-4 py-3 text-center font-extrabold">Pending</th>
                          <th className="px-4 py-3 text-center font-extrabold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {filteredPatchDetails.map((d, i) => (
                          <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 font-extrabold text-blue-600 dark:text-gray-300">{d["Device Name"]}</td>
                            <td className="px-4 py-3 font-bold text-gray-700 dark:text-gray-400">{d.Description}</td>
                            <td className="px-4 py-3 font-semibold text-gray-500">{d["Last Reboot"]}</td>
                            <td className="px-4 py-3 text-center font-black text-green-500">{d.Installed}</td>
                            <td className="px-4 py-3 text-center font-black text-amber-500">{d.Pending}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] ${
                                d.Status === 'Fully Patched' ? 'bg-green-500/10 text-green-500' : (d.Status === 'Install Error' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500')
                              }`}>{d.Status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PHISHING TRAINING */}
          {activeTab === 'phishing' && (
            <div className={tabContentClass}>
              {/* Phishing KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <KpiCard loading={loading} value={phishing.emails_sent} label="Emails Sent" color="blue" />
                <KpiCard loading={loading} value={phishing.emails_opened} label="Emails Opened" color="green" />
                <KpiCard loading={loading} value={phishing.clicked_links} label="Clicked Links" color="red" />
                <KpiCard loading={loading} value={phishing.caught_phish} label="Caught Phish" color="green" />
                <KpiCard loading={loading} value={`${phishing.pfr_pct}%`} label="Company PFR (Fail Rate)" color="amber" />
              </div>

              {/* Phishing Campaigns results */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Circular gauges */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl flex flex-col justify-between">
                  <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-6">Fail Rate Comparison</h3>
                  <div className="space-y-6 flex-1 flex flex-col justify-center">
                    <div className="text-center">
                      <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">PFR Status</p>
                      <p className="text-3xl font-black text-green-500">GOOD (0 - 5%)</p>
                      <p className="text-xs text-gray-500 font-bold mt-1">Company is currently 0.0% below community average.</p>
                    </div>
                    {/* Ring gauge representation */}
                    <div className="flex justify-center">
                      <div className="relative w-28 h-28 rounded-full border-8 border-gray-100 dark:border-white/5 flex items-center justify-center shadow-inner">
                        <div className="absolute inset-0 rounded-full border-8 border-green-500 border-r-transparent border-b-transparent animate-spin duration-1000 opacity-20" />
                        <div className="text-center">
                          <p className="text-2xl font-black text-gray-800 dark:text-white">{phishing.pfr_pct}%</p>
                          <p className="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Fail Rate</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Campaign Results table */}
                <div className="lg:col-span-2 bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10 flex justify-between items-center flex-wrap gap-4">
                    <div>
                      <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Employee Campaign Results</h4>
                    </div>
                    <input
                      type="text"
                      placeholder="Search employees..."
                      value={phishSearch}
                      onChange={(e) => setPhishSearch(e.target.value)}
                      className="bg-white/80 dark:bg-gray-850 border border-gray-250 dark:border-white/5 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-44 font-bold"
                    />
                  </div>
                  <div className="overflow-y-auto max-h-[300px] text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20 sticky top-0 backdrop-blur-md">
                          <th className="px-4 py-3 font-extrabold">Employee</th>
                          <th className="px-4 py-3 font-extrabold">Email</th>
                          <th className="px-4 py-3 font-extrabold">Scenario</th>
                          <th className="px-4 py-3 text-center font-extrabold">Result</th>
                          <th className="px-4 py-3 text-right font-extrabold">PFR (%)</th>
                          <th className="px-4 py-3 text-right font-extrabold">ESS Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {filteredPhishResults.map((e, i) => (
                          <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 font-extrabold text-gray-800 dark:text-gray-200">{e["Employee Name"]}</td>
                            <td className="px-4 py-3 font-bold text-gray-505">{e.Email}</td>
                            <td className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">{e["Scenario Name"]}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] ${
                                e.Result === 'Clicked Link' ? 'bg-red-500/10 text-red-500' : (e.Result === 'Email Opened' ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500/10 text-green-500')
                              }`}>{e.Result}</span>
                            </td>
                            <td className="px-4 py-3 text-right font-black text-gray-600">{e["PFR"]}</td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] ${
                                e.ESS >= 500 ? 'bg-green-500/10 text-green-500' : (e.ESS >= 340 ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-red-500')
                              }`}>{e.ESS}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BACKUPS (SaaS & Files) */}
          {activeTab === 'backups' && (
            <div className={tabContentClass}>
              {/* Overview grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Datto SaaS Overview */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl space-y-6">
                  <div>
                    <h3 className="text-sm font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider">Datto SaaS Backup Overview</h3>
                    <p className="text-xs text-gray-400 font-bold mt-1">Office 365 Protection Status</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Domain Protected</p>
                      <p className="text-lg font-black text-blue-500 mt-1">{backupSaas.domain}</p>
                    </div>
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Total Backup Storage</p>
                      <p className="text-lg font-black text-gray-800 dark:text-white mt-1">{backupSaas.total_protected_data}</p>
                    </div>
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Success Rate</p>
                      <p className="text-lg font-black text-green-500 mt-1">{backupSaas.backup_success_rate}</p>
                    </div>
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Total SaaS Seats</p>
                      <p className="text-lg font-black text-gray-800 dark:text-white mt-1">{backupSaas.total_users}</p>
                    </div>
                  </div>
                  {/* Detailed work counts */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-extrabold text-gray-500 dark:text-gray-400">
                    <div className="p-2 border border-gray-150 dark:border-white/5 rounded-xl">
                      <p className="text-sm font-black text-blue-500">{backupSaas.total_users}</p>
                      <p className="mt-1">Users</p>
                      <p className="text-[8px] text-green-500 mt-0.5">{backupSaas.active_users} Active</p>
                    </div>
                    <div className="p-2 border border-gray-150 dark:border-white/5 rounded-xl">
                      <p className="text-sm font-black text-blue-500">{backupSaas.total_sites}</p>
                      <p className="mt-1">Sites</p>
                      <p className="text-[8px] text-green-500 mt-0.5">{backupSaas.active_sites} Active</p>
                    </div>
                    <div className="p-2 border border-gray-150 dark:border-white/5 rounded-xl">
                      <p className="text-sm font-black text-blue-500">{backupSaas.shared_mailboxes}</p>
                      <p className="mt-1">Mailboxes</p>
                      <p className="text-[8px] text-green-500 mt-0.5">{backupSaas.active_mailboxes} Active</p>
                    </div>
                    <div className="p-2 border border-gray-150 dark:border-white/5 rounded-xl">
                      <p className="text-sm font-black text-blue-500">{backupSaas.teams}</p>
                      <p className="mt-1">Teams</p>
                      <p className="text-[8px] text-green-500 mt-0.5">{backupSaas.active_teams} Active</p>
                    </div>
                  </div>
                </div>

                {/* Files & Folders Backup overview */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl p-6 border border-white dark:border-white/10 shadow-xl space-y-6">
                  <div>
                    <h3 className="text-sm font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider">Files & Folders Backup</h3>
                    <p className="text-xs text-gray-400 font-bold mt-1">Local and Cloud Storage Nodes</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Total Devices</p>
                      <p className="text-lg font-black text-blue-500 mt-1">{backupFiles.total_devices}</p>
                    </div>
                    <div className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-400 font-bold">Used Local Storage</p>
                      <p className="text-lg font-black text-gray-800 dark:text-white mt-1">{backupFiles.used_storage_tb} TB</p>
                    </div>
                  </div>
                  {/* Status counts bar */}
                  <div className="space-y-2">
                    <p className="text-xs font-black text-gray-400 uppercase tracking-wider">Node Backup Status</p>
                    <div className="flex gap-1 h-3 rounded-full overflow-hidden shadow-inner bg-gray-100 dark:bg-white/5">
                      {backupFiles.status_summary?.map((s, i) => {
                        const pct = parseFloat(s.Percentage);
                        if (pct <= 0) return null;
                        const fill = s.Status === 'Completed' ? '#22c55e' : (s.Status === 'In Process' ? '#3b82f6' : '#ef4444');
                        return (
                          <div
                            key={i}
                            style={{ width: `${pct}%`, backgroundColor: fill }}
                            title={`${s.Status}: ${s.Count} (${s.Percentage})`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-bold text-gray-500">
                      {backupFiles.status_summary?.map((s, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.Status === 'Completed' ? '#22c55e' : (s.Status === 'In Process' ? '#3b82f6' : '#ef4444') }} />
                          <span>{s.Status}: {s.Count} ({s.Percentage})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* SaaS Seats list */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* SaaS Seat list */}
                <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10 flex justify-between items-center flex-wrap gap-4">
                    <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Office 365 Seat Details</h4>
                    <input
                      type="text"
                      placeholder="Search seats..."
                      value={saasSearch}
                      onChange={(e) => setSaasSearch(e.target.value)}
                      className="bg-white/80 dark:bg-gray-850 border border-gray-250 dark:border-white/5 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-40 font-bold"
                    />
                  </div>
                  <div className="overflow-y-auto max-h-[300px] text-xs">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20 sticky top-0 backdrop-blur-md">
                          <th className="px-4 py-3 font-extrabold">Seat ID / Name</th>
                          <th className="px-4 py-3 font-extrabold">Type</th>
                          <th className="px-4 py-3 text-center font-extrabold">Status</th>
                          <th className="px-4 py-3 text-center font-extrabold">Billable</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {filteredSaasSeats.map((s, i) => (
                          <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 font-extrabold">
                              <p className="text-gray-800 dark:text-gray-200">{s["Seat Name"]}</p>
                              <p className="text-[10px] text-gray-400 font-bold">{s["Seat ID"]}</p>
                            </td>
                            <td className="px-4 py-3 font-semibold text-gray-500">{s.Type}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] ${
                                s.Status === 'Active' ? 'bg-green-500/10 text-green-500' : (s.Status === 'Unprotected' ? 'bg-red-500/10 text-red-500' : 'bg-gray-500/10 text-gray-500')
                              }`}>{s.Status}</span>
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-gray-600">{s.Billable}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Device backups and offline failures */}
                <div className="space-y-5 flex flex-col">
                  {/* Backup failures / offline devices list */}
                  <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden flex-1">
                    <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10">
                      <h4 className="text-xs font-black text-red-500 dark:text-red-400 uppercase tracking-wider">Backup Failures & Offline Devices</h4>
                    </div>
                    <div className="overflow-y-auto max-h-[140px] text-xs">
                      {backupFiles.failures_offline_devices?.length === 0 ? (
                        <p className="p-6 text-center text-gray-400 font-bold">No failures or offline devices reported</p>
                      ) : (
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                              <th className="px-4 py-2 font-extrabold">Hostname</th>
                              <th className="px-4 py-2 font-extrabold">Type</th>
                              <th className="px-4 py-2 font-extrabold">Issue Description</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                            {backupFiles.failures_offline_devices?.map((f, i) => (
                              <tr key={i} className="hover:bg-red-500/5 transition-colors">
                                <td className="px-4 py-2 font-extrabold text-red-500">{f.Hostname}</td>
                                <td className="px-4 py-2 text-gray-500 font-bold">{f.Type}</td>
                                <td className="px-4 py-2 text-red-400 font-semibold">{f.Description}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* Device backup details list */}
                  <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden flex-1 flex flex-col">
                    <div className="px-6 py-3 border-b border-gray-100 dark:border-white/5 bg-white/40 dark:bg-black/10 flex justify-between items-center flex-wrap gap-4">
                      <h4 className="text-xs font-black text-gray-600 dark:text-gray-300 uppercase tracking-wider">Backup Nodes details</h4>
                      <input
                        type="text"
                        placeholder="Search nodes..."
                        value={backupSearch}
                        onChange={(e) => setBackupSearch(e.target.value)}
                        className="bg-white/80 dark:bg-gray-850 border border-gray-250 dark:border-white/5 rounded-xl px-3 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-36 font-bold"
                      />
                    </div>
                    <div className="overflow-y-auto max-h-[140px] text-xs">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20 sticky top-0 backdrop-blur-md">
                            <th className="px-4 py-2 font-extrabold">Device</th>
                            <th className="px-4 py-2 font-extrabold">Type</th>
                            <th className="px-4 py-2 text-right font-extrabold">Size</th>
                            <th className="px-4 py-2 text-center font-extrabold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                          {filteredBackupDevices.map((d, i) => (
                            <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                              <td className="px-4 py-2 font-extrabold">{d["Device Name"]}</td>
                              <td className="px-4 py-2 font-semibold text-gray-500">{d.Type}</td>
                              <td className="px-4 py-2 text-right font-extrabold">{d["Selected Size"]}</td>
                              <td className="px-4 py-2 text-center">
                                <span className={`px-2 py-0.5 rounded-lg font-black text-[10px] ${
                                  d.Status === 'Completed' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'
                                }`}>{d.Status}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
