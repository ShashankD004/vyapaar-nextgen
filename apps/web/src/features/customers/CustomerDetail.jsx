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
  RotateCcw
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                {customer.customer_code}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                  customer.status === 'active'
                    ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40'
                    : customer.status === 'inactive'
                      ? 'bg-amber-950/60 text-amber-400 border-amber-500/40'
                      : 'bg-rose-950/60 text-rose-400 border-rose-500/40'
                }`}
              >
                {customer.status}
              </span>
              <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                {customer.customer_type === 'business' ? (
                  <>
                    <Building2 className="w-3.5 h-3.5 text-indigo-400" /> B2B Business
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 text-purple-400" /> Individual
                  </>
                )}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white mt-1">{customer.customer_name}</h1>
            {customer.display_name && (
              <p className="text-xs text-slate-400">Trade Name: {customer.display_name}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isArchived && (
            <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
              <button
                type="button"
                onClick={() => onEditCustomer?.(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-medium"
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
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-medium"
              >
                <Archive className="w-3.5 h-3.5" /> Archive
              </button>
            </Can>
          ) : (
            <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
              <button
                type="button"
                onClick={() => onRestoreCustomer?.(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore
              </button>
            </Can>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Overview, Contacts, Addresses */}
        <div className="lg:col-span-2 space-y-6">
          {/* Overview & GST */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-4">Business &amp; Statutory Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="w-4 h-4 text-slate-500" />
                <span>{customer.email || 'No primary email'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-4 h-4 text-slate-500" />
                <span>{customer.phone || 'No primary phone'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Globe className="w-4 h-4 text-slate-500" />
                <span>{customer.website || 'No website'}</span>
              </div>
              <div className="text-slate-300">
                <span className="text-slate-500">Industry / Category:</span>{' '}
                {customer.industry || '-'} / {customer.category || '-'}
              </div>
              <div className="text-slate-300 font-mono">
                <span className="text-slate-500 font-sans">GSTIN:</span>{' '}
                {customer.gstin || 'Unregistered / N/A'}
              </div>
              <div className="text-slate-300 font-mono">
                <span className="text-slate-500 font-sans">PAN:</span> {customer.pan || 'N/A'}
              </div>
            </div>
            {customer.notes && (
              <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-300">
                <span className="text-slate-500 block mb-1">Onboarding Notes:</span>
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
