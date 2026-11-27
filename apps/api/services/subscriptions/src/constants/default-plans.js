export const DEFAULT_PLANS = [
  {
    planCode: 'starter',
    name: 'Starter',
    description: 'Essential invoicing, receivables tracking, and standard file storage for small B2B teams.',
    billingInterval: 'monthly',
    billingIntervalCount: 1,
    currency: 'INR',
    basePrice: '1999.00',
    taxRatePercent: '18.00',
    trialDays: 14,
    isPublic: true,
    isActive: true,
    features: {
      max_users: { enabled: true, limitValue: 5, unit: 'users' },
      max_customers: { enabled: true, limitValue: 100, unit: 'customers' },
      max_monthly_invoices: { enabled: true, limitValue: 150, unit: 'invoices' },
      storage_bytes: { enabled: true, limitValue: 100 * 1024 * 1024, unit: 'bytes' },
      scheduled_reports: { enabled: false, limitValue: 0, unit: 'schedules' },
      collections: { enabled: false, limitValue: 0, unit: 'boolean' },
      reconciliation: { enabled: false, limitValue: 0, unit: 'boolean' },
      copilot: { enabled: false, limitValue: 0, unit: 'boolean' },
      workflows: { enabled: false, limitValue: 0, unit: 'boolean' }
    }
  },
  {
    planCode: 'growth',
    name: 'Growth',
    description: 'Automated bank reconciliation, collections recovery, and scheduled reports.',
    billingInterval: 'monthly',
    billingIntervalCount: 1,
    currency: 'INR',
    basePrice: '4999.00',
    taxRatePercent: '18.00',
    trialDays: 14,
    isPublic: true,
    isActive: true,
    features: {
      max_users: { enabled: true, limitValue: 20, unit: 'users' },
      max_customers: { enabled: true, limitValue: 1000, unit: 'customers' },
      max_monthly_invoices: { enabled: true, limitValue: 1500, unit: 'invoices' },
      storage_bytes: { enabled: true, limitValue: 1024 * 1024 * 1024, unit: 'bytes' },
      scheduled_reports: { enabled: true, limitValue: 10, unit: 'schedules' },
      collections: { enabled: true, limitValue: 1, unit: 'boolean' },
      reconciliation: { enabled: true, limitValue: 1, unit: 'boolean' },
      copilot: { enabled: false, limitValue: 0, unit: 'boolean' },
      workflows: { enabled: false, limitValue: 0, unit: 'boolean' }
    }
  },
  {
    planCode: 'professional',
    name: 'Professional',
    description: 'Full Cash Recovery Copilot, dual-control workflow approvals, and expanded storage.',
    billingInterval: 'monthly',
    billingIntervalCount: 1,
    currency: 'INR',
    basePrice: '9999.00',
    taxRatePercent: '18.00',
    trialDays: 14,
    isPublic: true,
    isActive: true,
    features: {
      max_users: { enabled: true, limitValue: 75, unit: 'users' },
      max_customers: { enabled: true, limitValue: 10000, unit: 'customers' },
      max_monthly_invoices: { enabled: true, limitValue: 10000, unit: 'invoices' },
      storage_bytes: { enabled: true, limitValue: 10 * 1024 * 1024 * 1024, unit: 'bytes' },
      scheduled_reports: { enabled: true, limitValue: 50, unit: 'schedules' },
      collections: { enabled: true, limitValue: 1, unit: 'boolean' },
      reconciliation: { enabled: true, limitValue: 1, unit: 'boolean' },
      copilot: { enabled: true, limitValue: 1, unit: 'boolean' },
      workflows: { enabled: true, limitValue: 1, unit: 'boolean' }
    }
  },
  {
    planCode: 'enterprise',
    name: 'Enterprise',
    description: 'Unlimited capacity, custom workflow governance, and tailored commercial terms.',
    billingInterval: 'annually',
    billingIntervalCount: 1,
    currency: 'INR',
    basePrice: '199999.00',
    taxRatePercent: '18.00',
    trialDays: 0,
    isPublic: true,
    isActive: true,
    isCustomPlan: true,
    features: {
      max_users: { enabled: true, limitValue: -1, unit: 'users' },
      max_customers: { enabled: true, limitValue: -1, unit: 'customers' },
      max_monthly_invoices: { enabled: true, limitValue: -1, unit: 'invoices' },
      storage_bytes: { enabled: true, limitValue: -1, unit: 'bytes' },
      scheduled_reports: { enabled: true, limitValue: -1, unit: 'schedules' },
      collections: { enabled: true, limitValue: 1, unit: 'boolean' },
      reconciliation: { enabled: true, limitValue: 1, unit: 'boolean' },
      copilot: { enabled: true, limitValue: 1, unit: 'boolean' },
      workflows: { enabled: true, limitValue: 1, unit: 'boolean' }
    }
  }
];
