import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useOutletContext } from 'react-router-dom';

const API = 'http://localhost:8000';

export default function Upload() {
  const { uploadJobs, addUploadJob, cancelUploadJob, companies, fetchCompanies, selectedCompany } = useOutletContext();
  const [datasets, setDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null); // dataset id to confirm
  const [companyInput, setCompanyInput] = useState('');


  const fetchDatasets = useCallback(() => {
    fetch(`${API}/api/datasets`)
      .then((r) => r.json())
      .then(setDatasets)
      .catch(() => {})
      .finally(() => setLoadingDatasets(false));
  }, []);

  useEffect(() => {
    fetchDatasets();
  }, [fetchDatasets]);

  // Refetch datasets when a job completes
  useEffect(() => {
    const hasDone = uploadJobs.some((j) => j.status === 'done');
    if (hasDone) fetchDatasets();
  }, [uploadJobs, fetchDatasets]);

  const onDrop = useCallback(
    (acceptedFiles) => {
      for (const file of acceptedFiles) {
        addUploadJob(file, companyInput);
      }
    },
    [addUploadJob, companyInput]
  );


  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/pdf': ['.pdf'],
      'application/json': ['.json'],
    },
    disabled: false,
  });

  const handleDeleteDataset = async (id) => {
    try {
      await fetch(`${API}/api/datasets/${id}`, { method: 'DELETE' });
      setDatasets((prev) => prev.filter((d) => d.id !== id));
      fetchCompanies(); // Refetch company list
    } catch (e) {
      // silent
    }
    setConfirmDelete(null);
  };


  const activeJobs = uploadJobs.filter((j) => j.status === 'uploading');
  const completedJobs = uploadJobs.filter((j) => j.status !== 'uploading');

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="text-center mt-6">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 tracking-tight">
          Data Ingestion
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 font-bold">
          Securely upload asset and user data to the platform
        </p>
      </div>

      {/* Target Company Selector */}
      <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl border border-white dark:border-white/10 rounded-3xl p-6 shadow-xl max-w-md mx-auto animate-in slide-in-from-bottom-2 duration-300">
        <label className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest block mb-2">Target Company</label>
        <div className="relative">
          <input
            type="text"
            list="companies-list"
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
            placeholder="Search or type company name..."
            className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-sm font-bold text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:focus:ring-white/20 shadow-sm"
          />
          <datalist id="companies-list">
            {companies && companies.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <p className="text-[10px] text-gray-400 font-bold mt-2">
          Note: For compiled IT security & operations reports (PDF), the company name is automatically parsed from the document.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-[2rem] p-16 text-center cursor-pointer transition-all duration-500 relative overflow-hidden group ${
          isDragActive
            ? 'border-blue-400 bg-blue-50/50 dark:bg-emerald-900/20 shadow-[0_0_40px_rgba(59,130,246,0.1)] dark:shadow-[0_0_40px_rgba(16,185,129,0.2)]'
            : 'border-white dark:border-white/10 bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl hover:border-blue-300 dark:hover:border-white/20 hover:bg-white/80 dark:hover:bg-gray-900/80 hover:shadow-xl'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/50 dark:via-white/5 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <input {...getInputProps()} />

        <div className="space-y-6 relative z-10 transition-transform duration-300 group-hover:-translate-y-2">
          <div className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-gray-800/40 dark:to-gray-700/40 border border-blue-200 dark:border-white/10 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-500">
            <svg className="w-10 h-10 text-blue-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <div>
            <p className="text-gray-800 dark:text-gray-200 font-extrabold text-xl">
              {isDragActive ? 'Release to upload' : 'Drag & drop files here'}
            </p>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 font-bold">
              or click to browse · multiple files supported
            </p>
          </div>
          <div className="flex justify-center gap-3 pt-2">
            {['XLSX', 'PDF', 'JSON'].map((ext) => (
              <span key={ext} className="px-4 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-white/10 text-xs text-gray-600 dark:text-gray-300 font-extrabold tracking-wider shadow-sm">
                {ext}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Active Uploads */}
      {activeJobs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Processing</h3>
          {activeJobs.map((job) => (
            <div key={job.id} className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl border border-white dark:border-white/10 rounded-2xl p-5 shadow-lg flex items-center justify-between animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 border-2 border-blue-500 dark:border-emerald-400 border-t-transparent rounded-full animate-spin" />
                <div>
                  <p className="text-sm font-extrabold text-gray-800 dark:text-gray-200">{job.filename}</p>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 animate-pulse">Processing securely…</p>
                </div>
              </div>
              <button
                onClick={() => cancelUploadJob(job.id)}
                className="px-4 py-2 rounded-xl bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 text-xs font-bold hover:bg-red-200 dark:hover:bg-red-500/20 transition-colors"
              >
                Cancel
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Recently Completed Jobs */}
      {completedJobs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Recent Uploads</h3>
          {completedJobs.map((job) => (
            <div
              key={job.id}
              className={`backdrop-blur-xl border rounded-2xl p-5 shadow-lg animate-in slide-in-from-bottom-2 duration-300 ${
                job.status === 'done'
                  ? 'bg-gradient-to-br from-green-50 to-white dark:from-green-900/10 dark:to-gray-900/50 border-green-200 dark:border-green-500/20'
                  : job.status === 'cancelled'
                    ? 'bg-gradient-to-br from-gray-50 to-white dark:from-gray-800/20 dark:to-gray-900/50 border-gray-200 dark:border-white/10'
                    : 'bg-gradient-to-br from-red-50 to-white dark:from-red-900/10 dark:to-gray-900/50 border-red-200 dark:border-red-500/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {job.status === 'done' && (
                    <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  )}
                  {job.status === 'cancelled' && (
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                  {job.status === 'error' && (
                    <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                  )}
                  <div>
                    <p className="text-sm font-extrabold text-gray-800 dark:text-gray-200">{job.filename}</p>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">
                      {job.status === 'done' && `${job.result?.assets_added || 0} assets · ${job.result?.users_added || 0} users`}
                      {job.status === 'cancelled' && 'Upload cancelled'}
                      {job.status === 'error' && (job.error || 'Upload failed')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Datasets */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-gray-500 dark:text-gray-400 uppercase tracking-wider">Uploaded Datasets</h3>
        <div className="bg-white/60 dark:bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white dark:border-white/10 shadow-xl overflow-hidden">
          {loadingDatasets ? (
            <div className="p-6 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse bg-gray-200/60 dark:bg-white/5 rounded-2xl h-14 w-full" />
              ))}
            </div>
          ) : datasets.length === 0 ? (
            <div className="p-16 text-center text-gray-400 font-bold">No datasets uploaded yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider bg-black/5 dark:bg-black/20">
                    <th className="px-6 py-4 font-extrabold">Filename</th>
                    <th className="px-6 py-4 font-extrabold text-center">Assets</th>
                    <th className="px-6 py-4 font-extrabold text-center">Users</th>
                    <th className="px-6 py-4 font-extrabold">Uploaded</th>
                    <th className="px-6 py-4 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {datasets.map((ds) => (
                    <tr key={ds.id} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4 font-extrabold text-gray-800 dark:text-gray-200">{ds.filename}</td>
                      <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">{ds.asset_count}</td>
                      <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">{ds.user_count}</td>
                      <td className="px-6 py-4 text-gray-500 dark:text-gray-400 font-bold text-xs">
                        {ds.uploaded_at ? new Date(ds.uploaded_at).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setConfirmDelete(ds.id)}
                          className="px-3 py-1.5 rounded-xl bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 text-xs font-bold hover:bg-red-200 dark:hover:bg-red-500/20 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl max-w-sm w-full mx-4 animate-in zoom-in-95 duration-300">
            <div className="text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-red-100 dark:bg-red-500/20 border border-red-200 dark:border-red-500/30 flex items-center justify-center">
                <svg className="w-7 h-7 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
              </div>
              <div>
                <p className="text-lg font-extrabold text-gray-800 dark:text-gray-200">Delete Dataset?</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-bold mt-2">
                  This will permanently remove all assets and users from this dataset. This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 px-4 py-3 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteDataset(confirmDelete)}
                  className="flex-1 px-4 py-3 rounded-2xl bg-red-600 dark:bg-red-600 text-white text-sm font-bold hover:bg-red-700 dark:hover:bg-red-700 transition-colors shadow-lg"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
