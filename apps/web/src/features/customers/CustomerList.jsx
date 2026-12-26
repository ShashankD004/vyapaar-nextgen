import React from 'react';
import {
  Search,
  Plus,
  Eye,
  Edit3,
  Archive,
  RotateCcw,
  User,
  Phone,
  Mail,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown
} from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';
import { formatPaiseINR } from './customerLedger.js';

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

  const handleBalanceFilter = (e) => {
    onFilterChange({ balanceFilter: e.target.value || undefined, page: 1 });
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
    <div className="bg-white border border-[#E4E2DC] rounded-2xl overflow-hidden shadow-xs">
      {/* Top Search & Filter Toolbar */}
      <div className="p-4 sm:p-5 border-b border-[#E4E2DC] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-[#FAF9F6]">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#6B7280]" />
            <input
              type="text"
              placeholder="Search name, mobile, email, area, or code..."
              value={filters.search || ''}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-4 py-2 bg-white border border-[#D1D0CA] rounded-xl text-xs sm:text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0D5C46]"
            />
          </div>

          <select
            aria-label="Filter customer status"
            value={filters.status || ''}
            onChange={handleStatusFilter}
            className="px-3 py-2 bg-white border border-[#D1D0CA] rounded-xl text-xs font-medium text-[#374151] focus:outline-none focus:border-[#0D5C46]"
          >
            <option value="">All Customers</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Filter customer balance"
            value={filters.balanceFilter || ''}
            onChange={handleBalanceFilter}
            className="px-3 py-2 bg-white border border-[#D1D0CA] rounded-xl text-xs font-medium text-[#374151] focus:outline-none focus:border-[#0D5C46]"
          >
            <option value="">All Balances</option>
            <option value="outstanding">With Outstanding</option>
            <option value="overdue">Overdue</option>
            <option value="settled">Fully Settled</option>
            <option value="recent">Recently Added</option>
          </select>
        </div>

        <Can permission={PERMISSIONS.CUSTOMERS_CREATE} auth={auth}>
          <button
            type="button"
            onClick={onOpenCreate}
            className="w-full lg:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0D5C46] hover:bg-[#094534] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </Can>
      </div>

      {/* Responsive Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E4E2DC] bg-[#F3F2EE] text-[#4B5563] uppercase font-semibold tracking-wider text-[11px]">
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => handleSortToggle('customerName')}
                  className="inline-flex items-center gap-1 hover:text-[#111827]"
                >
                  Customer <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">Mobile Number</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4">Outstanding</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E2DC]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#6B7280]">
                  Loading customers...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#6B7280]">
                  No customers found matching your search.
                </td>
              </tr>
            ) : (
              customers.map((c) => {
                const statusStyles = {
                  active: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
                  inactive: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
                  archived: 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]'
                };
                const locationText = [c.area, c.city].filter(Boolean).join(', ');

                return (
                  <tr key={c.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#E8F3EF] text-[#0D5C46] flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectCustomer && onSelectCustomer(c.id)}
                            className="font-semibold text-[#111827] text-sm text-left hover:text-[#0D5C46] transition-colors truncate"
                          >
                            {c.customer_name}
                          </button>
                          <span className="font-mono text-[11px] text-[#0D5C46]">
                            {c.customer_code}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5 text-[#111827]">
                        {c.phone ? (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Phone className="w-3 h-3 text-[#0D5C46]" /> {c.phone}
                          </span>
                        ) : (
                          <span className="text-[#9CA3AF]">—</span>
                        )}
                        {c.alternate_phone && (
                          <span className="text-[11px] text-[#6B7280] pl-4">{c.alternate_phone}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {c.email ? (
                        <span className="inline-flex items-center gap-1 text-[#4B5563]">
                          <Mail className="w-3 h-3 text-[#6B7280]" /> {c.email}
                        </span>
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {locationText ? (
                        <span className="inline-flex items-center gap-1 text-[#4B5563]">
                          <MapPin className="w-3 h-3 text-[#6B7280] shrink-0" />
                          <span>{locationText}</span>
                        </span>
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-semibold ${
                            (c.outstandingPaise ?? 0n) > 0n ? 'text-[#B45309]' : 'text-[#065F46]'
                          }`}
                        >
                          {formatPaiseINR(c.outstandingPaise ?? 0n)}
                        </span>
                        {c.hasOverdue && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3] text-[10px] font-semibold">
                            Overdue
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                          statusStyles[c.status] || statusStyles.active
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectCustomer && onSelectCustomer(c.id)}
                          title="View Profile & Ledger"
                          className="p-1.5 rounded-lg border border-[#E4E2DC] bg-white hover:bg-[#E8F3EF] text-[#0D5C46] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {c.status !== 'archived' && (
                          <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onEditCustomer && onEditCustomer(c)}
                              title="Edit Customer"
                              className="p-1.5 rounded-lg border border-[#E4E2DC] bg-white hover:bg-[#FAF9F6] text-[#374151] transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </Can>
                        )}

                        {c.status !== 'archived' ? (
                          <Can permission={PERMISSIONS.CUSTOMERS_ARCHIVE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onArchiveCustomer && onArchiveCustomer(c)}
                              title="Archive Customer"
                              className="p-1.5 rounded-lg border border-[#FECDD3] bg-white hover:bg-[#FFF1F2] text-[#BE123C] transition-colors"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          </Can>
                        ) : (
                          <Can permission={PERMISSIONS.CUSTOMERS_UPDATE} auth={auth}>
                            <button
                              type="button"
                              onClick={() => onRestoreCustomer && onRestoreCustomer(c)}
                              title="Restore Customer"
                              className="p-1.5 rounded-lg border border-[#A7F3D0] bg-white hover:bg-[#ECFDF5] text-[#047857] transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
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

      {/* Pagination Footer */}
      {meta && meta.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-[#E4E2DC] bg-[#FAF9F6] flex items-center justify-between text-xs text-[#4B5563]">
          <span>
            Page <strong>{meta.page || 1}</strong> of <strong>{meta.totalPages}</strong> ({meta.total || customers.length} customers)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={(meta.page || 1) <= 1}
              onClick={() => handlePageChange((meta.page || 1) - 1)}
              className="p-1.5 rounded-lg border border-[#D1D0CA] bg-white disabled:opacity-40 hover:bg-[#F3F2EE]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={(meta.page || 1) >= meta.totalPages}
              onClick={() => handlePageChange((meta.page || 1) + 1)}
              className="p-1.5 rounded-lg border border-[#D1D0CA] bg-white disabled:opacity-40 hover:bg-[#F3F2EE]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
