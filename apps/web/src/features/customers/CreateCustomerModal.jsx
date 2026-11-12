import React, { useState } from 'react';
import { X, AlertCircle, ShieldAlert } from 'lucide-react';
import { checkCustomerDuplicates } from '../../services/api.js';

export function CreateCustomerModal({ isOpen, onClose, onSubmit, token, organizationId }) {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_type: 'business',
    display_name: '',
    email: '',
    phone: '',
    website: '',
    gstin: '',
    pan: '',
    industry: '',
    category: '',
    currency: 'INR',
    credit_limit: '0',
    payment_terms_days: 30,
    notes: '',
    // Initial primary contact
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    contact_designation: '',
    // Billing address
    billing_line1: '',
    billing_city: '',
    billing_state: '',
    billing_postal_code: '',
    billing_country: 'IN',
    // Shipping address
    sameAsBilling: true,
    shipping_line1: '',
    shipping_city: '',
    shipping_state: '',
    shipping_postal_code: '',
    shipping_country: 'IN'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);

  if (!isOpen) return null;

  const isIndiaBusiness =
    formData.customer_type === 'business' &&
    ['IN', 'INDIA'].includes((formData.billing_country || 'IN').trim().toUpperCase());

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : name === 'gstin' || name === 'pan'
            ? value.toUpperCase().trim()
            : value
    }));
  };

  const handleDuplicateCheck = async () => {
    if (!formData.customer_name && !formData.gstin && !formData.pan && !formData.email && !formData.phone) {
      return;
    }
    setCheckingDuplicates(true);
    setDuplicateWarning(null);
    try {
      const report = await checkCustomerDuplicates(
        {
          customerName: formData.customer_name,
          gstin: formData.gstin || undefined,
          pan: formData.pan || undefined,
          email: formData.email || undefined,
          phone: formData.phone || undefined
        },
        token,
        organizationId
      );
      if (report?.data?.hasDuplicates) {
        setDuplicateWarning(report.data);
      } else {
        setDuplicateWarning({ hasDuplicates: false });
      }
    } catch (_err) {
      // Non-blocking warning check
    } finally {
      setCheckingDuplicates(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const parsedLimit = Number(formData.credit_limit || 0);
    const parsedTerms = Number(formData.payment_terms_days || 0);
    if (Number.isNaN(parsedLimit) || parsedLimit < 0) {
      setError('Credit limit cannot be negative');
      return;
    }
    if (!Number.isInteger(parsedTerms) || parsedTerms < 0) {
      setError('Payment terms must be a non-negative integer');
      return;
    }
    if (
      formData.gstin &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin)
    ) {
      setError('Invalid 15-character Indian GSTIN format');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        customerName: formData.customer_name.trim(),
        customerType: formData.customer_type,
        displayName: formData.display_name.trim() || undefined,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        website: formData.website.trim() || undefined,
        gstin: formData.gstin.trim() || undefined,
        pan: formData.pan.trim() || undefined,
        industry: formData.industry.trim() || undefined,
        category: formData.category.trim() || undefined,
        currency: formData.currency,
        creditLimit: parsedLimit.toFixed(2),
        paymentTermsDays: parsedTerms,
        notes: formData.notes.trim() || undefined
      };

      if (formData.contact_name.trim()) {
        payload.contacts = [
          {
            contactName: formData.contact_name.trim(),
            email: formData.contact_email.trim() || undefined,
            phone: formData.contact_phone.trim() || undefined,
            designation: formData.contact_designation.trim() || undefined,
            isPrimary: true
          }
        ];
      }

      const addresses = [];
      if (formData.billing_line1.trim() && formData.billing_city.trim()) {
        const billingAddr = {
          addressType: 'billing',
          addressLine1: formData.billing_line1.trim(),
          city: formData.billing_city.trim(),
          state: formData.billing_state.trim() || undefined,
          postalCode: formData.billing_postal_code.trim() || undefined,
          country: formData.billing_country.trim() || 'IN',
          isDefault: true
        };
        addresses.push(billingAddr);

        if (formData.sameAsBilling) {
          addresses.push({ ...billingAddr, addressType: 'shipping', isDefault: true });
        }
      }

      if (!formData.sameAsBilling && formData.shipping_line1.trim() && formData.shipping_city.trim()) {
        addresses.push({
          addressType: 'shipping',
          addressLine1: formData.shipping_line1.trim(),
          city: formData.shipping_city.trim(),
          state: formData.shipping_state.trim() || undefined,
          postalCode: formData.shipping_postal_code.trim() || undefined,
          country: formData.shipping_country.trim() || 'IN',
          isDefault: true
        });
      }

      if (addresses.length > 0) {
        payload.addresses = addresses;
      }

      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl my-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h2 className="text-lg font-bold text-white">Create New Customer</h2>
            <p className="text-xs text-slate-400">
              Onboard B2B or individual customer master record with contacts, addresses & credit policy
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {duplicateWarning?.hasDuplicates && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-amber-950/50 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <span className="font-semibold">Potential Duplicate Customer Records Found:</span>
              <ul className="list-disc ml-4 mt-1 space-y-0.5">
                {duplicateWarning.matches?.map((m, i) => (
                  <li key={i}>
                    <span className="font-mono font-semibold">{m.customerCode}</span> — {m.customerName}{' '}
                    <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-amber-900/60">
                      {m.confidence}
                    </span>{' '}
                    ({m.reasons?.join(', ')})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* 1. Basic & Business Profile */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
              1. Basic &amp; Business Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Customer / Entity Name *
                </label>
                <input
                  type="text"
                  name="customer_name"
                  required
                  value={formData.customer_name}
                  onChange={handleChange}
                  onBlur={handleDuplicateCheck}
                  placeholder="Acme Industrial Corp Pvt Ltd"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Customer Type</label>
                <select
                  name="customer_type"
                  value={formData.customer_type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="business">Business (B2B)</option>
                  <option value="individual">Individual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Display / Trade Name</label>
                <input
                  type="text"
                  name="display_name"
                  value={formData.display_name}
                  onChange={handleChange}
                  placeholder="Acme Corp"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Primary Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleDuplicateCheck}
                  placeholder="accounts@acme.example"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Primary Phone</label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleDuplicateCheck}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Industry</label>
                <input
                  type="text"
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  placeholder="Information Technology"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="Enterprise / SME"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Website</label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="https://acme.example"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* 2. Conditional GST & Tax Identifiers */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                2. GST &amp; Tax Information
              </h3>
              <span className="text-[11px] text-slate-400">
                {isIndiaBusiness
                  ? 'Optional India B2B statutory identifiers'
                  : 'Optional for Individual / International accounts'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  GSTIN (Optional, 15 chars)
                </label>
                <input
                  type="text"
                  name="gstin"
                  maxLength={15}
                  value={formData.gstin}
                  onChange={handleChange}
                  onBlur={handleDuplicateCheck}
                  placeholder="29ABCDE1234F1Z5"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono uppercase focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  PAN (Optional, 10 chars)
                </label>
                <input
                  type="text"
                  name="pan"
                  maxLength={10}
                  value={formData.pan}
                  onChange={handleChange}
                  onBlur={handleDuplicateCheck}
                  placeholder="ABCDE1234F"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono uppercase focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* 3. Credit Terms */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
              3. Credit Terms Configuration
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Currency</label>
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Configured Credit Limit</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="credit_limit"
                  value={formData.credit_limit}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Payment Terms (Days)</label>
                <input
                  type="number"
                  min="0"
                  max="365"
                  name="payment_terms_days"
                  value={formData.payment_terms_days}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* 4. Primary Contact */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
              4. Contact Information (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Contact Name</label>
                <input
                  type="text"
                  name="contact_name"
                  value={formData.contact_name}
                  onChange={handleChange}
                  placeholder="Priya Nair"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Contact Email</label>
                <input
                  type="email"
                  name="contact_email"
                  value={formData.contact_email}
                  onChange={handleChange}
                  placeholder="priya@acme.example"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Contact Phone</label>
                <input
                  type="text"
                  name="contact_phone"
                  value={formData.contact_phone}
                  onChange={handleChange}
                  placeholder="+91 98765 00000"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Designation</label>
                <input
                  type="text"
                  name="contact_designation"
                  value={formData.contact_designation}
                  onChange={handleChange}
                  placeholder="Finance Controller"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* 5. Billing Address */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
              5. Billing Address (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">Address Line 1</label>
                <input
                  type="text"
                  name="billing_line1"
                  value={formData.billing_line1}
                  onChange={handleChange}
                  placeholder="Plot 42, Electronics City"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">City</label>
                <input
                  type="text"
                  name="billing_city"
                  value={formData.billing_city}
                  onChange={handleChange}
                  placeholder="Bengaluru"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">State / Province</label>
                <input
                  type="text"
                  name="billing_state"
                  value={formData.billing_state}
                  onChange={handleChange}
                  placeholder="Karnataka"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Postal / Zip Code</label>
                <input
                  type="text"
                  name="billing_postal_code"
                  value={formData.billing_postal_code}
                  onChange={handleChange}
                  placeholder="560100"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Country</label>
                <input
                  type="text"
                  name="billing_country"
                  value={formData.billing_country}
                  onChange={handleChange}
                  placeholder="IN"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* 6. Shipping Address */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                6. Shipping Address
              </h3>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  name="sameAsBilling"
                  checked={formData.sameAsBilling}
                  onChange={handleChange}
                  className="rounded border-slate-700 bg-slate-950 text-sky-500"
                />
                Same as Billing Address
              </label>
            </div>
            {!formData.sameAsBilling && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">Address Line 1</label>
                  <input
                    type="text"
                    name="shipping_line1"
                    value={formData.shipping_line1}
                    onChange={handleChange}
                    placeholder="Warehouse 8, Whitefield"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    name="shipping_city"
                    value={formData.shipping_city}
                    onChange={handleChange}
                    placeholder="Bengaluru"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">State / Province</label>
                  <input
                    type="text"
                    name="shipping_state"
                    value={formData.shipping_state}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Postal / Zip Code</label>
                  <input
                    type="text"
                    name="shipping_postal_code"
                    value={formData.shipping_postal_code}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Country</label>
                  <input
                    type="text"
                    name="shipping_country"
                    value={formData.shipping_country}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 7. Additional Notes */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-2">
              7. Additional Notes
            </h3>
            <textarea
              name="notes"
              rows={2}
              value={formData.notes}
              onChange={handleChange}
              placeholder="Internal onboarding remarks or special instructions..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={handleDuplicateCheck}
              disabled={checkingDuplicates}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 transition-colors"
            >
              {checkingDuplicates ? 'Checking Duplicates...' : 'Check Duplicates'}
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-medium text-xs shadow-md transition-colors disabled:opacity-50"
              >
                {loading ? 'Creating Customer...' : 'Create Customer'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
