# Security & Privacy Policy

## Zero-PII Driver Design

SideLane Nagpur is designed so **commuters never create accounts or submit personal data**:
- Driver check-ins and issue reports use a **daily salted SHA-256 `session_hash`** (`SESSION_HASH_SALT`) solely for 15-minute anti-spam deduplication.
- No phone numbers, vehicle license plates, or persistent user profiles are stored for drivers.

## Role-Based Access Control (RBAC)

- **Driver / Public Endpoints:** Read-only discovery of verified/screened lanes and anonymous occupancy/complaint signals.
- **Shopkeeper & Watchman Portals:** Scoped JWT authentication (`shopkeeper` / `watchman`), with new partners onboarded via Admin approval and one-time temporary PINs.
- **NMC Admin & Operations:** Restricted to `admin` and `verifier` roles (`401`/`403` enforced on unauthorized requests), with every lane addition, audit decision, and quarantine override recorded in `audit_logs`.

## Reporting a Vulnerability

Please do **not** open public GitHub issues for security vulnerabilities or exposed credentials. Email the maintainer directly at **rangeshsha@gmail.com** with reproduction details.
