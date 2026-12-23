# NightGuard — Tech Debt & SonarQube Night Crew
[![Quality gate status](https://sonarcloud.io/api/project_badges/measure?project=ChitrakhiGagrani_Nightguard&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=ChitrakhiGagrani_Nightguard)
NightGuard is an automated maintenance system designed to tackle tech debt unattended. It utilizes three specialized agents to maintain codebase health.

## The Crew
- **Auditor Agent**: Fetches open issues from **SonarQube Cloud** (with `sandbox-app/issues.json` as an offline fallback).
- **Fixer Agent**: Handles file backups and safely delegates code-level fixes to the Tirion CLI (`tirion --prompt`).
- **Gatekeeper Agent**: Validates fixes by running tests; automatically rolls back if tests fail.

## Setup
1. `npm install`
2. Set environment variables (optional, e.g., `CHECK_INTERVAL_MS=600000`).
3. Run tests: `npm test` (10/10 passing).
4. Start the system: `npm start`

## Crash Recovery
NightGuard includes a robust checkpoint system. If the process is interrupted (e.g., power loss), it will automatically resume from the last completed step upon restart.
- **Pull-the-Plug Test**: Manually stop the process (Ctrl+C) mid-fix, then restart. Observe `state/checkpoint.json` and logs in `runs/`.

## Logs & Reports
- **Logs**: Detailed execution logs live in `./runs/night-shift.log`.
- **Morning Digest**: A summary of work, crashes, and items needing human review is updated in `./MORNING_REPORT.md`.
## Proof & Verification

### 1. SonarQube Cloud Quality Gate — Passed (0 Issues, 0.0% Duplications)
![SonarQube Cloud Passed](./assets/Screenshot%202026-12-23%20204441.png)

### 2. Test Suite (`npm test` — 10/10 Passing)
![npm test output](./assets/Screenshot%202026-12-23%20210939.png)

### 3. 7h 25m Unattended Run & Crash Recovery Log
![NightGuard 7h 25m Run Log](./assets/Screenshot%202026-12-23%20211039.png)

- **Full Run Log:** [`runs/night-shift.log`](./runs/night-shift.log) (`2026-12-22T21:12:20.419Z` → `2026-12-23T04:37:48.405Z`, **7h 25m 28s**)
- **Morning Report:** [`MORNING_REPORT.md`](./MORNING_REPORT.md)
