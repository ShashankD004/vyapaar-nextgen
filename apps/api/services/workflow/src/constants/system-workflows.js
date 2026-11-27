export const SYSTEM_WORKFLOWS = [
  {
    code: 'credit_note_approval',
    name: 'Credit Note Dual-Control Approval',
    description: 'Requires finance reviewer approval before issuing GST credit notes.',
    domain: 'credit_notes',
    version: 1,
    isSystemWorkflow: true,
    triggerEvent: 'credit_note.submitted.v1',
    allowSelfApproval: false,
    steps: [
      {
        stepKey: 'finance_review',
        stepName: 'Finance Manager Review',
        stepType: 'approval',
        assignedRole: 'finance_manager',
        requiredPermission: 'workflows.approve',
        slaHours: 24,
        escalateToRole: 'business_owner',
        condition: { field: 'amount', op: 'gt', value: '0' }
      },
      {
        stepKey: 'owner_high_value_signoff',
        stepName: 'Executive Sign-Off (> INR 50,000)',
        stepType: 'approval',
        assignedRole: 'business_owner',
        requiredPermission: 'workflows.approve',
        slaHours: 48,
        condition: { field: 'amount', op: 'gte', value: '50000' }
      },
      {
        stepKey: 'issue_credit_note',
        stepName: 'Issue Approved Credit Note',
        stepType: 'domain_action',
        actionTarget: 'credit_notes.issue'
      }
    ]
  },
  {
    code: 'invoice_high_value_approval',
    name: 'High-Value Invoice Approval',
    description: 'Dual-control sign-off before issuing invoices above threshold.',
    domain: 'invoices',
    version: 1,
    isSystemWorkflow: true,
    triggerEvent: 'invoice.high_value_pending.v1',
    allowSelfApproval: false,
    steps: [
      {
        stepKey: 'finance_approval',
        stepName: 'Finance Approval',
        stepType: 'approval',
        assignedRole: 'finance_manager',
        requiredPermission: 'workflows.approve',
        slaHours: 24,
        escalateToRole: 'business_owner'
      },
      {
        stepKey: 'issue_invoice',
        stepName: 'Issue Invoice',
        stepType: 'domain_action',
        actionTarget: 'invoices.issue'
      }
    ]
  },
  {
    code: 'payment_reversal_approval',
    name: 'Payment Reversal Approval',
    description: 'Mandatory dual-control approval before reversing settled payments.',
    domain: 'payments',
    version: 1,
    isSystemWorkflow: true,
    triggerEvent: 'payment.reversal_requested.v1',
    allowSelfApproval: false,
    steps: [
      {
        stepKey: 'parallel_audit_finance_signoff',
        stepName: 'Parallel Finance & Controller Approval',
        stepType: 'parallel_approval',
        requiredApprovals: 2,
        approvers: [
          { assignedRole: 'finance_manager', requiredPermission: 'workflows.approve' },
          { assignedRole: 'business_owner', requiredPermission: 'workflows.approve' }
        ],
        slaHours: 24,
        escalateToRole: 'business_owner'
      },
      {
        stepKey: 'execute_reversal',
        stepName: 'Execute Payment Reversal',
        stepType: 'domain_action',
        actionTarget: 'payments.reverse'
      }
    ]
  },
  {
    code: 'collections_escalation_approval',
    name: 'Collections Legal Escalation Approval',
    description: 'Approves escalating overdue customer cases to formal collections.',
    domain: 'collections',
    version: 1,
    isSystemWorkflow: true,
    triggerEvent: null,
    allowSelfApproval: false,
    steps: [
      {
        stepKey: 'collections_lead_review',
        stepName: 'Collections Lead Approval',
        stepType: 'approval',
        assignedRole: 'collections_manager',
        requiredPermission: 'workflows.approve',
        slaHours: 48,
        escalateToRole: 'business_owner'
      },
      {
        stepKey: 'assign_collections_case',
        stepName: 'Assign Collections Case',
        stepType: 'domain_action',
        actionTarget: 'collections.assign'
      }
    ]
  },
  {
    code: 'export_sensitive_approval',
    name: 'Sensitive Financial Export & Report Approval',
    description: 'Requires manager approval before running sensitive financial reports or bulk exports.',
    domain: 'reporting',
    version: 1,
    isSystemWorkflow: true,
    triggerEvent: null,
    allowSelfApproval: false,
    steps: [
      {
        stepKey: 'compliance_review',
        stepName: 'Compliance Officer Review',
        stepType: 'approval',
        assignedRole: 'business_owner',
        requiredPermission: 'workflows.approve',
        slaHours: 12
      },
      {
        stepKey: 'trigger_report',
        stepName: 'Trigger Authorized Report Execution',
        stepType: 'domain_action',
        actionTarget: 'reporting.run'
      }
    ]
  }
];
