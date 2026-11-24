import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { RolesPermissionsPage } from '../RolesPermissionsPage.jsx';
import { CustomRoleModal } from '../CustomRoleModal.jsx';
import { UserAccessManagementModal } from '../UserAccessManagementModal.jsx';
import { AccessDeniedPage } from '../AccessDeniedPage.jsx';

const SAMPLE_PERMISSIONS = [
  { permission_key: 'customers.read', module: 'customers', description: 'View customer accounts' },
  { permission_key: 'invoices.issue', module: 'invoices', description: 'Legally issue tax invoices' },
  { permission_key: 'payments.reverse', module: 'payments', description: 'Reverse customer payments' }
];

const SAMPLE_MEMBER = {
  userId: 'usr-kavya-101',
  name: 'Kavya Hegde',
  email: 'kavya.hegde@vyapaar.example.com',
  roles: [{ roleId: 'role-1', roleKey: 'business_owner', displayName: 'Business Owner' }]
};

const SAMPLE_ROLES = [
  { id: 'role-1', role_key: 'business_owner', display_name: 'Business Owner', is_system: true, description: 'Owner' },
  { id: 'role-2', role_key: 'finance_manager', display_name: 'Finance Manager', is_system: true, description: 'Finance' }
];

describe('Module 15 Access Control Web UI Components', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('1. RolesPermissionsPage renders title, KPI cards, and roles list with Karnataka data', () => {
    render(
      <MemoryRouter>
        <RolesPermissionsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Access Control & Governance')).toBeInTheDocument();
    expect(screen.getByText('Available Roles')).toBeInTheDocument();
    expect(screen.getByText('Permission Catalogue')).toBeInTheDocument();
    expect(screen.getByText('Isolation Invariant')).toBeInTheDocument();
    expect(screen.getByText('Business Owner')).toBeInTheDocument();
    expect(screen.getByText('Finance Manager')).toBeInTheDocument();
  });

  it('2. RolesPermissionsPage switches between Roles and Member Access tabs', () => {
    render(
      <MemoryRouter>
        <RolesPermissionsPage />
      </MemoryRouter>
    );

    const membersTabBtn = screen.getByRole('button', { name: /Member Access Management/i });
    fireEvent.click(membersTabBtn);

    expect(screen.getByTestId('members-table-container')).toBeInTheDocument();
    expect(screen.getByText('Kavya Hegde')).toBeInTheDocument();
    expect(screen.getByText('Raghavendra Gowda')).toBeInTheDocument();
  });

  it('3. CustomRoleModal renders name input, module permission groups, and closes cleanly', () => {
    const handleClose = vi.fn();
    const handleSuccess = vi.fn();

    render(
      <CustomRoleModal
        isOpen={true}
        onClose={handleClose}
        onSuccess={handleSuccess}
        allPermissions={SAMPLE_PERMISSIONS}
      />
    );

    expect(screen.getByTestId('custom-role-modal')).toBeInTheDocument();
    expect(screen.getByText('Create Custom Role')).toBeInTheDocument();
    expect(screen.getByText('customers.read')).toBeInTheDocument();
    expect(screen.getByText('invoices.issue')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('4. UserAccessManagementModal renders role toggles and manages member assignment', () => {
    const handleClose = vi.fn();
    const handleSuccess = vi.fn();

    render(
      <UserAccessManagementModal
        isOpen={true}
        onClose={handleClose}
        onSuccess={handleSuccess}
        member={SAMPLE_MEMBER}
        availableRoles={SAMPLE_ROLES}
      />
    );

    expect(screen.getByTestId('user-access-modal')).toBeInTheDocument();
    expect(screen.getByText('Manage Member Roles')).toBeInTheDocument();
    expect(screen.getByText(/Kavya Hegde/i)).toBeInTheDocument();
    expect(screen.getByText('Finance Manager')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancel'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('5. AccessDeniedPage renders friendly security notification and safe return buttons', () => {
    render(
      <MemoryRouter>
        <AccessDeniedPage />
      </MemoryRouter>
    );

    expect(screen.getByTestId('access-denied-container')).toBeInTheDocument();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/You do not possess the required permissions/i)).toBeInTheDocument();
    expect(screen.getByText('Platform Home')).toBeInTheDocument();
  });
});
