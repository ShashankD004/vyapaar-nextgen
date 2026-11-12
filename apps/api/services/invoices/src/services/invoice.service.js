import crypto from 'crypto';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  addDecimal,
  compareDecimal,
  formatMoney,
  getCurrencyPrecision
} from '@vyapaar/shared';
import { sequelize } from '../config/database.js';
import { INVOICE_ACTIVITY_TYPES, INVOICE_STATUSES } from '../constants/invoice.constants.js';
import { INVOICE_EVENT_TYPES } from '../events/invoice.events.js';
import { invoicePublisher } from '../events/invoice.publisher.js';
import {
  Invoice,
  InvoiceActivity,
  InvoiceLine,
  InvoiceStatusHistory,
  InvoiceTaxSnapshot
} from '../models/index.js';
import { invoiceRepository } from '../repositories/invoice.repository.js';
import { invoiceNumberSequenceRepository } from '../repositories/number-sequence.repository.js';
import { calculateInvoiceTotals } from './invoice-calculator.service.js';
import { upstreamClientService } from './upstream-client.service.js';
import { generateInvoicePdfBuffer } from '../utils/pdf-generator.js';

function addDaysToDateOnly(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (Number(days) || 0));
  return d.toISOString().slice(0, 10);
}

export function serializeInvoice(invoice) {
  if (!invoice) return null;
  const plain = typeof invoice.toJSON === 'function' ? invoice.toJSON() : { ...invoice };
  const prec = getCurrencyPrecision(plain.currency || 'INR');
  plain.discount_value = formatMoney(plain.discount_value, prec);
  plain.subtotal = formatMoney(plain.subtotal, prec);
  plain.discount_total = formatMoney(plain.discount_total, prec);
  plain.taxable_amount = formatMoney(plain.taxable_amount, prec);
  plain.tax_total = formatMoney(plain.tax_total, prec);
  plain.round_off = formatMoney(plain.round_off, prec);
  plain.grand_total = formatMoney(plain.grand_total, prec);
  plain.paid_amount = formatMoney(plain.paid_amount, prec);
  plain.credited_amount = formatMoney(plain.credited_amount, prec);
  plain.balance_due = formatMoney(plain.balance_due, prec);

  const today = new Date().toISOString().slice(0, 10);
  plain.is_overdue = Boolean(
    (plain.status === INVOICE_STATUSES.ISSUED ||
      plain.status === INVOICE_STATUSES.PARTIALLY_PAID) &&
      compareDecimal(plain.balance_due, '0') > 0 &&
      plain.due_date < today
  );

  if (Array.isArray(plain.lines)) {
    plain.lines = plain.lines.map((l) => ({
      ...l,
      quantity: formatMoney(l.quantity, 4),
      unit_price: formatMoney(l.unit_price, 4),
      discount_value: formatMoney(l.discount_value, 2),
      discount_amount: formatMoney(l.discount_amount, prec),
      taxable_amount: formatMoney(l.taxable_amount, prec),
      tax_rate: formatMoney(l.tax_rate, 2),
      tax_amount: formatMoney(l.tax_amount, prec),
      line_total: formatMoney(l.line_total, prec)
    }));
  }
  if (Array.isArray(plain.taxSnapshots)) {
    plain.taxSnapshots = plain.taxSnapshots.map((t) => ({
      ...t,
      tax_rate: formatMoney(t.tax_rate, 2),
      taxable_amount: formatMoney(t.taxable_amount, prec),
      tax_amount: formatMoney(t.tax_amount, prec)
    }));
  }
  return plain;
}

export class InvoiceService {
  async #resolveLinesWithProducts(lines, { authorization, organizationId, correlationId }) {
    const resolved = [];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      let product = null;
      if (line.productId) {
        product = await upstreamClientService.fetchProductSnapshot(line.productId, {
          authorization,
          organizationId,
          correlationId,
          requireIfOffline: !line.name || line.unitPrice === undefined
        });
      }

      const name = line.name || product?.name;
      const unitPrice =
        line.unitPrice !== undefined ? line.unitPrice : product?.selling_price;

      if (!name || unitPrice === undefined) {
        throw new BadRequestError(
          `Line ${i + 1} requires name and unitPrice (or a valid accessible productId)`
        );
      }

      const taxRate =
        line.taxRate !== undefined && line.taxRate !== '0.00'
          ? line.taxRate
          : product?.taxCategory?.tax_rate !== undefined
            ? String(product.taxCategory.tax_rate)
            : line.taxRate || '0.00';

      resolved.push({
        productId: line.productId || product?.id || null,
        sku: line.sku || product?.sku || null,
        name,
        description: line.description ?? product?.description ?? null,
        hsnSacCode: line.hsnSacCode ?? product?.hsn_sac_code ?? null,
        unitCode: line.unitCode ?? product?.unit?.code ?? null,
        quantity: line.quantity,
        unitPrice,
        discountType: line.discountType || 'none',
        discountValue: line.discountValue || '0.00',
        taxRate,
        productSnapshot: product || {
          id: line.productId || null,
          sku: line.sku || null,
          name,
          hsn_sac_code: line.hsnSacCode || null,
          unit_code: line.unitCode || null,
          unit_price: unitPrice,
          tax_rate: taxRate
        }
      });
    }
    return resolved;
  }

  async createDraft(organizationId, payload, actorId, context = {}) {
    const { authorization, correlationId } = context;

    const customerSnapshot = await upstreamClientService.fetchCustomerSnapshot(
      payload.customerId,
      {
        authorization,
        organizationId,
        correlationId,
        fallbackSnapshot: payload.customerSnapshot
      }
    );

    const resolvedLines = await this.#resolveLinesWithProducts(payload.lines, {
      authorization,
      organizationId,
      correlationId
    });

    const invoiceCurrency = payload.currency || customerSnapshot.currency || 'INR';
    const precision = getCurrencyPrecision(invoiceCurrency);

    const totals = calculateInvoiceTotals({
      lines: resolvedLines,
      currency: invoiceCurrency,
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      supplyType: payload.supplyType,
      roundOff: payload.roundOff
    });

    const today = new Date().toISOString().slice(0, 10);
    const issueDate = payload.issueDate || today;
    const paymentTermsDays =
      payload.paymentTermsDays !== undefined
        ? payload.paymentTermsDays
        : customerSnapshot.payment_terms_days ?? 30;
    const dueDate = payload.dueDate || addDaysToDateOnly(issueDate, paymentTermsDays);
    if (dueDate < issueDate) {
      throw new BadRequestError('Due date cannot be earlier than issue date');
    }

    const draftRef = `DRF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const created = await sequelize.transaction(async (transaction) => {
      const invoice = await Invoice.create(
        {
          organization_id: organizationId,
          invoice_number: null,
          draft_reference: draftRef,
          customer_id: payload.customerId,
          customer_name: customerSnapshot.customer_name,
          customer_gstin: customerSnapshot.gstin || null,
          customer_snapshot: customerSnapshot,
          supply_type: payload.supplyType || 'intra_state',
          place_of_supply: payload.placeOfSupply || null,
          po_number: payload.poNumber || null,
          issue_date: issueDate,
          due_date: dueDate,
          payment_terms_days: paymentTermsDays,
          currency: invoiceCurrency,
          discount_type: payload.discountType || 'none',
          discount_value: formatMoney(payload.discountValue || '0', 2),
          subtotal: totals.subtotal,
          discount_total: totals.discountTotal,
          taxable_amount: totals.taxableAmount,
          tax_total: totals.taxTotal,
          round_off: totals.roundOff,
          grand_total: totals.grandTotal,
          paid_amount: formatMoney('0', precision),
          credited_amount: formatMoney('0', precision),
          balance_due: formatMoney('0', precision),
          status: INVOICE_STATUSES.DRAFT,
          notes: payload.notes || null,
          terms_and_conditions: payload.termsAndConditions || null,
          revised_from_invoice_id: payload.revisedFromInvoiceId || null,
          created_by: actorId || null,
          updated_by: actorId || null
        },
        { transaction }
      );

      for (const line of totals.lines) {
        await InvoiceLine.create(
          {
            ...line,
            organization_id: organizationId,
            invoice_id: invoice.id
          },
          { transaction }
        );
      }

      for (const taxSnap of totals.taxSnapshots) {
        await InvoiceTaxSnapshot.create(
          {
            ...taxSnap,
            organization_id: organizationId,
            invoice_id: invoice.id
          },
          { transaction }
        );
      }

      await InvoiceStatusHistory.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          from_status: null,
          to_status: INVOICE_STATUSES.DRAFT,
          reason: payload.revisedFromInvoiceId ? 'Created revision draft' : 'Initial invoice draft created',
          changed_by: actorId || null,
          changed_at: new Date()
        },
        { transaction }
      );

      await InvoiceActivity.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          activity_type: INVOICE_ACTIVITY_TYPES.INVOICE_CREATED,
          title: 'Invoice draft created',
          description: `Draft ${draftRef} created for ${customerSnapshot.customer_name} (${invoice.currency} ${totals.grandTotal})`,
          metadata: {
            draftReference: draftRef,
            customerId: payload.customerId,
            grandTotal: totals.grandTotal
          },
          performed_by: actorId || null
        },
        { transaction }
      );

      await invoicePublisher.publish({
        type: INVOICE_EVENT_TYPES.INVOICE_CREATED,
        aggregateId: invoice.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: invoice.id,
          organization_id: organizationId,
          draft_reference: draftRef,
          customer_id: invoice.customer_id,
          grand_total: totals.grandTotal,
          currency: invoice.currency,
          status: INVOICE_STATUSES.DRAFT
        }
      });

      return invoiceRepository.findByIdAndOrg(invoice.id, organizationId, {
        includeDetails: true,
        transaction
      });
    });

    return serializeInvoice(created);
  }

  async listInvoices(organizationId, query) {
    const result = await invoiceRepository.list(organizationId, query);
    return {
      items: result.items.map((item) => serializeInvoice(item)),
      pagination: result.pagination
    };
  }

  async getInvoiceById(organizationId, invoiceId) {
    const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
      includeDetails: true
    });
    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }
    return serializeInvoice(invoice);
  }

  async updateDraft(organizationId, invoiceId, payload, actorId, context = {}) {
    const { authorization, correlationId } = context;

    const updated = await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
        includeDetails: true,
        transaction
      });
      if (!invoice) {
        throw new NotFoundError('Invoice not found');
      }
      if (invoice.status !== INVOICE_STATUSES.DRAFT) {
        throw new ConflictError(
          `Cannot modify invoice in '${invoice.status}' state. Issued invoices are immutable; void or create a revision/credit note instead.`
        );
      }

      let customerSnapshot = invoice.customer_snapshot;
      let customerName = invoice.customer_name;
      let customerGstin = invoice.customer_gstin;
      const nextCustomerId = payload.customerId || invoice.customer_id;

      if (payload.customerId || payload.customerSnapshot) {
        customerSnapshot = await upstreamClientService.fetchCustomerSnapshot(nextCustomerId, {
          authorization,
          organizationId,
          correlationId,
          fallbackSnapshot: payload.customerSnapshot || invoice.customer_snapshot
        });
        customerName = customerSnapshot.customer_name;
        customerGstin = customerSnapshot.gstin || null;
      }

      let nextLinesInput = null;
      if (payload.lines) {
        nextLinesInput = await this.#resolveLinesWithProducts(payload.lines, {
          authorization,
          organizationId,
          correlationId
        });
      } else {
        nextLinesInput = invoice.lines.map((l) => ({
          productId: l.product_id,
          sku: l.sku_snapshot,
          name: l.name_snapshot,
          description: l.description_snapshot,
          hsnSacCode: l.hsn_sac_snapshot,
          unitCode: l.unit_code_snapshot,
          quantity: l.quantity,
          unitPrice: l.unit_price,
          discountType: l.discount_type,
          discountValue: l.discount_value,
          taxRate: l.tax_rate,
          productSnapshot: l.product_snapshot
        }));
      }

      const supplyType = payload.supplyType || invoice.supply_type;
      const discountType = payload.discountType || invoice.discount_type;
      const discountValue =
        payload.discountValue !== undefined ? payload.discountValue : invoice.discount_value;
      const roundOff = payload.roundOff !== undefined ? payload.roundOff : invoice.round_off;
      const nextCurrency = payload.currency || invoice.currency;

      const totals = calculateInvoiceTotals({
        lines: nextLinesInput,
        currency: nextCurrency,
        discountType,
        discountValue,
        supplyType,
        roundOff
      });

      const nextIssueDate = payload.issueDate || invoice.issue_date;
      const nextTermsDays =
        payload.paymentTermsDays !== undefined
          ? payload.paymentTermsDays
          : invoice.payment_terms_days;
      const nextDueDate = payload.dueDate || invoice.due_date;
      if (nextDueDate < nextIssueDate) {
        throw new BadRequestError('Due date cannot be earlier than issue date');
      }

      await invoice.update(
        {
          customer_id: nextCustomerId,
          customer_name: customerName,
          customer_gstin: customerGstin,
          customer_snapshot: customerSnapshot,
          supply_type: supplyType,
          place_of_supply:
            payload.placeOfSupply !== undefined ? payload.placeOfSupply : invoice.place_of_supply,
          po_number: payload.poNumber !== undefined ? payload.poNumber : invoice.po_number,
          issue_date: nextIssueDate,
          due_date: nextDueDate,
          payment_terms_days: nextTermsDays,
          currency: payload.currency || invoice.currency,
          discount_type: discountType,
          discount_value: formatMoney(discountValue),
          subtotal: totals.subtotal,
          discount_total: totals.discountTotal,
          taxable_amount: totals.taxableAmount,
          tax_total: totals.taxTotal,
          round_off: totals.roundOff,
          grand_total: totals.grandTotal,
          notes: payload.notes !== undefined ? payload.notes : invoice.notes,
          terms_and_conditions:
            payload.termsAndConditions !== undefined
              ? payload.termsAndConditions
              : invoice.terms_and_conditions,
          updated_by: actorId || null
        },
        { transaction }
      );

      await InvoiceLine.destroy({
        where: { invoice_id: invoice.id, organization_id: organizationId },
        transaction
      });
      for (const line of totals.lines) {
        await InvoiceLine.create(
          { ...line, organization_id: organizationId, invoice_id: invoice.id },
          { transaction }
        );
      }

      await InvoiceTaxSnapshot.destroy({
        where: { invoice_id: invoice.id, organization_id: organizationId },
        transaction
      });
      for (const taxSnap of totals.taxSnapshots) {
        await InvoiceTaxSnapshot.create(
          { ...taxSnap, organization_id: organizationId, invoice_id: invoice.id },
          { transaction }
        );
      }

      await InvoiceActivity.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          activity_type: INVOICE_ACTIVITY_TYPES.INVOICE_UPDATED,
          title: 'Draft updated',
          description: `Updated draft ${invoice.draft_reference} (New Total: ${invoice.currency} ${totals.grandTotal})`,
          metadata: { grandTotal: totals.grandTotal },
          performed_by: actorId || null
        },
        { transaction }
      );

      await invoicePublisher.publish({
        type: INVOICE_EVENT_TYPES.INVOICE_UPDATED,
        aggregateId: invoice.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: invoice.id,
          organization_id: organizationId,
          draft_reference: invoice.draft_reference,
          grand_total: totals.grandTotal,
          status: invoice.status
        }
      });

      return invoiceRepository.findByIdAndOrg(invoice.id, organizationId, {
        includeDetails: true,
        transaction
      });
    });

    return serializeInvoice(updated);
  }

  async issueInvoice(organizationId, invoiceId, actorId, { correlationId } = {}) {
    const issued = await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
        includeDetails: true,
        transaction
      });
      if (!invoice) {
        throw new NotFoundError('Invoice not found');
      }
      if (invoice.status !== INVOICE_STATUSES.DRAFT) {
        throw new ConflictError(`Only draft invoices can be issued (current status: '${invoice.status}')`);
      }
      if (!invoice.lines || invoice.lines.length === 0) {
        throw new BadRequestError('Cannot issue an invoice with zero line items');
      }

      const invoiceNumber = await invoiceNumberSequenceRepository.getNextInvoiceNumber(
        organizationId,
        'INV',
        { transaction }
      );

      const issuedAt = new Date();
      const prec = getCurrencyPrecision(invoice.currency);
      const formattedGrandTotal = formatMoney(invoice.grand_total, prec);
      await invoice.update(
        {
          invoice_number: invoiceNumber,
          status: INVOICE_STATUSES.ISSUED,
          balance_due: formattedGrandTotal,
          issued_at: issuedAt,
          issued_by: actorId || null,
          updated_by: actorId || null
        },
        { transaction }
      );

      await InvoiceStatusHistory.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          from_status: INVOICE_STATUSES.DRAFT,
          to_status: INVOICE_STATUSES.ISSUED,
          reason: `Issued as ${invoiceNumber}`,
          changed_by: actorId || null,
          changed_at: issuedAt
        },
        { transaction }
      );

      await InvoiceActivity.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          activity_type: INVOICE_ACTIVITY_TYPES.INVOICE_ISSUED,
          title: 'Invoice issued',
          description: `Issued official invoice ${invoiceNumber} for ${invoice.currency} ${formatMoney(invoice.grand_total)}`,
          metadata: {
            invoiceNumber,
            grandTotal: formatMoney(invoice.grand_total),
            dueDate: invoice.due_date
          },
          performed_by: actorId || null
        },
        { transaction }
      );

      await invoicePublisher.publish({
        type: INVOICE_EVENT_TYPES.INVOICE_ISSUED,
        aggregateId: invoice.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: invoice.id,
          organization_id: organizationId,
          invoice_number: invoiceNumber,
          customer_id: invoice.customer_id,
          customer_name: invoice.customer_name,
          issue_date: invoice.issue_date,
          due_date: invoice.due_date,
          currency: invoice.currency,
          grand_total: formatMoney(invoice.grand_total),
          balance_due: formatMoney(invoice.grand_total),
          status: INVOICE_STATUSES.ISSUED
        }
      });

      return invoiceRepository.findByIdAndOrg(invoice.id, organizationId, {
        includeDetails: true,
        transaction
      });
    });

    return serializeInvoice(issued);
  }

  async voidInvoice(organizationId, invoiceId, reason, actorId, { correlationId } = {}) {
    const voided = await sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
        includeDetails: true,
        transaction
      });
      if (!invoice) {
        throw new NotFoundError('Invoice not found');
      }
      if (invoice.status === INVOICE_STATUSES.VOIDED) {
        throw new ConflictError('Invoice is already voided');
      }
      if (
        compareDecimal(invoice.paid_amount, '0') > 0 ||
        compareDecimal(invoice.credited_amount, '0') > 0
      ) {
        throw new ConflictError(
          'Cannot void an invoice that already has recorded payments or applied credit notes. Issue a credit note or reverse payments first.'
        );
      }

      const prevStatus = invoice.status;
      const voidedAt = new Date();

      await invoice.update(
        {
          status: INVOICE_STATUSES.VOIDED,
          balance_due: '0.00',
          voided_at: voidedAt,
          voided_by: actorId || null,
          void_reason: reason,
          updated_by: actorId || null
        },
        { transaction }
      );

      await InvoiceStatusHistory.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          from_status: prevStatus,
          to_status: INVOICE_STATUSES.VOIDED,
          reason,
          changed_by: actorId || null,
          changed_at: voidedAt
        },
        { transaction }
      );

      await InvoiceActivity.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          activity_type: INVOICE_ACTIVITY_TYPES.INVOICE_VOIDED,
          title: 'Invoice voided',
          description: `Voided ${invoice.invoice_number || invoice.draft_reference}: ${reason}`,
          metadata: { reason, previousStatus: prevStatus },
          performed_by: actorId || null
        },
        { transaction }
      );

      await invoicePublisher.publish({
        type: INVOICE_EVENT_TYPES.INVOICE_VOIDED,
        aggregateId: invoice.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: {
          id: invoice.id,
          organization_id: organizationId,
          invoice_number: invoice.invoice_number,
          previous_status: prevStatus,
          void_reason: reason,
          status: INVOICE_STATUSES.VOIDED
        }
      });

      return invoiceRepository.findByIdAndOrg(invoice.id, organizationId, {
        includeDetails: true,
        transaction
      });
    });

    return serializeInvoice(voided);
  }

  async reviseInvoice(organizationId, sourceInvoiceId, actorId, context = {}) {
    const source = await invoiceRepository.findByIdAndOrg(sourceInvoiceId, organizationId, {
      includeDetails: true
    });
    if (!source) {
      throw new NotFoundError('Source invoice not found');
    }

    return this.createDraft(
      organizationId,
      {
        customerId: source.customer_id,
        customerSnapshot: source.customer_snapshot,
        supplyType: source.supply_type,
        placeOfSupply: source.place_of_supply,
        poNumber: source.po_number,
        paymentTermsDays: source.payment_terms_days,
        currency: source.currency,
        discountType: source.discount_type,
        discountValue: formatMoney(source.discount_value),
        roundOff: formatMoney(source.round_off),
        notes: source.notes,
        termsAndConditions: source.terms_and_conditions,
        revisedFromInvoiceId: source.id,
        lines: source.lines.map((l) => ({
          productId: l.product_id,
          sku: l.sku_snapshot,
          name: l.name_snapshot,
          description: l.description_snapshot,
          hsnSacCode: l.hsn_sac_snapshot,
          unitCode: l.unit_code_snapshot,
          quantity: l.quantity,
          unitPrice: l.unit_price,
          discountType: l.discount_type,
          discountValue: l.discount_value,
          taxRate: l.tax_rate
        }))
      },
      actorId,
      context
    );
  }

  async generatePdf(organizationId, invoiceId) {
    const invoice = await this.getInvoiceById(organizationId, invoiceId);
    const buffer = generateInvoicePdfBuffer(invoice);
    const filename = `${invoice.invoice_number || invoice.draft_reference}.pdf`;
    return { buffer, filename };
  }

  async getStats(organizationId) {
    return invoiceRepository.getStats(organizationId);
  }

  async getActivity(organizationId, invoiceId, query) {
    const inv = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId);
    if (!inv) {
      throw new NotFoundError('Invoice not found');
    }
    return invoiceRepository.listActivity(invoiceId, organizationId, query);
  }

  async getHistory(organizationId, invoiceId, query) {
    const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
      includeDetails: true
    });
    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }
    const activity = await invoiceRepository.listActivity(invoiceId, organizationId, query);
    return {
      statusHistory: invoice.statusHistory || [],
      activities: activity.items,
      pagination: activity.pagination
    };
  }

  async previewInvoice(organizationId, invoiceId) {
    const serialized = await this.getInvoiceById(organizationId, invoiceId);
    const totalTaxByComponent = {};
    const prec = getCurrencyPrecision(serialized.currency);
    for (const snap of serialized.taxSnapshots || []) {
      const comp = snap.tax_component;
      totalTaxByComponent[comp] = formatMoney(
        addDecimal(totalTaxByComponent[comp] || '0', snap.tax_amount || '0'),
        prec
      );
    }

    return {
      previewMode: serialized.status === INVOICE_STATUSES.DRAFT,
      documentTitle: serialized.status === INVOICE_STATUSES.DRAFT ? 'PROFORMA / DRAFT INVOICE PREVIEW' : 'TAX INVOICE',
      displayNumber: serialized.invoice_number || serialized.draft_reference,
      invoice: serialized,
      taxSummaryByComponent: totalTaxByComponent,
      generatedAt: new Date().toISOString()
    };
  }

  async deleteDraft(organizationId, invoiceId, actorId, { correlationId } = {}) {
    return sequelize.transaction(async (transaction) => {
      const invoice = await invoiceRepository.findByIdAndOrg(invoiceId, organizationId, {
        transaction
      });
      if (!invoice) {
        throw new NotFoundError('Invoice not found');
      }
      if (invoice.status !== INVOICE_STATUSES.DRAFT) {
        throw new ConflictError(
          `Cannot delete invoice in '${invoice.status}' state. Only unissued drafts may be deleted; issued invoices must be voided.`
        );
      }

      const snapshot = {
        id: invoice.id,
        organization_id: organizationId,
        draft_reference: invoice.draft_reference,
        customer_id: invoice.customer_id
      };

      await invoicePublisher.publish({
        type: INVOICE_EVENT_TYPES.INVOICE_DRAFT_DELETED,
        aggregateId: invoice.id,
        organizationId,
        actorId,
        correlationId,
        transaction,
        data: snapshot
      });

      await invoice.destroy({ transaction });

      return { deleted: true, id: snapshot.id, draft_reference: snapshot.draft_reference };
    });
  }

  async getNumberingConfig(organizationId) {
    return invoiceNumberSequenceRepository.getConfig(organizationId);
  }

  async updateNumberingConfig(organizationId, payload) {
    return invoiceNumberSequenceRepository.updateConfig(organizationId, payload);
  }
}

export const invoiceService = new InvoiceService();
