import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';

export function EditCustomerModal({ isOpen, customer, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    alternatePhone: '',
    email: '',
    addressLine1: '',
    area: '',
    city: '',
    state: '',
    postalCode: '',
    dateOfBirth: '',
    creditLimit: '0',
    paymentTermsDays: 0,
    status: 'active',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (customer) {
      setFormData({
        customerName: customer.customer_name || '',
        phone: customer.phone || '',
        alternatePhone: customer.alternate_phone || '',
        email: customer.email || '',
        addressLine1: customer.address_line_1 || '',
        area: customer.area || '',
        city: customer.city || '',
        state: customer.state || '',
        postalCode: customer.postal_code || '',
        dateOfBirth: customer.date_of_birth ? String(customer.date_of_birth).slice(0, 10) : '',
        creditLimit: String(customer.credit_limit || '0'),
        paymentTermsDays: Number(customer.payment_terms_days || 0),
        status: customer.status === 'archived' ? 'active' : customer.status || 'active',
        notes: customer.notes || ''
      });
    }
  }, [customer]);

  if (!isOpen || !customer) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await onSubmit(customer.id, {
        customerName: formData.customerName.trim(),
        customerType: 'individual',
        phone: formData.phone.trim() || null,
        alternatePhone: formData.alternatePhone.trim() || null,
        email: formData.email.trim() || null,
        addressLine1: formData.addressLine1.trim() || null,
        area: formData.area.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        postalCode: formData.postalCode.trim() || null,
        dateOfBirth: formData.dateOfBirth || null,
        creditLimit: Number(formData.creditLimit || 0).toFixed(2),
        paymentTermsDays: Number(formData.paymentTermsDays || 0),
        status: formData.status,
        notes: formData.notes.trim() || null
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white border border-[#E4E2DC] rounded-2xl shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2DC] bg-[#FAF9F6]">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              Edit Customer ({customer.customer_code})
            </h2>
            <p className="text-xs text-[#6B7280]">Customer code is preserved across edits.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#374151] mb-1">Full Name *</label>
              <input
                type="text"
                name="customerName"
                required
                value={formData.customerName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Mobile Number</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Alternate Mobile</label>
              <input
                type="tel"
                name="alternatePhone"
                value={formData.alternatePhone}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#374151] mb-1">Address Line 1</label>
              <input
                type="text"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleChange}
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
                name="postalCode"
                value={formData.postalCode}
                onChange={handleChange}
                className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">Credit Limit (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                name="creditLimit"
                value={formData.creditLimit}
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
                name="paymentTermsDays"
                value={formData.paymentTermsDays}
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
                className="w-full px-3.5 py-2 bg-white border border-[#D1D0CA] rounded-xl text-sm text-[#111827] focus:outline-none focus:border-[#0D5C46]"
              />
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
              {loading ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
