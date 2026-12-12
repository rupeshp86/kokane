import type {
  ApiClient,
  ApiDiscussion,
  ApiDocument,
  ApiInvoice,
  ApiMatter,
  ApiProceeding
} from "../lib/api";
import type { CalendarEventRecord, Task } from "../types";

export const initialSeedClients: ApiClient[] = [
  {
    id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Rohan Deshmukh",
    phone: "+91 98220 12345",
    email: "rohan@example.com",
    status: "active",
    preferred_language: "English",
    client_type: "individual",
    address: "Flat 402, Shivajinagar Residency, FC Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411005",
    pan_number: "ABCDE1234F",
    aadhaar_number: "9876 5432 1098",
    physical_file_location: "Chamber Red Compactor · Rack A-04 · Shelf 2 · Bundle #108",
    emergency_contact: "Sunil Deshmukh (Father) - +91 98220 99887",
    notes: "Bail application matter. Primary contact via WhatsApp; verified local resident.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "8c194957-627f-437b-bb3f-27ef5b77f1a9",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Meera Kulkarni",
    phone: "+91 98220 54321",
    email: "meera@example.com",
    status: "active",
    preferred_language: "Marathi",
    client_type: "individual",
    address: "Plot 18, Sahakar Nagar No. 2",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411009",
    pan_number: "BCDFG5678K",
    aadhaar_number: "8765 4321 0987",
    physical_file_location: "Chamber Rack B-12 · Tier 3 · Box File #45",
    emergency_contact: "Adv. Kulkarni (Elder Brother) - +91 98221 44556",
    notes: "Ancestral property partition dispute. Marathi communication preferred.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "02d6881e-8788-44ea-816e-c164ab6f9f66",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Nikhil Deshpande",
    phone: "+91 98220 67890",
    email: "nikhil@example.com",
    status: "active",
    preferred_language: "Marathi",
    client_type: "individual",
    address: "Gat No. 214, Haveli Taluka, Post Manchar",
    city: "Pune",
    state: "Maharashtra",
    pincode: "410503",
    pan_number: "CDEFG9012L",
    aadhaar_number: "7654 3210 9876",
    physical_file_location: "Revenue Archive · Rack C-07 · Shelf 1 · File #89",
    emergency_contact: "Mahesh Deshpande (Cousin) - +91 98223 33221",
    notes: "Revenue mutation & RTS appeal matter before Sub-Divisional Officer (SDO).",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Anaya Shinde",
    phone: "+91 98220 98765",
    email: "anaya@example.com",
    status: "active",
    preferred_language: "English",
    client_type: "company",
    address: "Office 301, Commerce Center, Senapati Bapat Marg",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411016",
    pan_number: "AAECS1234P",
    gstin: "27AAECS1234P1Z8",
    physical_file_location: "Property Cell · Rack D-02 · Compactor Shelf 4 · File #204",
    emergency_contact: "Ramesh Shinde (Director) - +91 98225 11223",
    notes: "Commercial real estate due diligence; verified corporate charter & title documents.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  }
];



export const initialSeedMatters: ApiMatter[] = [
  {
    id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "State v. Rohan Deshmukh",
    practice_area: "Criminal / Bail",
    status: "active",
    priority: "critical",
    restricted: true,
    case_type: "Regular Bail (Sec 439 CrPC / 483 BNSS)",
    current_stage: "Bail Hearing & Arguments",
    court_forum: "Pune District & Sessions Court",
    case_number: "Bail Appln. No. DEMO-CR-26-041",
    opponent_name: "State of Maharashtra",
    case_details: JSON.stringify({
      police_station: "Shivajinagar Police Station, Pune",
      fir_number: "142/2026",
      ipc_bns_sections: "Sec 420, 406, 34 IPC / Sec 318, 316 BNS",
      custody_status: "In Judicial Custody",
      surety_amount: "₹50,000",
      complainant_name: "Sanjay Shinde"
    }),
    next_action: "Record today's hearing and review directions",
    next_date: "2026-11-13T10:30:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "8c194957-627f-437b-bb3f-27ef5b77f1a9",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Kulkarni v. Patil",
    practice_area: "Civil litigation",
    status: "active",
    priority: "high",
    restricted: false,
    case_type: "Special Civil Suit (Declaration / Injunction)",
    current_stage: "Written statement",
    court_forum: "Civil Court Senior Division, Pune",
    case_number: "Special Civil Suit No. 118/2026",
    opponent_name: "Ramesh Patil & 3 Ors.",
    case_details: JSON.stringify({
      plaint_valuation: "₹45,00,000",
      relief_sought: "Declaration of ancestral title & perpetual injunction against illegal alienation",
      opponent_advocate: "Adv. V. S. Joshi",
      interim_injunction_status: "Status Quo Granted (Exhibit 5)"
    }),
    next_action: "Reply review with senior advocate",
    next_date: "2026-11-14T12:15:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "02d6881e-8788-44ea-816e-c164ab6f9f66",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Deshpande family mutation",
    practice_area: "Revenue / Land",
    status: "active",
    priority: "normal",
    restricted: false,
    case_type: "RTS Appeal (Sec 247 MLRC)",
    current_stage: "Objections & Say Submitted",
    court_forum: "Sub-Divisional Officer (SDO) Revenue Court, Haveli",
    case_number: "RTS/Appeal/Haveli/24/2026",
    opponent_name: "Gram Panchayat Wakad & Objectors",
    case_details: JSON.stringify({
      survey_gat_number: "Gat No. 214 · Hissa 3",
      village_taluka: "Haveli, Pune",
      ferfar_number: "Mutation Entry 24/2026",
      revenue_authority: "Sub-Divisional Officer (SDO)"
    }),
    next_action: "Notice issued · inspection scheduled",
    next_date: "2026-11-19T15:00:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "003461f1-da38-4313-ad4d-9e92de159bae",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Shinde property due diligence",
    practice_area: "Property documentation",
    status: "active",
    priority: "normal",
    restricted: false,
    case_type: "Title Search Report (30-Year Search)",
    current_stage: "30-Year Search at Sub-Registrar & Index II",
    court_forum: "Sub-Registrar Office, Haveli No. 3, Pune",
    case_number: "TIR-2026-SHINDE-01",
    opponent_name: "N/A (Clear Title Verification)",
    case_details: JSON.stringify({
      property_description: "Commercial Plot CTS 782, Senapati Bapat Marg, Pune",
      search_period: "1996 - 2026 (30 Years)",
      market_value_stamp_duty: "Valuation: ₹1.2 Cr",
      registration_token: "SRO-HAV3-2026-991"
    }),
    next_action: "Title search and 30-year index verification",
    next_date: "2026-11-21T11:00:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  }
];

export const initialSeedProceedings: ApiProceeding[] = [
  { id: "p-1", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", title: "State v. Rohan Deshmukh", reference: "Bail application · DEMO-CR-26-041", forum: "Pune District & Sessions Court", location: "Court Hall 4 · Item 18", status: "Hearing today", next_date: "2026-11-13T10:30:00Z", created_at: "2026-11-13T10:00:00Z" },
  { id: "p-2", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", title: "Kulkarni v. Patil", reference: "Civil suit · DEMO-CS-22-118", forum: "Civil Judge Senior Division, Pune", location: "Court Hall 2 · Item 7", status: "Order review", next_date: "2026-11-14T12:15:00Z", created_at: "2026-11-13T10:00:00Z" },
  { id: "p-3", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", title: "Mutation Entry 24/2026", reference: "Revenue objection · DEMO-MUT-26-009", forum: "Tahsildar Office, Haveli", location: "Revenue counter · Inquiry", status: "Date awaited", next_date: "2026-11-19T15:00:00Z", created_at: "2026-11-13T10:00:00Z" }
];

export const initialSeedTasks: Task[] = [
  { id: "T-201", title: "Review remand papers and finalise bail brief", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "You", due: "Today, 9:30 AM", dueRaw: "2026-11-23T09:30:00", age: "live", priority: "Critical", status: "In progress" },
  { id: "T-202", title: "Approve reply to mutation objection", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", owner: "A. Joshi", due: "Today, 5:00 PM", dueRaw: "2026-11-23T17:00:00", age: "live", priority: "High", status: "Review" },
  { id: "T-203", title: "Request certified copy of order", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", owner: "S. More", due: "Tomorrow", dueRaw: "2026-11-24T10:00:00", age: "live", priority: "Normal", status: "Blocked" },
  { id: "T-204", title: "Prepare title chain checklist", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", owner: "A. Joshi", due: "Mon, 16 Nov", dueRaw: "2026-11-16T11:00:00", age: "live", priority: "Normal", status: "Planned" },
  { id: "T-205", title: "Prepare written response to prosecution objection", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "A. Joshi", due: "Tue, 24 Nov", dueRaw: "2026-11-24T14:00:00", age: "live", priority: "High", status: "Planned", sourceMessageId: "disc-101" },
  { id: "T-206", title: "Confirm next date after senior review", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "You", due: "Wed, 25 Nov", dueRaw: "2026-11-25T16:00:00", age: "live", priority: "Normal", status: "Blocked" }
];

export const initialSeedCalendar: CalendarEventRecord[] = [
  // Current Week: Mon 23 Nov 2026 (Today)
  { id: "E-201", day: "Mon 23", title: "Bail Application Hearing · Arguments on Say & Parity", detail: "Court Hall 7 · Sessions Court Pune · Item 14", time: "10:30 AM", startsAt: "2026-11-23T10:30:00Z", endsAt: "2026-11-23T11:45:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-202", day: "Mon 23", title: "Client Strategy Conference · Injunction Say Review", detail: "Chamber No. 14 · Meera Kulkarni · Exhibit 5 status quo", time: "2:00 PM", startsAt: "2026-11-23T14:00:00Z", endsAt: "2026-11-23T15:30:00Z", tone: "teal", kind: "Office visit", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1"], roles: ["managing_advocate"] },
  { id: "E-203", day: "Mon 23", title: "Drafting Focus Block · Written Say to Prosecution Objection", detail: "Chamber Library · Citing Prabhakar Tewari & BNSS Sec 483", time: "4:30 PM", startsAt: "2026-11-23T16:30:00Z", endsAt: "2026-11-23T17:45:00Z", tone: "indigo", kind: "Focus block", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },

  // Tue 24 Nov 2026
  { id: "E-204", day: "Tue 24", title: "Interim Injunction Arguments (Exhibit 5 Application)", detail: "Court Hall 3 · Civil Judge Sr. Division Pune", time: "11:00 AM", startsAt: "2026-11-24T11:00:00Z", endsAt: "2026-11-24T12:30:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-205", day: "Tue 24", title: "RTS Revenue Appeal Inquiry · Gat 214 Mutation Objection", detail: "SDO Revenue Court Haveli · Counter verification", time: "3:00 PM", startsAt: "2026-11-24T15:00:00Z", endsAt: "2026-11-24T16:30:00Z", tone: "gold", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Confirmed", attendeeIds: ["u-2", "u-3"], roles: ["associate", "paralegal"] },

  // Wed 25 Nov 2026
  { id: "E-206", day: "Wed 25", title: "Sub-Registrar Physical Index-II & Encumbrance Verification", detail: "Sub-Registrar Haveli No. 3 · Wakad CTS 109 search", time: "10:00 AM", startsAt: "2026-11-25T10:00:00Z", endsAt: "2026-11-25T11:30:00Z", tone: "gold", kind: "Office visit", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-3"], roles: ["paralegal"] },
  { id: "E-207", day: "Wed 25", title: "Drafting Title Search Certificate & 30-Year Scrutiny", detail: "Chamber · Reconciling 1994 partition with 2018 development agreement", time: "2:30 PM", startsAt: "2026-11-25T14:30:00Z", endsAt: "2026-11-25T16:00:00Z", tone: "indigo", kind: "Focus block", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },

  // Thu 26 Nov 2026
  { id: "E-208", day: "Thu 26", title: "Criminal Remand & Police Diary Production", detail: "Court Hall 12 · JMFC Shivajinagar Pune", time: "11:30 AM", startsAt: "2026-11-26T11:30:00Z", endsAt: "2026-11-26T13:00:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1", "u-3"], roles: ["managing_advocate", "paralegal"] },
  { id: "E-209", day: "Thu 26", title: "Village Form 7/12 & Ferfar Verification Conference", detail: "Chamber No. 14 · Nikhil Deshpande", time: "3:30 PM", startsAt: "2026-11-26T15:30:00Z", endsAt: "2026-11-26T16:45:00Z", tone: "teal", kind: "Office visit", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Tentative", attendeeIds: ["u-2", "u-3"], roles: ["associate", "paralegal"] },

  // Fri 27 Nov 2026
  { id: "E-210", day: "Fri 27", title: "Cross-Examination Questionnaire Preparation", detail: "Chamber · Special Civil Suit witness examination", time: "10:45 AM", startsAt: "2026-11-27T10:45:00Z", endsAt: "2026-11-27T12:15:00Z", tone: "indigo", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-211", day: "Fri 27", title: "MahaRERA Conciliation Bench Session", detail: "MahaRERA Pune Camp · Conciliation Bench No. 2", time: "2:30 PM", startsAt: "2026-11-27T14:30:00Z", endsAt: "2026-11-27T16:00:00Z", tone: "teal", kind: "Hearing", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Awaited", attendeeIds: ["u-2"], roles: ["associate"] },

  // Sat 28 Nov 2026
  { id: "E-212", day: "Sat 28", title: "Weekly Chamber Case Review & Next Week Cause List Scrutiny", detail: "Library Conference Room · Managing Advocate & Associate Counsel", time: "10:30 AM", startsAt: "2026-11-28T10:30:00Z", endsAt: "2026-11-28T12:30:00Z", tone: "indigo", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },

  // Upcoming Dec 2026 Events
  { id: "E-213", day: "Wed 2", title: "Charge Framing & Sessions Trial Arguments", detail: "Court Hall 7 · Sessions Court Pune", time: "11:00 AM", startsAt: "2026-12-02T11:00:00Z", endsAt: "2026-12-02T12:30:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1"], roles: ["managing_advocate"] },
  { id: "E-214", day: "Fri 4", title: "Pronouncement of Order on Exhibit 5 Injunction", detail: "Court Hall 3 · Civil Judge Senior Division Pune", time: "3:00 PM", startsAt: "2026-12-04T15:00:00Z", endsAt: "2026-12-04T16:30:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },
  { id: "E-215", day: "Mon 7", title: "RTS Final Hearing & Say Scrutiny", detail: "SDO Revenue Court Haveli · Gat 214 ferfar", time: "2:00 PM", startsAt: "2026-12-07T14:00:00Z", endsAt: "2026-12-07T15:30:00Z", tone: "gold", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Awaited", attendeeIds: ["u-3"], roles: ["paralegal"] },
  { id: "E-216", day: "Thu 10", title: "Sub-Registrar Registration & Execution Attendance", detail: "Sub-Registrar Haveli No. 3 · Registered deed execution", time: "11:00 AM", startsAt: "2026-12-10T11:00:00Z", endsAt: "2026-12-10T12:30:00Z", tone: "gold", kind: "Office visit", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-3", "u-4"], roles: ["paralegal", "accounts"] },

  // Historical Nov 2026 Events
  { id: "E-101", day: "Mon 9", title: "Drafting block", detail: "Kulkarni v. Patil", time: "11:00 AM", startsAt: "2026-11-09T11:00:00Z", endsAt: "2026-11-09T12:30:00Z", tone: "teal", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed" },
  { id: "E-102", day: "Wed 11", title: "Office visit", detail: "Sub-Registrar, Haveli", time: "1:00 PM", startsAt: "2026-11-11T13:00:00Z", endsAt: "2026-11-11T14:30:00Z", tone: "gold", kind: "Office visit", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Tentative" },
  { id: "E-103", day: "Fri 13", title: "State v. Rohan Deshmukh", detail: "10:30 AM · Court Hall 4", time: "10:30 AM", startsAt: "2026-11-13T10:30:00Z", endsAt: "2026-11-13T11:30:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed" },
  { id: "E-104", day: "Fri 13", title: "Kulkarni v. Patil", detail: "12:15 PM · Court Hall 2", time: "12:15 PM", startsAt: "2026-11-13T12:15:00Z", endsAt: "2026-11-13T13:00:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed" },
  { id: "E-105", day: "Fri 13", title: "Mutation Entry 24/2026", detail: "3:00 PM · Haveli", time: "3:00 PM", startsAt: "2026-11-13T15:00:00Z", endsAt: "2026-11-13T16:00:00Z", tone: "indigo", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Awaited" }
];

export const initialSeedDocuments: ApiDocument[] = [
  { id: "doc-seed-1", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", name: "Remand order · 12 Nov 2026.pdf", mime_type: "application/pdf", checksum: "sha-seed-1", size_bytes: 42800, version: 1, state: "review", created_at: "2026-11-12T10:00:00Z" },
  { id: "doc-seed-2", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", name: "Reply to mutation objection.docx", mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", checksum: "sha-seed-2", size_bytes: 38400, version: 1, state: "review", created_at: "2026-11-12T11:00:00Z" },
  { id: "doc-seed-3", matter_id: "003461f1-da38-4313-ad4d-9e92de159bae", name: "Title chain summary 2008–2025.pdf", mime_type: "application/pdf", checksum: "sha-seed-3", size_bytes: 94200, version: 1, state: "approved", created_at: "2026-11-11T14:30:00Z" },
  { id: "doc-seed-4", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", name: "Affidavit of evidence.pdf", mime_type: "application/pdf", checksum: "sha-seed-4", size_bytes: 51200, version: 1, state: "final", created_at: "2026-11-10T16:00:00Z" },
  { id: "doc-seed-5", matter_id: null, name: "Bar Council Fee Schedule & Stamp Valuation.pdf", mime_type: "application/pdf", checksum: "sha-seed-5", size_bytes: 68500, version: 1, state: "final", created_at: "2026-11-08T09:15:00Z" }
];

export const initialSeedDocContents: Record<string, string> = {
  "doc-seed-1": `IN THE COURT OF THE SESSIONS JUDGE, PUNE
SPECIAL BAIL APPLICATION NO. 41/2026
State of Maharashtra (through Shivajinagar P.S.) ... Complainant
VERSUS
Rohan Deshmukh ... Accused / Applicant

ORDER ON POLICE CUSTODY REMAND (CRIME NO. 112/2026)
Heard Ld. APP for State and Adv. Mangesh Kokane for accused applicant.
1. The Investigating Officer requests 5 days police custody remand for investigation and recovery.
2. Defence Counsel submits that custodial interrogation is unnecessary as primary panchnama is complete and accused has cooperated with investigation throughout.
3. Having considered the case diary and the nature of allegations under IPC 420, 406 read with 34, police custody is granted till 13th November 2026, 11:00 AM only. Accused be produced before the regular court at 11:00 AM on 13.11.2026.

Date: 12.11.2026
Sessions Judge, Court Hall 4, Pune`,
  "doc-seed-2": `BEFORE THE HON'BLE SUB-DIVISIONAL OFFICER (REVENUE), HAVELI, PUNE
RTS REVISION APPEAL NO. 88/2026
Nikhil Deshpande & Ors. ... Appellants
VERSUS
Sanjay Patil & Ors. ... Respondents

WRITTEN SAY / OBJECTION ON BEHALF OF APPELLANTS TO DISPUTED FERFAR ENTRY NO. 24/2026
The Appellants respectfully submit as under:
1. That the disputed mutation entry (Ferfar No. 24/2026) was certified in gross violation of Section 150(2) of the Maharashtra Land Revenue Code, 1966 without serving statutory 15-day notice on the recorded occupants.
2. The Circle Officer failed to inspect physical cultivation on Gat No. 214, Hissa 3.
3. It is prayed that certification of Ferfar No. 24/2026 be stayed pending final disposal of the RTS Appeal.

Advocate for Appellants: Adv. Mangesh Kokane`,
  "doc-seed-3": `KOKANE ASSOCIATES · ADVOCATES & LEGAL ADVISORS
30-YEAR TITLE DUE DILIGENCE & SEARCH REPORT
PROPERTY: Wakad residential parcel bearing Survey 48/2, CTS 109, admeasuring 8,400 sq. ft., Taluka Mulshi, District Pune.
CLIENT: Anaya Shinde / Shinde Estates

EXECUTIVE SUMMARY & CERTIFICATE:
1. Search of Index-II registers in Sub-Registrar Haveli No. 3 conducted from 1996 to 2026 (30 years).
2. Flow of title from original owner to present holder verified via registered partition deed (1998) and registered release deed (2012).
3. Land is freehold, non-agricultural (NA sanctioned), and clear of any lis pendens, encumbrances, or bank attachments.
4. Title is CERTIFIED TO BE CLEAR, MARKETABLE, AND UNENCUMBERED.

Date: 11.11.2026
Adv. Mangesh Kokane (MAH/1829/2012)`,
  "doc-seed-4": `IN THE COURT OF CIVIL JUDGE SENIOR DIVISION, PUNE
REGULAR CIVIL SUIT NO. 182/2024
Meera Kulkarni ... Plaintiff
VERSUS
Suresh Patil & Ors. ... Defendants

AFFIDAVIT IN LIEU OF EXAMINATION-IN-CHIEF (ORDER XVIII RULE 4 CPC)
I, Meera Kulkarni, age 52 years, residing at Shivajinagar, Pune, solemnly affirm:
1. I am the plaintiff and well-conversant with the facts of the suit property CTS 782.
2. The ancestral partition card dated 14.05.1984 allocated eastern half of CTS 782 to my late father, which has been in our uninterrupted physical possession.
3. The defendants have no legal right, title, or interest to obstruct our peaceful enjoyment or ingress.

Deponent: Meera Kulkarni
Verified at Pune on 10.11.2026 before me: Adv. Mangesh Kokane`,
  "doc-seed-5": `BAR COUNCIL OF MAHARASHTRA & GOA
MODEL ADVOCATE FEE SCHEDULE & DISBURSEMENT POLICY
(Recommended Guideline for Legal Practice & Taxation of Costs)

1. Retainership & Consultation: ₹5,000 to ₹15,000 per consultation.
2. Drafting of Pleadings & Substantive Applications: ₹10,000 to ₹35,000.
3. Daily Court Appearance / Effective Hearing: ₹7,500 to ₹25,000 per effective board call.
4. Solvency & Title Search Due Diligence: 0.5% to 1% of transaction property valuation.
5. All fee disbursements are subject to client agreement and Section 126 IEA privilege confidentiality.`
};

export const initialSeedInvoices: ApiInvoice[] = [
  { id: "349902ca-2dd1-40b8-997b-540e184f4d8d", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client_id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b", invoice_number: "INV-2026-001", title: "Advance received", kind: "payment", amount: 35000, status: "paid", due_date: "2026-11-12T10:00:00Z", paid_at: "2026-11-12T10:00:00Z", notes: "State v. Rohan Deshmukh", created_at: "2026-11-12T10:00:00Z", updated_at: "2026-11-12T10:00:00Z" },
  { id: "db074af6-bb77-45e5-bf6f-02aecab140ad", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client_id: "8c194957-627f-437b-bb3f-27ef5b77f1a9", invoice_number: "EXP-2026-014", title: "Court fee expense", kind: "expense", amount: 4500, status: "issued", due_date: "2026-11-11T10:00:00Z", paid_at: null, notes: "Kulkarni v. Patil", created_at: "2026-11-11T10:00:00Z", updated_at: "2026-11-11T10:00:00Z" },
  { id: "ed82eb89-7af0-4ad5-bdd4-45d6f272842c", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "003461f1-da38-4313-ad4d-9e92de159bae", client_id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5", invoice_number: "INV-2026-002", title: "Stage invoice issued", kind: "invoice", amount: 48000, status: "issued", due_date: "2026-11-25T10:00:00Z", paid_at: null, notes: "Shinde property due diligence", created_at: "2026-11-10T10:00:00Z", updated_at: "2026-11-10T10:00:00Z" },
  { id: "46c09976-63b5-428f-b362-f16155bc89eb", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", client_id: "02d6881e-8788-44ea-816e-c164ab6f9f66", invoice_number: "EXP-2026-009", title: "Travel reimbursement", kind: "expense", amount: 2800, status: "paid", due_date: "2026-11-09T10:00:00Z", paid_at: "2026-11-09T10:00:00Z", notes: "Deshpande family mutation", created_at: "2026-11-09T10:00:00Z", updated_at: "2026-11-09T10:00:00Z" }
];

export const initialSeedDiscussions: ApiDiscussion[] = [
  // 1. State v. Rohan Deshmukh (Bail matter)
  {
    id: "disc-101",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "🏛️ Court Say Filed by Prosecution",
    body: "Shivajinagar Police Station has submitted Say through the APP. Investigating Officer opposes bail citing pending FSL report on mobile phone recovery. Copy attached in matter file.",
    visibility: "assigned_team",
    created_at: "2026-11-20T10:15:00Z",
    updated_at: "2026-11-20T10:15:00Z"
  },
  {
    id: "disc-102",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Parity Grounds & Bail Strategy",
    body: "Perused the remand papers. The recovery of mobile device is solely from accused #2, not Rohan. Parity under Section 439 CrPC / 483 BNSS squarely applies since co-accused was granted bail on Friday. Cite Prabhakar Tewari v. State of U.P. (2020) and Arnesh Kumar.",
    visibility: "managing_advocate",
    created_at: "2026-11-20T11:30:00Z",
    updated_at: "2026-11-20T11:30:00Z"
  },
  {
    id: "disc-103",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📄 Parity Chart Prepared",
    body: "Prepared comparative parity table highlighting role, seizure nil, and clean antecedents of Rohan. Brief ready for senior arguments.",
    visibility: "assigned_team",
    created_at: "2026-11-20T11:45:00Z",
    updated_at: "2026-11-20T11:45:00Z"
  },
  {
    id: "disc-104",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "🏛️ Board & Solvency Verification",
    body: "Bail board item #18 in Sessions Court Hall 4 tomorrow morning. Solvency certificate and local surety documents verified and kept ready in red chamber file.",
    visibility: "workspace",
    created_at: "2026-11-21T09:30:00Z",
    updated_at: "2026-11-21T09:30:00Z"
  },
  {
    id: "disc-105",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "🚨 Hearing Update & Next Direction",
    body: "Oral arguments completed before Hon'ble Sessions Judge. APP directed to produce case diary tomorrow 11 AM for bail order. Keep release memo format ready with surety bond papers.",
    visibility: "managing_advocate",
    created_at: "2026-11-21T14:15:00Z",
    updated_at: "2026-11-21T14:15:00Z"
  },

  // 2. Kulkarni v. Patil (Civil matter)
  {
    id: "disc-201",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📄 Defendant's Written Statement Analysis",
    body: "Patil's advocate has filed Written Statement taking dual plea of limitation and adverse possession since 2011, while simultaneously disputing partition deed of 1974.",
    visibility: "assigned_team",
    created_at: "2026-11-19T14:00:00Z",
    updated_at: "2026-11-19T14:00:00Z"
  },
  {
    id: "disc-202",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Injunction Strategy & Rejoinder",
    body: "Adverse possession plea is inherently destructive of denial of our client's title (Karnataka Board of Wakfs v. Anjuman-E-Ismail). File rejoinder affidavit and press for Exhibit 5 temporary injunction confirmation.",
    visibility: "managing_advocate",
    created_at: "2026-11-19T15:20:00Z",
    updated_at: "2026-11-19T15:20:00Z"
  },
  {
    id: "disc-203",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📑 Exhibit 5 Rejoinder Draft Complete",
    body: "Drafted Exhibit 5 rejoinder with certified 7/12 extracts from 1974 to 2025 proving continuous possession of Kulkarni family. Ready for client signature tomorrow.",
    visibility: "workspace",
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-20T10:00:00Z"
  },

  // 3. Deshpande family mutation (Revenue matter)
  {
    id: "disc-301",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "🌾 Haveli Tahsil File Inspection",
    body: "Inspected revenue record of rights at Haveli Tahsil office. The objection filed by Gram Panchayat under Section 149 MLRC is delayed by 45 days beyond statutory limitation period.",
    visibility: "assigned_team",
    created_at: "2026-11-18T11:00:00Z",
    updated_at: "2026-11-18T11:00:00Z"
  },
  {
    id: "disc-302",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Preliminary Objection on Limitation",
    body: "Take preliminary objection under Section 247 MLRC. The Circle Officer's spot panchnama already confirms Deshpande family's physical cultivation and possession.",
    visibility: "managing_advocate",
    created_at: "2026-11-18T12:30:00Z",
    updated_at: "2026-11-18T12:30:00Z"
  },

  // 4. Shinde property due diligence (Property documentation)
  {
    id: "disc-401",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "003461f1-da38-4313-ad4d-9e92de159bae",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "🔍 30-Year Search at Sub-Registrar",
    body: "Completed 30-year search from 1996 to 2026 at Haveli No. 3. All Index II entries reflect clear devolution of title without any encumbrance or lis pendens registered.",
    visibility: "workspace",
    created_at: "2026-11-17T15:45:00Z",
    updated_at: "2026-11-17T15:45:00Z"
  },
  {
    id: "disc-402",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "003461f1-da38-4313-ad4d-9e92de159bae",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "📑 Title Discrepancy Rectification",
    body: "Found minor spelling variation in 2012 release deed ('Shinde' recorded as 'Shindey'). Advise client to provide clarifying notary declaration affidavit before issuing final certificate.",
    visibility: "managing_advocate",
    created_at: "2026-11-18T09:15:00Z",
    updated_at: "2026-11-18T09:15:00Z"
  },

  // 5. Chambers General & Court Dispatch (matter_id: null)
  {
    id: "disc-501",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: null,
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "📢 Friday Cause List & Court Board Verification",
    body: "Shivajinagar District Court Friday cause list verified. Adv. Kokane has board in Court 4 (Item 18) and Court 9 (Item 7). Adv. Joshi has RTS hearing before SDO Haveli at 3 PM.",
    visibility: "workspace",
    created_at: "2026-11-21T08:30:00Z",
    updated_at: "2026-11-21T08:30:00Z"
  },
  {
    id: "disc-502",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: null,
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "🏛️ Vakalatnama & Court Stamps Check",
    body: "Please ensure all Vakalatnamas are endorsed with Bar Council welfare stamps before departing chamber for court morning session.",
    visibility: "workspace",
    created_at: "2026-11-21T08:45:00Z",
    updated_at: "2026-11-21T08:45:00Z"
  }
];

