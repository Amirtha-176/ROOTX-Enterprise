# RootX Enterprise 3.0

**Read-only incident investigation, remediation advisory, and human approval workflow.**

IIT Madras Shaastra 2027 FedEx SMART Center Hackathon | Levels 1 and 2  
Team RootX | Easwari Engineering College

![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Dependencies](https://img.shields.io/badge/Runtime_Dependencies-Standard_Library-2E7D32)
![Storage](https://img.shields.io/badge/Storage-SQLite_Read--Only_Feed-003B57?logo=sqlite&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-HTML5_%7C_CSS3_%7C_JavaScript-4F46E5)
![Runtime LLM Tokens](https://img.shields.io/badge/Runtime_LLM_Tokens-0-555555)
![Execution Mode](https://img.shields.io/badge/Mode-Read--Only_%7C_Human_Approval_Required-6D28D9)
![Hackathon](https://img.shields.io/badge/IITM_Shaastra_2027-FedEx_SMART_Center-4D148C)

[Final Presentation (PDF)](RootX-Enterprise-3.0.pdf) · [PowerPoint (PPTX)](RootX-Enterprise-3.0.pptx) · [Design (PDF)](DESIGN.pdf) · [Design (MD)](DESIGN.md) · [Benchmark](BENCHMARK.md) · [Evaluation](EVALUATION.md) · [Demo Guide](DEMO.md) · [Usage Declaration](USAGE.md) · [All 13 Cases](INCIDENTS.md) · [Round 1 Archive](archive/RootX-Round1.pdf)

---

## Project Overview

RootX Enterprise 3.0 is a local, zero-dependency incident investigation and human-review workbench built for interconnected logistics data pipelines. It reads alerts and telemetry from a SQLite snapshot (opened strictly in read-only mode) or a normalized JSON payload, traces upstream service dependencies, classifies failure signatures using a local multinomial Naive Bayes model, evaluates competing hypotheses against timestamped evidence, and generates structured remediation proposals for human review.

RootX **cannot modify monitored infrastructure or execute fixes**. Approval records a decision in a separate local SQLite ledger (`~/.rootx/reviews.sqlite3` by default, or under `ROOTX_HOME`) and stops at the human review gate.

**Representative scenario — Why did shipment tracking stop updating?**  
The Tracking API raised the alert while the Gateway passed its health check. Upstream, the Parcel Importer queried column `status` five seconds after the source renamed it to `state`. RootX connects those events across the dependency graph, cites source record IDs (`N1.1`, `N1.2`, `N0.1`), scores support (`4/4`, high confidence), and prepares a conditional compatibility-mapping proposal with validation and rollback plans for an engineer to review.

![RootX dependency map and evidence score for the shipment tracking incident](docs/shipment-evidence.png)

*Application screenshot: Parcel import (`N1`) leads to the Tracking API (`N0`) while Gateway (`N2`) remains healthy. Three cited evidence items support the 4/4 diagnosis score.*

---

## Problem Statement

Modern logistics and shipment-tracking platforms span multiple APIs, ingestion jobs, databases, and third-party providers. When an upstream component fails—such as a schema change, quota exhaustion, or worker memory saturation—alerts often fire at downstream consumer services whose symptoms obscure the origin. Manual triage across distributed logs and service dependencies is slow, and automated remediation risks disrupting healthy systems when telemetry is incomplete, contradictory, or ambiguous.

## Proposed Solution

RootX Enterprise 3.0 separates observation, diagnosis, remediation planning, and human approval into a deterministic, read-only nine-stage pipeline:

1. Reads the alerting service and upstream dependencies within a bounded breadth-first search (max 32 reads, 256 discovered nodes, 600-second lookback window).
2. Excludes future events, skips cycles, and flags missing telemetry, conflicting/negated text, and read-budget exhaustion as explicit evidence gaps.
3. Classifies normalized events across ten failure domains using a transparent local Naive Bayes model (20 hand-authored phrases, zero external model calls).
4. Ranks candidate error paths with an explicit 4-point support score (1 for recognized error class, 1 for upstream path, 2 for a preceding matching change on the same node).
5. Withholds remediation proposals whenever evidence is incomplete, ambiguous, unclassified, or tied between competing causes.
6. Attaches domain-keyed advisory plans (proposal, risk, validation, rollback, and alternatives) only to unique, high-confidence, gap-free incidents.
7. Enforces a server-validated human review gate that persists one terminal decision per review ID in a separate local SQLite ledger.

---

## Key Innovations

- **Read-only guarantee by construction:** Monitored SQLite databases open with `mode=ro` and `PRAGMA query_only=ON`. No remediation execution endpoint or shell runner exists.
- **Explicit uncertainty and contradiction gating:** Missing sibling telemetry, future timestamps, negated/hypothetical wording, independent unclassified upstream errors, and tied top hypotheses all block approval options on both frontend and backend.
- **Evidence-cited support scoring (not fake probabilities):** Every score decomposes transparently into recognized error (`0/1`), upstream path (`0/1`), and preceding matching change (`0/2`), each tied to exact source IDs (`N<node>.<row>`).
- **Zero runtime LLM dependency:** Runs completely offline on the Python 3.10+ standard library with zero API keys, zero hosted models, and 0 runtime LLM tokens.
- **Sanitized reports and privacy controls:** External feeds and JSON imports emit only ordinal node labels (`N0`, `N1`, ...), relative times, fixed domain labels, and source row references—raw identifiers, secrets, and arbitrary log strings are never emitted as commands, SQL, or HTML.
- **Isolated what-if sandbox:** Backlog drain arithmetic and, for schema drift, an isolated in-memory `query_only` SQLite CTE check validate assumptions without touching monitored data or pending report evidence.

---

## Level 1 and Level 2 Implementation

| Level | Capabilities Implemented |
| --- | --- |
| **Level 1 — Detection & Root Cause Diagnosis** | Alert and health-check triage (`Incident`, `False alarm`, `Inconclusive`), bounded BFS dependency traversal, 600 s time-window telemetry collection, local multinomial Naive Bayes classifier (10 domains), time-ordered causal path scoring, contradiction/gap verification, 7-stage agent center, evidence timeline, read trace, and JSON report export. |
| **Level 2 — Remediation Advisory & Human Governance** | Two additional pipeline stages (`Remediation planning`, `Human review`), domain-keyed advisory packages (impact, recommendation, risk, validation, rollback), 3-option remediation comparison (`Proposed`, `Alternative`, `Hold`), isolated what-if queue/schema simulation, blast-radius view, Incident Lab (220 structured combinations), Live Monitor (5 s polling), rule-based Ask RootX assistant, weighted Jaccard similar-case matching, persistent local decision ledger across restarts, Executive View, paginated PDF report generator, playback scrubber, and 3-minute rehearsal timer. |

### Dashboard Navigation Views

All 18 workspace views are implemented directly in `index.html` and `app.js` with zero third-party frontend frameworks:

- **Operations:** `Overview`, `Live monitor`, `Incident lab`, `Incidents` (13 scenarios)
- **Investigation:** `Blast radius`, `Evidence`, `Playback`, `Similar cases`, `Ask RootX`, `Agent trace`
- **Review:** `Compare plans`, `Approval desk`, `Decisions`, `Executive view`
- **System:** `Architecture`, `Analytics`, `Agent center`, `Rehearsal`

---

## System Architecture

```mermaid
flowchart LR
    subgraph Sources["Data Sources (Synthetic / Local)"]
        SIM["simulator.py<br/>Disposable SQLite Feed"]
        FEED["Local SQLite feed.db<br/>alerts + telemetry"]
        JSON["POST /inspect<br/>Normalized JSON / Lab"]
    end

    subgraph Server["Local HTTP Backend (server.py — 127.0.0.1:8787)"]
        ENG["engine.py<br/>Read-Only BFS + NB Classifier"]
        ADV["advisory.py<br/>Policy Engine & Review Gate"]
        INS["insights.py<br/>Blast Radius, Alternatives, Sandbox"]
        PDF["incident_pdf.py<br/>Paginated PDF Writer"]
        LED["ledger.py<br/>Local Decision Ledger"]
    end

    subgraph Storage["Isolated Local Persistence"]
        REV[("~/.rootx/reviews.sqlite3<br/>(or $ROOTX_HOME)")]
        PKG["approval_packages/<br/>Bundled Examples"]
    end

    subgraph UI["Browser Dashboard (index.html, app.js, style.css)"]
        MON["Live Monitor & Incident Lab"]
        INV["Blast Radius, Evidence, Ask RootX"]
        GATE["Compare Plans & Approval Desk"]
        EXP["PDF / JSON Export & Decisions"]
    end

    SIM -->|mode=ro, query_only| ENG
    FEED -->|mode=ro, query_only| ENG
    JSON --> ENG
    ENG --> ADV --> INS --> LED
    LED <--> REV
    PKG --> LED
    LED --> PDF
    LED <--> UI
    PDF --> EXP
    INS <--> GATE
```

---

## Investigation Workflow

```mermaid
flowchart TD
    A["1. Detection<br/>Alert & health-check rules"] --> B["2. Topology<br/>Bounded BFS (<=32 reads, <=256 nodes)"]
    B --> C["3. Telemetry<br/>600 s window, exclude future events"]
    C --> D["4. Classification<br/>Multinomial Naive Bayes (10 domains)"]
    D --> E["5. Causal Reasoning<br/>Time-ordered upstream error paths"]
    E --> F["6. Verification<br/>Gaps, ties, negation, unknown checks"]
    F --> G["7. Reporting<br/>Read-only evidence-linked report"]
    G --> H{"8. Remediation Planning<br/>Incident + High confidence + 4/4<br/>+ Unique winner + No gaps?"}
    H -->|Yes| I["Proposal Package<br/>Awaiting human approval"]
    H -->|No| J["Withheld<br/>Evidence required / No change proposed"]
    I --> K["9. Human Review Gate<br/>Approve proposal / Reject /<br/>Request more evidence"]
    J --> L["Acknowledge /<br/>Request more evidence"]
    K --> M["Local Receipt Saved<br/>(execution_enabled = false)"]
    L --> M
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Backend & API | Python 3.10+ standard library (`http.server`, `sqlite3`, `json`, `threading`, `uuid`) |
| Investigation Engine | Bounded BFS graph traversal + Multinomial Naive Bayes (uniform priors, add-one smoothing, binary tokens) |
| Advisory & Sandbox | Domain policy rules, weighted Jaccard case similarity, isolated in-memory SQLite CTE validation |
| Persistence | SQLite (`mode=ro` for monitored feeds; separate local `reviews.sqlite3` for completed human decisions) |
| PDF Generation | Custom Python PDF 1.4 writer using built-in Helvetica / Helvetica-Bold fonts |
| Frontend | Vanilla HTML5, CSS3, JavaScript (ES6+), inline SVG diagrams, CSP-restricted localhost serving |
| Verification | Python `unittest`, HTTP end-to-end check (`check_demo.py`), boundary suite (`challenge.py`), Node.js view/matrix check (`verify_ui.js`) |

---

## Project Folder Structure

```text
ROOTX-Enterprise/
├── index.html                  # Dashboard shell and 18 navigation views
├── style.css                   # Dark-theme enterprise UI styling
├── app.js                      # Dashboard views, graph map, lab, assistant, replay
├── server.py                   # Localhost HTTP server, CSP headers, and REST API
├── launch.py                   # Opens browser automatically once localhost listener starts
├── start.bat                   # Windows one-click launcher
├── simulator.py                # Synthetic SQLite producer (30-batch shipment rename scenario)
├── engine.py                   # Read-only BFS investigator & Naive Bayes classifier
├── advisory.py                 # Level 2 domain policies, review gate, Markdown export
├── insights.py                 # Blast radius, alternatives, isolated what-if sandbox
├── ledger.py                   # Persistent local decision ledger & Jaccard similarity
├── incident_pdf.py             # Dependency-free paginated PDF report generator
├── collect.py                  # Exports reports, approval packages, traces, INCIDENTS.md
├── sample.json                 # Sample normalized JSON input snapshot
├── examples.json               # 12 normalized replay incident fixtures
├── test_rootx.py               # Unit tests: engine, cycles, privacy, future filter, refs
├── test_review.py              # Unit tests: review contracts, gaps, read-only SQLite feed
├── test_history.py             # HTTP integration tests: ledger, locking, PDF, sandbox
├── check_demo.py               # End-to-end HTTP check across live feed + 12 replays
├── challenge.py                # 16 additional synthetic boundary/regression checks
├── lab_check.py                # Python checker invoked by verify_ui.js --matrix
├── verify_ui.js                # Node.js UI rendering, clock cue, and 220-case lab matrix
├── approval_packages/          # Generated Markdown/JSON review packages + sample PDF
├── reasoning_traces/           # 13 saved reasoning traces matching the demo catalog
├── reports/                    # Saved API JSON outputs (run0.json - run12.json)
├── challenges/                 # 16 synthetic boundary snapshots (case-01 - case-16.json)
├── docs/                       # Application screenshot (shipment-evidence.png)
├── archive/                    # Original Round 1 presentation (RootX-Round1.pdf)
├── RootX-Enterprise-3.0.pdf    # Final presentation deck (PDF)
├── RootX-Enterprise-3.0.pptx   # Final presentation deck (PowerPoint)
├── DESIGN.pdf                  # Design specification (PDF)
├── DESIGN.md                   # Design specification and assumptions (Markdown)
├── BENCHMARK.md                # Reproducible check summary and lab matrix
├── EVALUATION.md               # 16-case boundary evaluation table
├── INCIDENTS.md                # Index of all 13 demo scenarios
├── DEMO.md                     # Three-minute rehearsal guide and judge Q&A
└── USAGE.md                    # Runtime metrics and AI/development usage declaration
```

---

## Installation and Execution

### Prerequisites

- **Python 3.10 or later** (no `pip install` or external Python packages required)
- **Modern web browser**
- **Node.js** (optional, required only to run `node verify_ui.js --matrix`)

### One-Command Startup

From the repository root:

```bash
python simulator.py
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787) in a browser and keep the terminal running. Press `Ctrl+C` to stop.

### Windows One-Click Launch

Double-click `start.bat` in the repository root. It starts the simulator via `launch.py` and opens the dashboard automatically once the loopback listener is ready.

### Running Against an External Local SQLite Feed

```bash
python server.py path/to/feed.db
```

The database must provide:

```sql
CREATE TABLE alerts (
    node TEXT,
    at INTEGER
);

CREATE TABLE telemetry (
    node TEXT PRIMARY KEY,
    payload TEXT
);
```

Each `payload` value must be a JSON object matching a node entry in `sample.json` (`deps` array and `events` array of `[epoch_seconds, kind, message]`). Valid event kinds are `error`, `change`, `healthy`, and `impact`. The server opens `feed.db` strictly in read-only mode (`mode=ro`, `PRAGMA query_only=ON`).

To isolate decision history during demos, set `ROOTX_HOME` to a separate writable directory before launching.

---

## API Documentation

The backend binds exclusively to `127.0.0.1:8787`, checks `Host`/`Origin` headers to restrict requests to localhost, sets `Content-Security-Policy` headers, and returns `Cache-Control: no-store`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Serves the dashboard HTML (`index.html`), plus `/app.js` and `/style.css`. |
| `GET` | `/live` | Runs a read-only investigation on the latest SQLite alert and stores a pending review. |
| `GET` | `/monitor` | Polls the latest feed snapshot without creating a pending review record. |
| `GET` | `/examples` | Returns the 12 bundled normalized replay scenarios (`examples.json`). |
| `POST` | `/inspect` | Investigates a normalized JSON snapshot (max 256,000 bytes; 200 events and 256 deps per node). |
| `GET` | `/history` | Lists completed human decisions from the local SQLite review ledger. |
| `GET` | `/record/{id}` | Retrieves a pending report, bundled sample report, or completed decision record. |
| `GET` | `/similar/{id}` | Computes weighted Jaccard similarity against saved decisions and bundled examples. |
| `GET` | `/pdf/{id}.pdf` | Generates and returns a paginated PDF report for a pending, sample, or decided record. |
| `POST` | `/decision` | Records a validated human decision (`id`, `choice`, `reviewer`) for a current pending review. |
| `POST` | `/experiment` | Runs an isolated what-if scenario (`id`, integer `capacity` 1–500, integer `minutes` 1–60) for an eligible pending proposal. |

Notes:
- Sample reports and previously decided reports cannot receive new decisions (`409` on duplicate/expired review IDs, `400` on invalid choices or extra fields such as `execute`).
- Pending reviews are held in memory (capped at the 100 newest reports) and expire on server restart.
- No `/execute` or remediation endpoint exists.

---

## Human Approval Workflow

1. RootX evaluates the report after all data reads complete.
2. Approval (`Approve proposal`) is offered **only** when all conditions hold simultaneously: verdict is `Incident`, confidence is `High`, top support score is `4/4`, winner is unique, no evidence gaps exist, cited event IDs are valid, and the failure domain matches an advisory policy in `advisory.py`.
3. Otherwise, the status is `No change proposed` (for a corroborated false alarm) or `Evidence required`, and only `Acknowledge` or `Request more evidence` is offered.
4. A human reviewer selects a self-declared role (`Lead reviewer`, `Service owner`, `Data engineer`, `Duty engineer`) and records a decision in **Approval desk**.
5. A thread lock and unique primary key ensure exactly one terminal decision per review ID. Every saved receipt keeps `execution_enabled: false` and `changes_applied: false`.

### Two Reference Decisions to Compare

| Case | Observation | Review Outcome |
| --- | --- | --- |
| [Shipment tracking](approval_packages/01-shipment-tracking.md) | Upstream column rename (`N1.1`), SQLite error (`N1.2`), downstream delay (`N0.1`), healthy gateway (`N2`). [Reasoning trace](reasoning_traces/01-shipment-tracking.json) · [Sample PDF](approval_packages/01-shipment-tracking.pdf) | `Awaiting human approval` — compatibility mapping proposal, duplicate risk, staging validation, rollback plan. |
| [Competing causes](approval_packages/05-competing-causes.md) | Two equally supported upstream paths tie at the top score. [Reasoning trace](reasoning_traces/05-competing-causes.json) | `Evidence required` — approval option is withheld by both UI and server. |

*Note on simulator counts:* The simulator refreshes a 30-batch window every five seconds using `Random(epoch // 5)`. In every run, 25 batches succeed and the final 5 fail, while batch sizes vary. The bundled [JSON report](approval_packages/01-shipment-tracking.json) captures one run with 1,074 failed records out of 6,248 (5 of 30 batches). A separate run shown in the presentation slides captured 1,126 failed records out of 6,500. Neither run represents real customer impact.

---

## Testing and Evaluation Results

All results below were executed locally on Python 3.10.6 and Node.js v24.18.1 in a disposable copy of the repository so the prepared submission evidence remained intact.

| Command | Scope | Verified Result |
| --- | --- | --- |
| `python -m unittest -v` | Engine logic, review contracts, read-only SQLite access, HTTP decisions, concurrency lock, PDF export, sandbox validation | **30/30 passed** (`Ran 30 tests in 2.640s`) |
| `python check_demo.py` | Live simulated SQLite feed + 12 normalized replay scenarios over HTTP | **13/13 expected diagnoses matched** |
| `python challenge.py` | 16 synthetic boundary and regression cases (`challenges/case-01.json` – `case-16.json`) | **16/16 passed** (64 node reads, 0 external model calls) |
| `node verify_ui.js --matrix` | View rendering, playback boundaries, clock cues, report assistant, and 220-case Incident Lab matrix | **143 view renders, 6 clock cues + stop, 91 additional view bodies, and 220/220 lab checks passed** (`40` eligible proposals, `180` evidence required; local median analysis `0.497 ms`) |

*Important note on synthetic evaluation:* All automated tests, replay fixtures, boundary cases, and the 220-case lab matrix use **synthetic, known-template scenarios**. They verify deterministic pipeline behavior, review-gate safety rules, and regression fixes (including the negation/contradiction guard documented in [EVALUATION.md](EVALUATION.md)). They **do not** measure accuracy, precision, recall, or mean time to resolution on unseen or real-world production incidents.

If running HTTP loopback tests (`unittest` or `check_demo.py`) in an environment with `http_proxy` configured, set `NO_PROXY=127.0.0.1,localhost`.

---

## Limitations and Future Enhancements

### Current Limitations

- **Synthetic data only:** All bundled incidents, batch counts, and lab scenarios are synthetic; no production telemetry integration is included.
- **Small local classifier:** The 10-domain Naive Bayes model uses 20 hand-authored phrases. Unfamiliar wording yields `Unknown` and requests additional evidence.
- **Heuristic contradiction guard:** The English negation/hypothetical filter handles common phrasing while keeping idioms like `no such column`, but can still miss subtle phrasing or conservatively hold valid errors.
- **Single-machine prototype without authentication:** Reviewer roles are self-declared labels, decisions are unsigned plaintext JSON in local SQLite, and the server has no TLS or RBAC. Run only on a trusted localhost machine with synthetic or sanitized data.
- **Correlation vs. causation:** Support scores reflect temporal and dependency alignment rather than verified causal probability.

### Future Enhancements

- Authenticated reviewer identity (SSO/RBAC) and cryptographically signed, append-only audit logs.
- Read-only connectors for external observability platforms (e.g., OpenTelemetry, Cloud Logging, Prometheus) with schema normalization.
- Expanded, evaluated classification corpus and domain policies calibrated against anonymized historical incident datasets.
- Optional staging-only remediation dry-run integrations behind explicit out-of-band approval tokens.
- Automated cross-platform CI testing across Windows, Linux, and macOS browsers.

---

## Presentation and Design Documents

- [Final Presentation (PDF)](RootX-Enterprise-3.0.pdf)
- [Final Presentation (PowerPoint)](RootX-Enterprise-3.0.pptx)
- [Design Specification (PDF)](DESIGN.pdf)
- [Design Specification (Markdown)](DESIGN.md)
- [Benchmark & Lab Matrix](BENCHMARK.md)
- [16-Case Boundary Evaluation](EVALUATION.md)
- [Demo Incident Index (13 Cases)](INCIDENTS.md)
- [Three-Minute Demo Guide](DEMO.md)
- [Usage Declaration](USAGE.md)
- [Original Round 1 Presentation (Archive)](archive/RootX-Round1.pdf)

---

## Team Details

**Team Name:** RootX  
**College:** Easwari Engineering College  
**Event:** IIT Madras Shaastra 2027 FedEx SMART Center Hackathon

| Team Member |
| --- |
| Amirtha P |
| Abdul Rahman N |
| Akash Sri Ganesan S |
| Aakash S |

---

## AI Usage Declaration

- **Runtime AI usage:** RootX Enterprise 3.0 executes **zero** LLM prompts, uses **0** input/output LLM tokens, and calls **no** external or hosted AI APIs at runtime. Classification uses a local, deterministic multinomial Naive Bayes model trained on 20 original phrases in `engine.py`. **Ask RootX** uses fixed English keyword patterns against the active report only. Case similarity uses weighted Jaccard set overlap.
- **Development assistance:** As disclosed in [USAGE.md](USAGE.md), AI assistance (ChatGPT) was used during development for implementation, tests, synthetic fixtures, documentation, and presentation slides; Antigravity assisted with repository synchronization, `.gitignore` cleanup, README preparation, and verification checks. Exact authoring service model builds, token counts, and tool totals are unavailable and are separate from the runtime measurements reported above. No external customer dataset or pretrained model weights are bundled.
