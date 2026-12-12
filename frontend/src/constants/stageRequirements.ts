import type { StageRequirementInfo } from "../types";

export const STAGE_REQUIREMENTS_MAP: Record<string, Record<string, StageRequirementInfo>> = {
  "Civil litigation": {
    "Filing Case": {
      rule: "Order 4 Rule 1 & Section 26 CPC",
      objective: "Formal institution of the civil suit by presenting the plaint along with court fees, vakalatnama, and documentary evidence.",
      requirements: [
        "Draft Plaint with specific cause of action chronology & valuation",
        "Solemn verification & affidavit executed by client before Notary / Oath Commissioner",
        "Payment of ad-valorem court fees per Maharashtra Court Fees Act",
        "Produce List of Documents (LOD) & copies under Order 7 Rule 14 CPC",
        "Vakalatnama executed by client with Bar Council Welfare Stamp affixed"
      ],
      triggerNext: "Scrutiny clearance by civil court registry; allocation of Regular / Special Civil Suit number.",
      recommendedDocs: ["Plaint Draft", "Vakalatnama", "Court Fee Receipt", "List of Documents"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Suit / Case No. & Year", placeholder: "e.g. Special Civil Suit 118/2026" },
        { field: "court_forum", label: "Civil Court Forum", placeholder: "e.g. Civil Court Senior Division, Pune" }
      ]
    },
    "First order": {
      rule: "Order 39 Rule 1 & 2 CPC",
      objective: "Urgent motion before the Court for ex-parte ad-interim injunction (Exhibit 5) to restrain alienation or protect physical possession.",
      requirements: [
        "Urgent listing before Presiding Civil Judge in assigned Court Hall",
        "Senior counsel oral arguments establishing prima facie case, balance of convenience & irreparable loss",
        "Court passes first judicial order (e.g. ad-interim Status Quo granted / urgent show-cause notice returnable)"
      ],
      triggerNext: "Court signs first order; directs issuance of suit summons and injunction copy to Defendants.",
      recommendedDocs: ["Exhibit 5 Injunction Application", "First Order Copy", "Urgent Listing Memo"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Returnable Notice Hearing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Serve Exhibit 5 copy via Court Bailiff" }
      ]
    },
    "Notice issue": {
      rule: "Order 5 Rule 9 & 19 CPC",
      objective: "Service of judicial summons, plaint copy, and injunction order to all defendants through Bailiff and Speed Post.",
      requirements: [
        "Payment of court process fee (PF) at Nazarat / filing counter",
        "Preparation of spare plaint copies and Exhibit 5 packets for each defendant",
        "Dispatch via Court Bailiff and Registered Post AD (RPAD) / Speed Post",
        "Filing of postal tracking consignment report & service affidavit on record"
      ],
      triggerNext: "Receipt of Bailiff service report or signed postal acknowledgment from all Defendants.",
      recommendedDocs: ["Summons Service Affidavit", "Postal Consignment Tracking Receipt"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Service Returnable Date" },
        { field: "next_action", label: "Next Step", placeholder: "e.g. Verify service report from Nazarat counter" }
      ]
    },
    "Appearance": {
      rule: "Order 9 Rule 1 & Order 3 CPC",
      objective: "Defendants appear before the civil court through their retained advocate and file appearance memo.",
      requirements: [
        "Defendant advocate files Vakalatnama / memo of appearance",
        "Defendant counsel requests complete certified copies of plaint, documents, and interim orders",
        "Court officially records appearance in roznama and sets statutory schedule for Written Statement"
      ],
      triggerNext: "Court records appearance; triggers the 30-day statutory clock for filing Written Statement.",
      recommendedDocs: ["Defendant Appearance Memo", "Vakalatnama of Opponent Advocate"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "WS Filing Deadline Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Track 30-day WS statutory deadline" }
      ]
    },
    "Written statement": {
      rule: "Order 8 Rule 1 CPC (Limitation: 30-90 Days)",
      objective: "Defendant submits parawise written defense, specific denials, preliminary objections, and counter-claims.",
      requirements: [
        "Receive and analyze plaint annexures with client defense instructions",
        "Draft parawise reply, specific denials, and preliminary legal objections under Order 8 Rule 3 CPC",
        "Formulate counter-claim or claim of set-off if applicable",
        "Client verification affidavit executed on solemn affirmation",
        "Serve advance copy to Plaintiff advocate and file original in Court Hall"
      ],
      triggerNext: "Filing of Written Statement completes defense pleadings; posts matter for Interlocutory Applications & Exh. 5 Say.",
      recommendedDocs: ["Written Statement Draft", "Counter-Claim Application", "Verification Affidavit"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Exhibit 5 Hearing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. File Plaintiff Rejoinder to WS" }
      ]
    },
    "Interlocutory Applications": {
      rule: "Order 39 Rule 4 & Order 7 Rule 11 CPC",
      objective: "Hearing and disposal of interim injunction (Exhibit 5), rejection of plaint applications, and preliminary objections.",
      requirements: [
        "Plaintiff files Counter-Say / Rejoinder to Exhibit 5 defense reply",
        "Oral arguments by lead counsels on whether interim injunction should be confirmed till suit disposal",
        "Court passes reasoned interim order (Status Quo confirmed, vacated, or modified)"
      ],
      triggerNext: "Interim applications disposed; court posts suit for framing of substantive issues.",
      recommendedDocs: ["Rejoinder to Exhibit 5", "Exhibit 5 Final Order Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Issues Framing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Draft Issues under Order 14" }
      ]
    },
    "Issues": {
      rule: "Order 14 Rule 1 to 5 CPC",
      objective: "Judicial framing of material questions of fact and law arising from conflicting pleadings.",
      requirements: [
        "Both advocates submit proposed draft issues on points of dispute",
        "Judge examines plaint, written statement, and admitted documents",
        "Court frames formal issues and allocates burden of proof (on Plaintiff or Defendant)"
      ],
      triggerNext: "Issues formally sealed on court roznama; case listed for Plaintiff Evidence (Order 18 CPC).",
      recommendedDocs: ["Draft Issues Submitted by Counsel", "Certified Copy of Court Framed Issues"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Plaintiff Evidence Affidavit Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Draft PW-1 Evidence Affidavit under Order 18 Rule 4" }
      ]
    },
    "Hearing Affidavit - Plaintiff evidence": {
      rule: "Order 18 Rule 4 CPC",
      objective: "Plaintiff substantiates claim through witness examination and original documentary exhibits.",
      requirements: [
        "File Examination-in-Chief Affidavit of Plaintiff (PW-1) on solemn affirmation",
        "Produce original title deeds, revenue extracts (7/12, 8A), and receipts for exhibit marking",
        "Cross-examination of Plaintiff witness by Defendant advocate in open court",
        "Court records witness deposition; Plaintiff counsel endorses Plaintiff Evidence Closed (P.E. Close)"
      ],
      triggerNext: "Endorsement of Plaintiff Evidence Close triggers listing for Defendant Evidence.",
      recommendedDocs: ["PW-1 Evidence Affidavit", "Marked Exhibit Receipts", "Deposition Record Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Defendant Evidence Hearing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare DW-1 Cross-Examination Questionnaire" }
      ]
    },
    "Hearing Affidavit - Defendant evidence": {
      rule: "Order 18 Rule 4 & Rule 17 CPC",
      objective: "Defendant establishes defense and rebuts plaintiff claims through witness testimony and defense exhibits.",
      requirements: [
        "File Examination-in-Chief Affidavit of Defendant witness (DW-1)",
        "Produce original defense records and documents for marking exhibits",
        "Cross-examination of Defendant witness by Plaintiff advocate",
        "Court records deposition; Defendant counsel endorses Defendant Evidence Closed (D.E. Close)"
      ],
      triggerNext: "Endorsement of Defendant Evidence Close triggers final listing for Arguments & Judgment.",
      recommendedDocs: ["DW-1 Evidence Affidavit", "Defense Exhibit List", "DW Deposition Transcript"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Final Arguments Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Written Notes of Arguments & Precedents" }
      ]
    },
    "Final Arguments & Judgment": {
      rule: "Order 20 Rule 1 & Section 33 CPC",
      objective: "Concluding oral and written submissions by senior advocates and judicial pronouncement of Decree.",
      requirements: [
        "File Written Notes of Arguments with relevant Supreme Court and High Court precedents",
        "Oral arguments addressed to each framed issue by lead counsels",
        "Court reserves matter for judgment",
        "Judge pronounces Judgment in open court and draws up formal Decree"
      ],
      triggerNext: "Case disposed; apply for certified copy of judgment/decree; initiate Execution Petition (Darkhast) or Appeal.",
      recommendedDocs: ["Written Notes of Arguments", "Judgment Copy", "Decree Certified Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Decree Sealing / Certified Copy Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. File Execution Petition (Darkhast) under Order 21" }
      ]
    }
  },
  "Criminal / Bail": {
    "FIR / Remand": {
      rule: "Sec 154, 167 CrPC / Sec 173, 187 BNSS",
      objective: "Intake of FIR charges, police custody remand hearings, and securing Magisterial Custody Remand (MCR).",
      requirements: [
        "Obtain certified copy of FIR and remand application from jurisdictional police station / court",
        "Review remand grounds and oppose police custody (PCR) before Magistrate",
        "Secure transfer to Magisterial Custody (MCR) to establish regular bail eligibility"
      ],
      triggerNext: "Magistrate remands accused to Judicial Custody; enables filing of Regular Bail.",
      recommendedDocs: ["Certified FIR Copy", "Remand Diary Application", "MCR Remand Order"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Crime / FIR No. & Year", placeholder: "e.g. CR 142/2026" },
        { field: "court_forum", label: "Remand Court Forum", placeholder: "e.g. Shivajinagar Court Hall 3, Pune" }
      ]
    },
    "Bail Application Filed": {
      rule: "Sec 439 CrPC / Sec 483 BNSS",
      objective: "Drafting and filing regular bail application before Sessions Court with parity and statutory grounds.",
      requirements: [
        "Draft grounds of parity, clean antecedents, false implication, absence of recovery, and trial delay",
        "Vakalatnama signed by accused in jail / attested by Jail Superintendent",
        "File bail application in Sessions Registry with urgent listing request"
      ],
      triggerNext: "Registry scrutinizes application and issues notice to Public Prosecutor (PP).",
      recommendedDocs: ["Regular Bail Application", "Vakalatnama Attested by Jail Superintendent", "Urgent Listing Memo"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Bail Application No. & Year", placeholder: "e.g. Bail Appln. No. DEMO-CR-26-041" },
        { field: "next_date", label: "Public Prosecutor Say Returnable Date" }
      ]
    },
    "Prosecution Say & IO Report": {
      rule: "Sec 439(1A) CrPC / High Court Criminal Manual",
      objective: "Obtaining police report, case diary extract, and prosecution say.",
      requirements: [
        "Investigating Officer (IO) files status report and antecedents record",
        "Public Prosecutor files written Say objecting to bail",
        "Chamber team receives copy of Say and prepares rejoinder arguments"
      ],
      triggerNext: "Filing of IO Say triggers scheduling of oral bail arguments.",
      recommendedDocs: ["Investigating Officer Say / Report", "Case Diary Extract Memo"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Bail Oral Arguments Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Bail Precedent Notes & Parity Chart" }
      ]
    },
    "Bail Hearing & Arguments": {
      rule: "Sec 439 CrPC / Sec 483 BNSS",
      objective: "Senior advocate oral arguments before Sessions Judge on bail entitlement and absence of flight risk.",
      requirements: [
        "Argue absence of custodial interrogation necessity and parity with co-accused",
        "Cite relevant bail precedents from Supreme Court and High Court",
        "Rebut prosecution apprehensions of witness tampering"
      ],
      triggerNext: "Judge concludes arguments and dictates/reserves bail order.",
      recommendedDocs: ["Bail Compilation of Judgments", "Parity Matrix Chart"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Bail Order Pronouncement Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Solvency Certificate and Surety Documents" }
      ]
    },
    "Bail Order & Conditions": {
      rule: "Sec 441, 445 CrPC / Sec 485 BNSS",
      objective: "Securing operative bail order, executing surety bonds, and jail release memo.",
      requirements: [
        "Review bail conditions (surety amount, police reporting, passport surrender)",
        "Submit solvency certificate and surety verification before Nazir/Court clerk",
        "Obtain Release Warrant / Memo and serve on Yerwada Central Prison"
      ],
      triggerNext: "Accused released on bail; case returns to trial docket upon charge-sheet filing.",
      recommendedDocs: ["Operative Bail Order Copy", "Solvency Certificate", "Surety Bail Bond Form", "Release Memo"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Next Police Station Reporting Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Track Charge Sheet filing within statutory 60/90 days" }
      ]
    },
    "Charge Sheet Filed": {
      rule: "Sec 173 CrPC / Sec 193 BNSS",
      objective: "Police completes investigation and files final report / charge sheet before Magistrate.",
      requirements: [
        "Obtain complete copy of charge sheet, witness statements (161 CrPC), and panchanamas",
        "Scrutinize charge sheet for evidentiary gaps, omissions, and contradictions"
      ],
      triggerNext: "Magistrate takes cognizance and commits case to Sessions Court for trial.",
      recommendedDocs: ["Complete Charge Sheet Copy", "List of Witnesses (161 Statements)", "Seizure Panchanama Copy"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Sessions Case No. & Year", placeholder: "e.g. Sessions Case No. 89/2026" },
        { field: "next_date", label: "Charge Framing Hearing Date" }
      ]
    },
    "Charges Framed": {
      rule: "Sec 228 CrPC / Sec 251 BNSS",
      objective: "Judicial framing of formal criminal charges against the accused.",
      requirements: [
        "Argue Discharge Application under Sec 227 CrPC if evidence is insufficient",
        "If rejected, court reads out charges; accused pleads Not Guilty and claims trial"
      ],
      triggerNext: "Framing of charges initiates Prosecution Evidence (summons to witnesses).",
      recommendedDocs: ["Discharge Application Memo", "Formal Framed Charges Order"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Prosecution Witness (PW-1) Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Cross-Examination of Complainant" }
      ]
    },
    "Prosecution Evidence (PW)": {
      rule: "Sec 231 CrPC / Indian Evidence Act",
      objective: "Cross-examination of police witnesses, panch witnesses, and complainant in trial.",
      requirements: [
        "Formulate cross-examination strategy for Complainant (PW1), Eye-Witnesses, and IO",
        "Highlight FIR delay, omissions, and material contradictions with 161 statements"
      ],
      triggerNext: "Public Prosecutor endorses closure of prosecution evidence.",
      recommendedDocs: ["Deposition Transcripts", "Cross-Examination Notes"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Section 313 Statement Recording Date" }
      ]
    },
    "Statement of Accused (313)": {
      rule: "Sec 313 CrPC / Sec 351 BNSS",
      objective: "Personal examination of accused by Judge regarding incriminating prosecution evidence.",
      requirements: [
        "Advise accused on parawise answers to court questions",
        "File written statement of defense under Sec 313(5) CrPC if required"
      ],
      triggerNext: "Recording of 313 statement triggers Defense Evidence or Final Arguments.",
      recommendedDocs: ["Section 313 Questions & Answers Record", "Written Statement of Defense"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Defense Evidence / Final Arguments Date" }
      ]
    },
    "Defense Evidence (DW)": {
      rule: "Sec 233 CrPC / Sec 256 BNSS",
      objective: "Producing defense witnesses and documentary alibis (if necessary).",
      requirements: [
        "Examine defense witness (e.g. alibi or handwriting expert)",
        "Cross-examination by Public Prosecutor; defense evidence closed"
      ],
      triggerNext: "Closure of defense evidence posts case for Final Arguments.",
      recommendedDocs: ["Defense Witness Affidavit", "DW Deposition Record"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Final Arguments Hearing Date" }
      ]
    },
    "Final Arguments & Judgment": {
      rule: "Sec 235 CrPC / Sec 258 BNSS",
      objective: "Concluding oral submissions on reasonable doubt and judgment pronouncement.",
      requirements: [
        "Oral arguments dissecting prosecution lapses and failure of proof beyond reasonable doubt",
        "Court pronounces Judgment of Acquittal or Conviction"
      ],
      triggerNext: "Trial concluded; if convicted, file Criminal Appeal before Bombay High Court.",
      recommendedDocs: ["Written Submissions on Behalf of Defense", "Operative Judgment Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Appeal Limitation Deadline Date" }
      ]
    }
  },
  "Family / Succession": {
    "Petition Filed": {
      rule: "Section 13 / 13B Hindu Marriage Act 1955 & Family Courts Act 1984",
      objective: "Institution of Family Court petition for Mutual Consent Divorce (13B), Contested Dissolution (13(1)), Restitution of Conjugal Rights (Sec 9), or Domestic Violence.",
      requirements: [
        "Draft petition with jurisdictional grounds, separation chronology, and custody/alimony terms",
        "Affidavit of Disclosure of Assets & Liabilities (Mandatory Supreme Court format per Rajnesh v. Neha)",
        "Attach original Marriage Registration Certificate / Wedding invitation card & photographs",
        "For Mutual Consent (13B): Joint Petition signed by both spouses with permanent settlement terms",
        "Vakalatnama executed before Family Court Superintendent / Oath Commissioner"
      ],
      triggerNext: "Family Court Registry scrutinizes petition and allocates Petition No. (e.g. Petition F-No. 320/2026); lists for First Motion or Notice.",
      recommendedDocs: ["Divorce Petition (13 or 13B)", "Asset & Liability Disclosure Affidavit", "Marriage Certificate", "Settlement Terms Deed"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Family Court Petition No. & Year", placeholder: "e.g. Petition F-No. 142/2026" },
        { field: "court_forum", label: "Family Court Forum", placeholder: "e.g. Principal Family Court, Pune" }
      ]
    },
    "Summons & Notice Issued": {
      rule: "Section 10 Family Courts Act & Order 5 CPC",
      objective: "Service of judicial summons to Respondent spouse for appearance and mandatory conciliation.",
      requirements: [
        "Payment of process fee and dispatch via Family Court Process Server & Speed Post",
        "Filing of service postal tracking report and affidavit of service",
        "For Mutual Consent: Notice waived; both spouses appear jointly on designated board"
      ],
      triggerNext: "Service completed; court directs parties to attend compulsory in-chamber marriage counseling.",
      recommendedDocs: ["Summons Service Affidavit", "Postal Speed Post Delivery Receipt"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Counseling & Appearance Date" }
      ]
    },
    "Counseling & Mediation Conference": {
      rule: "Section 9 Family Courts Act 1984 (Mandatory Conciliation Duty)",
      objective: "In-chamber conciliation sessions before Family Court Marriage Counselor to explore reconciliation or mutually agreed settlement terms.",
      requirements: [
        "Parties attend confidential counseling session with appointed Court Marriage Counselor",
        "Explore resumption of cohabitation or terms of peaceful dissolution (Streedhan, permanent alimony, child custody & access)",
        "Counselor submits confidential report to Principal Family Judge",
        "For Mutual Consent: 6-month statutory cooling period waiver application under Section 13B(2) (Amardeep Singh v. Harveen Kaur)"
      ],
      triggerNext: "Counselor report submitted; if counseling fails, respondent granted time for Written Statement; if mutual, posted for Second Motion.",
      recommendedDocs: ["Marriage Counselor Report", "Mediation Settlement Terms Memo", "Cooling Period Waiver Petition"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Counseling Report Hearing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Second Motion statements or WS filing" }
      ]
    },
    "Written Statement & Counter Claim": {
      rule: "Order 8 Rule 1 CPC & Section 23A Hindu Marriage Act",
      objective: "Respondent submits parawise defense, rebuttal of cruelty/desertion allegations, or counter-claim for restitution.",
      requirements: [
        "Respondent files detailed parawise written statement with counter-allegations",
        "Respondent submits mandatory Affidavit of Income, Assets & Expenditure",
        "Petitioner files rejoinder/reply to counter-claim if raised"
      ],
      triggerNext: "Defense pleadings concluded; listed for interim maintenance and child access applications.",
      recommendedDocs: ["Written Statement Draft", "Respondent Asset Affidavit", "Rejoinder to WS"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Interim Maintenance Hearing Date" }
      ]
    },
    "Interim Maintenance Hearing": {
      rule: "Section 24 & 26 Hindu Marriage Act / Section 125 CrPC / Section 12 DV Act",
      objective: "Judicial determination of pendente-lite maintenance, litigation expenses, and interim child custody/visitation.",
      requirements: [
        "Comparative analysis of both parties bank statements, ITRs, and lifestyle proof",
        "Oral arguments on income earning capacity, educational expenses of children, and reasonable living standards",
        "Family Court passes interim order fixing monthly maintenance and weekend visitation schedule"
      ],
      triggerNext: "Interim maintenance order pronounced; court posts matter for framing of substantive issues.",
      recommendedDocs: ["Interim Maintenance Application", "ITR & Bank Extracts", "Interim Maintenance Order Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Issues Framing Date" },
        { field: "next_action", label: "Next Action", placeholder: "e.g. Prepare Evidence Affidavit of Petitioner" }
      ]
    },
    "Evidence & Cross-Examination": {
      rule: "Section 14 Family Courts Act (Relaxed Evidence Rules) & Order 18 CPC",
      objective: "Oral and documentary substantiation of matrimonial disputes, character allegations, and financial status.",
      requirements: [
        "Petitioner files Examination-in-Chief affidavit with WhatsApp chats, call records, and police complaints",
        "Cross-examination of Petitioner by Respondent advocate in Family Court Hall",
        "Respondent files Examination-in-Chief affidavit followed by Petitioner cross-examination",
        "Independent witness or family relative depositions recorded"
      ],
      triggerNext: "Both parties close evidence; case posted for Final Matrimonial Arguments.",
      recommendedDocs: ["Petitioner Evidence Affidavit", "Cross-Examination Transcript", "Respondent Evidence Affidavit"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Final Arguments Hearing Date" }
      ]
    },
    "Final Settlement / Decree": {
      rule: "Section 13 / 13B HMA & Section 19 Family Courts Act (Appeal Limitation: 30 Days)",
      objective: "Judicial pronouncement of Decree of Dissolution of Marriage, permanent alimony order, and child custody arrangement.",
      requirements: [
        "Senior advocate final arguments on statutory grounds of divorce or final consent terms",
        "Payment/handover of Demand Draft for permanent alimony and return of Streedhan articles",
        "Judge pronounces Judgment granting Decree of Divorce and dissolving marriage",
        "Apply for Certified True Copy of Divorce Decree for passport, revenue, and remarrying purposes"
      ],
      triggerNext: "Marriage formally dissolved; certified decree copy delivered to client; file closed.",
      recommendedDocs: ["Final Divorce Decree Certified Copy", "Streedhan Handover Receipt", "Permanent Alimony Demand Draft Memo"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Decree Certified Copy Delivery Date" }
      ]
    }
  },
  "Revenue / Land": {
    "Application / RTS Appeal Filed": {
      rule: "Sec 247 Maharashtra Land Revenue Code (MLRC) 1966",
      objective: "Filing appeal before Sub-Divisional Officer (SDO) against disputed Talathi mutation entry (Ferfar).",
      requirements: [
        "Draft RTS Appeal memo challenging illegal ferfar entry and breach of natural justice",
        "Attach certified 7/12 extract, 8A, ferfar patrak, and mutation rejection order",
        "File stay application under Sec 256 MLRC to prevent further third-party alienation"
      ],
      triggerNext: "SDO registry registers RTS appeal and issues notices to Talathi & Respondents.",
      recommendedDocs: ["RTS Appeal Memo", "Certified 7/12 & Ferfar Copy", "Stay Application under Sec 256 MLRC"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "RTS Appeal No. & Year", placeholder: "e.g. RTS/Appeal/Haveli/24/2026" },
        { field: "court_forum", label: "Revenue Court Forum", placeholder: "e.g. SDO Revenue Court, Haveli, Pune" }
      ]
    },
    "Notice to Parties & Talathi": {
      rule: "Sec 230 MLRC",
      objective: "Service of notice on opponent khatedar and Talathi office for producing original mutation registers.",
      requirements: [
        "Issue revenue notice returnable before SDO Revenue Court",
        "Obtain Talathi service report and record acknowledgment on roznama"
      ],
      triggerNext: "Parties served; SDO directs spot inspection or submission of say.",
      recommendedDocs: ["Notice Service Acknowledgment", "Talathi Report Memo"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Spot Inspection / Say Returnable Date" }
      ]
    },
    "Spot Inspection & Panchanama": {
      rule: "Sec 242 MLRC",
      objective: "On-site spot inspection and Panchanama by Circle Officer to verify physical crop cultivation & possession.",
      requirements: [
        "Circle Officer issues spot inspection notice to neighboring land holders",
        "Conduct on-site spot inspection of boundary demarcation, crop cultivation & water sources",
        "Draw up detailed spot Panchanama signed by 2 independent local panchas and parties"
      ],
      triggerNext: "Circle Officer submits Panchanama to SDO; enables filing of formal objections.",
      recommendedDocs: ["Spot Panchanama Copy", "Boundary Demarcation Map"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Objection & Say Submission Date" }
      ]
    },
    "Objections & Say Submitted": {
      rule: "Sec 149 & 150 MLRC",
      objective: "Filing detailed written objections and counter-say with ancestral title chain and registered deeds.",
      requirements: [
        "Draft written say to opponent objection highlighting limitation under Sec 149 MLRC",
        "Submit registered sale deeds, partition deeds, and pedigree (Vanshavali) supporting title"
      ],
      triggerNext: "Pleadings completed; SDO schedules final revenue arguments.",
      recommendedDocs: ["Written Objections / Say", "Ancestral Pedigree (Vanshavali)", "Registered Deeds Compendium"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Revenue Oral Arguments Date" }
      ]
    },
    "Revenue Arguments before SDO/Tahsildar": {
      rule: "Sec 247 & 257 MLRC",
      objective: "Advocate oral arguments on mutation legality and revenue record accuracy.",
      requirements: [
        "Argue revenue principles: mutation cannot confer title, must reflect registered deed",
        "Cite relevant High Court rulings and Board of Revenue circulars"
      ],
      triggerNext: "Arguments concluded; SDO reserves matter for final revenue order.",
      recommendedDocs: ["Revenue Arguments Notes", "Precedent Citations"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Revenue Order Pronouncement Date" }
      ]
    },
    "Order & Mutation Certified": {
      rule: "Sec 150 MLRC",
      objective: "Securing SDO order setting aside illegal ferfar and certifying correct 7/12.",
      requirements: [
        "Obtain certified copy of SDO order",
        "Submit order to Talathi and Circle Officer for formal 7/12 entry certification"
      ],
      triggerNext: "Ferfar certified and updated 7/12 issued; revenue proceeding successfully closed.",
      recommendedDocs: ["Certified Copy of SDO Order", "Updated 7/12 Extract Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Mutation Certification Follow-up Date" }
      ]
    }
  },
  "Property documentation": {
    "Document Intake & Verification": {
      rule: "Indian Registration Act 1908 & Maharashtra Stamp Act",
      objective: "Initial client intake of property documents and ancestral title chain.",
      requirements: [
        "Collect original deeds, 7/12 extracts, Ferfar entries, and sanctioned layout plan",
        "Verify identity documents (PAN, Aadhaar) of buyers and sellers"
      ],
      triggerNext: "Intake verified; enables dispatch of search clerk to Sub-Registrar Office.",
      recommendedDocs: ["Property Document Intake Checklist", "7/12 & 8A Records", "Sanctioned Layout Plan"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Property / Search Reference", placeholder: "e.g. TIR-2026-SHINDE-01" },
        { field: "court_forum", label: "Sub-Registrar Office", placeholder: "e.g. Sub-Registrar Office, Haveli No. 3, Pune" }
      ]
    },
    "30-Year Search at Sub-Registrar & Index II": {
      rule: "Sec 57 Registration Act 1908",
      objective: "Thorough inspection of Sub-Registrar Index II registers across 30 years.",
      requirements: [
        "Search Index II records at Haveli Sub-Registrar Office for past 30 years",
        "Identify any prior mortgages, sales, lis pendens, or court attachments",
        "Obtain certified search inspection receipts and Index II copies"
      ],
      triggerNext: "Index II search completed; triggers drafting and issuance of Public Notice.",
      recommendedDocs: ["Index II Certified Extract", "Search Inspection Fee Receipt"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Search Completion Target Date" }
      ]
    },
    "Public Notice in Newspapers": {
      rule: "Civil Practice Manual & Real Estate Conveyancing Norms",
      objective: "Publishing public title notice inviting claims or objections within 14 days.",
      requirements: [
        "Draft public notice in English and Marathi newspapers (e.g. Pudhari / Indian Express)",
        "Monitor 14-day statutory objection period for adverse claims or bank liens",
        "Issue No-Objection Certificate (NOC) if no valid objection is received"
      ],
      triggerNext: "14-day notice period expires without objection; enables Title Investigation Report.",
      recommendedDocs: ["Newspaper Public Notice Clippings", "No-Objection Certificate (NOC)"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "14-Day Objection Expiry Date" }
      ]
    },
    "Title Investigation Report (TIR) Issued": {
      rule: "Conveyancing Standards & Bar Council Norms",
      objective: "Advocate issues formal Title Certificate certifying clear, marketable title.",
      requirements: [
        "Prepare comprehensive 30-year chronology of title devolution",
        "Certify property is free from encumbrances, litigations, and bank charges",
        "Advocate signs and seals Title Search Report with formal legal opinion"
      ],
      triggerNext: "TIR issued to client/bank; enables final deed drafting and stamp duty calculation.",
      recommendedDocs: ["Title Investigation Report (TIR)", "Encumbrance Certificate"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Deed Approval & Stamp Duty Date" }
      ]
    },
    "Deed Drafting & Stamp Duty Calculation": {
      rule: "Maharashtra Stamp Act 1958 & Ready Reckoner Rates",
      objective: "Drafting final conveyance deed and paying government stamp duty & registration fees.",
      requirements: [
        "Calculate stamp duty based on current government Ready Reckoner valuation",
        "Draft Sale Deed / Development Agreement with exact boundary and survey numbers",
        "Generate online e-Challan / GRAS payment receipt for stamp duty and registration fees"
      ],
      triggerNext: "Duty paid and deed approved; appointment booked at Sub-Registrar Office.",
      recommendedDocs: ["Draft Sale Deed (Kharidipat)", "e-Challan GRAS Stamp Duty Receipt"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "SRO Biometric Appointment Date" }
      ]
    },
    "Execution & Registration at SRO": {
      rule: "Sec 32 & 34 Registration Act 1908",
      objective: "Parties execute deed before Sub-Registrar; biometric verification and registration.",
      requirements: [
        "Parties appear before Sub-Registrar with 2 independent witnesses",
        "Biometric thumb impression, photo capture, and formal admission of execution",
        "Sub-Registrar issues registered deed with registration number and Index II"
      ],
      triggerNext: "Original registered deed delivered to client; conveyance assignment completed.",
      recommendedDocs: ["Registered Deed Certified Copy", "Index II Registration Slip"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Deed Registration No. & Year", placeholder: "e.g. Reg. No. 4520/2026" }
      ]
    }
  },
  "Commercial / Arbitration": {
    "Statutory Demand Notice Issued": {
      rule: "Section 21 Arbitration & Conciliation Act 1996 / Section 12A Commercial Courts Act",
      objective: "Issuing formal invocation notice of arbitration and pre-institution mediation notice.",
      requirements: [
        "Examine commercial contract agreement, dispute clause, and payment invoices",
        "Draft statutory notice invoking arbitration clause and proposing Sole Arbitrator",
        "Dispatch via Registered Post AD and email with tracking acknowledgment"
      ],
      triggerNext: "Notice period expires (30 days); parties appoint arbitrator or file Sec 11 petition.",
      recommendedDocs: ["Arbitration Invocation Notice", "Master Agreement / Invoices Compendium", "RPAD Delivery Proof"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Notice / Contract Ref No.", placeholder: "e.g. Master Supply Agreement 2024-C" },
        { field: "court_forum", label: "Arbitral Tribunal / Court", placeholder: "e.g. Commercial Court, Pune" }
      ]
    },
    "Claim / Arbitration Filed": {
      rule: "Section 23 Arbitration & Conciliation Act 1996",
      objective: "Filing formal Statement of Claim before the Arbitral Tribunal with supporting documents.",
      requirements: [
        "Draft comprehensive Statement of Claim with interest calculation & loss assessment",
        "Produce contract agreements, delivery challans, correspondence, and bank statements",
        "Pay arbitrator preliminary fee and administrative venue charges"
      ],
      triggerNext: "Tribunal enters reference and directs Respondent to submit Statement of Defense.",
      recommendedDocs: ["Statement of Claim", "Statement of Truth Affidavit", "Claim Documents Compendium"],
      keyFieldsToUpdate: [
        { field: "case_number", label: "Arbitration Case No. & Year", placeholder: "e.g. Arb. Case No. 12/2026" },
        { field: "next_date", label: "Statement of Defense Deadline Date" }
      ]
    },
    "Statement of Defense Filed": {
      rule: "Section 23(1) & (2) Arbitration Act",
      objective: "Respondent submits parawise Statement of Defense and Counter-Claim.",
      requirements: [
        "Analyze statement of claim with client technical defense instructions",
        "Draft parawise reply, specific denials, preliminary objections on jurisdiction",
        "Formulate counter-claim for liquidated damages or delayed performance"
      ],
      triggerNext: "Pleadings closed; Tribunal lists matter for interim measures and framing points of determination.",
      recommendedDocs: ["Statement of Defense", "Counter-Claim Application"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Interim Measures Hearing Date" }
      ]
    },
    "Interim Relief Hearing": {
      rule: "Section 9 (Court) / Section 17 (Tribunal) Arbitration Act",
      objective: "Hearing on interim injunction, security deposit, or asset freezing orders.",
      requirements: [
        "Oral arguments establishing prima facie arbitral merit and risk of asset siphoning",
        "Tribunal / Court passes order securing claim amount or preserving subject matter"
      ],
      triggerNext: "Interim orders passed; matter posts for admission/denial and witness evidence.",
      recommendedDocs: ["Section 9/17 Application", "Interim Security Order Copy"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Evidence Hearing Date" }
      ]
    },
    "Evidence & Cross-examination": {
      rule: "Section 19 & 24 Arbitration & Conciliation Act",
      objective: "Witness affidavits and cross-examination before the Arbitral Tribunal.",
      requirements: [
        "File Claimant witness evidence affidavit with original documentary exhibits",
        "Cross-examination of witness before the Arbitrator",
        "Respondent evidence and cross-examination recorded; evidence concluded"
      ],
      triggerNext: "Evidence concluded; listed for final arbitral oral submissions.",
      recommendedDocs: ["Claimant Evidence Affidavit", "Cross-Examination Minutes"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Final Arbitral Arguments Date" }
      ]
    },
    "Final Award / Decree": {
      rule: "Section 31 & 34 Arbitration & Conciliation Act 1996",
      objective: "Arbitral Tribunal renders reasoned Arbitral Award with interest and costs.",
      requirements: [
        "File Written Notes of Arguments citing relevant High Court and Supreme Court precedents",
        "Sole Arbitrator pronounces signed Arbitral Award",
        "Stamp duty adjudication on original arbitral award per Maharashtra Stamp Act"
      ],
      triggerNext: "Award passed; 90-day statutory limitation clock starts for Section 34 challenge; enables Section 36 execution.",
      recommendedDocs: ["Signed Arbitral Award Copy", "Written Arguments Notes"],
      keyFieldsToUpdate: [
        { field: "next_date", label: "Section 34 Limitation Expiry Date" }
      ]
    }
  }
};

export const getStageDetails = (practiceArea: string, stage: string): StageRequirementInfo => {
  if (STAGE_REQUIREMENTS_MAP[practiceArea]?.[stage]) {
    return STAGE_REQUIREMENTS_MAP[practiceArea][stage];
  }
  return {
    rule: "Court Procedural Rule",
    objective: `Phase requirements and procedural milestones for "${stage}".`,
    requirements: [
      `Review court case roznama and latest judicial directions for ${stage}`,
      `Coordinate client instructions and prepare required pleadings/affidavits`,
      `File compliance report or application before the judicial authority`
    ],
    triggerNext: `Completion of court submissions and passing of judicial directions advances to next stage.`
  };
};
