import { z } from 'zod';

export const createBankAccountSchema = z.object({
  account_name: z.string().min(2).max(128),
  bank_name: z.string().min(2).max(128),
  account_number: z.string().min(4).max(64),
  account_currency: z.string().length(3).default('INR'),
  account_type: z.enum(['current', 'savings', 'escrow', 'overdraft', 'other']).default('current'),
  current_balance: z.coerce.number().optional().default(0),
  notes: z.string().max(1000).optional()
});

export const updateBankAccountSchema = z.object({
  account_name: z.string().min(2).max(128).optional(),
  bank_name: z.string().min(2).max(128).optional(),
  account_number: z.string().min(4).max(64).optional(),
  account_type: z.enum(['current', 'savings', 'escrow', 'overdraft', 'other']).optional(),
  notes: z.string().max(1000).optional().nullable()
});

export const uploadStatementSchema = z.object({
  bank_account_id: z.string().uuid(),
  statement_reference: z.string().min(3).max(64).optional(),
  file_format: z.enum(['csv', 'xlsx', 'mt940', 'camt053']).default('csv'),
  statement_start_date: z.string().optional().nullable(),
  statement_end_date: z.string().optional().nullable(),
  opening_balance: z.coerce.number().optional().nullable(),
  closing_balance: z.coerce.number().optional().nullable(),
  column_mapping: z.record(z.string()).optional(),
  csv_content: z.string().optional() // Optional raw content for JSON uploads
});

export const createManualMatchSchema = z.object({
  bank_transaction_id: z.string().uuid(),
  payment_id: z.string().uuid(),
  session_id: z.string().uuid().optional().nullable(),
  match_reason: z.string().min(3).max(500).default('Manual match confirmed by user')
});

export const runAutoMatchingSchema = z.object({
  statement_id: z.string().uuid().optional(),
  bank_account_id: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  auto_confirm: z.boolean().default(true)
});

export const reverseMatchSchema = z.object({
  reversal_reason: z.string().min(3).max(500)
});

export const createSessionSchema = z.object({
  bank_account_id: z.string().uuid(),
  statement_id: z.string().uuid().optional().nullable(),
  period_start: z.string().optional().nullable(),
  period_end: z.string().optional().nullable()
});

export const approveSessionSchema = z.object({
  approval_notes: z.string().max(1000).optional().nullable()
});

export const createExceptionSchema = z.object({
  session_id: z.string().uuid().optional().nullable(),
  bank_transaction_id: z.string().uuid().optional().nullable(),
  payment_id: z.string().uuid().optional().nullable(),
  exception_type: z.enum([
    'unmatched_bank_credit',
    'unmatched_bank_debit',
    'unmatched_payment',
    'amount_mismatch',
    'date_out_of_window',
    'duplicate_candidate',
    'bank_fee',
    'interest_credit',
    'reversal_discrepancy',
    'other'
  ]),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  description: z.string().min(3).max(1000),
  discrepancy_amount: z.coerce.number().optional().nullable(),
  currency: z.string().length(3).default('INR')
});

export const resolveExceptionSchema = z.object({
  resolution_notes: z.string().min(3).max(1000)
});
