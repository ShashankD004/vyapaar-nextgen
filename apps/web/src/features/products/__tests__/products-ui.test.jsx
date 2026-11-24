import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { ProductDashboard } from '../ProductDashboard.jsx';
import { ProductList } from '../ProductList.jsx';
import { ProductDetail } from '../ProductDetail.jsx';
import { ProductImportModal } from '../ProductImportModal.jsx';
import { CreateProductModal } from '../CreateProductModal.jsx';
import * as api from '../../../services/api.js';

// Fictional Karnataka demo catalog items
const SAMPLE_PRODUCTS = [
  {
    id: 'prod-001',
    sku: 'CAUV-SEN-01',
    name: 'Cauvery Precision Sensor S1',
    product_type: 'good',
    selling_price: '12500.00',
    purchase_cost: '8000.00',
    currency: 'INR',
    hsn_sac_code: '85176290',
    is_tax_inclusive: false,
    track_inventory: true,
    reorder_level: 20,
    status: 'active',
    category: { id: 'cat-1', name: 'Industrial Electronics' },
    taxCategory: { id: 'tax-1', name: 'GST 18%', tax_rate: '18.00' },
    unit: { id: 'unit-1', code: 'PCS' }
  },
  {
    id: 'prod-002',
    sku: 'SHY-PUMP-01',
    name: 'Sahyadri Hydraulic Submersible Pump',
    product_type: 'good',
    selling_price: '48500.00',
    purchase_cost: '34000.00',
    currency: 'INR',
    hsn_sac_code: '84137010',
    is_tax_inclusive: false,
    track_inventory: true,
    reorder_level: 10,
    status: 'active',
    category: { id: 'cat-2', name: 'Heavy Machinery' },
    taxCategory: { id: 'tax-1', name: 'GST 18%', tax_rate: '18.00' },
    unit: { id: 'unit-1', code: 'PCS' }
  },
  {
    id: 'prod-003',
    sku: 'MLN-COF-01',
    name: 'Malnad Arabica Premium Beans 1kg',
    product_type: 'good',
    selling_price: '1200.00',
    purchase_cost: '850.00',
    currency: 'INR',
    hsn_sac_code: '09012100',
    is_tax_inclusive: true,
    track_inventory: true,
    reorder_level: 50,
    status: 'active',
    category: { id: 'cat-3', name: 'Agro Commodities' },
    taxCategory: { id: 'tax-2', name: 'GST 5%', tax_rate: '5.00' },
    unit: { id: 'unit-2', code: 'KG' }
  }
];

const SAMPLE_STATS = {
  totalProducts: 45,
  activeProducts: 42,
  archivedProducts: 3,
  goodsCount: 30,
  servicesCount: 12,
  activeCategoriesCount: 8,
  uncategorizedCount: 2,
  trackedInventoryCount: 25,
  taxConfiguredCount: 40
};

describe('Module 16 Products Web UI Components', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('1. ProductDashboard renders all 5 KPI cards including Tracked Inventory', () => {
    render(<ProductDashboard stats={SAMPLE_STATS} />);

    expect(screen.getByText('Active Catalog Items')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('30 / 12')).toBeInTheDocument();
    expect(screen.getByText('Tracked Inventory')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.getByText('Active Categories')).toBeInTheDocument();
    expect(screen.getByText('Archived Items')).toBeInTheDocument();
  });

  it('2. ProductList renders catalog table with Karnataka items and inventory badges', () => {
    const handleView = vi.fn();
    const handleEdit = vi.fn();

    render(
      <MemoryRouter>
        <ProductList
          products={SAMPLE_PRODUCTS}
          categories={[{ id: 'cat-1', name: 'Industrial Electronics' }]}
          filters={{ page: 1, limit: 20 }}
          onFilterChange={vi.fn()}
          meta={{ pagination: { page: 1, limit: 20, total: 3, totalPages: 1 } }}
          loading={false}
          canReadCost={true}
          onView={handleView}
          onEdit={handleEdit}
          onArchive={vi.fn()}
          onRestore={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Cauvery Precision Sensor S1')).toBeInTheDocument();
    expect(screen.getByText('CAUV-SEN-01')).toBeInTheDocument();
    expect(screen.getByText('Sahyadri Hydraulic Submersible Pump')).toBeInTheDocument();
    expect(screen.getByText('Malnad Arabica Premium Beans 1kg')).toBeInTheDocument();
    expect(screen.getByText('INR 12500.00')).toBeInTheDocument();
    expect(screen.getByText('INR 8000.00')).toBeInTheDocument();
  });

  it('3. ProductImportModal loads Karnataka demo CSV template and renders preview controls', async () => {
    const handleClose = vi.fn();

    render(
      <ProductImportModal
        isOpen={true}
        onClose={handleClose}
        token="test-token"
        organizationId="test-org"
        onSuccess={vi.fn()}
      />
    );

    expect(screen.getByText('Bulk Product & Service Import')).toBeInTheDocument();
    const demoBtn = screen.getByRole('button', { name: /Load Karnataka Demo CSV/i });
    fireEvent.click(demoBtn);

    const textarea = screen.getByPlaceholderText(/sku,name,productType/i);
    expect(textarea.value).toContain('Cauvery Precision Sensor S1');
    expect(textarea.value).toContain('Sahyadri Hydraulic Submersible Pump');

    expect(screen.getByText('Preview & Validate')).toBeInTheDocument();
  });

  it('4. CreateProductModal toggles inventory tracking checkbox and displays reorder level input', () => {
    const handleSubmit = vi.fn();

    render(
      <CreateProductModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
        categories={[]}
        units={[]}
        taxCategories={[]}
        canEditCost={true}
        token="test-token"
        organizationId="test-org"
      />
    );

    expect(screen.getByText(/Add Product or Service/i)).toBeInTheDocument();
    const trackCheckbox = screen.getByLabelText(/Track inventory stock/i);
    expect(trackCheckbox).not.toBeChecked();

    fireEvent.click(trackCheckbox);
    expect(trackCheckbox).toBeChecked();
    expect(screen.getByPlaceholderText(/e\.g\. 10 units/i)).toBeInTheDocument();
  });

  it('5. ProductDetail renders specifications and inventory tracking status', async () => {
    vi.spyOn(api, 'fetchProductById').mockResolvedValue({ data: SAMPLE_PRODUCTS[0] });
    vi.spyOn(api, 'fetchProductPriceHistory').mockResolvedValue({
      data: [
        {
          id: 'ph-1',
          previous_selling_price: '11000.00',
          new_selling_price: '12500.00',
          currency: 'INR',
          change_reason: 'Annual price indexation',
          changed_at: '2026-11-20T10:00:00Z'
        }
      ]
    });
    vi.spyOn(api, 'fetchProductActivity').mockResolvedValue({ data: [] });

    render(
      <MemoryRouter>
        <ProductDetail
          productId="prod-001"
          token="test-token"
          organizationId="test-org"
          canReadCost={true}
          canReadPriceHistory={true}
          canReadActivity={false}
          onBack={vi.fn()}
          onEdit={vi.fn()}
          onArchive={vi.fn()}
          onRestore={vi.fn()}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Cauvery Precision Sensor S1')).toBeInTheDocument();
    });

    expect(screen.getByText('CAUV-SEN-01')).toBeInTheDocument();
    expect(screen.getByText(/Enabled \(min 20\)/i)).toBeInTheDocument();
    expect(screen.getByText('INR 12500.00')).toBeInTheDocument();
  });
});
