# Momora AI - Performance & Load Testing Guide

- **Engine**: `autocannon` programmatic benchmarks inside `testing/tests/performance/load-performance.test.js` (`PERF-001`..`PERF-015`).
- **Metrics Collected**: Total requests, average RPS, latency percentiles (`p50`, `p90/p95`, `p99`), and HTTP non-2xx/socket error counts.
- **Output**: Saved to `testing/reports/performance/perf-metrics.json` and rendered into the `Performance & Load` worksheet inside `MASTER_SOFTWARE_TEST_REPORT.xlsx`.
