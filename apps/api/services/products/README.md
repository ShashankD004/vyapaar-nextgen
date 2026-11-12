# Vyapaar NextGEN — Products Microservice (`@vyapaar/products`)

Multi-tenant Product & Service Catalogue Management microservice (**Module 6**) on port `4005`.

## Capabilities

- **Goods & Services Master Data**: Explicit or concurrency-safe auto-generated tenant SKUs (`PRD-000001`), normalized names, descriptions, and bounded JSON metadata.
- **Categories & Subcategories**: Hierarchical category tree with cycle detection and safe-deletion guards.
- **Units & Tax Classification**: 13 pre-seeded system UOMs (`PCS`, `KG`, `HR`, `SRV`, etc.) + 7 GST tax slabs (`0%`, `5%`, `12%`, `18%`, `28%`, `EXEMPT`, `ZERO_RATED`) plus organization custom entries and HSN/SAC classification.
- **Pricing & Audit Trail**: Exact 2-decimal `DECIMAL(18,2)` selling prices and optional internal purchase costs, immutable `product_price_history`, and `product_activity` timeline.
- **Security & Isolation**: Strict `organization_id` tenant scoping, RBAC checks across 17 `products.*` permissions, `products.cost.read` redaction, and RabbitMQ suspension enforcement.
- **Transactional Outbox**: CloudEvents v1.0 domain events stored atomically in `outbox_events` and published to RabbitMQ (`vyapaar.events.topic`).

## Commands

```bash
npm run dev:products
npm run migrate:products
npm run seed:products
npm test --workspace=@vyapaar/products
```
