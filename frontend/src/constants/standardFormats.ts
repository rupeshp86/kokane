import type { StandardLegalFormat } from "../types";

export const STANDARD_LEGAL_FORMATS: StandardLegalFormat[] = [
  {
    id: "vakalatnama",
    title: "Vakalatnama (Maharashtra & Goa District & High Court)",
    titleMarathi: "वकालतनामा (महाराष्ट्र व गोवा जिल्हा न्यायालय / उच्च न्यायालय)",
    category: "Litigation & Civil",
    statute: "Advocates Act, 1961 · Bar Council of Maharashtra & Goa Rules",
    forum: "District & Sessions Court / High Court / Civil Court",
    forumMarathi: "जिल्हा व सत्र न्यायालय / दिवाणी न्यायालय, पुणे",
    description: "Standard statutory appointment authorizing advocate to plead, appear, compromise, and act.",
    descriptionMarathi: "विधीज्ञांस पक्षकारांतर्फे न्यायालयात हजर राहणे, युक्तिवाद करणे व हुकूम मिळविण्यासाठी प्राधिकृत करणारे नेमणूकपत्र.",
    templateText: `VAKALATNAMA
IN THE COURT OF {COURT_FORUM}
SUIT / APPLICATION NO. {CASE_NO}

IN THE MATTER OF:
{CLIENT_NAME}
... PLAINTIFF / APPLICANT / APPELLANT

VERSUS

{OPPONENT_NAME}
... DEFENDANT / RESPONDENT

KNOW ALL to whom these presents shall come that I/we, the above-named {CLIENT_NAME}, residing at {CLIENT_ADDRESS}, do hereby appoint and retain:

ADV. MANGESH KOKANE (Enrolment No. MAH/1829/2012)
ADV. ANIKET JOSHI (Enrolment No. MAH/4102/2018)
Advocates, High Court & District Court, Pune
Chamber No. 14, Bar Association Building, District Court, Shivajinagar, Pune - 411005

to be my/our Advocates in the above matter, to appear, plead, act, and make statements in the Hon'ble Court; to present petitions, affidavits, rejoinders, and documents; to apply for certified copies and receive refunds or deposits; to refer the matter to arbitration or mediation, or compromise the same; and generally to do all acts, deeds, and things necessary for the conduct of the case as fully as I/we could do if personally present.

AND I/we hereby ratify and confirm all acts done by the said Advocates in the conduct of this matter.

IN WITNESS WHEREOF I/we have signed this Vakalatnama on this {DATE} at Pune.

Accepted:

Advocate for the Litigant:                    Client / Litigant:
_________________________                     _________________________
(Adv. Mangesh Kokane)                         Signature of Client / Litigant
Advocate for the Litigant                     ({CLIENT_NAME})
Bar Council Welfare Stamp Affixed`,
    templateTextMarathi: `वकालतनामा
मेहरबान {COURT_FORUM}
दावा / अर्ज क्र. {CASE_NO}

दावा कामात:
{CLIENT_NAME}
... वादी / अर्जदार / अपीलार्थी

विरुद्ध

{OPPONENT_NAME}
... प्रतिवादी / सामाईकदार

तमाम लोकांस जाहीर व्हावे की मी / आम्ही खालील सही करणार {CLIENT_NAME}, राहणार {CLIENT_ADDRESS}, खालील नामोल्लेखित विधीज्ञांची नेमणूक करीत आहोत:

अ‍ॅड. मंगेश कोकणे (सनद क्र. MAH/१८२९/२०१२)
अ‍ॅड. अनिकेत जोशी (सनद क्र. MAH/४१०२/२०१८)
वकील, उच्च न्यायालय व जिल्हा न्यायालय, पुणे
चेंबर नं. १४, बार असोसिएशन इमारत, जिल्हा न्यायालय, शिवाजीनगर, पुणे - ४११००५

यांस वरील कामात माझे/आमचे तर्फे हजर राहणे, युक्तिवाद करणे, अर्ज दाखल करणे, पुरावा देणे, तडजोड करणे व हुकूम किंवा प्रमाणपत्रांच्या नकला काढणे यासाठी आमचे मुखत्यार व वकील म्हणून नेमणूक करीत आहोत. त्यांनी सदर दाव्याच्या हितासाठी केलेले सर्व कायदेशीर कृत्य आम्हाला मान्य व बंधनकारक राहील.

याची साक्ष म्हणून आम्ही आज दिनांक {DATE} रोजी पुणे येथे सही केली आहे.

स्वीकारकर्ता:

वादी / अर्जदारांचे वकील:                         पक्षकार / अर्जदार:
_________________________                     _________________________
(अ‍ॅड. मंगेश कोकणे)                               ({CLIENT_NAME})
वादी / अर्जदारांचे वकील                            पक्षकार / अर्जदार सही
बार कौन्सिल वेलफेअर स्टॅम्प समाविष्ट`
  },
  {
    id: "exhibit_5",
    title: "Temporary Injunction Application under Order 39 Rules 1 & 2 CPC (Exhibit 5)",
    titleMarathi: "हंगामी मनाई हुकूम अर्ज (ऑर्डर ३९ नियम १ व २ दिवाणी प्रक्रिया संहिता - एक्झिबीट ५)",
    category: "Litigation & Civil",
    statute: "Order 39 Rules 1 & 2 read with Section 151, Code of Civil Procedure, 1908",
    forum: "Civil Judge Senior Division / District Court",
    forumMarathi: "दिवाणी न्यायालय वरिष्ठ स्तर / जिल्हा न्यायालय",
    description: "Interim Exhibit 5 prayer for restraining alienation and preserving status quo of suit property.",
    descriptionMarathi: "दावा मिळकतीचे हस्तांतरण रोखणे व जैसे थे परिस्थिती ठेवण्यासाठी निशानी ५ वरील मनाई अर्ज.",
    templateText: `IN THE COURT OF {COURT_FORUM}
SPECIAL CIVIL SUIT NO. {CASE_NO}

IN THE MATTER OF:
{CLIENT_NAME}
... PLAINTIFF

VERSUS

{OPPONENT_NAME}
... DEFENDANTS

APPLICATION FOR TEMPORARY INJUNCTION UNDER ORDER 39 RULES 1 AND 2 READ WITH SECTION 151 OF THE CODE OF CIVIL PROCEDURE, 1908 (EXHIBIT 5)

The Plaintiff above-named states as under:

1. That the Plaintiff has instituted the accompanying Special Civil Suit for declaration of ownership, ancestral title, and permanent injunction restraining the Defendants from creating third-party interest in the suit property, the contents whereof may be read as part of this application.

2. PRIMA FACIE CASE:
That the Plaintiff is the lawful owner and in continuous possession of the suit property bearing Gat/CTS No. {SURVEY_GAT_NO}, admeasuring situated at {VILLAGE_TALUKA}. The revenue records, 7/12 extracts, and registered partition deeds uninterruptedly record the Plaintiff's lawful possession.

3. BALANCE OF CONVENIENCE:
That the balance of convenience lies entirely in favour of the Plaintiff and against the Defendants. If the Defendants alienate, create third-party encumbrances, or change the nature of the suit property during the pendency of the suit, multiplicity of judicial proceedings will occur.

4. IRREPARABLE INJURY:
That unless an ad-interim temporary injunction is granted restraining the Defendants, their agents, and servants from alienating, encumbering, disposing of, or interfering with peaceful possession of the suit property, the Plaintiff will suffer grave and irreparable loss and injury which cannot be compensated in terms of money.

PRAYER:
It is therefore respectfully prayed that:
(a) Pending the hearing and final disposal of this suit, an order of temporary injunction be passed restraining the Defendants, their agents, servants, and representatives from selling, alienating, mortgaging, or creating any third-party interest in the suit property;
(b) Ad-interim ex-parte relief in terms of prayer clause (a) be granted;
(c) Any other just and equitable reliefs be granted in the interest of justice.

Pune
Date: {DATE}                                   Advocate for Plaintiff
                                               (Adv. Mangesh Kokane)
                                               Kokane Associates`,
    templateTextMarathi: `मेहरबान {COURT_FORUM}
विशेष दिवाणी दावा क्र. {CASE_NO}

दावा कामात:
{CLIENT_NAME}
... वादी

विरुद्ध

{OPPONENT_NAME}
... प्रतिवादी

दिवाणी प्रक्रिया संहिता, १९०८ चे आदेश ३९ नियम १ व २ सह कलम १५१ अन्वये हंगामी मनाई हुकूमासाठी वादीचा अर्ज (निशानी ५)

वादी खालीलप्रमाणे सविनय नमूद करतो की:

१. प्रस्तुत वादीने प्रतिवादीविरुद्ध मूळ दाव्यातील मिळकतीबाबत मालकी हक्क, कब्जा व कायमस्वरूपी मनाई हुकूमाचा दावा दाखल केला असून त्यातील सर्व मजकूर प्रस्तुत अर्जाचा भाग समजण्यात यावा.

२. सकृतदर्शनी बाजू (PRIMA FACIE CASE):
दावा मिळकत मौजे {VILLAGE_TALUKA} येथील सर्व्हे/गट क्र. {SURVEY_GAT_NO} ही वादीच्या कायदेशीर मालकीची व प्रत्यक्ष वहिवाटीची आहे. महसूल दप्तरी ७/१२ उतारा व नोंदणीकृत वाटणीपत्रात वादीचे नाव कायदेशीररीत्या नोंदलेले आहे.

३. सोयीची समतोलता (BALANCE OF CONVENIENCE):
प्रस्तुत प्रकरणात सोयीची समतोलता पूर्णपणे वादीच्या बाजूने आहे. जर प्रतिवादीने दाव्याच्या प्रलंबित काळात मिळकतीवर त्रयस्थ हक्क निर्माण केला अथवा विक्रीचा व्यवहार केला तर वादीचे कधीही भरून न येणारे नुकसान होईल.

४. अपरिहार्य हानी (IRREPARABLE INJURY):
जर प्रतिवादी व त्यांच्या प्रतिनिधींना दावा मिळकतीची विक्री करण्यास किंवा वादीच्या वहिवाटीस अडथळा करण्यास मनाई करण्यात आली नाही, तर वादीस भरून न येणारे नुकसान सहन करावे लागेल.

प्रार्थना:
(अ) प्रस्तुत दाव्याचा अंतिम निकाल होईपर्यंत प्रतिवादी, त्यांचे प्रतिनिधी व वारस यांना दावा मिळकत अन्य कोणासही हस्तांतरित करण्यास अथवा त्रयस्थ हक्क निर्माण करण्यास हंगामी मनाई हुकूमाने रोखण्यात यावे;
(ब) न्यायहितार्थ योग्य तो आदेश व्हावा.

पुणे
दिनांक: {DATE}                                   वादीचे वकील
                                                (अ‍ॅड. मंगेश कोकणे)
                                                कोकणे असोसिएट्स`
  },
  {
    id: "bail_regular",
    title: "Regular Bail Application under Section 439 CrPC / 483 BNSS",
    titleMarathi: "नियमित जामीन अर्ज (कलम ४३९ फौ.प्र.सं. / ४८३ भा.ना.सु.सं.)",
    category: "Criminal & Bail",
    statute: "Section 439 Code of Criminal Procedure, 1973 / Section 483 Bharatiya Nagarik Suraksha Sanhita, 2023",
    forum: "Sessions Court / High Court",
    forumMarathi: "सत्र न्यायालय / उच्च न्यायालय, पुणे",
    description: "Application for release of accused in judicial custody with grounds of parity and absence of recovery.",
    descriptionMarathi: "आरोपीस न्यायालयीन कोठडीतून नियमित जामिनावर मुक्त करण्यासाठीचा अर्ज.",
    templateText: `IN THE COURT OF THE PRINCIPAL DISTRICT AND SESSIONS JUDGE AT PUNE
CRIMINAL BAIL APPLICATION NO. {CASE_NO}

IN THE MATTER OF:
{CLIENT_NAME}
Age: ___ Years, Occ: Business/Service,
R/o: {CLIENT_ADDRESS}
[Presently in Judicial Custody at Yerwada Central Prison, Pune]
... APPLICANT / ACCUSED

VERSUS

THE STATE OF MAHARASHTRA
(Through Investigating Officer, {POLICE_STATION})
... RESPONDENT / PROSECUTION

CR. NO. / FIR NO. : {FIR_NUMBER}
POLICE STATION    : {POLICE_STATION}
OFFENCES U/S      : {PENAL_SECTIONS}

APPLICATION FOR REGULAR BAIL UNDER SECTION 439 OF THE CODE OF CRIMINAL PROCEDURE, 1973 (SECTION 483 OF BHARATIYA NAGARIK SURAKSHA SANHITA, 2023)

The Applicant above-named respectfully submits as under:

1. That the Applicant was arrested by the Respondent Police Station in connection with FIR No. {FIR_NUMBER} for offences punishable under {PENAL_SECTIONS}. The Applicant has undergone police custody remand and is presently lodged in judicial custody.

2. FALSE IMPLICATION & GENERAL ALLEGATIONS:
That the Applicant is innocent, law-abiding, and has been falsely roped into the present crime due to commercial and civil rivalry. The FIR contains vague and omnibus allegations without attributing any specific overt act.

3. RECOVERY NIL & INVESTIGATION SUBSTANTIALLY COMPLETE:
That no incriminating recovery or seizure has been effected from the physical custody or instance of the present Applicant. All material electronic gadgets and documents are already in police custody, and custodial interrogation is no longer required.

4. PARITY WITH CO-ACCUSED:
That co-accused in the very same crime bearing identical allegations has already been granted regular bail. On principles of parity laid down by the Hon'ble Supreme Court in Prabhakar Tewari v. State of U.P. (2020) and Arnesh Kumar v. State of Bihar (2014), the Applicant is entitled to be released on bail.

5. CLEAN ANTECEDENTS & LOCAL TIES:
That the Applicant is a permanent resident of Pune, having deep roots in society, movable and immovable assets, and has zero criminal antecedents. There is no possibility of fleeing from justice or tampering with prosecution witnesses.

6. UNDERTAKING:
The Applicant undertakes to furnish solvent local surety to the satisfaction of this Hon'ble Court and abide by all conditions, including attending the police station as directed.

PRAYER:
It is therefore respectfully prayed that:
(a) The Applicant / Accused {CLIENT_NAME} be released on regular bail in connection with FIR No. {FIR_NUMBER} of {POLICE_STATION} on such terms and conditions as this Hon'ble Court deems fit;
(b) Interim provisional bail pending the say of the APP and production of case diary be granted;
(c) Just and equitable orders be passed.

Pune
Date: {DATE}                                   Advocate for Applicant
                                               (Adv. Mangesh Kokane)
                                               Kokane Associates`,
    templateTextMarathi: `मेहरबान प्रमुख जिल्हा व सत्र न्यायाधीश, पुणे यांचे न्यायालयात
फौजदारी जामीन अर्ज क्र. {CASE_NO}

अर्जदार:
{CLIENT_NAME}
वय: ___ वर्षे, व्यवसाय: व्यवसाय/नोकरी,
रा. {CLIENT_ADDRESS}
(सध्या येरवडा मध्यवर्ती कारागृह, पुणे येथे न्यायालयीन कोठडीत)
... अर्जदार / आरोपी

विरुद्ध

महाराष्ट्र शासन
(तर्फे {POLICE_STATION},
गुन्हा रजिस्टर क्र. {FIR_NUMBER},
कलमे: {PENAL SECTIONS})
... सामाईकदार / सरकार

कलम ४३९ फौजदारी प्रक्रिया संहिता, १९७३ (सह कलम ४८३ भारतीय नागरिक सुरक्षा संहिता, २०२३) अन्वये नियमित जामिनासाठी अर्ज

अर्जदार खालीलप्रमाणे सविनय अर्ज सादर करतो की:

१. अर्जदार निष्पाप असून त्यास सदर गुन्ह्यात खोट्या कारणावरून गुंतविण्यात आले आहे. अर्जदाराने कोणताही दखलपात्र गुन्हा केलेला नाही.

२. तपासाची सद्यस्थिती व कोठडीची गरज:
सदर गुन्ह्याचा प्राथमिक तपास पूर्ण झाला असून अर्जदाराकडून कोणतीही जप्ती अथवा वसुली बाकी राहिलेली नाही. अर्जदार न्यायालयीन कोठडीत असून त्यास आणखी कारागृहात ठेवण्याची कोणतीही कायदेशीर आवश्यकता नाही.

३. समानता (PARITY) व स्थानिक रहिवासी:
अर्जदार हा पुणे जिल्ह्याचा कायमस्वरूपी रहिवासी असून समाजात प्रतिष्ठित आहे. अर्जदार पुराव्यांशी छेडछाड करणार नाही अथवा फिर्यादीस धाकदपटशा करणार नाही. माननीय न्यायालयाने घातलेल्या सर्व अटी व शर्तींचे अर्जदार काटेकोर पालन करण्यास तयार आहे.

प्रार्थना:
(अ) अर्जदारास योग्य ती जामीन रक्कम व सक्षम जामीनदाराच्या हमीवर नियमित जामिनावर मुक्त करण्याचा आदेश व्हावा;
(ब) न्यायहितार्थ अन्य योग्य तो आदेश व्हावा.

पुणे
दिनांक: {DATE}                                   अर्जदाराचे वकील
                                                (अ‍ॅड. मंगेश कोकणे)
                                                कोकणे असोसिएट्स`
  },
  {
    id: "bail_anticipatory",
    title: "Anticipatory Bail Application under Section 438 CrPC / 482 BNSS",
    category: "Criminal & Bail",
    statute: "Section 438 CrPC, 1973 / Section 482 BNSS, 2023",
    forum: "Sessions Court / High Court",
    description: "Pre-arrest bail application based on reasonable apprehension of arrest in non-bailable offence.",
    templateText: `IN THE COURT OF THE PRINCIPAL DISTRICT AND SESSIONS JUDGE AT PUNE
ANTICIPATORY BAIL APPLICATION NO. {CASE_NO} OF 2026

IN THE MATTER OF:
{CLIENT_NAME}
R/o: {CLIENT_ADDRESS}
... APPLICANT

VERSUS

THE STATE OF MAHARASHTRA
(Through Senior Police Inspector, {POLICE_STATION})
... RESPONDENT

APPLICATION UNDER SECTION 438 OF THE CODE OF CRIMINAL PROCEDURE, 1973 FOR GRANT OF ANTICIPATORY BAIL

The Applicant above-named states as follows:

1. That the Applicant has reasonable apprehension of being arrested in connection with alleged FIR No. {FIR_NUMBER} registered at {POLICE_STATION} for offences under {PENAL_SECTIONS}.

2. That the dispute between the parties is purely civil and contractual in nature arising out of commercial transactions, to which the complainant has deliberately given a criminal colour to extort money.

3. That the Applicant is a respected citizen with permanent residence at {CLIENT_ADDRESS}, has never been involved in any criminal case, and undertakes to join investigation as and when summoned.

PRAYER:
It is therefore respectfully prayed that in the event of arrest of the Applicant {CLIENT_NAME} in connection with FIR No. {FIR_NUMBER} of {POLICE_STATION}, the Applicant be directed to be released on anticipatory bail on solvent surety.

Pune
Date: {DATE}                                   Advocate for Applicant`
  },
  {
    id: "plaint_civil",
    title: "Plaint for Declaration of Title & Injunction (Order 7 Rule 1 CPC)",
    category: "Litigation & Civil",
    statute: "Order 7 Rule 1 CPC, 1908 · Specific Relief Act, 1963",
    forum: "Court of Civil Judge Senior Division",
    description: "Comprehensive civil plaint establishing ancestral devolution of title and perpetual injunction.",
    templateText: `IN THE COURT OF THE CIVIL JUDGE SENIOR DIVISION AT PUNE
SPECIAL CIVIL SUIT NO. {CASE_NO} OF 2026

{CLIENT_NAME}
R/o: {CLIENT_ADDRESS}
... PLAINTIFF

VERSUS

{OPPONENT_NAME}
R/o: {OPPONENT_ADDRESS}
... DEFENDANT

SUIT FOR DECLARATION OF OWNERSHIP TITLE, CONFIRMATION OF POSSESSION, AND PERPETUAL INJUNCTION

The Plaintiff states as under:

1. DESCRIPTION OF SUIT PROPERTY:
All that piece and parcel of land bearing Gat/CTS No. {SURVEY_GAT_NO}, admeasuring situated at {VILLAGE_TALUKA}, bounded as under:
On the East: ________; On the West: ________; On the North: ________; On the South: ________.

2. TITLE DEVOLUTION:
The Plaintiff is the absolute owner in peaceful cultivating possession of the suit property acquired via registered partition deed dated ________ and sanctioned Ferfar No. {FERFAR_NO}.

3. CAUSE OF ACTION:
The cause of action arose on ________ when the Defendant illegally threatened to trespass onto the suit property and dispossess the Plaintiff.

4. VALUATION & COURT FEES:
The suit property is valued at ₹{CLAIM_AMOUNT}/- for purpose of court fees and jurisdiction under Maharashtra Court Fees Act.

PRAYER:
(a) Decree declaring the Plaintiff as sole lawful owner in possession of suit property;
(b) Perpetual injunction restraining Defendant from disturbing Plaintiff's possession;
(c) Costs of the suit be awarded.

Pune
Date: {DATE}                                   Plaintiff / Advocate`
  },
  {
    id: "written_statement",
    title: "Written Statement with Verification Affidavit (Order 8 Rule 1 CPC)",
    category: "Litigation & Civil",
    statute: "Order 8 Rule 1, Code of Civil Procedure, 1908",
    forum: "Civil Court",
    description: "Defendant's formal defence with preliminary objections and para-wise rebuttal.",
    templateText: `IN THE COURT OF {COURT_FORUM}
SUIT NO. {CASE_NO} OF 2026

IN THE MATTER OF:
{CLIENT_NAME} ... PLAINTIFF
VERSUS
{OPPONENT_NAME} ... DEFENDANT

WRITTEN STATEMENT ON BEHALF OF DEFENDANT

1. PRELIMINARY OBJECTIONS:
(a) The suit as framed is not maintainable under law and barred by limitation under Article 58 of Limitation Act.
(b) The Plaintiff has suppressed material registered instruments and approaches this Court with unclean hands.

2. PARA-WISE REPLY:
Para 1 to 5 of the plaint are matter of record. Para 6 regarding alleged ownership of the Plaintiff is expressly denied.

VERIFICATION:
I, {OPPONENT_NAME}, do hereby verify on solemn affirmation that contents of paras 1 to 10 are true to my knowledge.
Verified at Pune on {DATE}.`
  },
  {
    id: "evidence_affidavit",
    title: "Affidavit of Evidence-in-Chief of Plaintiff (Order 18 Rule 4 CPC)",
    category: "Litigation & Civil",
    statute: "Order 18 Rule 4, Code of Civil Procedure, 1908",
    forum: "Civil Court",
    description: "Examination-in-chief evidence affidavit proving original deeds and revenue records.",
    templateText: `IN THE COURT OF {COURT_FORUM}
SUIT NO. {CASE_NO} OF 2026

{CLIENT_NAME} ... PLAINTIFF
VERSUS
{OPPONENT_NAME} ... DEFENDANT

AFFIDAVIT OF EVIDENCE-IN-CHIEF UNDER ORDER 18 RULE 4 CPC

I, {CLIENT_NAME}, age ___ years, occupation: Business/Agriculture, residing at {CLIENT_ADDRESS}, do hereby state on solemn affirmation as under:

1. I am the Plaintiff in the above suit and am conversant with the facts of the case.
2. I produce herewith the original registered deed dated ________ (Exhibit P-1), certified 7/12 extract (Exhibit P-2), and mutation entry (Exhibit P-3).
3. The contents of my plaint may be treated as part and parcel of this evidence affidavit.

DEPONENT
Solemnly affirmed at Pune on {DATE}.`
  },
  {
    id: "title_search_cert",
    title: "30-Year Title Search & Due Diligence Certificate",
    category: "Property & Conveyancing",
    statute: "Transfer of Property Act, 1882 · Registration Act, 1908",
    forum: "Sub-Registrar of Assurances / Banking & Conveyancing",
    description: "Official chambers certificate of 30-year continuous title due diligence from 1996 to 2026.",
    templateText: `KOKANE ASSOCIATES
ADVOCATES & LEGAL CONSULTANTS
Chamber No. 14, Bar Association Building, District Court, Shivajinagar, Pune - 411005

TITLE SEARCH & INVESTIGATION REPORT
(30-YEAR TITLE CERTIFICATE: 1996 TO 2026)

To,
{CLIENT_NAME}
{CLIENT_ADDRESS}

REF: TITLE INVESTIGATION REPORT NO. {CASE_NO}

1. DESCRIPTION OF IMMOVABLE PROPERTY:
All that piece and parcel of land/commercial property bearing Gat/CTS No. {SURVEY_GAT_NO}, admeasuring situated at Village/Taluka: {VILLAGE_TALUKA}, Registration Sub-District: {COURT_FORUM}, District: Pune.

2. PERIOD OF SEARCH:
We have conducted a thorough search of records in the office of Sub-Registrar of Assurances at {COURT_FORUM} for a continuous period of 30 (thirty) years from 1st January 1996 to 31st December 2026.

3. REVENUE & REGISTRATION RECORD FINDINGS:
(a) Search of Index-II registers reveals that the devolution of title from the predecessor-in-title to the present owner is lawful, continuous, and backed by registered conveyances and sanctioned mutation entries.
(b) Examination of Village Form 7/12 extracts and Property Card (CTS) records confirms that the land is freehold and not subject to any statutory fragmentation restrictions or tribal tenure (Sec 36A MLRC).
(c) No charge, registered mortgage, lis pendens, attachment order from civil or revenue courts, or public revenue encumbrance was found subsisting on the said property.

4. PUBLIC NOTICE:
Public notice inviting claims was published in two local newspapers ("Dainik Sakal" in Marathi and "The Indian Express" in English). The statutory 14-day notice period has elapsed and no objections or claims of any kind were received.

5. FINAL CERTIFICATE:
Based on the scrutiny of original deeds, mutation entries, Index-II search slips, and revenue records, we hereby certify that the Title of {CLIENT_NAME} to the scheduled property is CLEAR, MARKETABLE, FREE FROM ALL REASONABLE DOUBTS, AND UNENCUMBERED.

Issued on this {DATE} at Pune.

                                               For KOKANE ASSOCIATES
                                               _____________________________
                                               ADV. MANGESH KOKANE
                                               Managing Advocate
                                               Roll No: MAH/1829/2012`
  },
  {
    id: "newspaper_notice",
    title: "Public Notice of Title Due Diligence for Newspaper Publication",
    category: "Property & Conveyancing",
    statute: "Section 3 Transfer of Property Act, 1882 (Constructive Notice)",
    forum: "Public Notice (English & Marathi Newspapers)",
    description: "Public notice inviting adverse claims on immovable property within 14 days before conveyance.",
    templateText: `PUBLIC NOTICE
NOTICE IS HEREBY GIVEN that our client, {CLIENT_NAME}, intends to purchase/finance all that piece and parcel of land bearing Gat/CTS No. {SURVEY_GAT_NO}, situated at Village {VILLAGE_TALUKA}, admeasuring ________ sq. meters, owned by {OPPONENT_NAME}.

Any person, bank, or financial institution having any claim, right, title, interest, mortgage, charge, lien, maintenance claim, or agreement in respect of the said property is hereby required to submit their objection in writing along with documentary evidence to the undersigned within 14 (FOURTEEN) DAYS from the publication hereof.

If no claim is received within the stipulated period, it shall be deemed that the title is clear and unencumbered and all claims, if any, are waived.

Pune
Date: {DATE}                                   ADV. MANGESH KOKANE
                                               Kokane Associates, Advocates
                                               Chamber No. 14, Bar Association Bldg,
                                               Shivajinagar, Pune - 411005`
  },
  {
    id: "sale_deed",
    title: "Deed of Absolute Sale (Conveyance of Freehold Immovable Property)",
    category: "Property & Conveyancing",
    statute: "Section 54 Transfer of Property Act, 1882 · Registration Act, 1908",
    forum: "Office of the Sub-Registrar",
    description: "Full conveyance deed transferring title, physical possession, and indemnifying purchaser.",
    templateText: `DEED OF ABSOLUTE SALE
THIS DEED OF SALE is made on this {DATE} at Pune between:
{OPPONENT_NAME}, R/o: {OPPONENT_ADDRESS} (hereinafter called the VENDOR)
AND
{CLIENT_NAME}, R/o: {CLIENT_ADDRESS} (hereinafter called the PURCHASER).

WHEREAS the Vendor is the absolute legal owner of property bearing Gat/CTS No. {SURVEY_GAT_NO}, situated at {VILLAGE_TALUKA}, and has agreed to sell the same to the Purchaser for valuable consideration of ₹{CLAIM_AMOUNT}/-.

NOW THIS DEED WITNESSETH:
1. In consideration of the full payment of ₹{CLAIM_AMOUNT}/- received by the Vendor, the Vendor hereby conveys and transfers all rights, title, interest, and peaceful vacant possession to the Purchaser forever.
2. The Vendor covenants that the property is free from all encumbrances, charges, taxes, and lis pendens.

IN WITNESS WHEREOF the parties have signed on {DATE}.
VENDOR: ____________________                   PURCHASER: ____________________`
  },
  {
    id: "mutation_objection",
    title: "Objection to Disputed Mutation Entry under Sections 149 & 150 MLRC",
    titleMarathi: "फेरफार नोंद हरकत अर्ज (कलम १४९ व १५० महाराष्ट्र जमीन महसूल संहिता, १९६६)",
    category: "Land & Revenue",
    statute: "Sections 149 & 150, Maharashtra Land Revenue Code, 1966",
    forum: "Circle Officer / Tahsildar Revenue Court",
    forumMarathi: "मंडळ अधिकारी / तहसीलदार महसूल न्यायालय",
    description: "Objection challenging unauthorized mutation entry and lack of statutory service.",
    descriptionMarathi: "बेकायदेशीर फेरफार नोंदीविरुद्ध व कलम १५०(२) नोटीस न बजावल्याबाबत महसूल हरकत अर्ज.",
    templateText: `BEFORE THE HON'BLE CIRCLE OFFICER / TAHSILDAR AT {COURT_FORUM}
MUTATION DISPUTE PROCEEDING NO. {CASE_NO}

IN THE MATTER OF DISPUTED MUTATION ENTRY (FERFAR) NO. {FERFAR_NO}

OBJECTION UNDER SECTIONS 149 AND 150 OF THE MAHARASHTRA LAND REVENUE CODE, 1966

{CLIENT_NAME}
R/o: {CLIENT_ADDRESS}
... OBJECTOR

VERSUS

{OPPONENT_NAME}
R/o: {VILLAGE_TALUKA}
... APPLICANT / DISPUTED BENEFICIARY

The Objector above-named respectfully submits as under:

1. That the Objector is the co-owner and in actual physical cultivating possession of agricultural land bearing Gat No. {SURVEY_GAT_NO}, situated at Village: {VILLAGE_TALUKA}.

2. That the Applicant has fraudulently submitted an application for recording Mutation Entry No. {FERFAR_NO} in the Record of Rights on the alleged basis of an unregistered memorandum without disclosing the subsisting rights of the Objector.

3. GROUNDS OF OBJECTION:
(a) That no statutory notice under Section 150(2) MLRC was served upon the Objector who is an immediate interested co-sharer in continuous possession.
(b) That the Circle Officer's spot panchnama clearly reflects that physical possession is exclusively with the Objector.
(c) That a dispute regarding title is currently sub-judice before the competent Civil Court.

PRAYER:
(a) Disputed Mutation Entry No. {FERFAR_NO} be REJECTED and CANCELLED;
(b) The Record of Rights (7/12 extract) be maintained in status quo.

Pune
Date: {DATE}                                   Objector / Counsel`,
    templateTextMarathi: `मेहरबान मंडळ अधिकारी / तहसीलदार साहेब, {COURT_FORUM}
तक्रारी फेरफार चौकशी क्र. {CASE_NO}

विषय: वादग्रस्त फेरफार नोंद क्र. {FERFAR_NO} बाबत.

महाराष्ट्र जमीन महसूल संहिता, १९६६ चे कलम १४९ व १५० अन्वये हरकत अर्ज

अर्जदार / हरकतदार:
{CLIENT_NAME}
रा. {CLIENT_ADDRESS}
... हरकतदार

विरुद्ध

{OPPONENT_NAME}
रा. {VILLAGE_TALUKA}
... गैरअर्जदार

हरकतदार खालीलप्रमाणे सविनय नमूद करतो की:

१. मौजे {VILLAGE_TALUKA} येथील शेतजमीन गट क्र. {SURVEY_GAT_NO} ही हरकतदाराचे सहहिस्सा व प्रत्यक्ष वहिवाटीची वडिलोपार्जित मिळकत आहे.

२. गैरअर्जदाराने हरकतदाराचे कायदेशीर हक्क लपवून खोट्या माहितीच्या आधारे फेरफार नोंद क्र. {FERFAR_NO} दाखल करून घेतली आहे.

३. हरकतीची कारणे:
(अ) सदर फेरफार नोंदवताना हरकतदारास महाराष्ट्र जमीन महसूल संहितेचे कलम १५०(२) अन्वये कोणतीही कायदेशीर नोटीस बजावण्यात आलेली नाही.
(ब) जागेवर प्रत्यक्ष पंचनामा केला असता मिळकतीचा कब्जा व वहिवाट केवळ हरकतदाराकडेच आहे.
(क) सदर मिळकतीबाबत दिवाणी न्यायालयात मालकी हक्काचा वाद प्रलंबित आहे.

प्रार्थना:
(अ) वादग्रस्त फेरफार नोंद क्र. {FERFAR_NO} नामंजूर व रद्दबातल करण्यात यावी;
(ब) ७/१२ उताऱ्यामध्ये जैसे थे परिस्थिती ठेवण्यात यावी.

पुणे
दिनांक: {DATE}                                   हरकतदार / विधीज्ञ`
  },
  {
    id: "rts_appeal",
    title: "RTS Revenue Appeal Memo under Section 247 MLRC",
    category: "Land & Revenue",
    statute: "Section 247, Maharashtra Land Revenue Code, 1966",
    forum: "Sub-Divisional Officer (SDO) / District Collector Revenue Court",
    description: "Appellate revenue memo challenging erroneous mutation order passed by Tahsildar.",
    templateText: `IN THE COURT OF THE SUB-DIVISIONAL OFFICER (SDO) AT {COURT_FORUM}
RTS APPEAL NO. {CASE_NO} OF 2026

{CLIENT_NAME} ... APPELLANT
VERSUS
{OPPONENT_NAME} ... RESPONDENT

MEMO OF APPEAL UNDER SECTION 247 OF THE MAHARASHTRA LAND REVENUE CODE, 1966

The Appellant appeals against the impugned order dated ________ passed by the Tahsildar certifying disputed Mutation Entry No. {FERFAR_NO} on the following grounds:
1. The impugned order is contrary to law and revenue circulars.
2. No opportunity of hearing was afforded to the Appellant in violation of natural justice.

PRAYER:
That the impugned order be set aside and the mutation entry be quashed.

Pune
Date: {DATE}                                   Advocate for Appellant`
  },
  {
    id: "mojani_application",
    title: "Application for Demarcation & Mojani before Taluka Land Records",
    category: "Land & Revenue",
    statute: "Section 135 MLRC, 1966 · Land Records Manual",
    forum: "Deputy Superintendent of Land Records (DYSLR / DILR)",
    description: "Application for spot boundary survey and measurement of agricultural / CTS plot.",
    templateText: `TO,
THE DEPUTY SUPERINTENDENT OF LAND RECORDS (DYSLR / DILR),
TALUKA: {VILLAGE_TALUKA}, DISTRICT: PUNE

SUB: APPLICATION FOR CADASTRAL DEMARCATION AND MEASUREMENT (MOJANI) OF GAT NO. {SURVEY_GAT_NO}

Applicant: {CLIENT_NAME}, R/o: {CLIENT_ADDRESS}

Sir,
I am the registered holder of land bearing Gat No. {SURVEY_GAT_NO} situated at Village {VILLAGE_TALUKA}. Due to boundary encroachment threats from adjoining holders, I request urgent spot survey and demarcation.

Challan fee of ₹________ has been deposited under Head 0029.

Pune
Date: {DATE}                                   Applicant Signature`
  },
  {
    id: "notice_138_ni",
    title: "Statutory Demand Notice under Section 138 Negotiable Instruments Act",
    category: "Notices & Affidavits",
    statute: "Section 138 & 142, Negotiable Instruments Act, 1881",
    forum: "Pre-Litigation Statutory Demand (Court of JMFC)",
    description: "Statutory 15-day notice on dishonour of cheque for insufficient funds before filing complaint.",
    templateText: `KOKANE ASSOCIATES
ADVOCATES & LEGAL CONSULTANTS
Chamber No. 14, Bar Association Building, District Court, Shivajinagar, Pune - 411005

REGD. A.D. / SPEED POST
LEGAL DEMAND NOTICE UNDER SECTION 138 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881

Date: {DATE}

To,
{OPPONENT_NAME}
{OPPONENT_ADDRESS}

Under instructions from our client, {CLIENT_NAME}, residing at {CLIENT_ADDRESS}, we hereby address this statutory demand notice to you as follows:

1. That in discharge of your legally enforceable liability towards our client, you issued Cheque No. ________ dated ________ for an amount of ₹{CLAIM_AMOUNT}/- drawn on your account.

2. That our client presented the said cheque for encashment, but the same was dishonoured and returned unpaid with bank memo remarks: "FUNDS INSUFFICIENT" on ________.

3. YOU ARE HEREBY CALLED UPON to pay the said cheque amount of ₹{CLAIM_AMOUNT}/- to our client within 15 (FIFTEEN) DAYS of receipt of this notice, failing which criminal prosecution will be initiated against you under Section 138 NI Act before the Hon'ble JMFC Court at Pune.

                                               ADV. MANGESH KOKANE
                                               Advocate for Complainant`
  },
  {
    id: "notice_specific_perf",
    title: "Legal Notice for Specific Performance of Agreement of Sale",
    category: "Notices & Affidavits",
    statute: "Section 16(c), Specific Relief Act, 1963",
    forum: "Pre-Litigation Notice",
    description: "Calling upon vendor to accept balance consideration and execute registered sale deed.",
    templateText: `LEGAL NOTICE FOR SPECIFIC PERFORMANCE OF AGREEMENT OF SALE

Date: {DATE}
To: {OPPONENT_NAME}, R/o: {OPPONENT_ADDRESS}

Under instructions from our client, {CLIENT_NAME}, we state that you entered into an Agreement of Sale dated ________ in respect of Gat No. {SURVEY_GAT_NO} at {VILLAGE_TALUKA}.

Our client has always been and continues to be ready and willing to perform their obligations by paying the balance consideration of ₹{CLAIM_AMOUNT}/-.

YOU ARE CALLED UPON to intimate the date of your presence before the Sub-Registrar within 15 days to execute the Sale Deed, failing which a Special Civil Suit for Specific Performance will be filed at your risk and cost.

                                               ADV. MANGESH KOKANE`
  },
  {
    id: "service_affidavit",
    title: "Affidavit of Service of Court Notice by Registered Post AD",
    category: "Notices & Affidavits",
    statute: "Order 5 Rule 9(5), Code of Civil Procedure, 1908",
    forum: "Civil / Criminal Court",
    description: "Proof of delivery of summons/notice via India Post consignment tracking.",
    templateText: `IN THE COURT OF {COURT_FORUM}
CASE NO. {CASE_NO} OF 2026

{CLIENT_NAME} ... APPLICANT / PLAINTIFF
VERSUS
{OPPONENT_NAME} ... RESPONDENT / DEFENDANT

AFFIDAVIT OF SERVICE BY REGISTERED POST A.D.

I, {CLIENT_NAME}, do hereby state on solemn affirmation that on {DATE}, I dispatched the court notice along with copy of application to the Respondent at {OPPONENT_ADDRESS} via Registered Post AD Consignment No. ________.

As per the official India Post tracking report (annexed as Exhibit A), the said notice was duly delivered on ________.

Pune
Date: {DATE}                                   DEPONENT`
  },
  {
    id: "surety_affidavit",
    title: "Solvent Local Surety Affidavit & Verification Memo",
    category: "Criminal & Bail",
    statute: "Sections 441 & 446 CrPC, 1973 / Section 486 BNSS, 2023",
    forum: "Sessions Court / Magistrate Court",
    description: "Affidavit by solvent local surety guaranteeing appearance of accused on bail.",
    templateText: `IN THE COURT OF {COURT_FORUM}
BAIL APPLN NO. {CASE_NO} OF 2026

IN THE MATTER OF: {CLIENT_NAME} (ACCUSED)
CRIME NO. {FIR_NUMBER} OF {POLICE_STATION}

AFFIDAVIT OF SOLVENT LOCAL SURETY

I, _________________________, age ___ years, occupation: ________, residing at Pune, do hereby solemnly affirm that:
1. I am standing as surety for Accused {CLIENT_NAME} for bail amount of ₹50,000/-.
2. I am solvent to the extent of said amount and hold immovable property / fixed deposit at Pune.
3. I undertake to produce the accused before this Hon'ble Court on every date of hearing.

Pune
Date: {DATE}                                   SURETY SIGNATURE`
  },
  {
    id: "notary_declaration",
    title: "General Notary Declaration Affidavit (Name Discrepancy / Identity)",
    category: "Notices & Affidavits",
    statute: "Notaries Act, 1952 · Oaths Act, 1969",
    forum: "Public Notary / Executive Magistrate",
    description: "Declaration confirming one and same person despite minor spelling variations in revenue/title deeds.",
    templateText: `AFFIDAVIT / DECLARATION OF IDENTITY

I, {CLIENT_NAME}, age ___ years, residing at {CLIENT_ADDRESS}, do solemnly declare:
1. That my correct name as per Aadhaar Card is {CLIENT_NAME}.
2. That in release deed dated ________, my name was inadvertently typed with minor spelling variation.
3. I declare that both names refer to one and the same person, i.e. myself.

Pune
Date: {DATE}                                   DEPONENT / CLIENT`
  }
];

