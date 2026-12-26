# Three-minute rehearsal

Use Python 3.10+ in the extracted folder. Double-click start.bat on Windows or run `python simulator.py`, open http://127.0.0.1:8787 and keep the terminal open. Start from Shipment tracking. Select Rehearsal and press Start / resume. Each cue opens its view. The green clock brings you back to the guide. Reset clears only the timer.

| Clock | Speaker | Screen and suggested words |
|---|---|---|
| 0:00 | Amirtha P | **Overview.** “A parcel status stopped updating. The tracking API raised the alert, but the problem could be upstream. Our simulator runs 30 SQLite batches. The last five fail.” Read the actual failed count on screen. |
| 0:30 | Abdul Rahman N | **Playback.** Press Play at 1×. “The field changed from status to state. Five seconds later the importer still queried status. The gateway passed its check. These records point to the importer.” Pause or use the slider to show a citation. |
| 1:02 | Abdul Rahman N | **Similar cases.** “This score compares event types, domains and paths. Example reports are labeled. Matches are for comparison only.” Show a shared feature and return to the investigation if you open a sample. |
| 1:25 | Akash Sri Ganesan S | **Approval desk.** “First we need to confirm the fields have the same meaning. Then we can propose a compatibility mapping and a replay. The risk is duplicate updates. In staging we would compare IDs and counts. Any mismatch means stopping the replay and returning to the last compatible reader and schema.” Choose a role and approve the synthetic example. |
| 2:05 | Aakash S | **Decisions.** Open the newest entry. Download the PDF. “The record persists locally. Approval never runs a fix.” Show the two false flags in exported JSON if time permits. |
| 2:30 | Aakash S | **Incidents → Competing causes → Approval desk.** “Two paths have equal support. There is no approve option. An engineer must request more evidence.” Close with “RootX gives the engineer a proposal they can verify and a clear reason to wait when evidence is weak.” |

These speaking roles are suggestions. For a solo demo, follow the same cues. Only use synthetic or sanitized data. Do not screen-share a real decision log. Set ROOTX_HOME to an empty demo directory before launch if you want isolated history. Do not commit its database.

## Judge questions to rehearse

- **What if the wording is unfamiliar?** Import challenges/case-03.json. The engine cannot identify the class and withholds remediation. Try case-16.json for contradictory text. The English guard is limited.
- **Can a match auto-approve?** No. Weighted overlap is informational. Only a new supported report offers approval, and the server validates the choice.
- **Can you prove the change ran?** There is no execution path. Validation and rollback are proposed steps, and the local review record is the only persistent decision write.
- **Does an approval authenticate the person?** No. Roles are self-selected labels. The local prototype has no identity provider.
- **What if the demo fails?** Use the saved incident package and sample PDF to explain the flow, clearly identifying them as saved examples. Restart the server for the live demonstration.

## Optional live challenge for the judges

Invite a judge to select the signature and distance in Incident lab. Investigate once with a matching change and a known error. Ask RootX about the risk. Compare the three options. Try 100 items per minute for five minutes. The queue estimate assumes successful recovery. A schema test also reads an isolated SQLite fixture. Show that this leaves the original evidence unchanged.

Run the same example with simultaneous failures. Open Blast radius and compare the hypotheses under Evidence. Even a four-point candidate needs a unique explanation. Open Approval desk to show that the missing approval option is deliberate. The backend enforces this restriction as well.
