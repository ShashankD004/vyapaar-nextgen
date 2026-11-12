import React from 'react';
import {
  Search,
  Plus,
  Eye,
  Edit3,
  Archive,
  RotateCcw,
  Building2,
  User,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

export function CustomerList({
  customers = [],
  meta = {},
  filters = {},
  auth = null,
  onFilterChange,
  onOpenCreate,
  onSelectCustomer,
  onEditCustomer,
  onArchiveCustomer,
  onRestoreCustomer,
  loading = false
}) {
  const handleSearchChange = (e) => {
    onFilterChange({ search: e.target.value, page: 1 });
  };

  const handleStatusFilter = (e) => {
    onFilterChange({ status: e.target.value || undefined, page: 1 });
  };

  const handleTypeFilter = (e) => {
    onFilterChange({ customer_type: e.target.value || undefined, page: 1 });
  };

  const handleCategoryChange = (e) => {
    onFilterChange({ category: e.target.value || undefined, page: 1 });
  };

  const handleSortToggle = (field) => {
    const nextOrder =
      filters.sortBy === field && filters.sortOrder === 'ASC' ? 'DESC' : 'ASC';
    onFilterChange({ sortBy: field, sortOrder: nextOrder, page: 1 });
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= (meta.totalPages || 1)) {
      onFilterChange({ page: newPage });
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      {/* Top Search & Filter Toolbar */}
      <div className="p-4 sm:p-6 border-b border-slate-800 flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="flex flex-1 flex-wrap w-full lg:w-auto items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search code, name, email, phone, GSTIN..."
              value={filters.search || ''}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <select
            value={filters.status || ''}
            onChange={handleStatusFilter}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={filters.customer_type || ''}
            onChange={handleTypeFilter}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="">All Types</option>
            <option value="business">Business (B2B)</option>
            <option value="individual">Individual</option>
          </select>

          <input
            type="text"
            placeholder="Filter category..."
            value={filters.category || ''}
            onChange={handleCategoryChange}
            className="w-36 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <Can permission={PERMISSIONS.CUSTOMERS_CREATE} auth={auth}>
          <button
            type="button"
            onClick={onOpenCreate}
            className="w-full lg:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Customer</span>
          </button>
        </Can>
      </div>

      {/* Responsive Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-slate-400 uppercase font-semibold tracking-wider">
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSortToggle('customerName')}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  Customer <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">Type / Category</th>
              <th className="py-3 px-4">Primary Contact</th>
              <th className="py-3 px-4">Email / Phone</th>
              <th className="py-3 px-4">GSTIN</th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSortToggle('creditLimit')}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  Credit Terms <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  Loading customer master records...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  No customers found matching the search criteria.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const primaryContact = c.primaryContact || c.contacts?.find((x) => x.is_primary);
                const statusStyles = {
                  active: 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40',
                  inactive: 'bg-amber-950/60 text-amber-400 border-amber-500/40',
                  archived: 'bg-rose-950/60 text-rose-400 border-rose-500/40'
                };

                return (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono text-[11px] text-sky-400 font-semibold">
                          {c.customer_code}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectCustomer && onSelectCustomer(c.id)}
                          className="font-medium text-white text-sm text-left hover:text-sky-400 transition-colors"
                        >
                          {c.customer_name}
                        </button>
                        {c.display_name && (
                          <span className="text-[11px] text-slate-400">{c.display_name}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          {c.customer_type === 'business' ? (
                            <>
                              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                              <span>B2B</span>
                            </>
                          ) : (
                            <>
                              <User className="w-3.5 h-3.5 text-purple-400" />
                              <span>Individual</span>
                            </>
                          )}
                        </div>
                        {c.category && (
                          <span className="text-[10px] text-slate-400">{c.category}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {primaryContact ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-200">
                            {primaryContact.contact_name}
                          </span>
                          {primaryContact.designation && (
                            <span className="text-[11px] text-slate-400">
                              {primaryContact.designation}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">None designated</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5 text-[11px] text-slate-300">
                        {c.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                          </span>
                        )}
                        {c.phone && (
                          <span className="flex items-center gap-1 text-slate-400">
                            <Phone className="w-3 h-3" /> {c.phone}
                          </span>
                        )}
                        {!c.email && !c.phone && <span className="text-slate-500">-</span>}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px]">
                      {c.gstin ? (
                        <div className="text-slate-300 font-semibold">{c.gstin}</div>
                      ) : (
                        <span className="text-slate-500">Unregistered</span>
                      )}
                      {c.pan && <div className="text-slate-400 text-[10px]">PAN: {c.pan}</div>}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-200">
                          {c.currency} {parseFloat(c.credit_limit || 0).toLocaleString()}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Net {c.payment_terms_days} days
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          statusStyles[c.status] || 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectCustomer && onSelectCustomer(c.id)}
                          title="View Customer Details"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {c.status !== 'archived' && (
                          <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onEditCustomer && onEditCustomer(c)}
                              title="Edit Customer"
                              className="p-1.5 rounded-lg text-sky-400 hover:text-sky-300 hover:bg-sky-950/50 transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </Can>
                        )}

                        {c.status !== 'archived' ? (
                          <Can permission={PERMISSIONS.CUSTOMERS_ARCHIVE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onArchiveCustomer && onArchiveCustomer(c)}
                              title="Archive Customer"
                              className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 transition-colors"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          </Can>
                        ) : (
                          <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onRestoreCustomer && onRestoreCustomer(c)}
                              title="Restore Customer"
                              className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/50 transition-colors"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          </Can>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {meta.totalPages > 1 && (
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing Page <span className="font-semibold text-white">{meta.page}</span> of{' '}
            <span className="font-semibold text-white">{meta.totalPages}</span> (
            <span className="font-semibold text-white">{meta.total}</span> total customers)
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(meta.page - 1)}
              disabled={meta.page <= 1}
              className="p-1.5 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono text-slate-300">{meta.page}</span>
            <button
              type="button"
              onClick={() => handlePageChange(meta.page + 1)}
              disabled={meta.page >= meta.totalPages}
              className="p-1.5 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
