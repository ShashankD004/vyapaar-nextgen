import React, { useState } from 'react';
import { X, AlertCircle, ShieldAlert } from 'lucide-react';
import { checkCustomerDuplicates } from '../../services/api.js';

export function CreateCustomerModal({ isOpen, onClose, onSubmit, token, organizationId }) {
  const [formData, setFormData] = useState({
    customer_name: '',
    phone: '',
    alternate_phone: '',
    email: '',
    address_line_1: '',
    address_line_2: '',
    area: '',
    city: '',
    state: 'Karnataka',
    postal_code: '',
    country: 'IN',
    date_of_birth: '',
    credit_limit: '0',
    payment_terms_days: 0,
    notes: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDuplicateCheck = async () => {
    if (!formData.customer_name && !formData.email && !formData.phone) return;
    setCheckingDuplicates(true);
    setDuplicateWarning(null);
    try {
      const report = await checkCustomerDuplicates(
        {
          customerName: formData.customer_name,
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

    if (!formData.customer_name.trim() || formData.customer_name.trim().length < 2) {
      setError('Full name must be at least 2 characters');
      return;
    }

    const cleanPhone = formData.phone.replace(/[\s\-()]/g, '');
    if (!cleanPhone || !/^(\+91)?[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +91 9876543210)');
      return;
    }

    const parsedLimit = Number(formData.credit_limit || 0);
    const parsedTerms = Number(formData.payment_terms_days || 0);
    if (Number.isNaN(parsedLimit) || parsedLimit < 0) {
      setError('Credit limit cannot be negative');
      return;
    }
    if (!Number.isInteger(parsedTerms) || parsedTerms < 0) {
      setError('Credit period must be a non-negative whole number of days');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        customerName: formData.customer_name.trim(),
        customerType: 'individual',
        phone: formData.phone.trim(),
        alternatePhone: formData.alternate_phone.trim() || undefined,
        email: formData.email.trim() || undefined,
        addressLine1: formData.address_line_1.trim() || undefined,
        addressLine2: formData.address_line_2.trim() || undefined,
        area: formData.area.trim() || undefined,
        city: formData.city.trim() || undefined,
        state: formData.state.trim() || undefined,
        postalCode: formData.postal_code.trim() || undefined,
        country: formData.country.trim() || 'IN',
        dateOfBirth: formData.date_of_birth || undefined,
        currency: 'INR',
        creditLimit: parsedLimit.toFixed(2),
        paymentTermsDays: parsedTerms,
        notes: formData.notes.trim() || undefined
      };

      await onSubmit(payload);
      setFormData({
        customer_name: '',
        phone: '',
        alternate_phone: '',
        email: '',
        address_line_1: '',
        address_line_2: '',
        area: '',
        city: '',
        state: 'Karnataka',
        postal_code: '',
        country: 'IN',
        date_of_birth: '',
        credit_limit: '0',
        payment_terms_days: 0,
        notes: ''
      });
      setDuplicateWarning(null);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to add customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white border border-[#E4E2DC] rounded-2xl shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC] bg-[#FAF9F6]">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Add Individual Customer</h2>
            <p className="text-xs text-[#6B7280]">
              Create a private customer profile and digital ledger for your shop.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#EAE8E1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="mx-6 mt-4 p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {duplicateWarning?.hasDuplicates && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Possible duplicate in your shop:</strong>{' '}
              {duplicateWarning.matches?.map((m) => `${m.customer_name} (${m.customer_code})`).join(', ')}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#374151]">Full Name *</label>
                <button
                  type="button"
                  onClick={handleDuplicateCheck}
                  disabled={checkingDuplicates}
                  className="text-[11px] font-semibold text-[#0D5C46] hover:underline"
                >
                  {checkingDuplicates ? 'Checking...' : 'Check Duplicate'}
                </button>
              </div>
              <input
                type="text"
                name="customer_name"
                required
                value={formData.customer_name}
                onChange={handleChange}
                placeholder="Ramesh Kumar"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Mobile Number *</label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Alternate Mobile</label>
              <input
                type="tel"
                name="alternate_phone"
                value={formData.alternate_phone}
                onChange={handleChange}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Date of Birth</label>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E2DC]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B5563] mb-3">Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#374151] mb-1">Address Line 1</label>
                <input
                  type="text"
                  name="address_line_1"
                  value={formData.address_line_1}
                  onChange={handleChange}
                  placeholder="House No. 14, 3rd Cross"
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Area / Locality</label>
                <input
                  type="text"
                  name="area"
                  value={formData.area}
                  onChange={handleChange}
                  placeholder="Jayanagar 4th Block"
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Bengaluru"
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">PIN Code</label>
                <input
                  type="text"
                  name="postal_code"
                  value={formData.postal_code}
                  onChange={handleChange}
                  placeholder="560011"
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E2DC]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B5563] mb-3">
              Optional Credit Settings & Notes
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Credit Limit (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="credit_limit"
                  value={formData.credit_limit}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">Credit Period (Days)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  name="payment_terms_days"
                  value={formData.payment_terms_days}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#374151] mb-1">Notes</label>
                <textarea
                  name="notes"
                  rows={2}
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Preferred delivery time, monthly household groceries, etc."
                  className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E4E2DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#D1D0CA] bg-white hover:bg-[#FAF9F6] text-xs font-semibold text-[#374151]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-[#0D5C46] hover:bg-[#094534] text-white font-semibold text-xs disabled:opacity-60"
            >
              {loading ? 'Saving Customer...' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
