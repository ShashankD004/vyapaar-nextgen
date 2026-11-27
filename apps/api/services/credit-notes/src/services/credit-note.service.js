import { randomUUID } from 'node:crypto';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  addDecimal,
  subDecimal,
  compareDecimal,
  roundHalfUp
} from '@vyapaar/shared';
import { sequelize } from '../config/database.js';
import {
  CREDIT_NOTE_ACTIVITY_TYPES,
  CREDIT_NOTE_STATUSES,
  ELIGIBLE_INVOICE_STATUSES,
  getCurrencyScale
} from '../constants/credit-note.constants.js';
import { CREDIT_NOTE_EVENT_TYPES } from '../events/credit-note.events.js';
import { creditNotePublisher } from '../events/credit-note.publisher.js';
import {
  CreditNote,
  CreditNoteActivity,
  CreditNoteApplication,
  CreditNoteApprovalConfig,
  CreditNoteLine,
  CreditNoteTaxSnapshot
} from '../models/index.js';
import { creditNoteRepository } from '../repositories/credit-note.repository.js';
import { calculateCreditNoteTotals } from '../utils/credit-calculator.js';
import { generateCreditNotePdfBuffer } from '../utils/pdf-generator.js';
import { invoiceClient } from './invoice-client.service.js';
import { creditNoteNumberingService } from './numbering.service.js';

function formatMoneyForCurrency(val, currency = 'INR') {
  if (val === null || val === undefined) return '0.00';
  return roundHalfUp(String(val), getCurrencyScale(currency));
}

function serializeCreditNote(cn) {
  if (!cn) return null;
  const plain = typeof cn.toJSON === 'function' ? cn.toJSON() : { ...cn };
  const currency = plain.currency || 'INR';
  const scale = getCurrencyScale(currency);
  plain.subtotal = formatMoneyForCurrency(plain.subtotal, currency);
  plain.discount_amount = formatMoneyForCurrency(plain.discount_amount, currency);
  plain.taxable_amount = formatMoneyForCurrency(plain.taxable_amount, currency);
  plain.tax_amount = formatMoneyForCurrency(plain.tax_amount, currency);
  plain.total_amount = formatMoneyForCurrency(plain.total_amount, currency);
  plain.applied_amount = formatMoneyForCurrency(plain.applied_amount, currency);
  plain.remaining_credit_amount = formatMoneyForCurrency(plain.remaining_credit_amount, currency);

  if (Array.isArray(plain.taxSnapshots)) {
    plain.taxSnapshots = plain.taxSnapshots.map((snap) => ({
      ...snap,
      tax_rate: roundHalfUp(String(snap.tax_rate ?? '0'), 2),
      taxable_amount: roundHalfUp(String(snap.taxable_amount ?? '0'), scale),
      tax_amount: roundHalfUp(String(snap.tax_amount ?? '0'), scale)
    }));
  }

  if (Array.isArray(plain.lines)) {
    plain.lines = plain.lines.map((line) => ({
      ...line,
      quantity: roundHalfUp(String(line.quantity ?? '0'), 4),
      unit_price: roundHalfUp(String(line.unit_price ?? '0'), 4),
      discount: roundHalfUp(String(line.discount ?? '0'), scale),
      tax_rate_snapshot: roundHalfUp(String(line.tax_rate_snapshot ?? '0'), 2),
      taxable_amount: roundHalfUp(String(line.taxable_amount ?? '0'), scale),
      tax_amount: roundHalfUp(String(line.tax_amount ?? '0'), scale),
      line_subtotal: roundHalfUp(String(line.line_subtotal ?? '0'), scale),
      line_total: roundHalfUp(String(line.line_total ?? '0'), scale)
    }));
  }

  if (Array.isArray(plain.applications)) {
    plain.applications = plain.applications.map((app) => ({
      ...app,
      applied_amount: roundHalfUp(String(app.applied_amount ?? '0'), scale)
    }));
  }

  return plain;
}

export class CreditNoteService {
  async getApprovalConfig(organizationId) {
    let config = await CreditNoteApprovalConfig.findOne({
      where: { organization_id: organizationId }
    });
    if (!config) {
      config = await CreditNoteApprovalConfig.create({
        organization_id: organizationId,
        auto_approve_threshold: '10000.00',
        require_dual_control: true
      });
    }
    return config;
  }

  async updateApprovalConfig(organizationId, payload, actorId) {
    const [config] = await CreditNoteApprovalConfig.findOrCreate({
      where: { organization_id: organizationId },
      defaults: {
        auto_approve_threshold: roundHalfUp(payload.autoApproveThreshold, 2),
        require_dual_control: payload.requireDualControl,
        updated_by: actorId
      }
    });
    await config.update({
      auto_approve_threshold: roundHalfUp(payload.autoApproveThreshold, 2),
      require_dual_control: payload.requireDualControl,
      updated_by: actorId
    });
    return config;
  }

  async #validateAndComputeLines(organizationId, invoice, rawLines, { excludeCreditNoteId = null, transaction }) {
    const existingNotes = await creditNoteRepository.findNonVoidedByInvoice(invoice.id, organizationId, {
      excludeCreditNoteId,
      transaction
    });

    let previouslyCreditedAmount = '0';
    const previouslyCreditedLineQty = new Map();

    for (const cn of existingNotes) {
      previouslyCreditedAmount = addDecimal(previouslyCreditedAmount, String(cn.total_amount || '0'));
      for (const line of cn.lines || []) {
        if (line.original_invoice_line_id) {
          const prev = previouslyCreditedLineQty.get(line.original_invoice_line_id) || '0';
          previouslyCreditedLineQty.set(
            line.original_invoice_line_id,
            addDecimal(prev, String(line.quantity))
          );
        }
      }
    }

    const invoiceLinesById = new Map((invoice.lines || []).map((l) => [l.id, l]));
    const batchLineQty = new Map();

    const normalizedInputs = rawLines.map((item, idx) => {
      let matchedLine = null;
      if (item.originalInvoiceLineId) {
        matchedLine = invoiceLinesById.get(item.originalInvoiceLineId);
        if (!matchedLine) {
          throw new BadRequestError(
            `Line ${idx + 1}: originalInvoiceLineId '${item.originalInvoiceLineId}' does not belong to invoice ${invoice.invoice_number || invoice.id}`
          );
        }

        const prevQty = previouslyCreditedLineQty.get(matchedLine.id) || '0';
        const batchQty = batchLineQty.get(matchedLine.id) || '0';
        const nextTotalQty = addDecimal(addDecimal(prevQty, batchQty), String(item.quantity));
        if (compareDecimal(nextTotalQty, String(matchedLine.quantity)) > 0) {
          throw new ConflictError(
            `Over-credit prevented on line ${idx + 1}: credited quantity (${nextTotalQty}) exceeds invoiced quantity (${matchedLine.quantity})`
          );
        }
        batchLineQty.set(matchedLine.id, addDecimal(batchQty, String(item.quantity)));
      }

      const productName =
        item.productNameSnapshot ||
        matchedLine?.name_snapshot ||
        (() => {
          throw new BadRequestError(`Line ${idx + 1}: productNameSnapshot is required`);
        })();

      const unitPrice =
        item.unitPrice !== undefined && item.unitPrice !== null
          ? String(item.unitPrice)
          : matchedLine
            ? String(matchedLine.unit_price)
            : (() => {
                throw new BadRequestError(`Line ${idx + 1}: unitPrice is required`);
              })();

      const taxRate =
        item.taxRate !== undefined && item.taxRate !== null
          ? String(item.taxRate)
          : matchedLine
            ? String(matchedLine.tax_rate)
            : '0';

      return {
        originalInvoiceLineId: matchedLine ? matchedLine.id : item.originalInvoiceLineId || null,
        productId: item.productId || matchedLine?.product_id || null,
        skuSnapshot: item.skuSnapshot || matchedLine?.sku_snapshot || null,
        productNameSnapshot: productName,
        descriptionSnapshot: item.descriptionSnapshot ?? matchedLine?.description_snapshot ?? null,
        hsnSacSnapshot: item.hsnSacSnapshot || matchedLine?.hsn_sac_snapshot || null,
        unitCodeSnapshot: item.unitCodeSnapshot || matchedLine?.unit_code_snapshot || null,
        quantity: String(item.quantity),
        unitPrice,
        discount: item.discount ? String(item.discount) : '0',
        taxCodeSnapshot: item.taxCodeSnapshot || null,
        taxRate
      };
    });

    const calculated = calculateCreditNoteTotals({
      lines: normalizedInputs,
      currency: invoice.currency || 'INR',
      supplyType: invoice.supply_type || 'intra_state',
      isTaxInclusive: Boolean(invoice.is_tax_inclusive)
    });

    const totalProposedWithExisting = addDecimal(previouslyCreditedAmount, calculated.totalAmount);
    if (compareDecimal(totalProposedWithExisting, String(invoice.grand_total)) > 0) {
      const remainingEligible = subDecimal(String(invoice.grand_total), previouslyCreditedAmount);
      throw new ConflictError(
        `Over-credit prevented: requested credit (${calculated.totalAmount}) exceeds remaining eligible invoice amount (${roundHalfUp(remainingEligible, calculated.scale)})`
      );
    }

    return {
      calculated,
      previouslyCreditedAmount
    };
  }

  async createCreditNote(
    organizationId,
    payload,
    actorId,
    { authHeader, correlationId } = {}
  ) {
    if (payload.idempotencyKey) {
      const existing = await creditNoteRepository.findByIdempotencyKey(
        payload.idempotencyKey,
        organizationId
      );
      if (existing) {
        return serializeCreditNote(existing);
      }
    }

    const invoice = await invoiceClient.fetchInvoiceById(organizationId, payload.invoiceId, {
      authHeader,
      correlationId
    });

    if (!invoice || invoice.organization_id !== organizationId) {
      throw new NotFoundError('Source invoice not found in this organization');
    }

    if (!ELIGIBLE_INVOICE_STATUSES.includes(String(invoice.status).toLowerCase())) {
      throw new ConflictError(
        `Invoice status '${invoice.status}' is not eligible for a credit note. Only issued/settled invoices can be credited.`
      );
    }

    const created = await sequelize.transaction(async (transaction) => {
      if (payload.idempotencyKey) {
        const existingInTx = await creditNoteRepository.findByIdempotencyKey(
          payload.idempotencyKey,
          organizationId,
          { transaction }
        );
        if (existingInTx) return existingInTx;
      }

      const { calculated } = await this.#validateAndComputeLines(
        organizationId,
        invoice,
        payload.lines,
        { transaction }
      );

      const draftReference = `CN-DRF-${randomUUID().slice(0, 8).toUpperCase()}`;
      const issueDate = payload.issueDate || new Date().toISOString().slice(0, 10);

      const creditNote = await CreditNote.create(
        {
          organization_id: organizationId,
          credit_note_number: null,
          draft_reference: draftReference,
          invoice_id: invoice.id,
          invoice_number_snapshot: invoice.invoice_number || invoice.draft_reference,
          invoice_date_snapshot: invoice.issue_date,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer_name,
          customer_gstin: invoice.customer_gstin || null,
          customer_snapshot: invoice.customer_snapshot || { name: invoice.customer_name },
          supplier_snapshot: payload.supplierSnapshot || null,
          supply_type: invoice.supply_type || 'intra_state',
          place_of_supply: invoice.place_of_supply || null,
          is_tax_inclusive: Boolean(invoice.is_tax_inclusive),
          status: CREDIT_NOTE_STATUSES.DRAFT,
          issue_date: issueDate,
          reason_code: payload.reasonCode,
          reason_description: payload.reasonDescription || null,
          currency: calculated.currency,
          subtotal: calculated.subtotal,
          discount_amount: calculated.discountAmount,
          taxable_amount: calculated.taxableAmount,
          tax_amount: calculated.taxAmount,
          total_amount: calculated.totalAmount,
          applied_amount: formatMoneyForCurrency('0', calculated.currency),
          remaining_credit_amount: formatMoneyForCurrency('0', calculated.currency),
          idempotency_key: payload.idempotencyKey || null,
          created_by: actorId || null
        },
        { transaction }
      );

      for (const line of calculated.lines) {
        await CreditNoteLine.create(
          {
            organization_id: organizationId,
            credit_note_id: creditNote.id,
            line_number: line.lineNumber,
            original_invoice_line_id: line.originalInvoiceLineId,
            product_id: line.productId,
            sku_snapshot: line.skuSnapshot,
            product_name_snapshot: line.productNameSnapshot,
            description_snapshot: line.descriptionSnapshot,
            hsn_sac_snapshot: line.hsnSacSnapshot,
            unit_code_snapshot: line.unitCodeSnapshot,
            quantity: line.quantity,
            unit_price: line.unitPrice,
            discount: line.discount,
            tax_code_snapshot: line.taxCodeSnapshot,
            tax_rate_snapshot: line.taxRateSnapshot,
            taxable_amount: line.taxableAmount,
            tax_amount: line.taxAmount,
            line_subtotal: line.lineSubtotal,
            line_total: line.lineTotal
          },
          { transaction }
        );
      }

      for (const snap of calculated.taxSnapshots) {
        await CreditNoteTaxSnapshot.create(
          {
            organization_id: organizationId,
            credit_note_id: creditNote.id,
            ...snap
          },
          { transaction }
        );
      }

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: creditNote.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.CREATED,
          title: 'Credit note draft created',
          description: `Draft ${draftReference} created against invoice ${creditNote.invoice_number_snapshot} for ${creditNote.currency} ${creditNote.total_amount}`,
          metadata: {
            invoiceId: invoice.id,
            reasonCode: payload.reasonCode,
            totalAmount: creditNote.total_amount
          },
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.CREATED,
        aggregateId: creditNote.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: creditNote.id,
          organization_id: organizationId,
          draft_reference: draftReference,
          invoice_id: invoice.id,
          customer_id: invoice.customer_id,
          total_amount: creditNote.total_amount,
          currency: creditNote.currency,
          status: creditNote.status
        }
      });

      return creditNoteRepository.findByIdAndOrg(creditNote.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(created);
  }

  async updateCreditNote(organizationId, creditNoteId, payload, actorId, { authHeader, correlationId } = {}) {
    const updated = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        includeRelations: true,
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) {
        throw new NotFoundError('Credit note not found');
      }
      if (cn.status !== CREDIT_NOTE_STATUSES.DRAFT) {
        throw new ConflictError(`Cannot edit credit note in '${cn.status}' status. Only DRAFT credit notes are editable.`);
      }

      const updateFields = {};
      if (payload.issueDate !== undefined) updateFields.issue_date = payload.issueDate;
      if (payload.reasonCode !== undefined) updateFields.reason_code = payload.reasonCode;
      if (payload.reasonDescription !== undefined) updateFields.reason_description = payload.reasonDescription;

      if (payload.lines) {
        const invoice = await invoiceClient.fetchInvoiceById(organizationId, cn.invoice_id, {
          authHeader,
          correlationId
        });
        const { calculated } = await this.#validateAndComputeLines(
          organizationId,
          invoice,
          payload.lines,
          { excludeCreditNoteId: cn.id, transaction }
        );

        await CreditNoteLine.destroy({ where: { credit_note_id: cn.id }, transaction });
        await CreditNoteTaxSnapshot.destroy({ where: { credit_note_id: cn.id }, transaction });

        for (const line of calculated.lines) {
          await CreditNoteLine.create(
            {
              organization_id: organizationId,
              credit_note_id: cn.id,
              line_number: line.lineNumber,
              original_invoice_line_id: line.originalInvoiceLineId,
              product_id: line.productId,
              sku_snapshot: line.skuSnapshot,
              product_name_snapshot: line.productNameSnapshot,
              description_snapshot: line.descriptionSnapshot,
              hsn_sac_snapshot: line.hsnSacSnapshot,
              unit_code_snapshot: line.unitCodeSnapshot,
              quantity: line.quantity,
              unit_price: line.unitPrice,
              discount: line.discount,
              tax_code_snapshot: line.taxCodeSnapshot,
              tax_rate_snapshot: line.taxRateSnapshot,
              taxable_amount: line.taxableAmount,
              tax_amount: line.taxAmount,
              line_subtotal: line.lineSubtotal,
              line_total: line.lineTotal
            },
            { transaction }
          );
        }

        for (const snap of calculated.taxSnapshots) {
          await CreditNoteTaxSnapshot.create(
            { organization_id: organizationId, credit_note_id: cn.id, ...snap },
            { transaction }
          );
        }

        updateFields.subtotal = calculated.subtotal;
        updateFields.discount_amount = calculated.discountAmount;
        updateFields.taxable_amount = calculated.taxableAmount;
        updateFields.tax_amount = calculated.taxAmount;
        updateFields.total_amount = calculated.totalAmount;
      }

      await cn.update(updateFields, { transaction });

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.UPDATED,
          title: 'Credit note draft updated',
          description: `Updated draft ${cn.draft_reference}`,
          performed_by: actorId || null
        },
        { transaction }
      );

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(updated);
  }

  async submitCreditNote(organizationId, creditNoteId, actorId, { correlationId } = {}) {
    const result = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');
      if (cn.status !== CREDIT_NOTE_STATUSES.DRAFT) {
        throw new ConflictError(`Cannot submit credit note from status '${cn.status}'`);
      }

      const approvalConfig = await this.getApprovalConfig(organizationId);
      const needsApproval = compareDecimal(String(cn.total_amount), String(approvalConfig.auto_approve_threshold)) > 0;

      const nextStatus = needsApproval ? CREDIT_NOTE_STATUSES.PENDING_APPROVAL : CREDIT_NOTE_STATUSES.APPROVED;

      await cn.update(
        {
          status: nextStatus,
          submitted_by: actorId || null,
          submitted_at: new Date(),
          ...(needsApproval ? {} : { approved_by: actorId || null, approved_at: new Date() })
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.SUBMITTED,
          title: needsApproval ? 'Submitted for approval' : 'Auto-approved within threshold',
          description: needsApproval
            ? `Amount ${cn.currency} ${cn.total_amount} exceeds auto-approval limit (${approvalConfig.auto_approve_threshold})`
            : `Amount ${cn.currency} ${cn.total_amount} auto-approved`,
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: needsApproval ? CREDIT_NOTE_EVENT_TYPES.SUBMITTED : CREDIT_NOTE_EVENT_TYPES.APPROVED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          organization_id: organizationId,
          invoice_id: cn.invoice_id,
          customer_name: cn.customer_name,
          total_amount: cn.total_amount,
          status: nextStatus
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async approveCreditNote(organizationId, creditNoteId, actorId, { correlationId } = {}) {
    const result = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');
      if (cn.status !== CREDIT_NOTE_STATUSES.PENDING_APPROVAL) {
        throw new ConflictError(`Cannot approve credit note in '${cn.status}' status`);
      }

      const approvalConfig = await this.getApprovalConfig(organizationId);
      if (approvalConfig.require_dual_control && cn.created_by && cn.created_by === actorId) {
        throw new ForbiddenError(
          'Separation of duties violation: creator cannot approve their own credit note'
        );
      }

      await cn.update(
        {
          status: CREDIT_NOTE_STATUSES.APPROVED,
          approved_by: actorId || null,
          approved_at: new Date()
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.APPROVED,
          title: 'Credit note approved',
          description: `Approved for issuance (${cn.currency} ${cn.total_amount})`,
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.APPROVED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          organization_id: organizationId,
          invoice_id: cn.invoice_id,
          customer_name: cn.customer_name,
          total_amount: cn.total_amount,
          status: CREDIT_NOTE_STATUSES.APPROVED
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async rejectCreditNote(organizationId, creditNoteId, reason, actorId, { correlationId } = {}) {
    const result = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');
      if (cn.status !== CREDIT_NOTE_STATUSES.PENDING_APPROVAL) {
        throw new ConflictError(`Cannot reject credit note in '${cn.status}' status`);
      }

      await cn.update(
        {
          status: CREDIT_NOTE_STATUSES.DRAFT,
          rejected_by: actorId || null,
          rejected_at: new Date(),
          rejection_reason: reason
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.REJECTED,
          title: 'Credit note rejected back to draft',
          description: reason,
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.REJECTED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          organization_id: organizationId,
          reason,
          status: CREDIT_NOTE_STATUSES.DRAFT
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async issueCreditNote(organizationId, creditNoteId, actorId, { correlationId } = {}) {
    const result = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');

      // Idempotent return if already issued
      if (
        cn.status === CREDIT_NOTE_STATUSES.ISSUED ||
        cn.status === CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED ||
        cn.status === CREDIT_NOTE_STATUSES.FULLY_APPLIED
      ) {
        return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
          includeRelations: true,
          transaction
        });
      }

      if (cn.status === CREDIT_NOTE_STATUSES.VOIDED) {
        throw new ConflictError('Cannot issue a voided credit note');
      }

      if (cn.status === CREDIT_NOTE_STATUSES.PENDING_APPROVAL) {
        throw new ConflictError('Credit note is pending approval and cannot be issued until approved');
      }

      if (cn.status === CREDIT_NOTE_STATUSES.DRAFT) {
        const approvalConfig = await this.getApprovalConfig(organizationId);
        if (compareDecimal(String(cn.total_amount), String(approvalConfig.auto_approve_threshold)) > 0) {
          throw new ConflictError(
            `Credit note amount (${cn.total_amount}) exceeds auto-approval threshold (${approvalConfig.auto_approve_threshold}). Submit for approval first.`
          );
        }
      }

      const creditNoteNumber = await creditNoteNumberingService.allocateNextNumber(
        organizationId,
        cn.issue_date,
        { transaction }
      );

      await cn.update(
        {
          credit_note_number: creditNoteNumber,
          status: CREDIT_NOTE_STATUSES.ISSUED,
          remaining_credit_amount: formatMoneyForCurrency(cn.total_amount, cn.currency),
          issued_by: actorId || null,
          issued_at: new Date()
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.ISSUED,
          title: `Credit note issued: ${creditNoteNumber}`,
          description: `Issued for ${cn.currency} ${cn.total_amount} against invoice ${cn.invoice_number_snapshot}. Does not automatically refund cash.`,
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.ISSUED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          organization_id: organizationId,
          credit_note_number: creditNoteNumber,
          invoice_id: cn.invoice_id,
          customer_id: cn.customer_id,
          customer_name: cn.customer_name,
          total_amount: cn.total_amount,
          currency: cn.currency,
          status: CREDIT_NOTE_STATUSES.ISSUED
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async applyCreditNote(
    organizationId,
    creditNoteId,
    { amount, notes, idempotencyKey } = {},
    actorId,
    { authHeader, correlationId } = {}
  ) {
    const result = await sequelize.transaction(async (transaction) => {
      if (idempotencyKey) {
        const existingApp = await CreditNoteApplication.findOne({
          where: { organization_id: organizationId, idempotency_key: idempotencyKey },
          transaction
        });
        if (existingApp) {
          return creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
            includeRelations: true,
            transaction
          });
        }
      }

      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');

      if (
        cn.status !== CREDIT_NOTE_STATUSES.ISSUED &&
        cn.status !== CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED
      ) {
        throw new ConflictError(
          `Credit note in '${cn.status}' status cannot be applied. Must be ISSUED or PARTIALLY_APPLIED.`
        );
      }

      const scale = getCurrencyScale(cn.currency);
      const remainingCredit = String(cn.remaining_credit_amount);
      const applyAmount = amount ? roundHalfUp(String(amount), scale) : remainingCredit;

      if (compareDecimal(applyAmount, '0') <= 0) {
        throw new BadRequestError('Application amount must be greater than zero');
      }
      if (compareDecimal(applyAmount, remainingCredit) > 0) {
        throw new ConflictError(
          `Requested application (${applyAmount}) exceeds remaining unapplied credit (${remainingCredit})`
        );
      }

      // Verify live invoice obligation via authorized Invoices Service API
      const invoice = await invoiceClient.fetchInvoiceById(organizationId, cn.invoice_id, {
        authHeader,
        correlationId
      });

      const invoiceBalanceDue = String(invoice.balance_due ?? invoice.grand_total);
      if (compareDecimal(applyAmount, invoiceBalanceDue) > 0) {
        throw new ConflictError(
          `Application amount (${applyAmount}) exceeds invoice outstanding balance (${invoiceBalanceDue}). If the customer already paid, process a separate refund through the Payments Service.`
        );
      }

      const nextApplied = roundHalfUp(addDecimal(String(cn.applied_amount), applyAmount), scale);
      const nextRemaining = roundHalfUp(subDecimal(remainingCredit, applyAmount), scale);
      const nextStatus =
        compareDecimal(nextRemaining, '0') === 0
          ? CREDIT_NOTE_STATUSES.FULLY_APPLIED
          : CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED;

      await CreditNoteApplication.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          invoice_id: cn.invoice_id,
          applied_amount: applyAmount,
          applied_by: actorId || null,
          applied_at: new Date(),
          idempotency_key: idempotencyKey || null,
          notes: notes || null
        },
        { transaction }
      );

      await cn.update(
        {
          applied_amount: nextApplied,
          remaining_credit_amount: nextRemaining,
          status: nextStatus
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.APPLIED,
          title: `Applied ${cn.currency} ${applyAmount} to invoice ${cn.invoice_number_snapshot}`,
          description: notes || `Remaining unapplied credit: ${cn.currency} ${nextRemaining}`,
          metadata: { appliedAmount: applyAmount, remainingCredit: nextRemaining },
          performed_by: actorId || null
        },
        { transaction }
      );

      // Emits credit_note.applied.v1 consumed by Invoices Service to adjust credited_amount & balance_due
      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.APPLIED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          credit_note_id: cn.id,
          credit_note_number: cn.credit_note_number,
          organization_id: organizationId,
          invoice_id: cn.invoice_id,
          invoiceId: cn.invoice_id,
          amount: applyAmount,
          remaining_credit_amount: nextRemaining,
          status: nextStatus
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async voidCreditNote(organizationId, creditNoteId, reason, actorId, { correlationId } = {}) {
    const result = await sequelize.transaction(async (transaction) => {
      const cn = await creditNoteRepository.findByIdAndOrg(creditNoteId, organizationId, {
        transaction,
        lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
      });
      if (!cn) throw new NotFoundError('Credit note not found');

      if (cn.status === CREDIT_NOTE_STATUSES.VOIDED) {
        throw new ConflictError('Credit note is already voided');
      }
      if (
        cn.status === CREDIT_NOTE_STATUSES.PARTIALLY_APPLIED ||
        cn.status === CREDIT_NOTE_STATUSES.FULLY_APPLIED ||
        compareDecimal(String(cn.applied_amount), '0') > 0
      ) {
        throw new ConflictError(
          'Cannot void a credit note that has already been applied to an invoice'
        );
      }

      await cn.update(
        {
          status: CREDIT_NOTE_STATUSES.VOIDED,
          remaining_credit_amount: formatMoneyForCurrency('0', cn.currency),
          voided_by: actorId || null,
          voided_at: new Date(),
          void_reason: reason
        },
        { transaction }
      );

      await CreditNoteActivity.create(
        {
          organization_id: organizationId,
          credit_note_id: cn.id,
          activity_type: CREDIT_NOTE_ACTIVITY_TYPES.VOIDED,
          title: 'Credit note voided',
          description: reason,
          performed_by: actorId || null
        },
        { transaction }
      );

      await creditNotePublisher.publish({
        type: CREDIT_NOTE_EVENT_TYPES.VOIDED,
        aggregateId: cn.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: cn.id,
          organization_id: organizationId,
          credit_note_number: cn.credit_note_number,
          invoice_id: cn.invoice_id,
          reason,
          status: CREDIT_NOTE_STATUSES.VOIDED
        }
      });

      return creditNoteRepository.findByIdAndOrg(cn.id, organizationId, {
        includeRelations: true,
        transaction
      });
    });

    return serializeCreditNote(result);
  }

  async listCreditNotes(organizationId, query) {
    const res = await creditNoteRepository.list(organizationId, query);
    return {
      items: res.items.map(serializeCreditNote),
      pagination: res.pagination
    };
  }

  async getCreditNoteById(organizationId, id) {
    const cn = await creditNoteRepository.findByIdAndOrg(id, organizationId, {
      includeRelations: true
    });
    if (!cn) throw new NotFoundError('Credit note not found');
    const activities = await creditNoteRepository.listActivities(id, organizationId);
    const serialized = serializeCreditNote(cn);
    serialized.activities = activities;
    return serialized;
  }

  async getCreditNoteByNumber(organizationId, creditNoteNumber) {
    const cn = await creditNoteRepository.findByNumberAndOrg(creditNoteNumber, organizationId);
    if (!cn) throw new NotFoundError('Credit note not found');
    return serializeCreditNote(cn);
  }

  async getByInvoice(organizationId, invoiceId, { authHeader, correlationId } = {}) {
    const invoice = await invoiceClient.fetchInvoiceById(organizationId, invoiceId, {
      authHeader,
      correlationId
    });
    const notes = await creditNoteRepository.findNonVoidedByInvoice(invoiceId, organizationId);
    let totalCredited = '0';
    for (const cn of notes) {
      totalCredited = addDecimal(totalCredited, String(cn.total_amount || '0'));
    }
    const scale = getCurrencyScale(invoice.currency || 'INR');
    const remainingEligible = subDecimal(String(invoice.grand_total), totalCredited);

    return {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number || invoice.draft_reference,
      currency: invoice.currency || 'INR',
      invoiceGrandTotal: roundHalfUp(String(invoice.grand_total), scale),
      invoicePaidAmount: roundHalfUp(String(invoice.paid_amount || '0'), scale),
      invoiceBalanceDue: roundHalfUp(String(invoice.balance_due ?? invoice.grand_total), scale),
      totalCredited: roundHalfUp(totalCredited, scale),
      remainingEligibleCredit:
        compareDecimal(remainingEligible, '0') < 0
          ? roundHalfUp('0', scale)
          : roundHalfUp(remainingEligible, scale),
      creditNotes: notes.map(serializeCreditNote)
    };
  }

  async getCreditNotePdf(organizationId, id) {
    const cn = await creditNoteRepository.findByIdAndOrg(id, organizationId, {
      includeRelations: true
    });
    if (!cn) throw new NotFoundError('Credit note not found');
    const buffer = generateCreditNotePdfBuffer(serializeCreditNote(cn));
    const filename = `${cn.credit_note_number || cn.draft_reference}.pdf`;
    return { buffer, filename };
  }

  async getDashboardStats(organizationId) {
    const all = await creditNoteRepository.listAllForExport(organizationId, {});
    const counts = {
      totalCreditNotes: all.length,
      draftCount: 0,
      pendingApprovalCount: 0,
      approvedCount: 0,
      issuedCount: 0,
      partiallyAppliedCount: 0,
      fullyAppliedCount: 0,
      voidedCount: 0
    };

    const totalsByCurrency = new Map();

    for (const cn of all) {
      const cur = cn.currency || 'INR';
      const bucket = totalsByCurrency.get(cur) || { issuedTotal: '0', appliedTotal: '0', unappliedTotal: '0' };

      switch (cn.status) {
        case 'DRAFT':
          counts.draftCount += 1;
          break;
        case 'PENDING_APPROVAL':
          counts.pendingApprovalCount += 1;
          break;
        case 'APPROVED':
          counts.approvedCount += 1;
          break;
        case 'ISSUED':
          counts.issuedCount += 1;
          break;
        case 'PARTIALLY_APPLIED':
          counts.partiallyAppliedCount += 1;
          break;
        case 'FULLY_APPLIED':
          counts.fullyAppliedCount += 1;
          break;
        case 'VOIDED':
          counts.voidedCount += 1;
          break;
        default:
          break;
      }

      if (['ISSUED', 'PARTIALLY_APPLIED', 'FULLY_APPLIED'].includes(cn.status)) {
        bucket.issuedTotal = addDecimal(bucket.issuedTotal, String(cn.total_amount || '0'));
        bucket.appliedTotal = addDecimal(bucket.appliedTotal, String(cn.applied_amount || '0'));
        bucket.unappliedTotal = addDecimal(bucket.unappliedTotal, String(cn.remaining_credit_amount || '0'));
        totalsByCurrency.set(cur, bucket);
      }
    }

    const currencyTotals = {};
    for (const [cur, bucket] of totalsByCurrency.entries()) {
      const scale = getCurrencyScale(cur);
      currencyTotals[cur] = {
        issuedTotal: roundHalfUp(bucket.issuedTotal, scale),
        appliedTotal: roundHalfUp(bucket.appliedTotal, scale),
        unappliedTotal: roundHalfUp(bucket.unappliedTotal, scale)
      };
    }

    const defaultInr = currencyTotals.INR || {
      issuedTotal: '0.00',
      appliedTotal: '0.00',
      unappliedTotal: '0.00'
    };

    return {
      ...counts,
      totalIssuedCreditAmount: defaultInr.issuedTotal,
      totalAppliedCreditAmount: defaultInr.appliedTotal,
      totalUnappliedCreditAmount: defaultInr.unappliedTotal,
      currencyTotals
    };
  }

  async exportCreditNotes(organizationId, query) {
    const items = await creditNoteRepository.listAllForExport(organizationId, query);
    return items.map(serializeCreditNote);
  }
}

export const creditNoteService = new CreditNoteService();
