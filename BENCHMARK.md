# Reproducible checks for Enterprise 3.0

These results describe synthetic scenarios and a local Python server. Re-run them from the extracted folder. Close the simulator before check_demo.py. Optional matrix testing uses Node.js and a Python executable named python. Set PYTHON if needed.

| Command | Scope | Observed result |
|---|---|---|
| python -m unittest -v | HTTP decisions, restarts, read-only access, invalid requests, evidence scoring, sandbox and graph boundaries | 30 tests passed |
| python check_demo.py | Live SQLite simulation and 12 normalized replays | All 13 expected diagnoses matched |
| python challenge.py | Extra synthetic boundary cases | 16 of 16 review outcomes matched after the contradiction fix |
| node verify_ui.js --matrix | View rendering, clock cues, lab input generator and Python engine | 143 original views and 91 additional view bodies rendered. All 220 gate checks passed. |

## Lab matrix

For each condition we used 11 failure signatures at four upstream distances. The matrix calls the browser generator and checks the Python snapshot pipeline. It verifies proposal eligibility and disabled execution, then checks the selected path length and number of options for eligible reports. It prints the local median time for analysis and package creation. Times depend on the computer.

| Condition | Eligible proposals | Evidence requests |
|---|---:|---:|
| Matching change | 40 | 4 |
| Simultaneous failures | 0 | 44 |
| Missing change | 0 | 44 |
| Change after error | 0 | 44 |
| Missing dependency logs | 0 | 44 |
| Total | 40 | 180 |

These are related combinations of known templates. They do not estimate generalization. The additional 16 inputs are regression cases after development feedback. No hidden competition dataset was available. Browser checks used an offscreen desktop browser with synthetic data. Native Windows testing remains open.
