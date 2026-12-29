# Standard Operating Procedure (SOP)

## LMEL HR Ticketing System — Employee Users and HR Team

| Document control | Details |
|---|---|
| Document title | SOP — LMEL HR Ticketing System |
| System | MY WORKPLACE — LMEL HR Ticketing System |
| Applies to | Employee/User, HR Executive, HR Manager, HR Head |
| Version | 1.0 |
| Effective date | To be approved |
| Process owner | HR Head |
| Review frequency | Annually, or after a material system/process change |
| Classification | Internal Use |

## 1. Purpose

This SOP defines how employees and the HR team create, track, process, escalate, resolve, close, and report HR service tickets. It also establishes role responsibilities, service-level expectations, record-handling standards, and controls for employee and user profiles.

## 2. Scope

This SOP applies to:

- Employees raising HR queries, requests, grievances, or complaints.
- HR Executives handling assigned tickets.
- HR Managers supervising queues, escalations, workflows, users, and closures.
- The HR Head overseeing all tickets, performance, governance, and access.

System administration functions available only to the Super Admin are outside the primary scope, except where HR must coordinate a configuration change.

## 3. Definitions

| Term | Meaning |
|---|---|
| Ticket | A system record of an employee query, request, grievance, or complaint. |
| SLA | The target response and resolution time assigned by ticket priority. |
| Response SLA | Time allowed for the first HR response/action. |
| Resolution SLA | Time allowed to resolve the ticket. |
| Near breach | A ticket approaching its resolution deadline; the system flags tickets within approximately two hours of the due time. |
| Escalation | Transfer or visibility of an overdue/SLA-breached ticket to a higher responsibility level. |
| CSAT | Employee satisfaction rating captured after resolution or closure. |
| Direct closure | Closing a ticket without first moving it to Resolved; some workflows require superior approval. |

## 4. Roles and access

| Function | Employee/User | HR Executive | HR Manager | HR Head |
|---|:---:|:---:|:---:|:---:|
| Create a ticket | Yes | — | — | — |
| View own tickets and details | Yes | — | — | — |
| Reopen a resolved ticket | Yes | — | — | — |
| Search knowledge base | Yes | Via FAQ administration | Via FAQ administration | Via FAQ administration |
| View assigned tickets | — | Yes | Yes | Yes |
| Update ticket status/remarks | — | Yes | Yes | Yes |
| View escalations | — | No | Yes | Yes |
| View all organizational tickets | — | No | No | Yes |
| View/edit Employee Master | — | Yes | Yes | Yes |
| Maintain FAQs | — | Yes | Yes | Yes |
| Export reports | — | Yes | Yes | Yes |
| Maintain users and roles | — | No | Yes | Yes |
| Maintain workflow assignments | — | No | Yes | Yes |
| Approve a pending direct closure | — | No | Yes | Yes |

Access is role-based. Users must not attempt to use functions outside their assigned role or share credentials.

## 5. Standard ticket lifecycle

The standard statuses are:

`Open → Assigned → In Progress → On Hold → Resolved → Closed`

A resolved ticket may move to `Reopened` when the employee confirms that the issue remains unresolved.

Status controls:

- Use **Open** when the ticket is newly submitted and awaiting routing.
- Use **Assigned** when ownership has been allocated.
- Use **In Progress** when active investigation or action has started.
- Use **On Hold** only when progress depends on the employee, another department, or an external event. The reason must be recorded in Remarks.
- Use **Resolved** when a solution/action has been delivered and supporting evidence, where applicable, is attached.
- Use **Closed** when processing is complete. If the configured workflow requires approval, a direct closure must first be requested and approved.
- Use **Reopened** only through the employee reopen action after resolution.

## 6. SLA and priority standards

Priority is assigned automatically from the selected subcategory. Employees and HR staff must not manipulate the category merely to alter the SLA.

| Priority | Business meaning | Response SLA | Resolution SLA |
|---|---|---:|---:|
| P1 | Critical | 2 hours | 8 hours |
| P2 | High | 4 hours | 24 hours |
| P3 | Medium | 8 hours | 72 hours |
| P4 | Low | 24 hours | 120 hours |

Examples of P1 matters include salary not credited, workplace harassment, misconduct complaints, HRMS access failures, POSH complaints, safety concerns, whistleblower complaints, and code-of-conduct violations.

All users must treat sensitive complaints on a strict need-to-know basis. Do not copy ticket information outside authorized business channels.

## 7. Procedure for Employee/User profile

### 7.1 Sign in and verify profile

1. Open the MY WORKPLACE portal and access the LMEL HR Ticketing System.
2. Complete SSO/login using the authorized employee account.
3. On the Create Ticket page, verify the displayed employee information.
4. If the name, email, mobile, department, grade, or status is incorrect, raise a Personal Data Correction ticket or contact authorized HR staff. Do not use another employee's account.

### 7.2 Search for a solution first

1. Select **Knowledge Base** from the left menu.
2. Search using a short description or policy keyword.
3. Expand the relevant FAQ and follow the published guidance.
4. If the issue is not resolved, proceed to create a ticket.

The Create Ticket screen may also display suggested solutions after a category is selected. Review them before submitting.

### 7.3 Create a ticket

1. Select **Create Ticket**.
2. Confirm the employee information shown at the top of the page.
3. Select the correct **Category**.
4. Select the most accurate **Sub Category**.
5. Review the automatically assigned priority, Response SLA, and Resolution SLA.
6. Enter a clear **Subject** of at least three characters. Recommended format: `[Issue] — [Period/Date]`.
7. Enter a complete **Description**, including:
   - what happened or what is required;
   - relevant date/pay period/location;
   - steps already attempted;
   - expected outcome; and
   - any deadline or business impact.
8. Attach supporting documents where needed. Remove or mask unrelated personal, financial, or confidential information.
9. Select **Submit Ticket** once. Wait for the success message and ticket number.
10. Record the ticket number for reference. The system redirects to **My Tickets**.

Do not create duplicate tickets for the same issue. Add context through the existing case or wait for HR action unless the issue is materially different.

### 7.4 Track a ticket

1. Select **My Tickets**.
2. Search by ticket number or subject, or filter by status, category, priority, or SLA condition.
3. Select the view icon to open the ticket.
4. Review status, assignment, priority, response/resolution due dates, attachments, SLA indicator, and timeline.
5. Respond promptly if HR requests information through the agreed communication channel.

### 7.5 Reopen a ticket

1. Open the ticket while its status is **Resolved**.
2. Select **Reopen Ticket**.
3. Confirm the action.
4. Provide the missing information or reason the solution was not effective when contacted by HR.

Reopen only when the original issue remains unresolved. Raise a new ticket for a new or unrelated requirement.

### 7.6 Provide feedback

After resolution or closure, use the CSAT invitation/link provided by the system to submit a rating from 1 to 5 and optional comments. Feedback must be factual, respectful, and related to the service received.

## 8. Procedure for HR Executive

### 8.1 Start-of-day queue review

1. Sign in and review the dashboard for total, pending, resolved, and CSAT indicators.
2. Select **Assigned Tickets**.
3. Apply **SLA Timer/Urgency** filters in this order:
   - SLA Breached;
   - Near SLA Breach;
   - Nearest SLA Limit First; and
   - remaining active tickets.
4. Prioritize P1, then P2, P3, and P4, while considering imminent SLA deadlines.
5. Review newly assigned tickets for correct category, employee details, attachments, and completeness.

### 8.2 Work a ticket

1. Select the view icon to review full details and history.
2. Select the update icon to open the update form.
3. Move the ticket to **In Progress** when active work begins.
4. Record concise, professional remarks for each meaningful action. Remarks should state action taken, dependency, next step, and expected date.
5. If awaiting input, set **On Hold** and state the exact dependency in Remarks.
6. Coordinate only with authorized parties. Sensitive grievance/POSH/whistleblower data must not be broadly shared.
7. Monitor the response and resolution due times until completion.

### 8.3 Resolve a ticket

1. Confirm the requested action has been completed or a clear answer has been delivered.
2. Select **Resolved** as the new status.
3. Enter resolution remarks summarizing:
   - root cause or finding, where appropriate;
   - action taken;
   - effective date/reference; and
   - any employee follow-up required.
4. Attach resolution evidence when relevant.
5. Select **Update Ticket**.
6. Verify the status and timeline were updated.

### 8.4 Request direct closure

If the workflow requires approval and a ticket must be closed without first being resolved:

1. Select **Closed (Request Approval)**.
2. Enter a clear business justification in Remarks.
3. Submit the update.
4. Monitor until the superior approves or returns the case for further action.
5. After approval, select the available Closed status and complete the update.

### 8.5 Other HR Executive duties

- **Employee Master:** Search, filter, export, and correct authorized employee fields; verify evidence before changing data.
- **FAQ:** Create, edit, or delete knowledge articles only after checking accuracy and policy ownership.
- **Reports:** Export Excel or PDF operational ticket reports only for authorized business use.

### 8.6 End-of-day control

Review all assigned P1/P2 tickets, breached/near-breach tickets, tickets on hold, and direct-closure requests. Escalate any risk that cannot be addressed within SLA.

## 9. Procedure for HR Manager

The HR Manager follows all HR Executive processing steps for tickets assigned to the manager and performs the following supervisory controls.

### 9.1 Monitor escalations

1. Select **Escalations**.
2. Review overdue/SLA-breached tickets, starting with the earliest Resolution Due time.
3. Determine the cause: workload, missing information, dependency, incorrect routing, or process delay.
4. Ensure an accountable owner and recovery action are documented.
5. Escalate material or sensitive risks to the HR Head immediately.
6. Review repeat breaches for corrective action and FAQ/process improvement.

Escalation ownership is Level 1 — HR Executive, Level 2 — HR Manager, and Level 3 — HR Head.

### 9.2 Approve direct closure

1. Open the ticket showing a pending closure approval.
2. Review the original request, full timeline, remarks, attachments, and justification.
3. Approve only when the outcome and audit trail are adequate.
4. Select **Approve Direct Closure**, enter approval remarks, and submit.
5. If the evidence is inadequate, do not approve; instruct the owner to continue processing or resolve the ticket normally.

### 9.3 Maintain workflows

1. Select **Workflow**.
2. Choose a category and one or more subcategories.
3. Select the Assigned Role and, when manual allocation is used, the Assigned User.
4. Define escalation Level 1 and optional Level 2 roles/users.
5. Use **Auto-allocate all workflow levels** when allocation should be role-based rather than person-specific.
6. Enable **Approval required** only where direct closure requires superior review.
7. Save and verify the mapping under Current Workflows.
8. For changes, use Edit and validate all levels before updating. Delete a mapping only after assessing active-ticket impact.

### 9.4 Maintain users and roles

1. Select **Users & Roles**.
2. Search for the employee and verify identity against the source record.
3. Create or edit the user with the minimum role required for the job.
4. Use deactivate for temporary/controlled access removal. Use permanent deletion only under an approved retention/access process.
5. Never assign an elevated role solely for convenience.

### 9.5 Review controls

- Review escalations at least daily.
- Review P1 tickets and pending closure approvals throughout the day.
- Review workload distribution and CSAT trends regularly.
- Validate employee-master changes, FAQs, workflows, and user-role changes for accuracy and authorization.

## 10. Procedure for HR Head

The HR Head has the HR processing and supervisory responsibilities above, plus organization-wide oversight.

### 10.1 Organization-wide monitoring

1. Review the dashboard for organization-wide ticket volume, pending/resolved counts, trends, and CSAT.
2. Select **All Tickets** to review the complete organizational queue.
3. Filter by status, category, priority, and SLA condition to identify risks and recurring issues.
4. Review **Escalations** for Level 3 cases and ensure a documented recovery/decision.
5. Direct corrective action for systemic SLA breaches, repeat categories, resource constraints, or policy gaps.

### 10.2 Governance and approvals

- Approve direct closures only after validating evidence and the audit trail.
- Approve or supervise role changes that grant HR Manager/HR Head access.
- Ensure workflow routing and escalation paths reflect the current HR operating model.
- Ensure reports are distributed only to authorized recipients.
- Review sensitive cases using need-to-know access and applicable investigation protocols.
- Coordinate Super Admin changes for categories, subcategories, system settings, or other restricted configuration.

### 10.3 Periodic management review

At least monthly, review:

- ticket volume and backlog;
- P1/P2 aging and SLA compliance;
- escalation causes and repeat breaches;
- resolution quality and reopened tickets;
- CSAT scores and comments;
- category trends and recurring employee concerns;
- executive/manager workload;
- user-role appropriateness; and
- workflow and FAQ effectiveness.

Record decisions, owners, and target dates outside the system in the approved management-review record where required.

## 11. Data quality and communication standards

- Use objective, respectful, and business-appropriate language.
- Never enter passwords, authentication tokens, or unnecessary bank/medical/personal information in descriptions or remarks.
- Attach only relevant files and verify the correct employee/ticket before upload.
- Do not change an accurate category merely to meet a target or avoid escalation.
- Do not close a ticket with vague remarks such as “done” or “completed.” State what was completed.
- Do not disclose grievance, POSH, whistleblower, disciplinary, salary, or medical details to unauthorized persons.
- Use the ticket number in related communication.
- Preserve the system timeline as the official activity trail; do not delete or obscure material decisions.

## 12. Exception and escalation handling

| Situation | Required action |
|---|---|
| P1 or safety-sensitive issue | Begin action immediately and notify the appropriate manager/head through the approved urgent channel. |
| SLA near breach | Prioritize the ticket, document the next action, and alert the manager if timely resolution is at risk. |
| SLA breached | Manager reviews cause/owner/recovery action; escalate to HR Head when material or recurring. |
| Incorrect assignment | Notify/reassign through the configured workflow; do not leave the ticket unattended. |
| Missing employee information | Place On Hold only if necessary, state exactly what is required, and follow up. |
| Sensitive complaint | Restrict access and follow the applicable POSH, whistleblower, disciplinary, or investigation process. |
| System unavailable | Capture the request through the approved continuity channel, record time received, and create/update the ticket when service returns. |
| Suspected unauthorized access | Stop processing, preserve evidence, and notify the system owner/information-security contact immediately. |

## 13. Records and retention

Ticket descriptions, remarks, status history, attachments, approvals, profile changes, exports, and CSAT are business records. Retain and dispose of them according to LMEL's approved HR record-retention, privacy, legal-hold, and information-security policies. Exported reports must be stored in approved locations and deleted when no longer required.

## 14. Responsibility matrix

| Activity | Employee | HR Executive | HR Manager | HR Head |
|---|---|---|---|---|
| Raise complete and accurate ticket | R | I | I | I |
| First response and case processing | C | R | A/C | I |
| SLA recovery/escalation management | I | R | A | A for Level 3 |
| Resolution evidence and remarks | C | R | A | A |
| Direct-closure approval | I | R (request) | A | A |
| Workflow maintenance | I | I | R | A |
| User/role maintenance | I | I | R | A |
| Organization-wide review | I | I | C | A/R |

Legend: **R** — Responsible, **A** — Accountable, **C** — Consulted, **I** — Informed.

## 15. Quick checklists

### Employee submission checklist

- Correct category and subcategory selected.
- Subject is clear and description is complete.
- Relevant dates and expected outcome included.
- Attachments are relevant and safe to share.
- Suggested FAQs checked.
- Duplicate ticket not created.

### HR resolution checklist

- Identity, category, priority, and SLA reviewed.
- Actions and dependencies recorded in Remarks.
- Employee received a clear outcome.
- Evidence attached where applicable.
- Correct final status selected.
- Approval obtained where required.
- Timeline successfully updated.

### Manager/HR Head review checklist

- P1/P2, breached, and near-breach tickets reviewed.
- On-hold tickets have valid reasons and follow-up dates.
- Closure approvals have adequate evidence.
- Sensitive cases have restricted handling.
- Repeat issues and control gaps have owners/actions.
- Role and workflow access remains appropriate.

## 16. Document approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared by |  |  |  |
| Reviewed by — HR Manager |  |  |  |
| Approved by — HR Head |  |  |  |

---

**End of SOP**
