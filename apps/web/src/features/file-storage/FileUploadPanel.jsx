import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';

export function FileUploadPanel({ onUpload, isUploading }) {
  const [fileName, setFileName] = useState('');
  const [ownerService, setOwnerService] = useState('customers');
  const [content, setContent] = useState('');

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      if (base64) {
        onUpload?.({
          fileName: file.name,
          mimeType: file.type || undefined,
          contentBase64: base64,
          ownerService
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!fileName.trim() || !content) return;
    onUpload?.({
      fileName: fileName.trim(),
      mimeType: 'text/plain',
      content,
      ownerService
    });
    setFileName('');
    setContent('');
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <UploadCloud className="w-4 h-4 text-sky-400" />
          <span>Secure Private File Upload</span>
        </div>
        <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs">
          <span>{isUploading ? 'Uploading...' : 'Select File'}</span>
          <input type="file" className="hidden" onChange={handleFileInput} />
        </label>
      </div>

      <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          placeholder="Document name (e.g. PO.txt)"
          aria-label="Document name"
          className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
        />
        <select
          aria-label="Owner service"
          value={ownerService}
          onChange={(e) => setOwnerService(e.target.value)}
          className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
        >
          <option value="customers">Customers</option>
          <option value="invoices">Invoices</option>
          <option value="credit_notes">Credit Notes</option>
          <option value="exports">Exports</option>
          <option value="reporting">Reporting</option>
        </select>
        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Text/CSV content"
          aria-label="File text content"
          className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
        />
        <button
          type="submit"
          disabled={isUploading}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium"
        >
          Upload Text/CSV
        </button>
      </form>
    </div>
  );
}
