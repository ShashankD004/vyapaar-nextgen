# Interview Prep: Database Design

## Why MySQL 8.x + Sequelize?
- Verified locally on MySQL `8.0.45` (`vyapaar_nextgen` on `localhost:3306`) via `mysql2` and Sequelize.
- **Database Ownership**: Every microservice owns its own tables and migrations; zero cross-service SQL joins or foreign keys are allowed.
- **Financial Precision**: All monetary columns use `DECIMAL(18, 2)` and exact `BIGINT` fixed-point math (`@vyapaar/shared/money`), never `FLOAT` or `DOUBLE`.
