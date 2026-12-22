# RootX | Incident investigation

[Round 1 presentation](RootX-Round1.pdf) · [Design and model usage](DESIGN.md) · [Reports](reports/)

## Start locally

Extract all files. On Windows with Python 3.10+ installed, double-click **start.bat**. On any platform use one command in this directory.

    python simulator.py

Open http://127.0.0.1:8787 and leave the terminal open. Stop with Ctrl+C. No pip install, cloud keys or internet needed. The HTML page in the repository needs the backend. Do not open index.html directly.

## Two-minute demo

1. Select Shipment tracking and press Investigate. The producer refreshes a simulated 30-minute window every five seconds. The console takes a consistent snapshot per click. Each point represents one batch. SQLite processes the first 25 normally and the remaining five fail after the column rename. The record counts come from those queries. The timing and customer impact are simulated.
2. Follow the purple path. Click Parcel import, then Review evidence. N1.1 is the rename, N1.2 is the SQLite error and N0.1 is the delayed update. The gateway was healthy. View Agent trace and export the JSON.
3. Open Incidents and select Competing causes. Two equal paths prevent a diagnosis. Try Missing logs and Healthy probes. Switch to a three-node case such as Worker memory.
4. Use Import JSON. The sample is ready to run. Change the provider error to "xyzzy" to check the unknown-class behavior. Never paste real credentials or customer data.

## Test and integrate

Use Python 3.10 or later. Run `python -m unittest -v` and, with port 8787 free, `python check_demo.py`. The latter starts a temporary server, checks 13 outcomes and rewrites reports in display order. These examples do not measure accuracy on hidden incidents.

The local API serves GET /live for the latest diagnosis, GET /examples for the replay catalog and POST /inspect for a single JSON snapshot. See sample.json. Submit one signal with node and integer epoch seconds. Each node has an upstream deps array and events of the form [integer seconds, kind, message]. Valid kinds are error, change, healthy and impact. Use normalized event kinds. Maximum request size is 256000 bytes, with 200 events and 256 dependency entries per node. Source IDs use discovery order and one-based source row. N1.2 denotes row two of the first dependency.

To read an existing trusted local SQLite feed use `python server.py feed.db`. Provide alerts(node TEXT, at INTEGER) and telemetry(node TEXT PRIMARY KEY, payload TEXT). Each payload is a JSON object like one value in sample.json's nodes. The agent reads the newest alert in a read-only transaction. Other telemetry sources require a read(node) adapter returning that object or None. Feed adapters must not enable demo mode. Only simulated ingestion is included. Keep the server on localhost.

## Submission scope

Level 01 stops at diagnosis. There is no remediation executor. ChatGPT assisted with code, tests, data, documentation and presentation. The team should review and develop its entry during the permitted build period and disclose assistance. Verify team details before sharing the repository and presentation links.

## Dark command center upgrade
The overview includes seven reported investigation stages, four derived analytics charts, dependency graph, evidence timeline and shipment batch chart. Analytics and Agent center are separate navigation views. Evidence supports text filtering. The seven stages are instrumented parts of one deterministic/ML pipeline, not seven independent LLM agents. The bundled presentation describes the earlier baseline; use this README for the new UI. All analytics derive from the selected report; replay cases do not invent shipment volumes. Browser visual verification remains pending.
