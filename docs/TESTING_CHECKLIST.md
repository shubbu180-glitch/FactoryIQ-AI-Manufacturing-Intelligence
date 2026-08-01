# Final Testing Checklist

## Authentication

- [ ] Valid admin login
- [ ] Valid employee login
- [ ] Invalid-password rejection
- [ ] Password recovery email
- [ ] Refresh-token renewal
- [ ] Sign-out and session deletion
- [ ] 12-character minimum and 72-byte maximum

## Authorization and RLS

- [ ] Admin can read all profiles and audit logs
- [ ] Employee can read only own profile
- [ ] Employee cannot read audit logs
- [ ] Employee cannot create/update/delete machines
- [ ] Employee cannot directly update inventory
- [ ] Inactive profile receives no operational rows
- [ ] Admin can receive a PO and increase inventory

## AI

- [ ] Maintenance prediction returns risk, RUL, recommendation, importance
- [ ] Quality prediction returns defect risk and root causes
- [ ] Energy prediction returns kWh and cost
- [ ] Production optimizer returns capacity and allocation
- [ ] Model Lab returns comparison metrics
- [ ] Factory Assistant answers machine, inventory, OEE, maintenance and alert questions
- [ ] Unauthorized ML request returns 401
- [ ] Inactive user ML request returns 403

## Operational workflows

- [ ] Realtime telemetry subscription
- [ ] Admin telemetry simulator
- [ ] Alert generation above thresholds
- [ ] Prediction saved with model version and operator
- [ ] Work order created from prediction
- [ ] Work-order status update
- [ ] PO request, approval, ordering and receipt
- [ ] PDF, XLSX and CSV report generation
- [ ] Audit event written for sensitive operations

## UI and compatibility

- [ ] Desktop Chrome
- [ ] Desktop Safari
- [ ] Mobile responsive layout
- [ ] Dark mode
- [ ] Command palette
- [ ] Notification panel
- [ ] Control-room mode
- [ ] Empty and error states
- [ ] Keyboard navigation and visible focus

## Deployment

- [ ] `/` returns HTML 200
- [ ] `/health` returns `ok: true`
- [ ] `/api/ml` returns model metadata
- [ ] No production runtime errors
- [ ] Security headers present
- [ ] Temporary test users and records removed


## Public signup

- [ ] Create Account button opens the registration dialog.
- [ ] Weak and mismatched passwords are rejected.
- [ ] Valid registration displays the email-verification message.
- [ ] Confirmation link returns to the deployed app.
- [ ] New user JWT role is Employee.
- [ ] Matching active profile is created.
- [ ] New user can sign in after confirming email.
- [ ] New user cannot access Admin-only profiles, audit logs or machine/inventory writes.
