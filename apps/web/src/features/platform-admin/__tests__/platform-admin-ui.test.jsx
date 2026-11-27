import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { PlatformAdminPage } from '../PlatformAdminPage.jsx';
import * as api from '../../../services/api.js';

vi.mock('../../../services/api.js', async () => {
  const actual = await vi.importActual('../../../services/api.js');
  return {
    ...actual,
    fetchPlatformOverview: vi.fn(),
    fetchPlatformOrganizations: vi.fn(),
    suspendPlatformOrganization: vi.fn(),
    fetchPlatformFeatureFlags: vi.fn(),
    fetchPlatformConfigurations: vi.fn(),
    fetchPlatformOperationsHealth: vi.fn(),
    fetchPlatformSupportCases: vi.fn(),
    fetchPlatformBreakGlassRequests: vi.fn(),
    fetchPlatformSecurityIncidents: vi.fn()
  };
});

describe('Module 23 — Platform Admin UI', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchPlatformOverview.mockResolvedValue({
      data: { featureFlagsCount: 1, supportCasesCount: 1, securityIncidentsCount: 0 }
    });
    api.fetchPlatformOrganizations.mockResolvedValue({
      data: [{ id: 'org-namma-1', name: 'Namma Industrial Supplies', status: 'ACTIVE' }]
    });
    api.fetchPlatformFeatureFlags.mockResolvedValue({ data: [] });
    api.fetchPlatformConfigurations.mockResolvedValue({ data: [] });
    api.fetchPlatformOperationsHealth.mockResolvedValue({ data: [] });
    api.fetchPlatformSupportCases.mockResolvedValue({ data: [] });
    api.fetchPlatformBreakGlassRequests.mockResolvedValue({ data: [] });
    api.fetchPlatformSecurityIncidents.mockResolvedValue({ data: [] });
    api.suspendPlatformOrganization.mockResolvedValue({ data: { newStatus: 'SUSPENDED' } });
  });

  it('denies access when caller has no platform role', () => {
    render(<PlatformAdminPage token="tok-tenant" platformRoles={[]} />);
    expect(screen.getByText('Platform Administrator Access Required')).toBeInTheDocument();
  });

  it('renders Namma Industrial Supplies and requires confirmation reason to suspend', async () => {
    render(<PlatformAdminPage token="tok-sahana" platformRoles={['PLATFORM_SUPER_ADMIN']} />);

    expect(await screen.findByText('Namma Industrial Supplies')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /suspend/i }));

    fireEvent.change(screen.getByLabelText(/mandatory administrative reason/i), {
      target: { value: 'Compliance check by Sahana Murthy' }
    });
    fireEvent.click(screen.getByRole('button', { name: /confirm action/i }));

    await waitFor(() => {
      expect(api.suspendPlatformOrganization).toHaveBeenCalledWith(
        'org-namma-1',
        'Compliance check by Sahana Murthy',
        'tok-sahana'
      );
    });
  });
});
