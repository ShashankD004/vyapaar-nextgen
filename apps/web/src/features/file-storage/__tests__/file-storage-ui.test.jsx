import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { FileStoragePage } from '../FileStoragePage.jsx';
import * as api from '../../../services/api.js';

vi.mock('../../../services/api.js', async () => {
  const actual = await vi.importActual('../../../services/api.js');
  return {
    ...actual,
    fetchStorageSummary: vi.fn(),
    fetchFiles: vi.fn(),
    uploadFileToStorage: vi.fn(),
    verifyFileIntegrity: vi.fn(),
    deleteStoredFile: vi.fn()
  };
});

describe('Module 21 — File Storage UI', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchStorageSummary.mockResolvedValue({
      data: {
        totalFiles: 1,
        availableFiles: 1,
        pendingFiles: 0,
        rejectedFiles: 0,
        quarantinedFiles: 0,
        usedBytes: 2048,
        quotaBytes: 104857600,
        unlimited: false
      }
    });
    api.fetchFiles.mockResolvedValue({
      data: [
        {
          id: 'file-ka-1',
          originalFileName: 'Cauvery_Components_GST_Cert.pdf',
          ownerService: 'customers',
          fileExtension: 'pdf',
          mimeType: 'application/pdf',
          fileSize: 2048,
          status: 'AVAILABLE',
          scanStatus: 'scan_unavailable',
          checksum: 'abcdef1234567890',
          legalHold: false
        }
      ]
    });
    api.uploadFileToStorage.mockResolvedValue({ data: { id: 'file-ka-2' } });
    api.verifyFileIntegrity.mockResolvedValue({ data: { valid: true } });
  });

  it('renders storage dashboard, file table, and supports integrity verification', async () => {
    render(<FileStoragePage token="tok-1" organizationId="org-ka-1" />);

    expect(await screen.findByText('Cauvery_Components_GST_Cert.pdf')).toBeInTheDocument();
    expect(screen.getByText('2.0 KB')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('Verify SHA-256'));
    await waitFor(() => {
      expect(api.verifyFileIntegrity).toHaveBeenCalledWith('file-ka-1', 'tok-1', 'org-ka-1');
    });
    expect(await screen.findByText(/Integrity verification.*MATCH/)).toBeInTheDocument();
  });
});
