/**
 * Recipient Resolution Engine
 * Resolves recipient user IDs within an organization based on the domain event and role.
 */

export class RecipientResolverService {
  // Configurable tenant member directory fallback
  static tenantDirectory = new Map();

  static registerTenantUser(organizationId, user) {
    const list = this.tenantDirectory.get(organizationId) || [];
    list.push(user);
    this.tenantDirectory.set(organizationId, list);
  }

  /**
   * Resolves target user IDs for a given event and organization.
   */
  static async resolveRecipients(organizationId, routingKey, eventData = {}) {
    // 1. Direct recipient specified in event
    if (eventData.recipientId || eventData.assignedToUserId) {
      return [eventData.recipientId || eventData.assignedToUserId];
    }

    // 2. Fetch known users for tenant from directory
    const members = this.tenantDirectory.get(organizationId) || [];

    // Filter by role/domain
    if (routingKey.startsWith('invoice.')) {
      const targets = members.filter((m) =>
        ['business_owner', 'admin', 'finance_manager', 'accountant'].includes(m.role)
      );
      if (targets.length > 0) return targets.map((t) => t.id);
    }

    if (routingKey.startsWith('payment.')) {
      const targets = members.filter((m) =>
        ['business_owner', 'admin', 'finance_manager', 'accountant'].includes(m.role)
      );
      if (targets.length > 0) return targets.map((t) => t.id);
    }

    if (routingKey.startsWith('reconciliation.')) {
      const targets = members.filter((m) =>
        ['business_owner', 'admin', 'finance_manager', 'accountant'].includes(m.role)
      );
      if (targets.length > 0) return targets.map((t) => t.id);
    }

    if (routingKey.startsWith('collection.')) {
      const targets = members.filter((m) =>
        ['business_owner', 'admin', 'collections_agent', 'finance_manager'].includes(m.role)
      );
      if (targets.length > 0) return targets.map((t) => t.id);
    }

    // Fallback: all members or default tenant admin user
    if (members.length > 0) {
      return members.map((m) => m.id);
    }

    return [`usr-${organizationId.slice(0, 8)}-admin`];
  }
}
