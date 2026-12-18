# Security Policy & Responsible Vulnerability Disclosure — Sone AI™ / Sone Plays™

**Effective Date:** December 16, 2026  
**Operating Company & Security Contact:** Sone AI™ (`adebajoadeolu@gmail.com`)

**Sone AI™** and **Sone Plays™** take the security of our players, 3D game runtime, wallet balances, and optional Google Workspace integrations seriously.

## 1. Protected Assets & Scope
This security policy covers:
- The **Sone Plays™** web and mobile application (`ais-pre-3b7nyqsphrnvvosubl4hpk-33994429866.europe-west2.run.app`)
- Client-side 3D WebGL game engines, score pipelines, and progression storage
- Firebase Authentication, Firestore security rules, and server-side API endpoints (`/api/*`)
- OAuth 2.0 scopes and token handling for Google Tasks™ and Google Drive™ integrations

## 2. Prohibited Security Testing & Abuse
To protect player data and platform integrity, you must **NOT**:
- Perform denial-of-service (DoS/DDoS), automated credential stuffing, or brute-force attacks
- Exploit score validation, daily missions, or wallet payouts for personal gain
- Access, modify, or exfiltrate another user's account, OAuth tokens, or cloud save data
- Publish exploit payloads or bypasses publicly prior to coordinated remediation

## 3. Responsible Disclosure Guidelines
If you discover a security vulnerability, authentication flaw, XSS/injection risk, or broken access control:
1. Send a clear report to **`adebajoadeolu@gmail.com`** with subject line: `Security Report — Sone Plays`.
2. Include reproduction steps, affected component/URL, and potential impact (no destructive testing).
3. Allow reasonable time for triage and remediation before any public disclosure.

## 4. Security Controls Implemented
- Zero hardcoded secrets or private OAuth client secrets in client bundles
- Parameterized database queries, strict access checks, and OAuth token scoping (`tasks`, `tasks.readonly`, `drive.file`)
- Safe framework bindings without raw HTML injection
