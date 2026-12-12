/**
 * Indian Legal & Statutory Entity Validators
 * For Chambers Practice OS (PAN, Aadhaar, GSTIN, Phone, PIN Code, Email)
 */

export interface ValidationResult {
  isValid: boolean;
  error: string | null;
}

export function validatePhone(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim();
  if (/[a-zA-Z]/.test(raw)) {
    return "Phone number cannot contain letters (e.g. invalid trailing characters)";
  }
  const digitsOnly = raw.replace(/\D/g, "");
  if (digitsOnly.length < 10) {
    return `Phone number too short (${digitsOnly.length}/10 digits minimum)`;
  }
  if (digitsOnly.length > 13) {
    return `Phone number too long (${digitsOnly.length} digits, max 12 with +91)`;
  }
  return null;
}

export function validatePan(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim().toUpperCase();
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  if (!panRegex.test(raw)) {
    return "Invalid PAN. Format must be 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)";
  }
  return null;
}

export function validateAadhaar(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim();

  // 12-digit Aadhaar (allowing spaces or hyphens)
  const digits = raw.replace(/\s|-/g, "");
  if (/^\d{12}$/.test(digits)) {
    return null;
  }

  // Passport (1 letter + 7 digits)
  if (/^[A-Z][0-9]{7}$/i.test(raw)) {
    return null;
  }

  // Voter ID / EPIC (3 letters + 7 digits)
  if (/^[A-Z]{3}[0-9]{7}$/i.test(raw)) {
    return null;
  }

  // Otherwise invalid
  if (/[a-zA-Z]/.test(raw)) {
    return "Invalid Gov ID. Aadhaar must be 12 numeric digits (no letters allowed, e.g. 9876 5432 1098)";
  }
  return `Invalid Aadhaar length (${digits.length}/12 digits required)`;
}

export function validatePincode(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim();
  if (/[a-zA-Z]/.test(raw)) {
    return "PIN code cannot contain letters";
  }
  const pincodeRegex = /^[1-9][0-9]{5}$/;
  if (!pincodeRegex.test(raw)) {
    return "Invalid Indian PIN code. Must be 6 digits (e.g. 411005)";
  }
  return null;
}

export function validateEmail(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(raw)) {
    return "Invalid email format (e.g. rohan.deshmukh@example.com)";
  }
  return null;
}

export function validateGstin(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  const raw = value.trim().toUpperCase();
  if (raw === "N/A" || raw === "NA" || raw === "NONE" || raw === "NON-GST") {
    return null;
  }
  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstinRegex.test(raw)) {
    return "Invalid GSTIN format. Must be 15 chars (e.g. 27ABCDE1234F1Z5) or 'N/A'";
  }
  return null;
}

export interface ClientValidationErrors {
  name?: string;
  phone?: string;
  email?: string;
  pan_number?: string;
  aadhaar_number?: string;
  pincode?: string;
  gstin?: string;
}

export function validateClientFields(data: {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  pan_number?: string | null;
  aadhaar_number?: string | null;
  pincode?: string | null;
  gstin?: string | null;
}): ClientValidationErrors {
  const errors: ClientValidationErrors = {};
  if (data.name !== undefined && (!data.name || !data.name.trim())) {
    errors.name = "Client name is required";
  }
  const phoneErr = validatePhone(data.phone);
  if (phoneErr) errors.phone = phoneErr;

  const emailErr = validateEmail(data.email);
  if (emailErr) errors.email = emailErr;

  const panErr = validatePan(data.pan_number);
  if (panErr) errors.pan_number = panErr;

  const aadhaarErr = validateAadhaar(data.aadhaar_number);
  if (aadhaarErr) errors.aadhaar_number = aadhaarErr;

  const pincodeErr = validatePincode(data.pincode);
  if (pincodeErr) errors.pincode = pincodeErr;

  const gstinErr = validateGstin(data.gstin);
  if (gstinErr) errors.gstin = gstinErr;

  return errors;
}
