# Momora AI - Database Testing Guide

- **Connection Guard**: `testing/config/env.js` aborts immediately if `TEST_DB_NAME` equals `momora_ai` or `momor_ai`.
- **Schema Sync**: `testing/config/test-schema.sql` contains clean UTF-8 structure-only DDL for all 27 tables. `scripts/setup.js` strips `AUTO_INCREMENT=\d+` and MariaDB `CHECK (json_valid(...))` clauses to keep local MariaDB 10.4 and GitHub Actions MariaDB 10.11 identical.
- **Suite (`tests/database/schema-integrity.test.js`, `DB-001..DB-026`)**: Verifies primary keys, unique constraints, orphan FKs, active slot constraints, bcrypt hashes, InnoDB engine, UTF8MB4 collation, and transactional rollback.
