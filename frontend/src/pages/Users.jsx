import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

const API = 'http://localhost:8000';

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-gray-200/60 dark:bg-white/5 rounded-2xl ${className}`} />;
}

export default function Users() {
  const { selectedCompany } = useOutletContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    const url = selectedCompany ? `${API}/api/users?company=${encodeURIComponent(selectedCompany)}` : `${API}/api/users`;
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setUsers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedCompany]);

  const filtered = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.assigned_products || '').toLowerCase().includes(q)
    );
  });

  if (error) {
    return (
      <div className="bg-red-500/10 backdrop-blur-xl border border-red-500/20 rounded-3xl p-8 shadow-lg">
        <h2 className="text-red-600 dark:text-red-400 font-bold text-lg mb-2">Failed to load users</h2>
        <p className="text-red-500/90 font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 tracking-tight">Users</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 font-bold">Managed user accounts</p>
        </div>
        <div className="flex items-center gap-4">
          {!loading && (
            <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-md border border-white dark:border-white/10 px-4 py-2 rounded-2xl shadow-lg">
              <span className="text-sm font-extrabold text-blue-600 dark:text-gray-200">{users.length}</span>
              <span className="text-xs font-bold text-gray-500 dark:text-gray-400 ml-2">Users</span>
            </div>
          )}
          <div className="relative group">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500 group-focus-within:text-blue-500 dark:group-focus-within:text-gray-300 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl border border-white dark:border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm font-bold text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:focus:ring-white/20 focus:bg-white/80 dark:focus:bg-gray-900/80 w-56 transition-all shadow-lg"
            />
          </div>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-gray-400 font-bold">
            {users.length === 0 ? 'No users ingested yet' : 'No matching users found'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                  <th className="px-6 py-4 font-extrabold">Full Name</th>
                  <th className="px-6 py-4 font-extrabold">Email</th>
                  <th className="px-6 py-4 font-extrabold text-center">Status</th>
                  <th className="px-6 py-4 font-extrabold">Products</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {filtered.map((u, i) => (
                  <tr key={u.email || i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/20 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 group-hover:scale-105 transition-transform">
                          {(u.first_name?.[0] || '').toUpperCase()}{(u.last_name?.[0] || '').toUpperCase()}
                        </div>
                        <span className="font-extrabold text-gray-800 dark:text-gray-200">
                          {u.first_name} {u.last_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold">{u.email || '—'}</td>
                    <td className="px-6 py-4 text-center">
                      {u.sign_in_allowed ? (
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-green-100 dark:bg-green-500/10 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/20 shadow-sm group-hover:bg-green-200 dark:group-hover:bg-green-500/20 transition-colors">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.4)] animate-pulse" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20 shadow-sm group-hover:bg-red-200 dark:group-hover:bg-red-500/20 transition-colors">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.4)]" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-bold max-w-[200px] truncate" title={u.assigned_products}>
                      {u.assigned_products || '—'}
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
