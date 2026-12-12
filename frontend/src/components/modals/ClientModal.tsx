import React, { useState } from "react";
import { AlertCircle, Archive, Building, Check, FileText, Globe, Mail, MapPin, Phone, ShieldCheck, User, Users, X } from "lucide-react";
import type { ApiClient } from "../../lib/api";
import { validateClientFields, type ClientValidationErrors } from "../../utils/validators";

type ClientTab = "profile" | "kyc" | "address" | "chamber";

export function ClientModal({
  initial,
  onClose,
  onSave
}: {
  initial: ApiClient | null;
  onClose: () => void;
  onSave: (initial: ApiClient | null, draft: Partial<ApiClient>) => void;
}) {
  const [activeTab, setActiveTab] = useState<ClientTab>("profile");

  // Profile & Contact
  const [name, setName] = useState(initial?.name || "");
  const [clientType, setClientType] = useState(initial?.client_type || "individual");
  const [phone, setPhone] = useState(initial?.phone || "");
  const [email, setEmail] = useState(initial?.email || "");
  const [lang, setLang] = useState(initial?.preferred_language || "English");
  const [status, setStatus] = useState(initial?.status || "active");

  // Statutory KYC & Tax
  const [panNumber, setPanNumber] = useState(initial?.pan_number || "");
  const [aadhaarNumber, setAadhaarNumber] = useState(initial?.aadhaar_number || "");
  const [gstin, setGstin] = useState(initial?.gstin || "");

  // Territorial Address & Jurisdiction
  const [address, setAddress] = useState(initial?.address || "");
  const [city, setCity] = useState(initial?.city || "");
  const [state, setState] = useState(initial?.state || "Maharashtra");
  const [pincode, setPincode] = useState(initial?.pincode || "");

  // Chamber Records & Representation
  const [emergencyContact, setEmergencyContact] = useState(initial?.emergency_contact || "");
  const [physicalFileLocation, setPhysicalFileLocation] = useState(initial?.physical_file_location || "");
  const [notes, setNotes] = useState(initial?.notes || "");
  const [errors, setErrors] = useState<ClientValidationErrors>({});

  const validateOnChange = (updates: { name?: string; phone?: string; email?: string; panNumber?: string; aadhaarNumber?: string; pincode?: string; gstin?: string }) => {
    const errs = validateClientFields({
      name: updates.name !== undefined ? updates.name : name,
      phone: updates.phone !== undefined ? updates.phone : phone,
      email: updates.email !== undefined ? updates.email : email,
      pan_number: updates.panNumber !== undefined ? updates.panNumber : panNumber,
      aadhaar_number: updates.aadhaarNumber !== undefined ? updates.aadhaarNumber : aadhaarNumber,
      pincode: updates.pincode !== undefined ? updates.pincode : pincode,
      gstin: updates.gstin !== undefined ? updates.gstin : gstin
    });
    setErrors(errs);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors = validateClientFields({
      name,
      phone,
      email,
      pan_number: panNumber,
      aadhaar_number: aadhaarNumber,
      pincode,
      gstin
    });
    setErrors(fieldErrors);

    if (Object.keys(fieldErrors).length > 0) {
      if (fieldErrors.name || fieldErrors.phone || fieldErrors.email) {
        setActiveTab("profile");
      } else if (fieldErrors.pan_number || fieldErrors.aadhaar_number || fieldErrors.gstin) {
        setActiveTab("kyc");
      } else if (fieldErrors.pincode) {
        setActiveTab("address");
      }
      return;
    }

    onSave(initial, {
      name: name.trim(),
      client_type: clientType,
      phone: phone.trim() || null,
      email: email.trim() || null,
      preferred_language: lang,
      status: status as any,
      pan_number: panNumber.trim().toUpperCase() || null,
      aadhaar_number: aadhaarNumber.trim() || null,
      gstin: gstin.trim().toUpperCase() || null,
      address: address.trim() || null,
      city: city.trim() || null,
      state: state.trim() || "Maharashtra",
      pincode: pincode.trim() || null,
      emergency_contact: emergencyContact.trim() || null,
      physical_file_location: physicalFileLocation.trim() || null,
      notes: notes.trim() || null
    });
  };

  const tabs: { key: ClientTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      key: "profile",
      label: "Profile & Contact",
      icon: <User size={14} />,
      badge: errors.name || errors.phone || errors.email ? "⚠️" : undefined
    },
    {
      key: "kyc",
      label: "Statutory KYC",
      icon: <ShieldCheck size={14} />,
      badge: errors.pan_number || errors.aadhaar_number || errors.gstin ? "⚠️" : (panNumber || aadhaarNumber ? "✓" : undefined)
    },
    {
      key: "address",
      label: "Territorial Address",
      icon: <MapPin size={14} />,
      badge: errors.pincode ? "⚠️" : (city ? city : undefined)
    },
    {
      key: "chamber",
      label: "Chamber Archive",
      icon: <Archive size={14} />,
      badge: physicalFileLocation ? "Indexed" : undefined
    }
  ];

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div
        className="task-modal"
        style={{
          background: "white",
          borderRadius: 12,
          width: "min(640px, 95vw)",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          zIndex: 100,
          position: "relative",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
          overflow: "hidden"
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "18px 24px 14px",
            borderBottom: "1px solid var(--app-border)"
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--app-ink)" }}>
              {initial ? `Edit Client Profile — ${initial.name}` : "Register New Client"}
            </h2>
            <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--app-muted)" }}>
              {initial
                ? "Update legal representation, statutory KYC, territorial jurisdiction, and chamber records."
                : "Record client identity, contact information, Indian tax numbers, and chamber archiving details."}
            </p>
          </div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: "flex",
            gap: 4,
            padding: "8px 24px",
            background: "var(--app-canvas)",
            borderBottom: "1px solid var(--app-border)",
            overflowX: "auto"
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--app-teal)" : "var(--app-slate)",
                  background: active ? "white" : "transparent",
                  border: active ? "1px solid var(--app-border)" : "1px solid transparent",
                  borderRadius: 6,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.15s ease"
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    style={{
                      fontSize: 10,
                      background: active ? "var(--app-teal-soft)" : "#e2e8f0",
                      color: active ? "var(--app-teal)" : "var(--app-slate)",
                      padding: "1px 6px",
                      borderRadius: 10,
                      fontWeight: 600
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Form */}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "grid", gap: 14 }}>
            {/* TAB 1: Profile & Contact */}
            {activeTab === "profile" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 12 }}>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>Full Name / Litigant Title *</span>
                    <input
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        validateOnChange({ name: e.target.value });
                      }}
                      placeholder="e.g. Ramesh Govind Deshmukh"
                      style={{
                        height: 38,
                        border: errors.name ? "1.5px solid #ef4444" : undefined,
                        background: errors.name ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.name && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.name}
                      </span>
                    )}
                  </label>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>Client Entity Type</span>
                    <select
                      value={clientType}
                      onChange={(e) => setClientType(e.target.value)}
                      style={{ height: 38 }}
                    >
                      <option value="individual">Individual</option>
                      <option value="corporate">Corporate / Company</option>
                      <option value="partnership">Partnership / LLP</option>
                      <option value="trust">Trust / Society</option>
                    </select>
                  </label>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label>
                    <span style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 600, fontSize: 12 }}>
                      <Phone size={13} style={{ color: "var(--app-teal)" }} /> Primary Phone
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        validateOnChange({ phone: e.target.value });
                      }}
                      placeholder="+91 98220 00000"
                      style={{
                        height: 38,
                        border: errors.phone ? "1.5px solid #ef4444" : undefined,
                        background: errors.phone ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.phone ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.phone}
                      </span>
                    ) : (
                      <small style={{ color: "var(--app-muted)", fontSize: 11 }}>10-12 digit Indian mobile / landline</small>
                    )}
                  </label>
                  <label>
                    <span style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 600, fontSize: 12 }}>
                      <Mail size={13} style={{ color: "var(--app-teal)" }} /> Email Address
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        validateOnChange({ email: e.target.value });
                      }}
                      placeholder="client@example.com"
                      style={{
                        height: 38,
                        border: errors.email ? "1.5px solid #ef4444" : undefined,
                        background: errors.email ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.email && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.email}
                      </span>
                    )}
                  </label>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label>
                    <span style={{ display: "flex", alignItems: "center", gap: 5, fontWeight: 600, fontSize: 12 }}>
                      <Globe size={13} style={{ color: "var(--app-teal)" }} /> Preferred Communication Language
                    </span>
                    <select value={lang} onChange={(e) => setLang(e.target.value)} style={{ height: 38 }}>
                      <option value="English">English</option>
                      <option value="Marathi">Marathi (मराठी)</option>
                      <option value="Hindi">Hindi (हिंदी)</option>
                    </select>
                  </label>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>Retainer / Relationship Status</span>
                    <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ height: 38 }}>
                      <option value="active">Active (Current Retainer/Litigation)</option>
                      <option value="prospective">Prospective (Intake/Enquiry)</option>
                      <option value="archived">Archived (Closed/Inactive)</option>
                    </select>
                  </label>
                </div>
              </>
            )}

            {/* TAB 2: Statutory KYC & Tax Compliance */}
            {activeTab === "kyc" && (
              <>
                <div style={{ background: "#f8fbfb", padding: "10px 14px", borderRadius: 8, border: "1px solid #e0f2fe", fontSize: 12, color: "var(--app-slate)", lineHeight: 1.5 }}>
                  <strong style={{ color: "var(--app-teal)" }}>Statutory Compliance for Indian Courts & Tribunals:</strong> Permanent Account Number (PAN), Aadhaar, and GSTIN are required for vakalatnama filings, property conveyancing, and invoice GST compliance.
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>Income Tax PAN</span>
                    <input
                      value={panNumber}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setPanNumber(val);
                        validateOnChange({ panNumber: val });
                      }}
                      placeholder="e.g. ABCDE1234F"
                      maxLength={10}
                      style={{
                        height: 38,
                        fontFamily: "monospace",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        border: errors.pan_number ? "1.5px solid #ef4444" : undefined,
                        background: errors.pan_number ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.pan_number ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.pan_number}
                      </span>
                    ) : (
                      <small style={{ color: "var(--app-muted)", fontSize: 11 }}>10-character alphanumeric Indian PAN</small>
                    )}
                  </label>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>Aadhaar / Government ID</span>
                    <input
                      value={aadhaarNumber}
                      onChange={(e) => {
                        setAadhaarNumber(e.target.value);
                        validateOnChange({ aadhaarNumber: e.target.value });
                      }}
                      placeholder="e.g. 1234 5678 9012"
                      style={{
                        height: 38,
                        fontFamily: "monospace",
                        border: errors.aadhaar_number ? "1.5px solid #ef4444" : undefined,
                        background: errors.aadhaar_number ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.aadhaar_number ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.aadhaar_number}
                      </span>
                    ) : (
                      <small style={{ color: "var(--app-muted)", fontSize: 11 }}>12-digit Aadhaar / Passport / Voter ID</small>
                    )}
                  </label>
                </div>

                <label>
                  <span style={{ fontWeight: 600, fontSize: 12 }}>GSTIN Identification (Corporate / Commercial)</span>
                  <input
                    value={gstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setGstin(val);
                      validateOnChange({ gstin: val });
                    }}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    maxLength={15}
                    style={{
                      height: 38,
                      fontFamily: "monospace",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      border: errors.gstin ? "1.5px solid #ef4444" : undefined,
                      background: errors.gstin ? "#fff5f5" : undefined
                    }}
                  />
                  {errors.gstin ? (
                    <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                      <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.gstin}
                    </span>
                  ) : (
                    <small style={{ color: "var(--app-muted)", fontSize: 11 }}>15-character GST identification number for GST tax bills</small>
                  )}
                </label>
              </>
            )}

            {/* TAB 3: Territorial Address & Jurisdiction */}
            {activeTab === "address" && (
              <>
                <label>
                  <span style={{ fontWeight: 600, fontSize: 12 }}>Premises & Street Address</span>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Flat 402, Shivajinagar Residency, FC Road, Shivajinagar"
                    style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 13, resize: "vertical" }}
                  />
                  <small style={{ color: "var(--app-muted)", fontSize: 11 }}>Full postal address for judicial summons and territorial jurisdiction notices</small>
                </label>

                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 12 }}>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>City / Taluka</span>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Pune"
                      style={{ height: 38 }}
                    />
                  </label>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>State</span>
                    <input
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="e.g. Maharashtra"
                      style={{ height: 38 }}
                    />
                  </label>
                  <label>
                    <span style={{ fontWeight: 600, fontSize: 12 }}>PIN Code</span>
                    <input
                      value={pincode}
                      onChange={(e) => {
                        setPincode(e.target.value);
                        validateOnChange({ pincode: e.target.value });
                      }}
                      placeholder="411005"
                      maxLength={6}
                      style={{
                        height: 38,
                        border: errors.pincode ? "1.5px solid #ef4444" : undefined,
                        background: errors.pincode ? "#fff5f5" : undefined
                      }}
                    />
                    {errors.pincode ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                        <AlertCircle size={12} style={{ flexShrink: 0 }} /> {errors.pincode}
                      </span>
                    ) : (
                      <small style={{ color: "var(--app-muted)", fontSize: 11 }}>6-digit Indian postal code</small>
                    )}
                  </label>
                </div>
              </>
            )}

            {/* TAB 4: Chamber Records & Representation */}
            {activeTab === "chamber" && (
              <>
                {/* Physical File Location in Rack */}
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 12 }}>
                    <Archive size={14} style={{ color: "var(--app-teal)" }} />
                    Physical File Location in Rack
                  </span>
                  <input
                    value={physicalFileLocation}
                    onChange={(e) => setPhysicalFileLocation(e.target.value)}
                    placeholder="e.g. Chamber Red Compactor · Rack A-04 · Shelf 2 · Bundle #108"
                    style={{ height: 38, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)" }}
                  />
                  <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                    Chamber compactor/rack/shelf/bundle identifier for physical case documents & paper brief.
                  </small>
                </label>

                {/* Emergency Contact / Authorized Rep */}
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 12 }}>
                    <Users size={14} style={{ color: "var(--app-teal)" }} />
                    Authorized Representative / Emergency Contact
                  </span>
                  <input
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="e.g. Smt. Sunita Deshmukh (Wife, +91 98220 12345)"
                    style={{ height: 38, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)" }}
                  />
                  <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                    Authorized attorney-in-fact, family member, or company legal officer contact.
                  </small>
                </label>

                {/* Chamber Intake & Dispute Background Notes */}
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 12 }}>
                    <FileText size={14} style={{ color: "var(--app-teal)" }} />
                    Chamber Intake & Dispute Background Notes
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Client referred by Adv. Shinde. Initial conflict check cleared on 12 Nov. Title search required for Haveli parcel."
                    style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, lineHeight: 1.5, resize: "vertical" }}
                  />
                  <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                    Internal chamber observations, referral source, dispute summary, or conflict clearance history.
                  </small>
                </label>
              </>
            )}
          </div>

          {/* Modal Footer */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "14px 24px",
              background: "#fafbfc",
              borderTop: "1px solid var(--app-border)"
            }}
          >
            <div style={{ display: "flex", gap: 6 }}>
              {activeTab !== "profile" && (
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={() => {
                    if (activeTab === "kyc") setActiveTab("profile");
                    else if (activeTab === "address") setActiveTab("kyc");
                    else if (activeTab === "chamber") setActiveTab("address");
                  }}
                >
                  ← Previous
                </button>
              )}
              {activeTab !== "chamber" && (
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={() => {
                    if (activeTab === "profile") setActiveTab("kyc");
                    else if (activeTab === "kyc") setActiveTab("address");
                    else if (activeTab === "address") setActiveTab("chamber");
                  }}
                >
                  Next Tab →
                </button>
              )}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className="secondary-button" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="primary-button"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Check size={14} />
                {initial ? "Save changes" : "Add client"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
