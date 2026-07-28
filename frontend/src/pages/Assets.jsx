import { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';


const API = 'http://localhost:8000';

const RISK_HIGH = 180;
const RISK_MED = 365;

function riskFromDays(eolDate) {
  if (!eolDate) return { label: 'Unknown', days: null };
  const fmts = [
    [/^\d{4}-\d{2}-\d{2}$/, (s) => new Date(s)],
    [/^\d{2}\/\d{2}\/\d{4}$/, (s) => { const [m, d, y] = s.split('/'); return new Date(`${y}-${m}-${d}`); }],
  ];
  let d = null;
  for (const [re, fn] of fmts) {
    if (re.test(eolDate)) { d = fn(eolDate); break; }
  }
  if (!d) d = new Date(eolDate);
  if (isNaN(d)) return { label: 'Unknown', days: null };
  const days = Math.ceil((d - new Date()) / 86400000);
  if (days < RISK_HIGH) return { label: 'High', days };
  if (days < RISK_MED) return { label: 'Medium', days };
  return { label: 'Low', days };
}

const badgeColors = {
  High: 'bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20 shadow-sm',
  Medium: 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 shadow-sm',
  Low: 'bg-green-100 dark:bg-green-500/10 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/20 shadow-sm',
  Unknown: 'bg-gray-100 dark:bg-gray-500/10 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-500/20 shadow-sm',
};

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-200/60 dark:bg-white/5 rounded-2xl ${className}`} />;
}

export default function Assets() {
  const { selectedCompany } = useOutletContext();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortKey, setSortKey] = useState('days');
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    setLoading(true);
    const url = selectedCompany ? `${API}/api/assets?company=${encodeURIComponent(selectedCompany)}` : `${API}/api/assets`;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setAssets)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedCompany]);

  const enriched = useMemo(() => {
    return assets.map((a) => {
      const { label, days } = riskFromDays(a.eol_date);
      return { ...a, risk: label, days_until_eol: days };
    });
  }, [assets]);

  const sorted = useMemo(() => {
    const list = [...enriched];
    list.sort((a, b) => {
      let av, bv;
      if (sortKey === 'days') {
        av = a.days_until_eol ?? Infinity;
        bv = b.days_until_eol ?? Infinity;
      } else {
        av = (a[sortKey] || '').toLowerCase();
        bv = (b[sortKey] || '').toLowerCase();
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [enriched, sortKey, sortDir]);

  function toggleSort(key) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  }

  const SortIcon = ({ col }) => {
    if (sortKey !== col) return <span className="text-gray-400 ml-1.5 inline-block opacity-0 group-hover:opacity-100 transition-opacity">↕</span>;
    return <span className="text-blue-500 dark:text-white ml-1.5 inline-block">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  if (error) {
    return (
      <div className="bg-red-500/10 backdrop-blur-xl border border-red-500/20 rounded-3xl p-8 shadow-lg">
        <h2 className="text-red-600 dark:text-red-400 font-bold text-lg mb-2">Failed to load assets</h2>
        <p className="text-red-500/90 font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 tracking-tight">Assets</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 font-bold">Managed device inventory</p>
        </div>
        {!loading && (
          <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-md border border-white dark:border-white/10 px-4 py-2 rounded-2xl shadow-lg">
            <span className="text-sm font-extrabold text-blue-600 dark:text-gray-200">{assets.length}</span>
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 ml-2">Devices</span>
          </div>
        )}
      </div>

      <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : sorted.length === 0 ? (
          <div className="p-16 text-center text-gray-400 font-bold">No assets ingested yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                  <th className="px-6 py-4 font-extrabold cursor-pointer select-none group hover:bg-black/5 dark:hover:bg-white/5 transition-colors" onClick={() => toggleSort('device_name')}>
                    <div className="flex items-center">Device <SortIcon col="device_name" /></div>
                  </th>
                  <th className="px-6 py-4 font-extrabold">User</th>
                  <th className="px-6 py-4 font-extrabold cursor-pointer select-none group hover:bg-black/5 dark:hover:bg-white/5 transition-colors" onClick={() => toggleSort('device_type')}>
                    <div className="flex items-center">Type <SortIcon col="device_type" /></div>
                  </th>
                  <th className="px-6 py-4 font-extrabold">OS</th>
                  <th className="px-6 py-4 font-extrabold cursor-pointer select-none group hover:bg-black/5 dark:hover:bg-white/5 transition-colors" onClick={() => toggleSort('days')}>
                    <div className="flex items-center">EOL Date <SortIcon col="days" /></div>
                  </th>
                  <th className="px-6 py-4 font-extrabold text-center">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {sorted.map((a, i) => (
                  <tr key={a.serial_number || i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4 font-extrabold text-gray-800 dark:text-gray-200">{a.device_name || '—'}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold">{a.assigned_user || '—'}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold">{a.device_type || '—'}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold max-w-[150px] truncate" title={a.os}>{a.os ? a.os.slice(0, 24) : '—'}</td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold tabular-nums">{a.eol_date || '—'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold transition-all duration-300 group-hover:scale-105 ${badgeColors[a.risk]}`}>
                        {a.risk}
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
  );
}
