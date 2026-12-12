# KOKANE ASSOCIATES - Legal Practice OS
## Product Requirements Document, Functional Blueprint and PWA Architecture

> **Confidential** | Internal Product Planning | Version 1.0 (13 November 2026)

---

KOKANE ASSOCIATES
Indian Legal PracticeManagement System
Product Requirements Document, Functional Blueprint and PWA Architecture
Version 1.0  |  13 November 2026
Private, team-only legal operations platformResponsive web application and installable mobile PWAFirebase Cloud Messaging for push notifications
CONFIDENTIAL - INTERNAL PRODUCT PLANNING


---


Attribute
Value
Product
Kokane Associates - Indian Legal Practice Management System
Document type
Product requirements, functional scope, operating workflows and technical architecture
Version
1.0
Date
13 November 2026
Primary operating geography
India, with Maharashtra as the first jurisdiction pack
Users
Internal firm team: managing advocate, senior/junior advocates, clerks and authorised office/accounts staff
Client access
Private/internal only. No client login or client portal in initial release.
Delivery model
Responsive web application plus installable Progressive Web App (PWA) for desktop, Android and supported iOS/iPadOS home-screen use
Push provider
Firebase Cloud Messaging (FCM); legal and operational records remain in the application backend
Document status
Baseline scope for product design and implementation planning; legal workflows and statutory rules require advocate validation before production use

How to use this document
This document defines what the system must do, how its modules connect, how the team should operate it, and the controls required for a law practice handling litigation, criminal matters, bail applications, land and revenue matters, property documentation, notarial work and related legal services. It is a product blueprint, not a legal opinion, a complete statement of Indian procedural law or a guarantee that every government portal exposes an API.
Requirements marked as configurable must be editable by an authorised firm administrator without requiring a code deployment wherever practical. Legal routes, limitation rules, court holidays, office procedures and statutory checklists must be validated by an advocate and versioned before they are activated.
Contents

## 1. Executive summary and product vision


## 2. Goals, principles and non-goals


## 3. Users, roles and permissions


## 4. Indian jurisdiction and authority configuration


## 5. Core information architecture and relationships


## 6. Client management and onboarding


## 7. Matter management and Matter 360


## 8. Proceeding and case management


## 9. Criminal litigation and bail management


## 10. Maharashtra land, property and revenue management


## 11. Hearing, order and next-action engine


## 12. Task engine, dependencies, aging and rescheduling


## 13. Calendar, daily planner and team operations


## 14. Document, evidence and physical custody management


## 15. Case discussions, legal analysis and conclusions


## 16. Legal service workflow templates


## 17. Fees, invoices, payments and expenses


## 18. Communication and client relationship history


## 19. Notifications, escalation and Firebase Cloud Messaging


## 20. Web application and mobile PWA requirements


## 21. Government and third-party integrations


## 22. Search, reports and dashboards


## 23. Security, privacy, audit and continuity


## 24. Recommended technical architecture


## 25. Core data model and API/event design


## 26. End-to-end acceptance criteria


## 27. Delivery roadmap and release gates


## 28. Risks, assumptions and open configuration items


## 29. Official reference sources


## 1. Executive summary and product vision

Kokane Associates needs a private, team-oriented legal practice operating system. It must support the complete lifecycle of a client relationship and every legal assignment: enquiry, conflict check, onboarding, matter creation, proceedings before courts or government authorities, hearings and office visits, orders, directions, legal deadlines, documents, tasks, discussions, strategy, fees, client updates and closure.
The application must work for both litigation and non-litigation legal services. It must support a district court case, a criminal bail application, a mutation objection before the revenue administration, a measurement appointment, a Sub-Registrar transaction, a sale deed, an affidavit or a notarial assignment without forcing them into one generic case form.
The operating model is: one client may have several matters; one matter may involve several properties, parties and proceedings; one proceeding may have many hearings and orders; each order may contain multiple directions; each direction may create one or more tasks and deadlines; tasks may depend on other tasks and appear in the team calendar. Documents, discussion records, conclusions and financial entries remain linked to the relevant client, matter, proceeding and property.
The product must make an advocate’s daily workflow easier: open a client and see the complete relationship; open a matter and understand its legal and operational position; open a proceeding and see the full case history; record a hearing once; confirm the next date and directions; and prepare the next-action plan for the assigned team.

## 2. Goals, principles and non-goals


### 2.1 Product goals

Create a complete Client 360, Matter 360 and Proceeding 360 experience.
Support Indian judicial forums, tribunals, revenue authorities, registration offices and local government offices through a configurable directory.
Provide dedicated criminal litigation, bail, land/revenue, property documentation, civil litigation, family/succession, notary and drafting workflows.
Turn hearing outcomes and official order directions into controlled tasks, dates, dependencies, calendar events and reminders.
Provide reschedulable tasks, editable priorities, workload visibility, aging and escalation.
Maintain secure document versions, review approvals, evidence records and physical-original custody.
Provide an installable responsive PWA for desktop and mobile with Firebase push notifications.
Preserve a complete activity and audit trail for significant changes and approvals.

### 2.2 Product principles

Client → Matter → Proceeding is the primary navigation model.
A hearing, order, direction, legal deadline, task and calendar event are separate records that are linked, not collapsed into one generic object.
Court and authority structures are configurable; the system must not assume one universal appeal hierarchy.
Legal conclusions, strategy, forum selection and limitation calculations remain under advocate control.
Official-source data is recorded with source, retrieval time and human verification status.
Push notifications are delivery signals, not the system of record.
Privacy by default: client and matter information is never public and is not exposed to clients in the initial scope.

### 2.3 Initial non-goals

No client portal or public client login in the first release.
No automated legal advice or autonomous selection of legal remedy/forum.
No unreviewed AI-generated final pleadings, affidavits, agreements or legal opinions.
No unverified limitation calculator or automatic court-holiday assumptions.
No automatic court filing or unauthorised scraping, CAPTCHA bypass or credential sharing.
No assumption that all eCourts, revenue or registration functions are available through public APIs.
No full statutory trust-accounting product unless separately designed and reviewed for applicable requirements.
No requirement for native iOS/Android apps in the initial release; the initial mobile experience is the installable PWA.

## 3. Users, roles and permissions

The system is for the firm team. Access must be granted to named users and enforced by the backend on every API request and document operation. Use role-based permissions together with matter-level assignment/restriction. Role membership alone must not expose every confidential file.
Role
Typical responsibilities
Default access model
Managing Advocate / Firm Admin
Firm configuration, user administration, matter oversight, approvals, escalation, reports and policy
Firm-wide authorised access; controls role, workflow and sensitive-data permissions
Senior Advocate
Legal supervision, strategy, review, hearing preparation, order review and final document approval
Assigned matters plus explicitly authorised matters; approve specified legal outputs
Junior Advocate
Research, drafting, case updates, hearing notes, filings and assigned follow-up
Assigned matters/proceedings; create and update permitted records; restricted final approval
Court / Revenue Clerk
Cause-list checks, filing logistics, service, certified copies, office visits, inward/outward records
Operational data for assigned matters; restricted legal strategy and financial records
Office / Accounts Staff
Appointments, billing, receipts, expenses and approved administration
Finance and administrative records according to explicit permissions; no default access to privileged legal notes
Read-only Reviewer / Auditor
Authorised review of records and audit history
Read-only, time-bound and matter-limited access where needed


### 3.1 Permission dimensions

Module permissions: view, create, edit, delete/archive, approve, export and configure.
Matter permissions: assigned, team, restricted/confidential and firm-admin access.
Field-level restrictions for identity references, financial details, criminal/custody information and confidential strategy notes.
Document permissions: preview, download, print, share internally, replace version and approve final.
Workflow permissions: assign, reassign, reschedule, change priority, change legal deadline, close matter and reopen.
Approval permissions: legal opinion, final pleading/deed, order-direction confirmation, limitation verification and matter closure.
Offboarding: revoke sessions and device registrations promptly, transfer ownership of tasks, retain audit history.

## 4. Indian jurisdiction and authority configuration

Create an administration area called India Legal Configuration. It contains reference data for geography, forums, offices, court establishments, revenue authorities, registration offices, case types, proceeding stages, legal references, calendars and workflow templates. The directory must be extensible: a new court, tribunal, Talathi office or statutory authority can be added without a software deployment.

### 4.1 Geography hierarchy

Country → State/Union Territory → Division (where applicable) → District → Subdivision/Taluka → Circle → Village/Locality.
Support court complexes, establishments, police stations, registration offices, city survey offices and other local offices as separate directory records.
Store official name, local-language name, address, jurisdiction notes, contact details, active dates and source of the directory record.
Allow Marathi and English display names and aliases for search.

### 4.2 Judicial forums

Forum group
Configurable examples / records
Supreme Court
Supreme Court of India; case type, diary/registration number, bench, listing and order details
High Courts
Bombay High Court and other High Courts; principal seat and benches; court/bench/roster details as applicable
District judiciary
District and Sessions Court, district court establishments, civil judge senior/junior divisions, magistrate courts and court complexes
Specialised courts
Family Court, Commercial Court, Small Causes Court, City Civil Court, MACT, special courts and other notified courts
Tribunals
Maharashtra Revenue Tribunal, NCLT/NCLAT, DRT/DRAT, CAT, NGT and other applicable tribunals
Consumer forums
District, State and National Consumer Commissions
Other dispute resolution
Lok Adalat, mediation centres, arbitration forums, DLSA and TLSC where relevant

For Maharashtra, configure Bombay High Court and relevant benches, Pune District Court and its relevant subordinate establishments first. The firm administrator must be able to add courts and establishments from other districts or states.

### 4.3 Revenue, land-record and local authority directory

Authority / office type
System coverage
Village level
Talathi / village revenue office; village record references, mutation-related follow-up, notices and local records
Circle level
Circle Officer / Circle Inspector; verification, reports and circle-level proceedings where applicable
Taluka level
Naib Tahsildar, Tahsildar and taluka revenue office
Sub-division
Sub-Divisional Officer / Sub-Divisional Magistrate where the legal function applies
District
Deputy Collector, Additional Collector, Collector and district revenue offices
Division
Divisional Commissioner and applicable appellate/revisional offices
Specialised revenue forum
Maharashtra Revenue Tribunal and other statutory bodies where jurisdiction exists
Land records and survey
City Survey Office, District Superintendent of Land Records, Deputy Superintendent, survey/measurement offices and other relevant offices
Registration and stamps
Sub-Registrar, Joint District Registrar, stamp authorities and registration administration
Local government
Gram Panchayat, Municipal Council, Municipal Corporation, planning/development authority and other local bodies

This is an authority directory, not a fixed appeal ladder. Each proceeding must store its actual authority and legal basis. A Talathi-related record does not automatically progress to Tahsildar, SDO, Collector and MRT. The applicable statute, order and jurisdiction determine the actual remedy and forum.

### 4.4 Authority configuration fields

Authority ID, authority type, parent administrative unit and optional parent organisation.
Official name, local-language name, office address, contact details, official URL and jurisdiction description.
Case/reference number pattern, reference type and required identifiers.
Supported proceeding types, stages, event types and document checklists.
Applicable local calendar and office closure/holiday source.
Integration capability: manual-only, official link, approved API, permitted import or verified sync.
Effective-from/effective-to dates and source/version for changes.

### 4.5 Legal routes and statute configuration

The system may store a suggested relationship between a forum and a potential appeal/revision route, but it must be versioned and explicitly marked as advocate-verified. Never create a universal hierarchy such as Talathi → Tahsildar → SDO → Collector → MRT or District Court → High Court for every matter. A route is a legal configuration with statute, provision, order type, territorial jurisdiction, limitation assumptions, exclusions and approver.

## 5. Core information architecture and relationships

The central model should be relational and explicit. A client can participate in different capacities in different matters. A party is not always a client. A property may appear in multiple matters, and one matter may contain multiple proceedings running in parallel.
Entity
Purpose and key relationships
Client
Person or organisation receiving or enquiring about services; has client contacts, related parties, matters and financial relationship
Party
Any person/entity involved in a matter: applicant, respondent, accused, complainant, owner, witness, surety, opponent or authorised representative
Matter
Umbrella legal assignment; links clients, parties, properties, proceedings, documents, tasks, discussions and finance
Property / Land Parcel
Land/property identity and record history; can link to multiple clients and matters
Proceeding
Individual case/application before a court, tribunal, revenue office, registration authority or other forum
Proceeding Relationship
Appeal from, revision from, connected case, transfer, execution, related bail application or other configurable relationship
Hearing / Appointment
Scheduled or actual appearance, inquiry, office visit, meeting or listing
Hearing Summary
Structured record of what happened, submissions, directions, outcome and next date
Order
Official order, judgment, notice, endorsement or authority record
Direction / Obligation
Actionable instruction in an order or hearing record, assigned to a party and linked to evidence
Legal Deadline
Statutory, court-directed or authority-directed date with source and advocate verification
Task / Dependency
Assigned work, checklist, predecessor links, schedule and completion evidence
Calendar Event
Time-block or appointment representation; may reference a hearing, task, deadline or meeting
Document / Version
File metadata, versions, classification, approvals, access policy and storage object
Discussion / Legal Issue / Conclusion
Internal conference, legal research, analysis, decision and versioned outcome
Invoice / Payment / Expense
Financial obligations and transactions linked to client and matter
Notification / Device Registration
Durable in-app notification and per-device push registration and delivery history
Audit Event
Who changed what, when, from where, with before/after values and reason where required

Relationship rule: Client 1—many Matters; Matter many—many Parties and Properties; Matter 1—many Proceedings; Proceeding 1—many Hearings, Orders, Directions, Deadlines, Tasks and Documents; Order 1—many Directions; Task many—many dependencies; Calendar Event links to the relevant business record; all important records have an audit history.

## 6. Client management and onboarding


### 6.1 Client registration

Client type: individual, organisation, trust, society, partnership, company, family/group or other configurable type.
Identity and contact details, addresses, preferred language, communication preference and authorised representatives.
Related persons, family members, co-owners, directors, partners and beneficial/authorised contacts where relevant.
Internal client ID, lead source, assigned relationship owner, onboarding state and conflict-check state.
Identity document metadata and secure attachments according to the firm’s policy; avoid collecting unnecessary personal data.

### 6.2 Onboarding workflow


## 1. Enquiry received and prospective client record created.


## 2. Conflict check performed against clients, opponents, related parties and other configured names; result and reviewer recorded.


## 3. Consultation scheduled and consultation notes saved.


## 4. Scope of work and expected deliverables documented.


## 5. Required documents requested and received.


## 6. Fee arrangement and engagement terms recorded.


## 7. Managing/senior advocate approval captured where required.


## 8. Client activated and one or more matters created.


### 6.3 Client 360 page

Opening a client must show all authorised information without searching across separate modules. The profile includes Overview, Matters, Properties, Proceedings/Court Cases, All Dates, Documents, Tasks, Discussions, Legal Conclusions, Communication, Fees & Payments, Expenses, Related Parties and Activity Timeline.
Overview: identity/contact, onboarding, responsible advocate, active matter counts, urgent alerts and next actions.
Matters: all matters with type, status, priority, owner, next date, next action and outcome.
Proceedings: all judicial, criminal, bail, revenue, tribunal and authority files.
Dates: upcoming/past hearings, office visits, appointments, compliance dates, legal deadlines and follow-ups.
Documents: documents grouped by client, matter, proceeding, property, category, version and approval state.
Tasks: open, overdue, blocked, completed and assigned work, filtered by matter and owner.
Discussions: conferences, case reviews, legal analysis and approved client updates.
Financials: fee terms, invoices, payments, receipts, expenses, credits/refunds and outstanding balances subject to permission.
Timeline: chronological activity with filters for documents, proceedings, hearings, tasks, payments and communication.

## 7. Matter management and Matter 360


### 7.1 Matter definition

A matter represents the underlying legal issue or assignment, not just one court number. Examples: inheritance dispute concerning a property; title verification and sale transaction; criminal defence for an FIR; family dispute; recovery assignment; or a deed/notary assignment.

### 7.2 Matter fields

Matter ID, title, short description, practice area, service type and intake source.
Lead advocate, responsible junior, clerk, reviewer and team membership.
Client(s), party roles, opponent(s), related party records and conflict-check reference.
Matter priority, confidentiality classification, lifecycle status and next-action summary.
Fee arrangement, engagement scope, cost estimate and billing status.
Associated property/land parcels, proceedings, tasks, documents and communication.
Open/close dates, closure reason, outcome and archive/retention state.

### 7.3 Matter lifecycle

Suggested configurable lifecycle: Enquiry → Conflict Check → Consultation → Engagement Pending → Active → On Hold → Awaiting Client/Authority → Under Review → Resolved/Disposed → Closed → Archived. The lifecycle may differ for litigation, criminal, revenue, property documentation and notary work. Do not mark a matter complete merely because one proceeding is disposed if other connected proceedings or deliverables remain open.

### 7.4 Matter 360 workspace

Matter Overview: issue summary, client, parties, legal relief/scope, owner, status, priority and next action.
Proceedings: every connected court, tribunal, bail, revenue and office proceeding with its own state.
Chronology: events from intake to closure.
Hearings & Dates: next hearing, past hearings, deadlines and appointments.
Tasks & Dependencies: work plan, overdue items, owners, blockers and critical path.
Documents & Evidence: pleadings, deeds, title records, orders, versions and approvals.
Discussions & Legal Analysis: issues, research, conferences, conclusions and strategy.
Properties: all associated parcels and title/record history.
Finance: fees, invoices, payments and expenses.
Communication: client/authority/opponent contact log.
Audit: changes to dates, status, priority, forum, parties and legal conclusions.

## 8. Proceeding and case management


### 8.1 Proceeding definition

A proceeding is a specific file, case, application, appeal, revision, inquiry, registration workflow or other tracked matter before one court or authority. A matter may contain several proceedings at the same time. Each proceeding can have its own case/reference number, forum, procedural stage, hearing history, orders, directions, deadlines and team.

### 8.2 Proceeding fields

Proceeding ID and title; proceeding category; linked matter and client(s).
Forum type, court/authority, state, district, taluka, office, establishment, bench, judge/authority and location.
Official identifiers: CNR, case number, filing number, diary number, FIR number, mutation/ferfar number, inward/outward number, registration number or local reference as applicable. Identifiers are optional by proceeding type.
Case year, filing date, registration date, current stage, current status and next listing status.
Applicants/respondents/accused/complainants/owners/witnesses and counsel roles.
Applicable Act, section/rule, application type, relief sought and jurisdiction notes.
Parent/connected proceeding links and reason for relationship.
Assigned lead advocate, junior, clerk, reviewer and team access.
Source URL, last checked timestamp, retrieved data snapshot and verification status.

### 8.3 Case status and stages

Statuses and stages must be configurable by proceeding type. A civil suit, bail application, mutation objection and Sub-Registrar appointment must not share one forced workflow. Support status history and effective dates.
Proceeding family
Example stages (configurable)
Civil litigation
Drafting → Filing → Scrutiny/Objections → Registration → Notice/Service → Written Statement/Reply → Issues → Evidence → Arguments → Judgment/Order → Execution/Appeal/Closure
Criminal litigation
FIR/Complaint → Investigation → Arrest/Remand where applicable → Bail → Charge-sheet/Final Report → Cognizance/Process → Charge/Discharge → Evidence → Arguments → Judgment → Appeal/Revision/Closure
Bail application
Urgent intake → Application preparation → Filing/Scrutiny → Notice/Prosecution response → Hearing → Interim/Final Order → Bond/Surety → Release/Conditions → Compliance/Closure
Revenue proceeding
Application/Mutation Entry → Notice → Objection/Say → Inquiry/Inspection → Hearing → Order → Certification/Record Update → Remedy/Appeal/Revision/Closure
Property registration
Document collection → Title/party review → Draft → Senior review → Client approval → Stamp/registration preparation → Appointment → Execution/registration → Registered document delivery
Notary/affidavit
Instruction → Identity/document check → Draft → Review → Execution/attestation/notary register entry as applicable → Delivery/record retention


## 9. Criminal litigation and bail management


### 9.1 Criminal case register

FIR/crime number, year, police station, district, date and source.
Applicable statute and section list, with separate rows for BNS/legacy IPC and special legislation as applicable.
Accused, complainant/informant, victim, witnesses, Investigating Officer, Public Prosecutor and defence counsel.
Arrest status, arrest date/time, custody type and custody history, with restricted access.
Police custody/judicial custody, remand date, production date and remand-order documents where applicable.
Investigation/charge-sheet/final report status, filing date, documents supplied and next procedural step.
Connected matters, cross-cases, prior bail applications, applications for modification/cancellation and appeal/revision links.

### 9.2 Bail application types

Regular bail; anticipatory/pre-arrest bail; interim bail; default/statutory bail; temporary/emergency bail where legally applicable; bail-condition modification; extension; cancellation-related proceedings; and other configured applications.
Separate applications may be filed before the Magistrate, Court of Session or High Court as determined by the advocate and applicable law.
Support special-statute flags and additional review checklist (for example NDPS, POCSO, UAPA or other enactments) without assuming the same tests or restrictions apply to every statute.

### 9.3 Bail application workspace

Area
Required information
Application identity
Application type, court, filing number, application date, applicant/accused and associated FIR/crime number
Legal basis
Applicable procedural provision, offence provisions, special statutes, jurisdiction and advocate-verified legal route
Custody and urgency
Arrest/custody status, custody dates, remand history, production date, urgency reason and responsible advocate
Previous history
Earlier bail applications, orders, rejection/withdrawal status, new grounds and connected proceedings
Preparation documents
FIR, complaint, remand orders, arrest documents, charge-sheet status/material, supporting documents, affidavits and other evidence
Hearing
Prosecution notice/response, appearance, submissions, hearing summary, directions, order and next date
Grant/conditions
Bond amount, surety requirements, conditions, reporting requirements, travel/contact restrictions or other specific conditions from the order
Post-order
Bond execution, surety documents, verification, release confirmation, conditions calendar, compliance evidence and next court appearance


### 9.4 Bail workflow automation


## 1. Create the criminal matter and FIR-linked proceeding.


## 2. Create a separate bail application proceeding linked to the criminal matter and underlying FIR.


## 3. Generate a configurable urgent checklist for facts, custody/remand, documents, legal research, drafting and senior review.


## 4. Schedule filing/hearing tasks and urgent reminders according to advocate-entered dates.


## 5. Record prosecution response, submissions and hearing outcome.


## 6. Upload and review the bail order; extract conditions as structured obligations.


## 7. Generate tasks for bond/surety documentation, filing/execution, release follow-up and client instructions as appropriate.


## 8. Create calendar reminders for each verified bail condition or reporting obligation and subsequent court date.


## 9. Keep bail application outcome separate from the status of the underlying criminal case.

Legal reference: BNSS sections 480, 482 and 483 address specified bail powers and procedures, including the anticipatory-bail provision in section 482 and special powers of the High Court/Court of Session in section 483. The applicable provision, special-statute restrictions, transitional law and current amendments must be checked by an advocate for each matter. [1]

## 10. Maharashtra land, property and revenue management


### 10.1 Land Parcel Registry

Create a first-class property register. Do not store survey/Gat number only as free text on a case. The property is an independent record which can be linked to several clients, matters and proceedings.
Geography: state, district, taluka, village, circle and locality.
Parcel identifiers: survey number, Gat number, Hissa/subdivision, CTS number, property-card number and other local identifiers.
ULPIN/property UID where available; record source and verification state.
Area, unit, boundaries, land class/use, tenure and location description.
Owner/claimant/occupant history and party relationship; do not treat a mutation entry as conclusive title by itself.
7/12, 8A, property card, mutation entry, map, measurement report, title chain and court/revenue orders.
Document snapshots by retrieval date; keep historic records and never silently overwrite older extracts.
Site visit, photographs, boundary notes, possession evidence and measurement details, with permission controls.

### 10.2 Revenue and land workflows

Workflow
Stages and records
Mutation / Ferfar
Transaction or inheritance basis, application, mutation entry/reference, notice, service, objections, say, inquiry, order, certification and updated extract
Inheritance mutation
Death record, family tree, claimant/heir details, supporting documents, objections/notices, hearing, order and record update
7/12 or 8A correction
Existing record snapshot, discrepancy, supporting evidence, application channel, acknowledgement, authority follow-up, order and revised extract
Property card correction
CTS/property-card reference, discrepancy, application, evidence, survey/verification, office correspondence and updated record
Measurement / demarcation
Application, fee receipt, measurement appointment, notices, attendance, surveyor details, measurement report, map, objections and next action
Boundary / encroachment dispute
Land parcel, evidence, photographs, maps, measurement, notices, inspection, hearing, findings, order and court/revenue follow-up
Tenancy / tenure / agricultural land
Relevant parties, land classification, statutory basis, historical records, applications, notices, proceedings and verified remedy route
NA / land-use / permissions
Applicable permission, authority, checklist, submissions, fees, conditions, follow-ups and final order
Land acquisition / compensation
Notifications, objections, hearing, award, compensation record, possession, challenge/remedy and compliance
Title due diligence
Chain of title, registered instruments, mutation history, property records, encumbrance-related records, pending disputes, missing links and signed advocate review


### 10.3 Revenue order and remedy review

Record authority, order number/date, date of communication/receipt, operative directions and uploaded signed order.
Record applicable Act, section, rules and order category.
Record potential appeal/revision/review remedy only after advocate selection and verification.
Track copy application, certified-copy request and receipt, where relevant.
Capture provisional limitation assumptions, statutory source, triggering date, exclusions and advocate-approved date.
Create separate stay/interim relief review task where the advocate decides it is relevant.
Link the challenge as a separate proceeding and preserve the original proceeding history.
The Maharashtra Land Revenue Code must be treated as a version-controlled legal source. The Maharashtra Law and Judiciary Department page located for this specification publishes a text stated to be as at 2 April 2025; later amendments, notifications and applicable rules must be checked before production rules are configured. [2]

## 11. Hearing, order and next-action engine


### 11.1 Hearing lifecycle


## 1. Hearing/listing scheduled with court/authority, case reference, date, time, courtroom/item number and purpose.


## 2. Pre-hearing preparation workspace displays previous summary/order, pending directions, tasks, documents, client instructions and legal issues.


## 3. Hearing is marked as conducted, not reached, adjourned, or another configured outcome.


## 4. Authorised user records appearances, submissions, events, documents tendered, directions and outcome.


## 5. A structured hearing summary is saved and linked to the proceeding timeline.


## 6. Next date is recorded as confirmed, awaited, not announced or subject to verification.


## 7. Orders and directions are recorded as separate structured records, then reviewed.


## 8. Tasks, legal deadlines, document requests, reminders and calendar events are proposed from the hearing record.


## 9. Advocate confirms the generated plan.


## 10. The matter dashboard and team planner update, with audit history preserved.


### 11.2 Pre-hearing preparation

Hearing details: date, time, court/authority, judge/officer, courtroom, cause-list item/serial number and hearing purpose.
Previous hearing summary and previous order with directions and compliance status.
Pleadings, applications, replies, affidavits, exhibits, evidence and relevant orders.
Case brief, facts, relief sought, opponent position, legal issues, research and arguments.
Witness/client coordination, appearance and service status.
Overdue, blocked, review-pending and dependent tasks.
Financial or engagement alerts only for authorised users.
Configurable preparation tasks at firm-defined lead times (for example a week, several days and one day before the hearing). These are internal planning targets, not statutory deadlines.

### 11.3 Quick Record Hearing form

Field group
Fields
Attendance
Actual date/time, matter taken up/not reached, appearances, advocates, parties, witnesses and authority
Submissions
Our submissions, opponent/prosecution submissions, documents referred to, objections and clarifications
Proceedings
Stage reached, evidence/arguments/reply/notice/service/inspection/order reserved/other event
Directions
Direction text, issuing source, responsible party, responsible team member, due date, evidence and review status
Outcome
Adjourned, notice issued, reply filed/required, evidence, arguments, order passed/reserved, disposed, withdrawn, settled or configurable result
Next date
Date/time, purpose, confirmation source, whether announced, status and who verified it
Order status
Dictated/announced, uploaded, copy awaited, certified copy required, received and reviewed
Internal notes
Confidential advocate notes and follow-up instructions with separate visibility


### 11.4 Hearing summaries

Every hearing record must contain a concise human-readable summary plus structured fields. The summary should answer: what happened; who appeared; what each side submitted; what documents were filed or requested; what the court/authority directed; what remains pending; what is the next date and purpose; and what the firm must do next.
AI may draft a summary from notes or an uploaded order. The original input, extracted text, draft, reviewer, approved version and edits must be preserved. The summary must never present an AI inference as an official court direction. Official directions must be verified against the order or the advocate’s contemporaneous record.

### 11.5 Structured directions and obligations

Direction description and source order/hearing; paragraph/page if available.
Responsible party: client, opponent, our advocate, office/team member, witness or authority.
Action required, linked document/evidence, owner, reviewer, priority and status.
Express due date from the order, if any; source and exact wording.
If no date is expressed, create only an internal target date and label it clearly.
Completion evidence, reviewer, completion date and any reason for waiver/not applicable.
Escalation policy and audit history.

### 11.6 Next date and calendar automation rules


## 1. If a confirmed next hearing date is given, create/update the hearing calendar event after confirmation and store the source.


## 2. If no date is announced, set next-date status to Awaited and create a task to check the listing or obtain the date; do not invent a date.


## 3. If the next listing is tentative or unverified, label it Tentative/Verify and do not present it as confirmed.


## 4. If a date changes, preserve the old date, create a date-change audit event and notify affected users.


## 5. If an order creates a compliance date, create a separate legal-deadline record; do not treat it as the next hearing date.


## 6. If an order is reserved, disposed or matter is withdrawn/settled, generate the applicable order-monitoring, copy, advice, execution or closure tasks instead of creating a false hearing.


## 7. If an imported official update differs from the firm calendar, create a discrepancy for human verification before changing the confirmed date.


### 11.7 Illustrative after-hearing workflow

Example only: after a hearing, the advocate records that the court directed a reply and fixed a future date. The system proposes: (a) next hearing event; (b) client document request; (c) junior draft-reply task; (d) senior review task; (e) filing task dependent on approval; (f) reminders and a pre-hearing review task; (g) a separate compliance deadline only if the order actually specifies one. The advocate confirms the owners and dates before activation.

## 12. Task engine, dependencies, aging and rescheduling


### 12.1 Task fields

Task ID, title, description, task type and linked client/matter/proceeding/property/hearing/order/document.
Owner, reviewer, creator, team and visibility.
Priority: Critical, High, Normal, Low; configurable values and definitions.
Status: Backlog, Planned, Ready, In Progress, Blocked, Review, Completed, On Hold, Cancelled, Reopened.
Created date, planned start, due date, estimated duration, actual duration and completion date.
Dependencies/predecessors, checklist/subtasks, blockers, recurrence and task template.
Internal target vs legal deadline classification.
Completion notes, evidence, attachments, comments and approval history.

### 12.2 Priority and rescheduling

Authorised users must be able to change priority, owner, reviewer, planned date/time, estimate, status and checklist. Rescheduling must preserve the original date, new date, user, timestamp, reason, downstream impact and notification history. Bulk changes are supported only with clear selection and preview.
Task priority can be changed at any time by authorised roles; critical-priority changes require a reason if configured.
Task rescheduling checks linked hearing dates, legal deadlines, dependent tasks and assigned-user workload.
Reassignment requires the new owner to be notified and the reviewer/lead to see the change.
Carry-forward must preserve the original due date and overdue history; do not reset task age to make an old task appear new.
Rescheduling an internal target date is distinct from changing a verified legal deadline.
A verified statutory/court-directed deadline cannot be casually edited; changes require authorised approval, legal basis and audit history.
Dependencies are not automatically marked complete when a task is rescheduled or reassigned.

### 12.3 Dependency graph

Default dependency: Finish-to-Start; optional dependency types may be added later.
Support multiple prerequisites, parallel work, downstream impact, blocker reason and critical-path calculation.
Prevent dependency cycles and self-dependencies.
Show predecessor, successor, owner, planned dates, completion and current blocker in graph and list views.
If an upstream task is delayed, recalculate proposed downstream dates and show impact; do not silently change a legal date.
Allow a dependency to be overridden only with reason and permission.

### 12.4 Task aging

Metric
Calculation / use
Task age
Current date minus creation date for open tasks
Overdue age
Current date minus due date when unfinished and past due
Status age
Current date minus last status-change timestamp
Blocked age
Current date minus blocked-since timestamp
Review wait age
Current date minus submission-to-review timestamp

Suggested configurable buckets: 0–1 days Fresh; 2–3 Normal; 4–7 Attention; 8–14 Aging; 15–30 Highly Aging; over 30 Critical. These are operational defaults, not legal classifications. Reports must identify oldest tasks, overdue by owner, long-blocked tasks, review queue, reopened tasks and repeated carry-forward.

### 12.5 Escalation rules

Suggested escalation path: task owner → reviewer/team lead → managing advocate. Escalation thresholds differ by priority, task class and legal significance. Critical legal dates require a dedicated policy with multiple reminders and escalation recipients. Notification delivery failure must not cancel escalation state; the application should continue to display the task and escalation in the dashboard.

## 13. Calendar, daily planner and team operations


### 13.1 Calendar event types

Court hearing; tribunal hearing; revenue hearing/inquiry; Talathi/Circle/Tahsildar/SDO/Collector office visit.
Registration appointment; land measurement/site inspection; client consultation/meeting.
Drafting/research time block; review/approval session; filing/service task.
Task due date; legal deadline; order/certified-copy follow-up; client follow-up; payment follow-up.
Travel buffer and location-based schedule block where physical attendance is required.

### 13.2 Calendar views

My Day: individual schedule, time blocks, due tasks and follow-ups.
Team Calendar: authorised members, hearings, office visits, appointments and workload.
Court Calendar: filter by court, complex, establishment, bench, judge and date.
Revenue Calendar: filter by authority, office, district, taluka and matter.
Matter Calendar: every date linked to one matter.
Week and month views; agenda/list view; deadline-only view.
Unscheduled Work and Overdue Work queues.
Calendar filters by event type, owner, priority, matter, court and status.

### 13.3 Whole-day planner

Provide an hourly timeline and a task queue. Distinguish an appointment/time block from a task due date. A task due on a date is not automatically a one-hour appointment. Users can allocate an estimated time block, drag/reschedule it, assign a work session or accept a suggested plan.

### 13.4 Smart scheduling

Consider hearing times, court-directed dates, legal deadlines, task priority, dependencies, duration, member availability and workload.
Consider travel time/location for multiple physical appearances; require user-provided or verified travel assumptions.
Suggest a schedule and identify conflicts; do not silently move hearings, legal deadlines or confirmed external appointments.
Allow a user to accept, edit or reject suggestions.
End-of-day review: incomplete work, carry-forward, blockers, next-day hearings and preparation gaps.

### 13.5 Calendar data and sync

The internal calendar is authoritative for firm planning. External calendar sync, if enabled later, must define direction (read-only/import, one-way export or two-way sync), conflict policy, event privacy, access scopes and audit. The initial release should not rely on external calendar sync for legal-date correctness.

## 14. Document, evidence and physical custody management


### 14.1 Document classes

Client identity and onboarding documents.
Property and revenue records: 7/12, 8A, property card, mutation entry, map, measurement report and title records.
Deeds and transactions: sale, gift, partition, release, lease, agreement, power of attorney and will.
Litigation: plaint, written statement, petition, reply, rejoinder, application, affidavit, vakalatnama and written submissions.
Criminal: FIR, arrest/remand papers, bail application, prosecution response, bond/surety records, charge-sheet and orders.
Evidence: photographs, videos, correspondence, expert reports, witness records and exhibits.
Notices, service proof, acknowledgements, orders, judgments and certified copies.
Finance: engagement terms, invoices, receipts, expense proofs and refund records.

### 14.2 Document lifecycle and versions

Incoming documents: Requested → Received → Under Verification → Accepted / Rejected / More Information Required. Draft documents: Draft → Internal Review → Changes Requested → Approved → Final → Filed / Executed / Registered / Delivered. Each version stores author, date, source, checksum, comments, reviewer, approval, superseded version and linked task/proceeding.

### 14.3 Document capabilities

Search by client, matter, proceeding, property, category, file number, document date, party, version and text where OCR is enabled.
Preview, permitted download, version compare, approval notes and finalisation controls.
OCR for scanned documents, with extracted text clearly distinguished from original image/PDF.
English and Marathi metadata and searchable text where the OCR engine supports it.
Document checklist and missing-document indicators.
No public object URLs; issue short-lived authorisation-gated access to private storage.
Retention policy, legal hold, export controls and evidence integrity metadata.

### 14.4 Physical original custody register

Original document name, owner, client/matter/property link and description.
Received from, received by, received date, condition and acknowledgement.
Physical location, file/cabinet/locker reference and current custodian.
Issue/return date, issued to, purpose, expected return and return acknowledgement.
Lost/damaged/escalated status and incident history.

## 15. Case discussions, legal analysis and conclusions


### 15.1 Discussion register

Each matter and proceeding needs a private discussion register for internal conferences, client conferences, hearing reviews, strategy meetings, research sessions and drafting reviews.
Title, date/time, participants, facilitator and discussion type.
Linked client, matter, proceeding, property, hearing or order.
Facts discussed, documents reviewed, evidence gaps, opponent position and questions raised.
Arguments considered, legal provisions, precedents and research references.
Decisions taken, unresolved issues, next steps, assigned owners and follow-up date.
Visibility: managing advocate only; senior/management; assigned legal team; or other explicit access group.

### 15.2 Legal issue register

Field
Description
Issue ID / title
A distinct legal or factual question within the matter
Issue statement
What must be determined or addressed
Relevant facts
Facts relied upon, source and verification status
Supporting/adverse evidence
Documents, witness statements, records and contradictions
Applicable law
Act, section, rule, regulation and effective version
Precedents
Case title, court, citation, date, relevant paragraph and advocate-verified source
Analysis
Reasoning, alternative interpretations, risks and assumptions
Conclusion
Current advocate assessment, confidence/qualification and date
Next research/action
Task, owner, due date and required source material
Review
Author, senior reviewer, approval and version history


### 15.3 Conclusions and strategy decisions

Initial assessment; conference conclusion; hearing conclusion; legal opinion; strategy decision; interim assessment; final outcome.
Store each conclusion as an immutable version with author, reviewer, date and reason for update.
Separate legal conclusion from a court/authority outcome. The firm’s opinion is not a judicial decision.
Record selected strategy, alternatives considered, risks, assumptions and approval.
Client-facing advice must be a separately prepared and approved communication/document.
Confidential internal strategy must not appear in client-facing exports or general notifications.

## 16. Legal service workflow templates

The workflow library should include reusable, editable templates. Each template contains stages, required fields, document checklist, task tree, dependency graph, roles, review gates, calendar rules, reminder policy and completion criteria.
Practice area
Suggested templates
Civil litigation
Declaration, injunction, partition, possession, recovery, specific performance, execution, appeal, revision, review and interim applications
Criminal litigation
FIR/criminal complaint defence, remand tracking, regular bail, anticipatory bail, interim bail, default bail, trial, discharge, appeal, revision and bail-condition compliance
Land and revenue
Mutation, inheritance mutation, record correction, 7/12, 8A, property card, measurement, boundary, encroachment, tenancy, NA/land-use, acquisition and compensation
Property documentation
Sale deed, agreement to sell, gift deed, release deed, partition deed, lease deed, power of attorney, title search and due diligence
Notary and documentation
Affidavit, declaration, undertaking, notarisation and document attestation workflow as applicable
Family and succession
Succession, inheritance, will, family settlement, partition and family proceedings
Advisory and research
Legal opinion, title report, document vetting, notice/reply, statutory research and conference

Templates must be versioned. New matters use the current approved version; already-running matters retain their original template version unless an authorised user migrates them with a recorded reason.

## 17. Fees, invoices, payments and expenses

Fee arrangements: fixed fee, stage-wise, hourly, consultation, retainer, advance and other firm-defined arrangements.
Invoices: client, matter, service description, amount, taxes if applicable, due date, line items and status.
Payments: part/full/advance receipts, payment method, reference, allocation to invoices/matters and receipt number.
Credit notes, refunds/reversals and adjustments with approval/audit history.
Expenses: court fees, stamp duty, travel, copying, filing, measurement, courier and other categories.
Expense proof, paid by, billable/reimbursable status, client approval where needed and reimbursement tracking.
Client and matter financial summary: fees billed, paid, outstanding, expenses and advance balance.
Role-restricted access: legal staff see only permitted finance indicators; accounts staff do not automatically see privileged strategy.
The application must distinguish professional fees, reimbursable expenses and client-held funds. Do not describe the module as compliant trust accounting unless a separate accounting/control design has been validated for the firm’s applicable obligations.

## 18. Communication and client relationship history

Maintain an auditable log of phone calls, office visits, consultations, meetings, emails, letters, WhatsApp communication (where recorded with permission), document handovers and important conversations.
Date/time, participants, channel, direction, summary, outcome and linked client/matter/proceeding.
Follow-up required, next follow-up date, task owner and client commitment.
Attachments and correspondence copies where permitted.
Client communication status: draft, reviewed, sent, delivery status and response.
Do not send a legal opinion, order interpretation or sensitive case update automatically without authorised approval.

## 19. Notifications, escalation and Firebase Cloud Messaging


### 19.1 Notification architecture principle

The backend creates a durable notification record first. A background worker then attempts delivery through Firebase Cloud Messaging. The in-app notification centre remains the canonical notification history. FCM is a wake-up/delivery channel, not a database for legal obligations, tasks or dates.

### 19.2 Notification event categories

Category
Examples
Default urgency
Legal date
Confirmed hearing added/changed; court-directed compliance date approaching; verified limitation date reminder
Critical / High by policy
Hearing workflow
Hearing preparation due; hearing record awaiting review; next date awaited
High / Normal
Task operations
Task assigned; due soon; overdue; blocked; rescheduled; reassigned; priority raised
Based on task priority
Document workflow
Document received; review requested; approval pending; certified copy ready for collection
Normal / High
Case and order
New order recorded; direction assigned; order review required
High / Critical by advocate
Team operations
Mentioned in discussion; review request; approval request; escalation
Normal / High
Finance
Invoice due, payment recorded, receipt created, expense approval
Normal; restricted by role


### 19.3 Delivery channels

In-app notification centre for all durable notifications.
Firebase Cloud Messaging for supported PWA/browser installations and permitted device registrations.
Optional email or SMS provider later, with separate consent, templates and audit.
Calendar reminders generated from stored calendar/deadline records.
Dashboard badges and escalation queues even when push is unavailable.

### 19.4 Web PWA FCM implementation requirements


## 1. Serve the PWA over HTTPS on the production origin.


## 2. Configure a Firebase project and the Web Push VAPID key pair.


## 3. Register a service worker at the expected scope; use the Firebase messaging service worker (or integrate messaging into the existing service worker without conflicting with the PWA caching strategy).


## 4. Feature-detect Push API, service worker and Firebase Messaging support.


## 5. Explain why notifications are useful and request permission only after a direct user action such as selecting Enable Notifications. Do not request permission on initial page load.


## 6. Create a per-installation messaging registration using the current supported Firebase SDK registration lifecycle; maintain update, refresh, invalidation and removal handling.


## 7. Send notification requests only from the trusted backend through Firebase Admin SDK or FCM HTTP v1 using server-side credentials. Never include service-account private keys in the browser bundle.


## 8. Handle foreground messages in the application and background messages in the service worker.


## 9. On notification click, open the PWA route for the event, revalidate login/session and recheck server-side access before showing matter content.


## 10. If permission is denied, unsupported or revoked, keep in-app notifications and dashboard escalation fully functional.

Firebase documents that the Web Messaging SDK requires HTTPS and service-worker support, and uses VAPID web credentials for web push. Background/foreground message handling differs by app state. Use the current Firebase SDK documentation and pinned SDK version at implementation time. [6][7]

### 19.5 iOS/iPadOS PWA requirements

Web Push is supported for Home Screen web apps on iOS/iPadOS beginning with version 16.4. The user must add the PWA to the Home Screen and grant permission through a direct user interaction. The interface should show installation instructions and a clear “Push is available after installation” state where appropriate. Browser-only use without a supported installation state must degrade gracefully to in-app notification and email/other approved channel. [8]

### 19.6 Notification payload privacy

Do not place client names, accused names, FIR details, case titles, legal strategy, document names, order text or financial amounts in lock-screen push payloads by default.
Use generic content such as “Kokane Associates: You have a new task” or “A case update needs your attention”.
Include an opaque notification ID and safe route identifier; fetch details only after authentication and permission checks.
Allow user preferences for notification categories, quiet hours and device-level opt-out. Critical escalation policy must be documented; do not bypass OS-level user permission.
Never include signed document URLs or access tokens in the push payload.

### 19.7 Notification data model and reliability

Notification record: ID, tenant/firm, recipient user, category, severity, title/body template key, linked entity type/ID, created time, read time and expiry if applicable.
Device registration: user, installation ID/registration reference, platform/browser, service-worker scope, created/last-seen/last-success timestamps, permission state and revoked/invalid state.
Delivery attempt: notification ID, provider, attempt number, provider response, timestamp, retry result and failure classification.
Outbox pattern: create business event and notification/outbox record in the same database transaction; worker sends asynchronously.
Idempotency key prevents duplicate notifications when jobs retry.
Retry transient failures with bounded backoff; mark invalid registrations and stop retrying permanent failures.
Notification click fetches the current record; deleted/revoked access must not reveal stale content.
Do not treat FCM accepted-for-send as proof the user saw or acknowledged the notification. Track delivery attempt separately from in-app read/acknowledgement.

### 19.8 Notification preferences and escalation

Per-user categories: on/off, push/in-app preferences, quiet hours and optional digest settings.
Per-device registration and revocation.
Critical/high/normal categories with firm-defined reminder cadence.
Escalation state: Triggered → Sent/Attempted → Acknowledged → Action Planned → Resolved.
Reminder schedules must be generated from the underlying task/hearing/deadline and remain active even if one push fails.

## 20. Web application and mobile PWA requirements


### 20.1 Delivery model

Build one responsive web application that is installable as a PWA on supported desktop and mobile platforms. It should provide the same backend, permissions, business rules and notification records on desktop browser, Android PWA and supported iOS/iPadOS Home Screen installation. A separate native app is not required for the first release.

### 20.2 Responsive layouts

Platform/layout
Requirements
Desktop / large screens
Full navigation sidebar, multi-column Client/Matter/Proceeding workspace, tables, timeline, planner and split-pane document review
Tablet
Adaptive navigation, two-column workspace where practical, touch-friendly calendar and task board
Mobile
Bottom navigation or compact drawer, single-column Client/Matter/Proceeding tabs, quick hearing form, quick task actions, upload/camera capture and accessible controls
PWA installation
Web app manifest, app icons, standalone display mode, theme colors, install guidance and update lifecycle
Accessibility
Keyboard access, clear focus, readable typography, adequate tap targets, labels, contrast and screen-reader-friendly forms


### 20.3 Recommended primary navigation

Home / Dashboard
My Day
Calendar
Tasks
Clients
Matters
Proceedings / Cases
Properties
Hearings
Documents
Discussions / Legal Analysis
Finance
Reports
Administration
Mobile navigation should prioritise My Day, Calendar, Tasks, Clients, Matters and a prominent quick-action button for Record Hearing, Add Task, Add Note and Upload Document. Less frequent configuration and analytics screens can live in the More/Admin area.

### 20.4 Mobile-first workflows

Record hearing from the day’s calendar in a short, structured form.
Add a next date and confirm or mark it awaited.
Capture an order/notice/document using camera or file picker and attach it to the correct proceeding.
Add a confidential note or discussion action with visibility selection.
Change task priority, reschedule, reassign and update status.
View today’s timetable, directions, overdue work and next actions.
Open a matter/proceeding from a push notification after authentication.
Use click-to-call and map/navigation links where data is available and authorised.

### 20.5 PWA caching and offline policy

Cache the application shell and static assets for startup and performance. Do not broadly cache authenticated API responses or sensitive legal documents in a shared browser cache. Service-worker cache rules must explicitly exclude authentication, financial, case, document and other private API responses unless a carefully reviewed offline feature is enabled.
Initial release: online-first for sensitive records; app shell available offline; clear offline indicator.
Optional later offline mode: only explicitly selected, minimum-necessary records; encrypted local storage where feasible; short retention; device lock/session controls; server-side revocation; automatic purge at logout or expiry.
Never assume browser storage is fully secure on a lost or shared device.
Queue non-sensitive draft actions only with visible pending-sync state and conflict handling; legal date changes and order approvals require online server confirmation.
Display last-synchronised timestamp and stale-data warning.
If a user changes a task offline and another user changes it online, resolve via explicit conflict workflow rather than silently overwriting.

### 20.6 Mobile security

Require sign-in and server-side authorisation; support MFA.
Use secure session handling and short-lived access credentials.
Provide device/session list and remote revocation.
Avoid persistent sensitive content in local storage.
Do not expose confidential data in notification previews.
Support automatic screen lock/session timeout based on firm policy.
Test camera/file upload permissions, iOS Home Screen behaviour, Android install prompt, service worker updates and push permission states.

### 20.7 PWA acceptance requirements

Installable on supported Android and desktop browsers.
Installable as a Home Screen web app on supported iOS/iPadOS.
Responsive layouts on phone/tablet/desktop.
App shell loads after prior successful installation even if temporarily offline.
Authenticated private pages are not shown from stale cache after logout.
Push availability is detected, permission is user-initiated and unsupported platforms show fallback.
New release/update prompt does not discard unsaved hearing notes or drafting work.

## 21. Government and third-party integrations

Implement integrations behind provider adapters. Every external connector must have a source URL, legal/contractual basis, authentication model, permitted operation, rate limits, data freshness, manual fallback and verification status.
System
Potential use
Initial approach
eCourts Services
District/taluka case status, case history, cause list, orders, CNR and reference-based lookup
Store CNR/case details and official URL; manual check and attachment; add only permitted/authorised integrations. The public case-status interface may present CAPTCHA, so do not design around bypassing it. [4]
eCourts mobile / official services
Case history, orders, judgments, advocate/cause-list information where available
Official links and manual verification; preserve source and retrieval date. [5]
e-Filing services
Filing and acknowledgement tracking
Store filing references, status, acknowledgements and documents; do not automate filing without an approved method.
Maharashtra Mahabhumi / Bhulekh
7/12, 8A, mutation copies, property cards, e-Records, e-Hakk and maps
Store official link, application/reference, retrieved file, date and verification; assess published API service separately. [3]
IGR Maharashtra
Sub-Registrar details, stamp/registration information and transaction workflow
Office directory, registration appointment and manual evidence; verify official API/terms before automation.
Email provider
Internal and external correspondence
Approved mail connector later; link messages to client/matter with retention/access controls.
SMS/WhatsApp provider
Client reminders and approved updates
Optional later; consent, approved templates, delivery audit and human approval for sensitive legal communications.
External calendars
Optional calendar sync
Internal calendar is authoritative; configure sync direction and conflict resolution explicitly.


### 21.1 Integration verification model

Manual entry; official link; imported file; approved API; verified automated sync are distinct states.
Store source URL, retrieval timestamp, retrieval user/service, document checksum and verification user.
External updates must never silently overwrite a confirmed hearing date, statutory deadline, party name or order.
Detect data mismatches and create a verification task.
Use official portals and authorised APIs only; do not scrape around CAPTCHA, login controls or terms of use.

## 22. Search, reports and dashboards


### 22.1 Unified search

Provide access-filtered search across client names/IDs/mobile numbers, matter ID/title, case and filing numbers, CNR, FIR/police station, mutation/ferfar numbers, property survey/Gat/CTS references, parties/opponents, advocates, documents, tasks, invoices, receipts and transaction references. Search results must apply server-side permissions and show the record type, client, matter, proceeding and status.

### 22.2 Dashboards

Today’s hearings and office visits.
Upcoming hearings and unconfirmed next dates.
Verified legal deadlines and court/authority compliance dates.
Overdue tasks and task-aging buckets.
Blocked tasks and dependency bottlenecks.
Orders awaiting copy/review/action.
Bail applications requiring urgent attention and bail-condition tasks.
Matters with no next action or no confirmed next date.
Documents pending client submission, verification or senior approval.
Team workload, unassigned matters and review queue.
Invoices, outstanding fees and expense approvals, subject to permission.

### 22.3 Reports

Report group
Measures
Client and intake
New enquiries, conflict checks pending, onboarding conversion/status and clients by matter type
Matter and proceeding
Active/closed/held matters, proceeding status, forum/authority distribution, case age and connected matters
Hearing operations
Hearings by date/forum/owner, unrecorded hearings, adjournment reasons, orders awaited and next-date-awaiting list
Task operations
Open/overdue/aging tasks, average completion time, blocked duration, reviewer backlog, reopens and on-time completion
Legal compliance
Upcoming verified deadlines, directions pending, completion evidence missing and escalations
Document operations
Missing documents, review queues, version approval, certified-copy pending and original custody
Criminal/bail
Bail application stage, hearing dates, orders, bond/surety and condition compliance task status; tightly restricted
Financial
Billed/collected/outstanding fees, advances, expenses and matter profitability only if approved and properly defined
Team operations
Workload by owner, tasks by priority, overdue by team, planned vs actual effort and capacity


## 23. Security, privacy, audit and continuity

HTTPS everywhere; secure headers and appropriate cookie/session protections.
MFA for team accounts; strong password/session policy and optional identity-provider integration.
Backend-enforced RBAC and matter-level authorisation for every list, detail, search, export, upload and download endpoint.
Private object storage; short-lived access links; encryption in transit and at rest.
Secrets and FCM service-account credentials stored server-side in a secret manager; never in frontend code or repository.
Audit important changes: hearing date, order, direction, legal deadline, task priority/date/owner, case status, party, document approval, financial transaction, permission and export.
Append-only or tamper-evident audit design for high-risk events; correction uses a new event, not silent history rewriting.
Backup database and document objects; define RPO/RTO; test restores regularly.
Separate development, staging and production; do not use live client records in development without approved masking.
Data minimisation, retention and deletion policy; place a legal hold when required; document export and disposal approval.
Incident response process for lost device, unauthorised access, misdirected notification, wrong document sharing and data breach.
No sensitive matter detail in browser analytics, crash reporting, URLs or push previews.

### 23.1 Audit event minimum fields

Field
Purpose
Actor
User or service identity
Action
Create, update, delete/archive, approve, export, share, login or system action
Entity
Record type and ID
Timestamp
Server-side time with timezone/UTC storage
Before/after
Changed values for relevant fields, with secret/sensitive-field redaction
Reason
Mandatory for selected sensitive changes
Source
Web, PWA, API integration, background worker or administrator
Correlation ID
Tie related actions, notifications and API requests together


## 24. Recommended technical architecture


### 24.1 Architecture style

Start with a modular monolith and clear domain boundaries rather than prematurely splitting every module into microservices. A single transactional backend is valuable because a hearing update may create a summary, order direction, task, calendar event and notification that must remain consistent. Background workers can process FCM delivery, reminders, OCR, imports and reports asynchronously.

### 24.2 Suggested stack

Layer
Recommendation
Notes
Frontend
React + TypeScript responsive PWA
Component-based Client/Matter/Proceeding 360; installable app shell; web manifest; service worker
Backend API
Django + Django REST Framework, or an existing backend platform after fit assessment
Choose one authoritative backend; enforce permissions and business transactions server-side
Database
PostgreSQL
Relational integrity, transactions, audit-friendly records, JSON only for extensible configuration payloads
Background jobs
Celery or equivalent worker queue
Scheduled reminders, escalations, FCM delivery, OCR, report generation and integration sync
Cache/queue broker
Redis
Cache, job broker, rate limiting and short-lived coordination; not the system of record
Document storage
Private S3-compatible object storage
Versioned objects, encryption, checksums and short-lived authorised access
Search
PostgreSQL search initially; dedicated search service only when justified
Apply the same permission filters as database retrieval
Push
Firebase Cloud Messaging
PWA/browser push; server-side send through current FCM HTTP v1/Admin SDK
Observability
Structured application logs, metrics, tracing and error reporting
Redact client/matter sensitive information


### 24.3 Backend modules

Identity & Access
Firm Configuration / India Legal Configuration
Client & Party
Matter & Property
Forum / Authority / Proceeding
Hearing & Order
Direction & Legal Deadline
Task & Dependency
Calendar & Planning
Document & Evidence
Discussion & Legal Analysis
Workflow Template
Finance
Communication
Notification & FCM
Integration Adapters
Search & Reporting
Audit & Retention

### 24.4 Transaction and event handling

Use database transactions for important state changes. Example: when an advocate confirms a hearing record, save the hearing summary, confirmed next-date state, order/direction records and proposed task/event records in a consistent transaction. Write an outbox event in the same transaction. A worker processes the outbox and attempts FCM delivery. Retries must be idempotent.

### 24.5 Hosting and environments

Production, staging and development are separate.
Use managed database and private object storage where budget and operational maturity permit.
Private admin surfaces; HTTPS; managed secrets; backups and restore tests.
Define scaling targets based on actual team size, document volume, OCR volume and notification volume.
Avoid selecting infrastructure solely for peak theoretical scale; reliability, recoverability and secure operations matter more for the initial firm deployment.

## 25. Core data model and API/event design


### 25.1 Core relational tables

Domain
Primary records (illustrative names)
Identity
users, roles, permissions, user_role, matter_access, sessions, device_registrations
Client
clients, client_contacts, client_relationships, intake_records, conflict_checks, engagements
Matter
matters, matter_clients, parties, matter_parties, properties, matter_properties
Forum/proceeding
forums, authorities, offices, court_establishments, forum_calendars, proceeding_types, proceedings, proceeding_relationships
Court/revenue events
hearings, hearing_attendees, hearing_summaries, orders, order_directions, legal_deadlines, date_sources
Work management
tasks, task_assignments, task_dependencies, task_checklists, task_comments, task_status_history, task_reschedule_history
Calendar
calendar_events, calendar_participants, event_reminders, event_change_history
Documents
documents, document_versions, document_links, document_approvals, physical_custody_events
Knowledge
discussions, discussion_participants, legal_issues, legal_research, precedents, conclusions, strategy_decisions
Finance
fee_agreements, invoices, invoice_lines, payments, allocations, receipts, expenses, refunds
Notifications
notifications, notification_outbox, notification_deliveries, device_registrations, notification_preferences
Platform
workflow_templates, workflow_template_versions, audit_events, integration_sources, sync_runs, search_index_state


### 25.2 API groups

/api/v1/auth and /users: login/session, MFA, role and device session management.
/clients, /parties, /intake, /conflict-checks: onboarding and relationship records.
/matters, /properties, /matter-relationships: matter and land registry.
/forums, /authorities, /offices, /proceeding-types, /proceedings: legal forum and case records.
/hearings, /hearing-summaries, /orders, /directions, /legal-deadlines: hearing-to-action lifecycle.
/tasks, /dependencies, /task-history, /calendar-events: work and planning.
/documents, /versions, /approvals, /custody: document lifecycle.
/discussions, /legal-issues, /conclusions, /research: case intelligence.
/invoices, /payments, /expenses: finance.
/notifications, /device-registrations, /notification-preferences: push and in-app notification control.
/integrations, /reports, /audit: connectivity and governance.

### 25.3 Domain events

Event
Typical downstream actions
client.activated
Create matter/onboarding follow-up options; notify assigned team
matter.created
Instantiate approved matter workflow and checklist
proceeding.created
Create proceeding checklist and assign team
hearing.confirmed
Create calendar event and pre-hearing tasks
hearing.record.confirmed
Persist summary, next-date state and directions; create proposed tasks/reminders
order.received
Create order review task; extract direction suggestions for advocate confirmation
direction.confirmed
Create linked task and, where appropriate, legal deadline/reminder
task.assigned / task.rescheduled / task.priority_changed
Notify relevant team members and update planner
document.review_requested / document.approved
Update workflow state and dependent tasks
bail.order.recorded
Create bond/surety/release/condition tracking as appropriate
payment.received
Allocate payment, issue receipt and update balance
notification.created
Enqueue push delivery and record delivery attempts


### 25.4 API safeguards

Version APIs and publish an OpenAPI contract.
Use idempotency keys for operations that may be retried.
Use optimistic concurrency/version numbers for frequently edited records.
Use pagination, filtering and access-scoped search.
Validate user permissions on the server, not only in the UI.
Use explicit status transitions and domain validation rather than arbitrary string updates.
Return conflict errors for stale concurrent edits; retain change history.

## 26. End-to-end acceptance criteria

The first production release is not complete until the following scenarios pass in staging with representative test data and role-based access tests.

## 1. A prospective client can be created, conflict-checked, consulted, onboarded and activated; engagement and documents are linked.


## 2. A client can have multiple matters, several related parties and multiple land parcels.


## 3. One matter can contain a Talathi/revenue proceeding, a separate Tahsildar/SDO proceeding where legally applicable, and an independent civil court suit without forcing them into one appeal chain.


## 4. A proceeding can use CNR, FIR, mutation number, filing number or another authority-specific reference; none is universally mandatory.


## 5. A criminal case can contain linked regular/anticipatory/interim/default bail applications with separate hearing and order histories.


## 6. A hearing can be scheduled, prepared, recorded and summarised; next date can be confirmed or explicitly awaited.


## 7. Confirmed next dates create calendar events; unannounced dates never get invented.


## 8. Order directions can be entered individually and assigned to a responsible person with due date source and completion evidence.


## 9. Generated tasks are reviewed/confirmed; task dependencies prevent downstream work from appearing ready when prerequisites are incomplete.


## 10. Users can change priority, reschedule, reassign and carry forward tasks with full history and appropriate permissions.


## 11. Rescheduling a task does not silently change a legal deadline or hearing date.


## 12. Client 360 shows all authorised matters, proceedings, dates, documents, tasks, discussions, conclusions and financial summaries.


## 13. Matter 360 and Proceeding 360 show their own complete timeline, documents, discussions, orders and next actions.


## 14. Document version approvals and physical original custody are auditable.


## 15. The responsive PWA works on desktop, tablet and mobile; app-shell offline behaviour does not expose stale private records.


## 16. FCM permission is user initiated; foreground/background notification handling works where supported; unsupported/denied push does not break in-app notifications.


## 17. Push payloads contain no sensitive case details by default; notification click reauthenticates and rechecks access.


## 18. An invalid or revoked device registration is disabled; transient push failures are retried safely without duplicate user-visible records.


## 19. Access-control tests prove an accounts user cannot read restricted legal notes and an unassigned user cannot open restricted matter documents.


## 20. Backup restoration, audit export and offboarding/device revocation are tested before production launch.


## 27. Delivery roadmap and release gates

Phase
Scope
Exit gate

## 0. Discovery and legal workflow validation

Map firm’s actual practice areas, courts, revenue authorities, sample files, forms, role boundaries and retention policies
Managing advocate signs off workflow catalogue, authority setup approach and sensitive-data model

## 1. Secure foundation

Authentication, MFA, roles, permissions, audit, India configuration, geography and authority registry
Role and access tests pass; authorities configurable

## 2. Client and matter core

Client onboarding, conflict checks, Client 360, Matter 360, parties and property links
Multiple matters and linked parties/properties work correctly

## 3. Proceeding and hearing

Proceeding registry, court/revenue stages, hearing preparation, quick hearing entry, summaries, orders and next dates
End-to-end hearing-to-next-action workflow passes

## 4. Tasks and planner

Dependencies, aging, rescheduling, priorities, My Day, team calendar and escalation
No silent legal-date changes; task change history complete

## 5. Documents and workflows

Secure storage, versions, approvals, evidence and custody; civil/revenue/deed/criminal templates
Document permission, version and approval tests pass

## 6. Criminal and bail operations

FIR/custody/remand information, bail application workspace, order conditions and post-bail checklist
Regular/anticipatory bail scenarios validated by advocate

## 7. Finance and communication

Fee arrangements, invoices, payments, expenses and communication log
Financial allocation and role restrictions pass

## 8. PWA and FCM

Responsive layouts, manifest, service worker, push preferences, device registration and delivery audit
Desktop/Android/iOS supported-path tests and fallback tests pass

## 9. Integrations and reporting

Official portal links/import workflows, verified adapters, reports and dashboard
No unauthorised scraping; source and verification state visible

## 10. Production hardening

Security testing, backup/restore, performance, monitoring, incident process and staff training
Go-live checklist approved


## 28. Risks, assumptions and open configuration items


### 28.1 Key risks

Incorrectly configured legal routes or limitation rules can create serious consequences. Require legal review, versioning and explicit verification.
Government portals can change layouts, require CAPTCHA or restrict automation. Do not promise live sync without a supported and authorised interface.
PWA push varies by browser, OS version, install state and permission. Always keep durable in-app notification and dashboard paths.
Sensitive legal data in push previews, browser caches, analytics or document URLs can create privacy exposure. Use minimal payloads and strict cache controls.
AI extraction may miss, misread or invent a direction. Require verification against original order or advocate notes.
Over-automation may assign the wrong task or due date. Make generation reviewable and preserve source provenance.
A single generic workflow cannot represent every statutory or local process. Build configurable templates and forum-specific stages.

### 28.2 Initial assumptions

The initial user group is the internal Kokane Associates team.
Client portal is excluded initially.
Maharashtra is the first jurisdiction pack; the data model is India-wide and extensible.
The initial delivery is one responsive PWA, not separate native apps.
Firebase is used for push notification delivery; the core business database and authentication remain in the application backend unless separately decided.
The firm’s exact role names, number of users, document retention policy and finance/accounting rules will be finalised during discovery.

### 28.3 Decisions to validate before implementation

Which backend and existing open-source foundation, if any, will be retained after code, licence, security and extension review.
Exact firm practice-area templates and which services are active on day one.
Initial district/authority directory coverage and who maintains it.
Whether external calendar/email sync is required in release one.
Whether online payments, client-facing messages or client portal are later roadmap items.
Document storage provider, region, encryption and retention policy.
Firebase project ownership, production/staging projects, VAPID key, browser support matrix and notification preference policy.
Whether AI summarisation/OCR is included in first release or later; approved vendors, data processing and retention terms.

## 29. Official reference sources and implementation notes

The following official sources were reviewed to ground the initial India and PWA/FCM assumptions. They are reference points for product design, not a substitute for checking current amendments, rules, notifications, portal terms and local practice when configuring production workflows.
[1] India Code - The Bharatiya Nagarik Suraksha Sanhita, 2023https://www.indiacode.nic.in/bitstream/123456789/21920/1/the_bharatiya_nagarik_suraksha_sanhita%2C_2023.pdfIncludes criminal procedure provisions; bail-related sections include 480, 482 and 483. Verify current amendments and special statutes.
[2] Maharashtra Law and Judiciary Department - Maharashtra Land Revenue Code, 1966https://lj.maharashtra.gov.in/en/document/the-maharashtra-land-revenue-code-1966-text-as-on-2nd-april-2025/Published text is labelled as on 2 April 2025. Check later amendments, rules and notifications before configuring legal routes or limitation.
[3] Maharashtra Land Records Department - Serviceshttps://bhumiabhilekh.maharashtra.gov.in/ServicesOfficial service directory includes 7/12, 8A, mutation copy, property card, e-records, Mahabhumi API services, e-Hakk and maps.
[4] eCourts Services - Case Statushttps://services.ecourts.gov.in/ecourtindia_v6/casestatusOfficial search interface includes district/taluka case-status search methods; visible search paths may require CAPTCHA.
[5] e-Committee, Supreme Court of India - eCourts Services Mobile Applicationhttps://ecommitteesci.gov.in/service/ecourts-services-mobile-application/Describes access to case status, cause lists, orders, CNR and case history through the official application.
[6] Firebase - Receive messages in Web appshttps://firebase.google.com/docs/cloud-messaging/web/receive-messagesDocuments foreground/background message handling for web apps.
[7] Firebase - Get started with Cloud Messaging in Web apps and HTTP v1 sendinghttps://firebase.google.com/docs/cloud-messaging/web/get-startedhttps://firebase.google.com/docs/cloud-messaging/send/v1-apiWeb push prerequisites include HTTPS, service worker and VAPID configuration; server sends use authenticated HTTP v1 / Admin SDK.
[8] WebKit - Web Push for Web Apps on iOS and iPadOShttps://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/Home Screen web apps support web push starting with iOS/iPadOS 16.4, with permission requested through direct user interaction.
Final legal configuration note: the application should store the statute/rule/order source, effective date, configuration version, assumptions and advocate approval for every automated legal workflow or calculated legal date. A legal professional must validate the forum, remedy, procedural requirement and limitation computation for the actual facts of each case.
Product definition - final operating principle
Kokane Associates’ system is a private Indian Legal Practice Management System delivered as a responsive web application and installable mobile PWA. It is organised around Client 360, Matter 360 and Proceeding 360, supported by configurable Indian court and authority directories, dedicated civil/criminal/bail/revenue/property workflows, structured hearing and order management, a dependable task/dependency/calendar engine, secure documents, case discussions and advocate conclusions, finance, audit and Firebase push notifications.
The defining experience is: an advocate completes a hearing, records what happened, confirms the next date and official directions, and the system prepares the reviewable next-action plan—tasks, dependencies, document requests, deadlines, calendar events, reminders and owners. The team sees the same current plan on desktop and mobile, while legal decisions and verified dates remain under advocate control.
