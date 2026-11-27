# Architecture Note: Reporting vs. Analytics vs. Intelligence Boundaries

Vyapaar NextGEN separates read-heavy financial outputs across three distinct bounded contexts:

1. **Reporting Service (Module 19 — Port `4017`)**
   - **Role**: Authoritative, auditable, structured tabular & document reports (`AR Summary`, `AR Ageing`, `Invoice Register`, `Payments Received`, `Credit Notes Register`, `Collections Performance`, `Reconciliation Summary`).
   - **Guarantees**: Exact BigInt decimal arithmetic, strict currency isolation, timezone-aware cutoffs (`Asia/Kolkata`), reproducible parameter snapshots, and CSV/XLSX/PDF/JSON formatting.

2. **Exports Service (Module 18 — Port `4015`)**
   - **Role**: High-volume asynchronous bulk data extraction with column-level RBAC redaction and SHA-256 checksummed file artifacts.

3. **Intelligence Service (Module 12 — Port `4011`)**
   - **Role**: Predictive risk scoring, cash recovery forecasting, behavioral profiling, what-if simulations, and the Cash Recovery Copilot.
   - **Boundary**: Never serves as a replacement for accounting/ledger reports; consumes domain facts for predictive modeling.

4. **Future Analytics Service (`analytics-service`, Port `4016` — reserved)**
   - **Role**: Interactive OLAP / time-series trend dashboards & cohort slicing. Currently disabled in Gateway (`enabled: false`).
