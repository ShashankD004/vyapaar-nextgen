import React, { useState, useEffect, useCallback } from 'react';
import { HardDrive, RefreshCw, AlertCircle, Search } from 'lucide-react';
import {
  fetchStorageSummary,
  fetchFiles,
  uploadFileToStorage,
  verifyFileIntegrity,
  deleteStoredFile,
  downloadStoredFile
} from '../../services/api.js';
import { FileDashboard } from './FileDashboard.jsx';
import { FileUploadPanel } from './FileUploadPanel.jsx';
import { FileManagerTable } from './FileManagerTable.jsx';
import { FileDetailModal } from './FileDetailModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function FileStoragePage({ token: propToken = '', organizationId: propOrgId = '' } = {}) {
  const { token: authToken, activeOrgId } = useAuth();
  const token = propToken || authToken || '';
  const organizationId = propOrgId || activeOrgId || '';
  const [summary, setSummary] = useState({});
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [sumRes, filesRes] = await Promise.all([
        fetchStorageSummary(token, organizationId),
        fetchFiles({ q: searchQuery || undefined }, token, organizationId)
      ]);
      setSummary(sumRes?.data || {});
      setFiles(filesRes?.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load file storage');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, token, organizationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpload = async (payload) => {
    setIsUploading(true);
    setError('');
    setNotice('');
    try {
      await uploadFileToStorage(payload, token, organizationId);
      setNotice(`Uploaded ${payload.fileName} securely`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Upload rejected');
    } finally {
      setIsUploading(false);
    }
  };

  const handleVerify = async (file) => {
    try {
      const res = await verifyFileIntegrity(file.id, token, organizationId);
      setNotice(`Integrity verification for ${file.originalFileName}: ${res?.data?.valid ? 'MATCH' : 'MISMATCH'}`);
    } catch (err) {
      setError(err.message || 'Integrity check failed');
    }
  };

  const handleDownload = async (file) => {
    try {
      const blob = await downloadStoredFile(file.id, token, organizationId);
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.originalFileName;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setError(err.message || 'Download failed');
    }
  };

  const handleDelete = async (file) => {
    try {
      await deleteStoredFile(file.id, token, organizationId);
      setNotice(`Deleted ${file.originalFileName}`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Delete blocked by retention or legal hold');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
            <HardDrive className="w-4 h-4" />
            <span>Module 21 &mdash; File Storage Service</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Enterprise Private File Storage &amp; Vault</h1>
          <p className="text-sm text-slate-400 mt-1">
            Magic-byte validated uploads, SHA-256 integrity checks, legal holds, and quota enforcement.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          {notice}
        </div>
      )}

      <FileDashboard summary={summary} />
      <FileUploadPanel onUpload={handleUpload} isUploading={isUploading} />

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Organization Files ({files.length})</h3>
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            aria-label="Search files"
            className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
          />
        </div>
      </div>

      <FileManagerTable
        files={files}
        onInspect={(f) => setSelectedFile(f)}
        onDownload={handleDownload}
        onVerifyIntegrity={handleVerify}
        onDelete={handleDelete}
      />

      <FileDetailModal
        file={selectedFile}
        isOpen={Boolean(selectedFile)}
        onClose={() => setSelectedFile(null)}
      />
    </div>
  );
}
