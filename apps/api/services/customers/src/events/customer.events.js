/**
 * CloudEvents v1.0 specifications for Customers Domain
 */

export const CUSTOMER_EVENT_TYPES = Object.freeze({
  CUSTOMER_CREATED: 'vyapaar.customer.created',
  CUSTOMER_UPDATED: 'vyapaar.customer.updated',
  CUSTOMER_ARCHIVED: 'vyapaar.customer.archived',
  CUSTOMER_RESTORED: 'vyapaar.customer.restored',
  CONTACT_ADDED: 'vyapaar.customer.contact_added',
  CONTACT_UPDATED: 'vyapaar.customer.contact_updated',
  ADDRESS_ADDED: 'vyapaar.customer.address_added',
  ADDRESS_UPDATED: 'vyapaar.customer.address_updated',
  CREDIT_TERMS_UPDATED: 'vyapaar.customer.credit_terms_updated',
  TAG_ASSIGNED: 'vyapaar.customer.tag_assigned',
  TAG_REMOVED: 'vyapaar.customer.tag_removed'
});

export const CUSTOMER_ROUTING_KEYS = Object.freeze({
  [CUSTOMER_EVENT_TYPES.CUSTOMER_CREATED]: 'customer.created.v1',
  [CUSTOMER_EVENT_TYPES.CUSTOMER_UPDATED]: 'customer.updated.v1',
  [CUSTOMER_EVENT_TYPES.CUSTOMER_ARCHIVED]: 'customer.archived.v1',
  [CUSTOMER_EVENT_TYPES.CUSTOMER_RESTORED]: 'customer.restored.v1',
  [CUSTOMER_EVENT_TYPES.CONTACT_ADDED]: 'customer.contact_added.v1',
  [CUSTOMER_EVENT_TYPES.CONTACT_UPDATED]: 'customer.contact_updated.v1',
  [CUSTOMER_EVENT_TYPES.ADDRESS_ADDED]: 'customer.address_added.v1',
  [CUSTOMER_EVENT_TYPES.ADDRESS_UPDATED]: 'customer.address_updated.v1',
  [CUSTOMER_EVENT_TYPES.CREDIT_TERMS_UPDATED]: 'customer.credit_terms_updated.v1',
  [CUSTOMER_EVENT_TYPES.TAG_ASSIGNED]: 'customer.tag_assigned.v1',
  [CUSTOMER_EVENT_TYPES.TAG_REMOVED]: 'customer.tag_removed.v1'
});
