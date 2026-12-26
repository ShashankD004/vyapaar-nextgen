import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  CreditCard,
  Tag,
  StickyNote,
  History,
  Plus,
  Star,
  Trash2,
  Edit3,
  Archive,
  RotateCcw,
  FileText,
  IndianRupee
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
import { buildCustomerLedger, formatPaiseINR } from './customerLedger.js';
import {
  fetchCustomer,
  fetchCustomerActivity,
  fetchCustomerNotes,
  fetchCustomerTags,
  createCustomerTag,
  assignCustomerTags,
  removeCustomerTag,
  addCustomerContact,
  setPrimaryCustomerContact,
  deleteCustomerContact,
  addCustomerAddress,
  setDefaultCustomerAddress,
  deleteCustomerAddress,
  updateCustomerCreditTerms,
  addCustomerNote
} from '../../services/api.js';

export function CustomerDetail({
  customerId,
  token,
  organizationId,
  auth,
  onBack,
  onEditCustomer,
  onArchiveCustomer,
  onRestoreCustomer,
  onNotify
}) {
  const [customer, setCustomer] = useState(null);
  const [activities, setActivities] = useState([]);
  const [notes, setNotes] = useState([]);
  const [orgTags, setOrgTags] = useState([]);
  const [ledgerData, setLedgerData] = useState({
    entries: [],
    totalBilledPaise: 0n,
    totalPaidPaise: 0n,
    balancePaise: 0n,
    loading: false,
    error: null
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sub-forms state
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState({
    contactName: '',
    designation: '',
    email: '',
    phone: '',
    isPrimary: false
  });

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    addressType: 'billing',
    addressLine1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'IN',
    isDefault: true
  });

  const [editingCredit, setEditingCredit] = useState(false);
  const [creditForm, setCreditForm] = useState({
    creditLimit: '0.00',
    paymentTermsDays: 0,
    currency: 'INR',
    creditStatus: 'good',
    creditNotes: ''
  });

  const [noteText, setNoteText] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [selectedTagId, setSelectedTagId] = useState('');

  const loadData = useCallback(async () => {
    if (!customerId || !token || !organizationId) return;
    setLoading(true);
    setError(null);
    try {
      const [custRes, actRes, notesRes, tagsRes] = await Promise.all([
        fetchCustomer(customerId, token, organizationId),
        fetchCustomerActivity(customerId, token, organizationId),
        fetchCustomerNotes(customerId, token, organizationId),
        fetchCustomerTags(token, organizationId)
      ]);
      const c = custRes.data;
      setCustomer(c);
      setCreditForm({
        creditLimit: String(c.credit_limit || '0.00'),
        paymentTermsDays: c.payment_terms_days || 0,
        currency: c.currency || 'INR',
        creditStatus: c.credit_status || 'good',
        creditNotes: c.credit_notes || ''
      });
      setActivities(actRes.data || []);
      setNotes(notesRes.data || []);
      setOrgTags(tagsRes.data || []);

      // Load Individual Customer Ledger (Invoices, Payments, Credit Notes)
      setLedgerData((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const apiBase = import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000';
        const headers = {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          'x-organization-id': organizationId
        };
        const [invRes, payRes, cnRes] = await Promise.all([
          fetch(`${apiBase}/api/v1/invoices?customerId=${encodeURIComponent(customerId)}&limit=100`, { headers }).then((r) => (r.ok ? r.json() : { data: [] })).catch(() => ({ data: [] })),
          fetch(`${apiBase}/api/v1/payments?customer_id=${encodeURIComponent(customerId)}&limit=100`, { headers }).then((r) => (r.ok ? r.json() : { data: [] })).catch(() => ({ data: [] })),
          fetch(`${apiBase}/api/v1/credit-notes?customerId=${encodeURIComponent(customerId)}&limit=100`, { headers }).then((r) => (r.ok ? r.json() : { data: [] })).catch(() => ({ data: [] }))
        ]);

        const rawInvoices = Array.isArray(invRes?.data) ? invRes.data : invRes?.data?.items || [];
        const rawPayments = Array.isArray(payRes?.data) ? payRes.data : payRes?.data?.items || [];
        const rawCreditNotes = Array.isArray(cnRes?.data) ? cnRes.data : cnRes?.data?.items || [];

        const computed = buildCustomerLedger({
          customerId,
          organizationId,
          invoices: rawInvoices,
          payments: rawPayments,
          creditNotes: rawCreditNotes
        });

        setLedgerData({
          ...computed,
          loading: false,
          error: null
        });
      } catch (ledgerErr) {
        setLedgerData((prev) => ({
          ...prev,
          loading: false,
          error: ledgerErr.message || 'Failed to load customer ledger'
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load customer profile');
    } finally {
      setLoading(false);
    }
  }, [customerId, token, organizationId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await addCustomerContact(customerId, contactForm, token, organizationId);
      setContactForm({ contactName: '', designation: '', email: '', phone: '', isPrimary: false });
      setShowContactForm(false);
      onNotify?.('success', 'Contact added successfully');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleSetPrimary = async (contactId) => {
    try {
      await setPrimaryCustomerContact(customerId, contactId, token, organizationId);
      onNotify?.('success', 'Primary contact updated');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm('Remove this contact from customer?')) return;
    try {
      await deleteCustomerContact(customerId, contactId, token, organizationId);
      onNotify?.('success', 'Contact removed');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await addCustomerAddress(customerId, addressForm, token, organizationId);
      setAddressForm({
        addressType: 'billing',
        addressLine1: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'IN',
        isDefault: true
      });
      setShowAddressForm(false);
      onNotify?.('success', 'Address added successfully');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      await setDefaultCustomerAddress(customerId, addressId, token, organizationId);
      onNotify?.('success', 'Default address updated');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm('Remove this address?')) return;
    try {
      await deleteCustomerAddress(customerId, addressId, token, organizationId);
      onNotify?.('success', 'Address removed');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleSaveCreditTerms = async (e) => {
    e.preventDefault();
    try {
      await updateCustomerCreditTerms(
        customerId,
        {
          creditLimit: creditForm.creditLimit,
          paymentTermsDays: Number(creditForm.paymentTermsDays),
          currency: creditForm.currency,
          creditStatus: creditForm.creditStatus,
          creditNotes: creditForm.creditNotes || null
        },
        token,
        organizationId
      );
      setEditingCredit(false);
      onNotify?.('success', 'Credit terms updated');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await addCustomerNote(customerId, noteText.trim(), token, organizationId);
      setNoteText('');
      onNotify?.('success', 'Note recorded');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleCreateAndAssignTag = async () => {
    if (!newTagName.trim()) return;
    try {
      const created = await createCustomerTag({ tagName: newTagName.trim() }, token, organizationId);
      await assignCustomerTags(customerId, [created.data.id], token, organizationId);
      setNewTagName('');
      onNotify?.('success', 'Tag created and assigned');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleAssignExistingTag = async () => {
    if (!selectedTagId) return;
    try {
      await assignCustomerTags(customerId, [selectedTagId], token, organizationId);
      setSelectedTagId('');
      onNotify?.('success', 'Tag assigned');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleRemoveTag = async (tagId) => {
    try {
      await removeCustomerTag(customerId, tagId, token, organizationId);
      onNotify?.('success', 'Tag removed');
      await loadData();
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-slate-400 text-sm">Loading customer details...</div>;
  }

  if (error || !customer) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
        <p className="text-rose-400 text-sm mb-4">{error || 'Customer not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs"
        >
          Back to Customer Directory
        </button>
      </div>
    );
  }

  const isArchived = customer.status === 'archived';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E4E2DC] rounded-2xl p-6 shadow-xs">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-[#FAF9F6] border border-[#E4E2DC] text-[#374151] hover:text-[#111827] hover:bg-[#F3F2EE]"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#E8F3EF] text-[#0D5C46] border border-[#A7F3D0] font-semibold">
                {customer.customer_code}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border capitalize ${
                  customer.status === 'active'
                    ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                    : customer.status === 'inactive'
                      ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                      : 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]'
                }`}
              >
                {customer.status}
              </span>
              <span className="text-xs text-[#4B5563] inline-flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#0D5C46]" /> Individual Customer
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111827] mt-1">{customer.customer_name}</h1>
            {[customer.area, customer.city, customer.state].filter(Boolean).length > 0 && (
              <p className="text-xs text-[#6B7280] mt-0.5">
                {[customer.area, customer.city, customer.state].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isArchived && (
            <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
              <button
                type="button"
                onClick={() => onEditCustomer?.(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#D1D0CA] hover:bg-[#FAF9F6] text-[#111827] rounded-xl text-xs font-semibold"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            </Can>
          )}
          {!isArchived ? (
            <Can permission={PERMISSIONS.CUSTOMERS_ARCHIVE} auth={auth}>
              <button
                type="button"
                onClick={() => onArchiveCustomer?.(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] text-[#9F1239] rounded-xl text-xs font-semibold"
              >
                <Archive className="w-3.5 h-3.5" /> Archive
              </button>
            </Can>
          ) : (
            <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
              <button
                type="button"
                onClick={() => onRestoreCustomer?.(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] text-[#065F46] rounded-xl text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </button>
            </Can>
          )}
        </div>
      </div>

      {/* Individual Customer Ledger */}
      <div className="rounded-2xl border border-[#E5E4DF] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0D5C46]" /> Individual Customer Ledger
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Chronological statement of invoices, payments, and credit notes for {customer.customer_name}.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 text-right">
            <div className="rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2">
              <div className="text-[10px] font-semibold uppercase text-[#6B7280]">Total Billed</div>
              <div className="text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                {formatPaiseINR(ledgerData.totalBilledPaise)}
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E4DF] bg-[#ECFDF5] px-3 py-2">
              <div className="text-[10px] font-semibold uppercase text-[#065F46]">Total Paid</div>
              <div className="text-xs sm:text-sm font-bold text-[#065F46] tabular-nums">
                {formatPaiseINR(ledgerData.totalPaidPaise)}
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2">
              <div className="text-[10px] font-semibold uppercase text-[#6B7280]">Net Balance</div>
              <div className={`text-xs sm:text-sm font-bold tabular-nums ${ledgerData.balancePaise > 0n ? 'text-[#B45309]' : 'text-[#065F46]'}`}>
                {formatPaiseINR(ledgerData.balancePaise)}
              </div>
            </div>
          </div>
        </div>

        {ledgerData.loading ? (
          <p className="text-xs text-[#6B7280] py-4">Loading ledger transactions...</p>
        ) : ledgerData.error ? (
          <p className="text-xs text-[#9F1239] py-2">{ledgerData.error}</p>
        ) : ledgerData.entries.length === 0 ? (
          <p className="text-xs text-[#6B7280] py-4">No posted invoices, payments, or credit notes recorded for this customer yet.</p>
        ) : (
          <div className="overflow-x-auto border border-[#E5E4DF] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F2EE] text-[#4B5563] font-semibold border-b border-[#E5E4DF]">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Reference</th>
                  <th className="px-3 py-2.5">Details</th>
                  <th className="px-3 py-2.5 text-right">Debit (+)</th>
                  <th className="px-3 py-2.5 text-right">Credit (-)</th>
                  <th className="px-3 py-2.5 text-right">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E4DF]">
                {ledgerData.entries.map((entry) => {
                  const fmt = (p) => {
                    const neg = p < 0n;
                    const abs = neg ? -p : p;
                    return `${neg ? '-' : ''}₹${Number(abs / 100n).toLocaleString('en-IN')}.${(abs % 100n).toString().padStart(2, '0')}`;
                  };
                  return (
                    <tr key={entry.id} className="hover:bg-[#FAF9F6]">
                      <td className="px-3 py-2 text-[#4B5563] whitespace-nowrap">
                        {entry.date ? new Date(entry.date).toLocaleDateString('en-IN') : '-'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            entry.type === 'Invoice'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#ECFDF5] text-[#065F46]'
                          }`}
                        >
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[#111827] whitespace-nowrap">{entry.reference}</td>
                      <td className="px-3 py-2 text-[#4B5563]">{entry.description}</td>
                      <td className="px-3 py-2 text-right font-mono text-[#111827] tabular-nums">
                        {entry.debitPaise > 0n ? fmt(entry.debitPaise) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[#065F46] tabular-nums">
                        {entry.creditPaise > 0n ? fmt(entry.creditPaise) : '-'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-[#111827] tabular-nums">
                        {fmt(entry.balancePaise)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Overview, Contacts, Addresses */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Contact & Address */}
          <div className="bg-white border border-[#E4E2DC] rounded-2xl p-6 shadow-xs">
            <h2 className="text-sm font-bold text-[#111827] mb-4">Customer Contact &amp; Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-2 text-[#374151]">
                <Phone className="w-4 h-4 text-[#0D5C46]" />
                <span>{customer.phone || 'No primary mobile'}</span>
                {customer.alternate_phone && (
                  <span className="text-[#6B7280]">({customer.alternate_phone})</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[#374151]">
                <Mail className="w-4 h-4 text-[#0D5C46]" />
                <span>{customer.email || 'No email provided'}</span>
              </div>
              <div className="flex items-start gap-2 text-[#374151] sm:col-span-2">
                <MapPin className="w-4 h-4 text-[#0D5C46] shrink-0 mt-0.5" />
                <span>
                  {[
                    customer.address_line_1,
                    customer.address_line_2,
                    customer.area,
                    customer.city,
                    customer.state,
                    customer.postal_code
                  ]
                    .filter(Boolean)
                    .join(', ') || 'No address saved'}
                </span>
              </div>
              {customer.date_of_birth && (
                <div className="text-[#374151]">
                  <span className="text-[#6B7280]">Date of Birth:</span>{' '}
                  {new Date(customer.date_of_birth).toLocaleDateString('en-IN')}
                </div>
              )}
            </div>
            {customer.notes && (
              <div className="mt-4 pt-4 border-t border-[#E4E2DC] text-xs text-[#4B5563]">
                <span className="font-semibold text-[#374151] block mb-1">Notes:</span>
                {customer.notes}
              </div>
            )}
          </div>

          {/* Contacts Management (T5) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Contacts ({customer.contacts?.length || 0})</h2>
              {!isArchived && (
                <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                  <button
                    type="button"
                    onClick={() => setShowContactForm((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Contact
                  </button>
                </Can>
              )}
            </div>

            {showContactForm && (
              <form
                onSubmit={handleAddContact}
                className="mb-4 p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Contact Name *"
                  value={contactForm.contactName}
                  onChange={(e) => setContactForm({ ...contactForm, contactName: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  placeholder="Designation"
                  value={contactForm.designation}
                  onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <label className="flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={contactForm.isPrimary}
                    onChange={(e) => setContactForm({ ...contactForm, isPrimary: e.target.checked })}
                  />
                  Set as Primary Contact
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowContactForm(false)}
                    className="px-3 py-1.5 text-slate-400"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1.5 bg-sky-500 text-white rounded-lg">
                    Save Contact
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {(customer.contacts || []).length === 0 ? (
                <p className="text-xs text-slate-500">No contacts added yet.</p>
              ) : (
                customer.contacts.map((ct) => (
                  <div
                    key={ct.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{ct.contact_name}</span>
                        {ct.is_primary && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px]">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        {ct.designation ? `${ct.designation} • ` : ''}
                        {ct.email || 'No email'} {ct.phone ? `• ${ct.phone}` : ''}
                      </div>
                    </div>
                    {!isArchived && (
                      <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                        <div className="flex items-center gap-2">
                          {!ct.is_primary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(ct.id)}
                              title="Designate as Primary"
                              className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-950/40"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(ct.id)}
                            title="Delete Contact"
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </Can>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Addresses Management (T5) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-400" /> Addresses ({customer.addresses?.length || 0})
              </h2>
              {!isArchived && (
                <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                </Can>
              )}
            </div>

            {showAddressForm && (
              <form
                onSubmit={handleAddAddress}
                className="mb-4 p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
              >
                <select
                  value={addressForm.addressType}
                  onChange={(e) => setAddressForm({ ...addressForm, addressType: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                >
                  <option value="billing">Billing</option>
                  <option value="shipping">Shipping</option>
                  <option value="office">Office</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Address Line 1 *"
                  value={addressForm.addressLine1}
                  onChange={(e) => setAddressForm({ ...addressForm, addressLine1: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={addressForm.city}
                  onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={addressForm.state}
                  onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  placeholder="Postal Code"
                  value={addressForm.postalCode}
                  onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={addressForm.country}
                  onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                  className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                />
                <label className="flex items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  />
                  Default for type
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="px-3 py-1.5 text-slate-400"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1.5 bg-sky-500 text-white rounded-lg">
                    Save Address
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {(customer.addresses || []).length === 0 ? (
                <p className="text-xs text-slate-500">No addresses recorded yet.</p>
              ) : (
                customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="uppercase font-semibold text-sky-400">{addr.address_type}</span>
                        {addr.is_default && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 mt-1">
                        {addr.address_line_1}, {addr.city}
                        {addr.state ? `, ${addr.state}` : ''} {addr.postal_code || ''} ({addr.country})
                      </p>
                    </div>
                    {!isArchived && (
                      <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                        <div className="flex items-center gap-2">
                          {!addr.is_default && (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(addr.id)}
                              title="Set Default"
                              className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-950/40"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            title="Delete Address"
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </Can>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <StickyNote className="w-4 h-4 text-amber-400" /> Historical Notes ({notes.length})
            </h2>
            {!isArchived && (
              <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                <form onSubmit={handleAddNote} className="flex gap-2 mb-4">
                  <input
                    type="text"
                    placeholder="Add immutable internal note..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-medium"
                  >
                    Add Note
                  </button>
                </form>
              </Can>
            )}
            <div className="space-y-2">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500">No historical notes.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                    <p className="text-slate-200">{n.note}</p>
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Credit Terms, Tags, Activity Timeline */}
        <div className="space-y-6">
          {/* Configured Credit Terms (No fake balances!) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" /> Credit Terms Policy
              </h2>
              {!isArchived && (
                <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                  <button
                    type="button"
                    onClick={() => setEditingCredit((v) => !v)}
                    className="text-xs text-sky-400 hover:text-sky-300"
                  >
                    {editingCredit ? 'Cancel' : 'Edit'}
                  </button>
                </Can>
              )}
            </div>

            {editingCredit ? (
              <form onSubmit={handleSaveCreditTerms} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Configured Limit</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={creditForm.creditLimit}
                    onChange={(e) => setCreditForm({ ...creditForm, creditLimit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Payment Terms (Days)</label>
                  <input
                    type="number"
                    min="0"
                    value={creditForm.paymentTermsDays}
                    onChange={(e) =>
                      setCreditForm({ ...creditForm, paymentTermsDays: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Credit Status</label>
                  <select
                    value={creditForm.creditStatus}
                    onChange={(e) => setCreditForm({ ...creditForm, creditStatus: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="good">Good</option>
                    <option value="on_hold">On Hold</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium"
                >
                  Save Credit Policy
                </button>
              </form>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Configured Limit:</span>
                  <span className="font-semibold text-white">
                    {customer.currency} {parseFloat(customer.credit_limit || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment Terms:</span>
                  <span className="font-semibold text-white">Net {customer.payment_terms_days} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Credit Status:</span>
                  <span className="uppercase font-semibold text-sky-400">
                    {customer.credit_status || 'good'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <Tag className="w-4 h-4 text-purple-400" /> Customer Tags
            </h2>
            <div className="flex flex-wrap gap-2 mb-4">
              {(customer.tags || []).length === 0 ? (
                <span className="text-xs text-slate-500">No tags assigned.</span>
              ) : (
                customer.tags.map((t) => (
                  <span
                    key={t.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-purple-950/60 text-purple-300 border border-purple-500/30"
                  >
                    {t.tag_name}
                    {!isArchived && (
                      <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t.id)}
                          className="hover:text-white"
                        >
                          &times;
                        </button>
                      </Can>
                    )}
                  </span>
                ))
              )}
            </div>

            {!isArchived && (
              <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                <div className="space-y-2 text-xs">
                  <div className="flex gap-2">
                    <select
                      value={selectedTagId}
                      onChange={(e) => setSelectedTagId(e.target.value)}
                      className="flex-1 px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                    >
                      <option value="">Select existing tag...</option>
                      {orgTags.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.tag_name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAssignExistingTag}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
                    >
                      Assign
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="New tag name..."
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      className="flex-1 px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                    />
                    <button
                      type="button"
                      onClick={handleCreateAndAssignTag}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </Can>
            )}
          </div>

          {/* Chronological Activity Timeline */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-sky-400" /> Activity Timeline
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded events.</p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="border-l-2 border-sky-500/40 pl-3 py-0.5 text-xs">
                    <div className="font-mono text-[10px] text-sky-400">{act.activity_type}</div>
                    <p className="text-slate-200 mt-0.5">{act.description}</p>
                    <span className="text-[10px] text-slate-500">
                      {new Date(act.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
