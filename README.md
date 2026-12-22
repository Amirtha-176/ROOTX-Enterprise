# ROOTX AI — Enterprise Incident Intelligence Platform

**Detect. Investigate. Diagnose.**

Shaastra FedEx Hackathon 2027 | IIT Madras | Level 01

## Overview

ROOTX AI is an intelligent incident investigation platform designed to simplify the detection and diagnosis of failures across interconnected enterprise systems.

Modern logistics platforms depend on multiple services, databases, APIs and data pipelines. When one component fails, the resulting impact can spread across several dependent services, making manual investigation time-consuming and complex.

ROOTX addresses this challenge by combining machine learning, dependency analysis, telemetry investigation and evidence-based reasoning within a unified incident management platform.

The system identifies potential root causes, traces affected dependencies and generates structured diagnostic reports without modifying the underlying infrastructure.

## Key Features

- **Incident Detection:** Identifies system failures, abnormal events and false alarms.
- **Root Cause Analysis:** Investigates the underlying cause rather than focusing only on visible symptoms.
- **Intelligent Investigation Pipeline:** Seven coordinated investigation stages for structured incident analysis.
- **Dependency Mapping:** Interactive visualization of relationships between enterprise services.
- **Evidence-Based Diagnosis:** Associates diagnostic conclusions with traceable source evidence.
- **Confidence Assessment:** Evaluates the strength of available evidence and competing hypotheses.
- **Real-Time Simulation:** Continuously refreshes simulated shipment processing data.
- **Interactive Analytics:** Provides graphs, service metrics and incident timelines.
- **Custom Incident Analysis:** Supports importing structured JSON telemetry.
- **Report Generation:** Exports investigation results in JSON format.
- **Read-Only Operations:** Ensures investigations do not modify production infrastructure.

## System Architecture

```text
Telemetry Sources
        |
        v
Incident Detection
        |
        v
Dependency Investigation
        |
        v
Telemetry Collection
        |
        v
ML Classification
        |
        v
Causal Reasoning
        |
        v
Evidence Verification
        |
        v
Diagnostic Report
        |
        v
ROOTX Command Center
```

The architecture separates data collection, investigation, classification, verification and visualization, allowing individual components to be extended without redesigning the entire platform.

## Intelligent Investigation Pipeline

ROOTX implements seven specialized investigation stages within a shared machine learning and deterministic reasoning pipeline.

| Stage | Responsibility |
|---|---|
| Detection | Identifies abnormal events and potential incidents |
| Topology | Maps upstream service dependencies |
| Telemetry | Collects relevant errors, changes and health observations |
| Classification | Categorizes failures using machine learning |
| Causal Reasoning | Establishes relationships between failures and their potential causes |
| Verification | Evaluates supporting evidence and competing explanations |
| Reporting | Generates structured diagnostic reports |

The pipeline is designed to avoid unsupported conclusions. When evidence is insufficient or multiple explanations receive equal support, the incident remains unresolved.

## Enterprise Command Center

ROOTX provides a responsive dark-themed interface designed for infrastructure engineers, data engineers and enterprise operations teams.

### Incident Overview

- Incident status and severity
- Root cause summary
- Affected services
- Diagnostic confidence
- Investigation progress
- Shipment processing statistics

### Analytics Center

- Successful and failed shipment batches
- Service-level observations
- Evidence distribution
- Incident event density
- Root cause hypothesis comparison
- Interactive dependency graphs

### Agent Center

Displays the execution results of each investigation stage, providing visibility into how the system reaches its conclusions.

### Evidence Timeline

Organizes errors, configuration changes, health checks and impact observations chronologically to support transparent investigation.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python REST API |
| Database | SQLite |
| Machine Learning | Multinomial Naive Bayes |
| Dependency Analysis | Graph Traversal |
| Reasoning | Evidence-Based Rule Engine |
| Visualization | SVG and CSS Animations |
| Data Exchange | JSON |
| Testing | Python Unittest |
| Version Control | Git and GitHub |

## Dataset and Simulation

ROOTX includes a simulated logistics environment representing interconnected shipment processing services.

The shipment tracking simulation generates 30 batches within a simulated 30-minute observation window.

The first 25 batches are processed successfully. A database column modification causes the remaining five batches to fail.

Shipment processing failures are generated through actual SQLite queries, while event timing and customer impact are simulated.

The investigation engine correlates database errors, configuration changes, dependency relationships and downstream delays to identify the underlying failure.

## Supported Incident Scenarios

The platform includes 13 demonstration scenarios covering:

- Database schema mismatch
- API rate limiting
- Authentication and access failures
- Worker memory exhaustion
- Data quality failures
- Cloud service outages
- Network connectivity failures
- SQL execution errors
- Application defects
- Missing telemetry
- Competing root causes
- Healthy system observations

These scenarios demonstrate how the investigation pipeline responds to different operational conditions.

## Installation and Setup

### Prerequisites

- Python 3.10 or later
- Modern web browser
- Git, if cloning from GitHub

No external Python packages, cloud credentials or paid API subscriptions are required.

### Run on Windows

Extract the project files and double-click:

```text
start.bat
```

### Run Manually

Open a terminal inside the project directory.

```bash
python simulator.py
```

Access the application at:

```text
http://127.0.0.1:8787
```

Keep the terminal running while using the application.

To stop the server, press `Ctrl+C`.

The frontend requires the backend server. Opening `index.html` directly is not recommended.

## Demonstration Workflow

1. Launch the ROOTX command center.
2. Select the Shipment Tracking incident.
3. Click **Investigate**.
4. Examine the shipment processing graph.
5. Follow the highlighted dependency path.
6. Select the affected service.
7. Review the evidence timeline.
8. Examine the investigation stages in the Agent Center.
9. Review the root cause and confidence assessment.
10. Export the diagnostic report.

Additional incidents can be selected from the incident catalog to demonstrate different failure conditions.

## REST API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/live` | Retrieves the latest simulated investigation |
| GET | `/examples` | Retrieves available incident scenarios |
| POST | `/inspect` | Investigates a custom JSON telemetry snapshot |

The API accepts structured incident data containing an alert signal, service dependencies and timestamped telemetry events.

Supported event categories include:

- Error
- Change
- Healthy
- Impact

Request validation is implemented to restrict malformed or oversized inputs.

Refer to `sample.json` for the supported input structure.

## Database Integration

ROOTX supports investigation of an existing trusted SQLite telemetry feed.

```bash
python server.py feed.db
```

The database should contain the following tables:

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

The investigation engine retrieves the latest alert and associated telemetry using read-only database transactions.

Additional telemetry providers can be integrated through custom read adapters.

## Testing and Validation

Run the automated unit tests:

```bash
python -m unittest -v
```

Run the incident demonstration tests:

```bash
python check_demo.py
```

| Validation | Result |
|---|---|
| Automated unit tests | 10/10 passed |
| Incident demonstration tests | 13/13 passed |
| False alarm handling | Validated |
| Missing evidence handling | Validated |
| Competing root cause handling | Validated |
| Structured report generation | Validated |

The results represent validation against the included test scenarios and do not establish accuracy on unseen production incidents.

## Security and Reliability

ROOTX follows a read-only investigation approach to minimize operational risk.

- No automatic infrastructure modifications
- No remediation command execution
- Read-only database transactions
- Structured input validation
- Request size restrictions
- Traceable evidence identifiers
- Explicit handling of uncertain diagnoses
- Local execution without external credentials

The current prototype is intended to run on localhost. Real customer information and confidential credentials should not be included in demonstration data.

## Business Value

ROOTX is designed to help enterprise operations teams reduce the effort involved in identifying infrastructure failures.

Potential benefits include:

- Reduced manual investigation effort
- Faster identification of service failures
- Improved visibility across interconnected systems
- More consistent incident reporting
- Better understanding of downstream impact
- Improved operational decision-making
- Reduced risk of unsupported diagnostic conclusions

The platform is particularly relevant to logistics, supply chain management, cloud infrastructure and enterprise data platforms.

## Competition Scope — Level 01

The current implementation focuses on:

- Incident detection
- Autonomous investigation workflow
- Dependency analysis
- Root cause identification
- Evidence verification
- Diagnostic report generation

The investigation stops at diagnosis. Automated remediation and infrastructure modifications are outside the current implementation scope.

## Future Enhancements

- Live cloud telemetry integration
- Independent LLM-powered investigation agents
- Historical incident knowledge retrieval
- Predictive failure detection
- Automated remediation planning
- Human approval workflows
- Rollback strategy generation
- Integration with enterprise monitoring platforms
- Role-based access control
- Distributed incident investigation

## Project Documentation

- [Round 1 Presentation](RootX-Round1.pdf)
- [System Design and Model Usage](DESIGN.md)
- [Investigation Reports](reports/)
- [Sample Incident Data](sample.json)

## Team Members

**Easwari Engineering College**

| Name |
|---|
| Amirtha P |
| Abdul Rahman N |
| Akash Sri Ganesan S |
| Aakash S |

## Developed For

**Shaastra FedEx Hackathon 2027**

Indian Institute of Technology Madras

Level 01 — Incident Detection and Root Cause Diagnosis

---

**ROOTX AI**

*Turning complex system failures into clear, actionable intelligence.*
