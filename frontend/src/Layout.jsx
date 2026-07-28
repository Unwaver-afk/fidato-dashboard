import { useState, useEffect, useCallback, useRef } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const API = 'http://localhost:8000';

const navItems = [
  {
    to: '/', label: 'Dashboard',
    icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    to: '/assets', label: 'Assets',
    icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
      </svg>
    ),
  },
  {
    to: '/users', label: 'Users',
    icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
  {
    to: '/upload', label: 'Upload',
    icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
    ),
  },
  {
    to: '/query', label: 'AI Query',
    icon: (
      <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
];

export default function Layout() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isDark, setIsDark] = useState(true);

  // ── Persistent upload jobs ──
  const [uploadJobs, setUploadJobs] = useState([]);
  
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');

  const fetchCompanies = useCallback(() => {
    fetch(`${API}/api/companies`)
      .then((r) => r.json())
      .then((data) => {
        setCompanies(data);
        if (data.length > 0 && !data.includes(selectedCompany)) {
          setSelectedCompany(data[0]);
        }
      })
      .catch(() => {});
  }, [selectedCompany]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  useEffect(() => {
    const hasDone = uploadJobs.some((j) => j.status === 'done');
    if (hasDone) {
      fetchCompanies();
    }
  }, [uploadJobs, fetchCompanies]);


  // ── Sequential upload queue to prevent database lock errors ──
  const uploadQueueRef = useRef([]);
  const isProcessingRef = useRef(false);

  const processNextUpload = useCallback(() => {
    if (isProcessingRef.current || uploadQueueRef.current.length === 0) return;
    isProcessingRef.current = true;

    const { file, companyName, jobId, controller } = uploadQueueRef.current.shift();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('job_id', jobId);
    if (companyName) formData.append('company_name', companyName);

    fetch(`${API}/api/ingest`, { method: 'POST', body: formData, signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Upload failed: HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setUploadJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: 'done', result: data } : j))
        );
        if (data.company_name) {
          setSelectedCompany(data.company_name);
        }
      })
      .catch((e) => {
        if (e.name !== 'AbortError') {
          setUploadJobs((prev) =>
            prev.map((j) => (j.id === jobId ? { ...j, status: 'error', error: e.message } : j))
          );
        }
      })
      .finally(() => {
        isProcessingRef.current = false;
        processNextUpload(); // process next in queue
      });
  }, []);

  const addUploadJob = useCallback((file, companyName) => {
    const controller = new AbortController();
    const jobId = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const job = { id: jobId, filename: file.name, status: 'uploading', result: null, error: null, controller };

    setUploadJobs((prev) => [...prev, job]);

    uploadQueueRef.current.push({ file, companyName, jobId, controller });
    processNextUpload();

    return jobId;
  }, [processNextUpload]);

  const cancelUploadJob = useCallback((jobId) => {
    setUploadJobs((prev) => {
      const job = prev.find((j) => j.id === jobId);
      if (job && job.controller) {
        job.controller.abort();
        
        fetch(`${API}/api/cancel-job`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ job_id: jobId })
        }).catch(() => {});
      }
      return prev.filter((j) => j.id !== jobId);
    });
  }, []);

  const activeUploads = uploadJobs.filter((j) => j.status === 'uploading');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialDark = savedTheme ? savedTheme === 'dark' : prefersDark;
    setIsDark(initialDark);
    if (initialDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  return (
    <div className="flex h-screen text-gray-800 dark:text-gray-100 overflow-hidden font-sans transition-colors duration-300">
      
      {/* Liquid Glass Sidebar */}
      <aside 
        className={`relative flex flex-col h-[calc(100vh-2rem)] m-4 rounded-3xl bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border border-white dark:border-white/10 shadow-[0_8px_32px_0_rgba(31,38,135,0.07)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] transition-all duration-300 ease-in-out z-20 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Toggle Button */}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-8 bg-white dark:bg-gray-800/90 border border-gray-200 dark:border-white/10 rounded-full p-1.5 shadow-lg text-gray-400 hover:text-blue-500 dark:hover:text-white transition-colors z-30"
        >
          <svg className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Logo Area */}
        <div className={`h-24 flex items-center border-b border-gray-200/50 dark:border-white/5 transition-all duration-300 ${isCollapsed ? 'justify-center px-0' : 'px-6'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <img src="/logo.png" alt="Fidato" className="w-8 h-8 object-contain flex-shrink-0 drop-shadow-sm dark:drop-shadow-md" />
            <span 
              className={`text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500 dark:from-gray-100 dark:to-gray-400 font-bold tracking-widest text-lg transition-opacity duration-300 whitespace-nowrap ${
                isCollapsed ? 'opacity-0 w-0' : 'opacity-100 w-auto'
              }`}
            >
              FIDATO
            </span>
          </div>
        </div>

        {/* Company Selector */}
        {!isCollapsed && (
          <div className="px-6 pt-6 pb-2">
            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest block mb-2">Selected Company</label>
            <div className="relative group">
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-white/20 transition-all cursor-pointer appearance-none shadow-sm"
              >
                {companies.map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200">
                    {c}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 py-6 px-3 space-y-2 overflow-y-auto overflow-x-hidden no-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center rounded-2xl transition-all duration-300 group relative ${
                  isCollapsed ? 'justify-center p-3' : 'px-4 py-3 gap-4'
                } ${
                  isActive
                    ? 'bg-blue-500/10 dark:bg-white/10 text-blue-600 dark:text-white shadow-[inset_0_1px_1px_rgba(255,255,255,1)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] border border-blue-500/20 dark:border-white/10'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-gray-200 border border-transparent'
                }`
              }
            >
              <div className="flex-shrink-0 transition-transform duration-300 group-hover:scale-110">
                {item.icon}
              </div>
              <span 
                className={`font-medium whitespace-nowrap transition-all duration-300 ${
                  isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100 w-auto'
                }`}
              >
                {item.label}
              </span>

              {/* Tooltip for collapsed state */}
              {isCollapsed && (
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md text-gray-800 dark:text-white text-xs font-bold dark:font-medium rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap border border-gray-200 dark:border-white/10 shadow-xl z-50">
                  {item.label}
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Actions (Theme Toggle + Status) */}
        <div className="p-4 border-t border-gray-200/50 dark:border-white/5 space-y-3">
          <button
            onClick={toggleTheme}
            className={`flex items-center justify-center transition-all duration-300 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-2xl py-3 border border-transparent dark:border-white/5 text-gray-600 dark:text-gray-400 w-full ${isCollapsed ? 'px-0' : 'gap-3 px-4'}`}
            title="Toggle theme"
          >
            {isDark ? (
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
              </svg>
            )}
            <span className={`text-xs font-bold whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>

          <div className={`flex items-center justify-center transition-all duration-300 bg-black/5 dark:bg-gray-950/40 rounded-2xl py-3 border border-white dark:border-white/5 ${isCollapsed ? 'px-0' : 'gap-3 px-4'}`}>
            <div className="relative flex h-3 w-3 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.4)] dark:shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
            </div>
            <span className={`text-xs font-bold dark:font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'w-auto opacity-100'}`}>
              System Secure
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-screen relative">
        <div className="p-8 max-w-7xl mx-auto min-h-full pb-20">
          <Outlet context={{ messages, setMessages, uploadJobs, addUploadJob, cancelUploadJob, selectedCompany, setSelectedCompany, companies, fetchCompanies }} />
        </div>

        {/* Floating Upload Indicator */}
        {activeUploads.length > 0 && (
          <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-2xl px-5 py-3 shadow-2xl flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-500 dark:border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                {activeUploads.length} upload{activeUploads.length > 1 ? 's' : ''} processing…
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
