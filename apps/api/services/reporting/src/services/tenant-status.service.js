const suspendedOrgs = new Set();

export class TenantStatusService {
  async suspendOrganization(organizationId) {
    if (organizationId) suspendedOrgs.add(organizationId);
  }
  async reactivateOrganization(organizationId) {
    if (organizationId) suspendedOrgs.delete(organizationId);
  }
  async isOrganizationSuspended(organizationId) {
    return organizationId ? suspendedOrgs.has(organizationId) : false;
  }
}

export const tenantStatusService = new TenantStatusService();
