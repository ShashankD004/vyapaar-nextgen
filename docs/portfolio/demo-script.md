# Vyapaar NextGEN — End-to-End Demo Script

1. **Authentication & Multi-Tenancy**: Register/login via `/api/v1/auth/register` and `/api/v1/auth/login`; create *Demo Cauvery Components Pvt Ltd* (`29AABCD1234E1Z5`) via `/api/v1/organizations`.
2. **Master Data**: Create customer *Demo Malnad Agro Traders* (`/api/v1/customers`) and product *Precision Brass Valve* (`/api/v1/products`).
3. **Invoicing & Settlement**: Create and issue an INR invoice (`/api/v1/invoices`), record partial & final payments (`/api/v1/payments`), and verify balance settlement.
4. **Reconciliation & Collections**: Match synthetic bank statement rows (`/api/v1/reconciliation`) and review aging/collections (`/api/v1/collections`).
5. **Analytics & Forecasting**: Query `/api/v1/analytics/overview` and run read-only `/api/v1/forecasting/what-if` simulations.
6. **Theme Switching**: Toggle between **Ivory & Emerald (Light)** and **Midnight & Champagne Gold (Dark)** in the header.
