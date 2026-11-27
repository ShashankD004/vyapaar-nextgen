import React from 'react';
import { X } from 'lucide-react';

export function FileDetailModal({ file, isOpen, onClose }) {
  if (!isOpen || !file) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[11px] font-mono text-sky-400">{file.ownerService}</span>
            <h3 className="text-lg font-bold text-white">{file.originalFileName}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close file details" className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Status:</span>
            <span>{file.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">MIME Type:</span>
            <span>{file.mimeType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Size:</span>
            <span>{file.fileSize} bytes</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">SHA-256:</span>
            <span className="truncate max-w-[260px]">{file.checksum || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Scan Status:</span>
            <span>{file.scanStatus}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Legal Hold:</span>
            <span>{file.legalHold ? 'Active' : 'None'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
