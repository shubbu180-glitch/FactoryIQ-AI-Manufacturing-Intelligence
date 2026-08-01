# FactoryIQ Viva Guide

## One-minute explanation

FactoryIQ is a smart-manufacturing intelligence system. It collects machine sensor data, calculates operational KPIs such as OEE, predicts machine failure risk and remaining useful life, detects quality and energy risks, optimizes production resources, and converts insights into work orders and purchase orders. Supabase provides authentication, PostgreSQL, Realtime, and Row Level Security; Vercel hosts the web runtime and ML gateway; Python Joblib models provide predictions.

## Likely questions

### Why did you use Supabase?

It provides Auth, PostgreSQL, Realtime and RLS in one platform. RLS keeps authorization close to the data, so a user cannot bypass permissions by calling the REST API directly.

### What is OEE?

Overall Equipment Effectiveness is availability × performance × quality. It helps identify whether production loss is caused by downtime, slow operation or defects.

### What is predictive maintenance?

It uses current and historical machine conditions to estimate failure probability and remaining useful life before breakdown occurs.

### Why Random Forest?

It handles nonlinear relationships, interactions and mixed sensor behavior well, while providing feature importance and robust performance on tabular data.

### Why store prediction history?

For traceability. Every decision records inputs, output, model version, operator and timestamp, which supports auditing and comparison over time.

### How are admin and employee permissions different?

The UI hides unauthorized actions, but the actual protection is PostgreSQL RLS. Employees can operate workflows such as predictions and work orders, while machine, inventory, profile and sensitive administrative changes are admin-only.

### Is the model production-ready?

The architecture is production-oriented, but demo metrics are based on synthetic/academic data. A real deployment requires plant-specific training data, drift monitoring, calibration, safety approval and independent security testing.
