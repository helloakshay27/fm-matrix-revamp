// @ts-nocheck
// Authentication utility functions
import posthog from "posthog-js";
import { unwrap } from "@/utils/responseCrypto";
export interface User {
  id: number;
  email: string;
  firstname: string;

  lastname: string;
  mobile?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
  country_code?: string;
  spree_api_key?: string;
  is_login?: boolean;
  access_token?: string;
  is_vendor?: boolean;
  is_customer?: boolean;
  supplier_id?: number;
  number_verified?: number | boolean;
  web_enabled?: boolean | null;
  company_id?: number;
  lock_role?: {
    id: number;
    name: string;
    display_name: string;
    access_level: any;
    access_to: any;
    company_id: number;
    active: number;
    created_at: string;
    updated_at: string;
    permissions_hash: string;
    user_id: number;
    phases: any;
    modules: string[];
    role_for: string;
  };
  user_type?: string;
  user_roster_id?: number;
  designation?: string;
}

export interface LoginResponse {
  id: number;
  email: string;
  firstname: string;
  lastname: string;
  access_token: string;
  is_vendor?: boolean;
  is_customer?: boolean;
  supplier_id?: number;
  designation?: string;
  verified?: boolean; // OTP verification status
  mobile?: string;
  latitude?: number;
  longitude?: number;
  country_code?: string;
  spree_api_key?: string;
  number_verified?: number | boolean;
  lock_role?: {
    id: number;
    name: string;
    display_name: string;
    access_level: any;
    access_to: any;
    company_id: number;
    active: number;
    created_at: string;
    updated_at: string;
    permissions_hash: string;
    user_id: number;
    phases: any;
    modules: string[];
    role_for: string;
  };
}

export interface OTPResponse {
  code: number;
  message: string;
  otp?: string; // For development/testing
}

export interface Organization {
  id: number;
  name: string;
  active: boolean;
  domain: string;
  sub_domain: string;
  logo?: {
    url: string;
  };
  backend_url?: string;
  backend_domain?: string;
  // The API sends this as a JSON object, but some endpoints return it as a
  // stringified blob — `savePatmBcLinked` handles both.
  other_config?: Record<string, any> | string | null;
}

// Local storage keys
export const AUTH_KEYS = {
  USER: "user",
  TOKEN: "token",
  TEMP_PHONE: "temp_phone",
  TEMP_EMAIL: "temp_email",
  BASE_URL: "baseUrl",
  PATM_BC_LINKED: "patm_bc_linked",
} as const;

// ── PATM ↔ Business Compass linkage flag ──
// Persisted at organization-select time so feature gating does not need to
// re-fetch the organization. Always written as the string "true" / "false" so a
// missing key can be told apart from an explicit false.
export const savePatmBcLinked = (org: Organization | null | undefined): boolean => {
  let config: any = org?.other_config ?? null;
  if (typeof config === "string") {
    try {
      config = JSON.parse(config);
    } catch {
      config = null;
    }
  }
  const raw = config?.patm_bc_linked;
  // The API sends "true"/"false" as strings; accept real booleans too.
  const linked = raw === true || String(raw).toLowerCase() === "true";
  localStorage.setItem(AUTH_KEYS.PATM_BC_LINKED, String(linked));
  return linked;
};

export const isPatmBcLinked = (): boolean =>
  localStorage.getItem(AUTH_KEYS.PATM_BC_LINKED) === "true";

// Save user data to localStorage
export const saveUser = (user: User): void => {
  localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(user));
};

// Get user data from localStorage
export const getUser = (): User | null => {
  const userStr = localStorage.getItem(AUTH_KEYS.USER);
  return userStr ? JSON.parse(userStr) : null;
};

// Save auth token to localStorage
export const saveToken = (token: string): void => {
  localStorage.setItem(AUTH_KEYS.TOKEN, token);
};

// Get auth token from localStorage
export const getToken = (): string | null => {
  return localStorage.getItem(AUTH_KEYS.TOKEN);
};

/**
 * Normalize a base URL - removes duplicate protocols and ensures clean format
 * Handles cases like:
 * - "https://https//domain.com" -> "https://domain.com"
 * - "https://domain.com" -> "https://domain.com"
 * - "domain.com" -> "https://domain.com"
 * - "http://domain.com" -> "https://domain.com"
 */
export const normalizeBaseUrl = (url: string): string => {
  if (!url) return "";

  // Remove any leading/trailing whitespace
  let normalized = url.trim();

  // Remove any duplicate https:// or http:// patterns (e.g., "https://https//")
  normalized = normalized.replace(/^(https?:\/\/)+/gi, "");

  // Also handle cases like "https//" (missing colon)
  normalized = normalized.replace(/^https\/\//gi, "");
  normalized = normalized.replace(/^http\/\//gi, "");

  // Remove any remaining leading slashes
  normalized = normalized.replace(/^\/+/, "");

  // Ensure https:// prefix
  return `https://${normalized}`;
};

/**
 * Strip protocol from URL - returns just the domain
 * Used for localStorage compatibility with legacy code that adds https:// manually
 */
export const stripProtocol = (url: string): string => {
  if (!url) return "";
  return url
    .trim()
    .replace(/^(https?:\/\/)+/gi, "")
    .replace(/^\/+/, "");
};

// Save base URL to localStorage (WITHOUT protocol for backward compatibility)
// Many existing files read from localStorage and add https:// manually
export const saveBaseUrl = (baseUrl: string): void => {
  // Store without protocol so legacy code that adds https:// won't double it
  const domainOnly = stripProtocol(normalizeBaseUrl(baseUrl));
  localStorage.setItem(AUTH_KEYS.BASE_URL, domainOnly);
};

// Get base URL from localStorage WITH https:// prefix
// Use this for new code that expects full URL
export const getBaseUrl = (): string | null => {
  const savedUrl = localStorage.getItem(AUTH_KEYS.BASE_URL);
  if (!savedUrl) return null;

  // Add https:// prefix if not present
  return savedUrl.startsWith("http") ? savedUrl : `https://${savedUrl}`;
};

/**
 * Get base URL from localStorage WITHOUT protocol
 * For compatibility with code that adds https:// manually
 */
export const getBaseUrlDomain = (): string | null => {
  const savedUrl = localStorage.getItem(AUTH_KEYS.BASE_URL);
  if (!savedUrl) return null;
  return stripProtocol(savedUrl);
};

// Customer users are locked to a single page (see CustomerRouteGuard)
export const CUSTOMER_USER_ROUTE = "/customer-user";

export const isCustomerUser = (): boolean => {
  if (!getToken()) return false;
  return getUser()?.is_customer === true;
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  const user = getUser();
  const token = getToken();
  return !!(user && token);
};

// Fetch lock account and store lock_account_id in localStorage
export const fetchLockAccount = async (): Promise<void> => {
  try {
    const baseUrl = localStorage.getItem(AUTH_KEYS.BASE_URL);
    const token = localStorage.getItem(AUTH_KEYS.TOKEN);

    if (!baseUrl || !token) return;

    const base = normalizeBaseUrl(baseUrl);
    const url = `${base.replace(/\/+$/, "")}/get_lock_account.json`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) return;

    const data = await response.json();
    if (data?.lock_account?.id) {
      localStorage.setItem("lock_account_id", String(data.lock_account.id));
    }
  } catch {
    // Silently fail - lock_account_id is not critical for app to function
  }
};

// Notify the backend of logout (VAPT Web-5.14/5.24: session must be
// invalidated server-side, not just cleared client-side). Best-effort —
// must be called before clearAuth() removes the token it needs.
export const logoutUser = async (): Promise<void> => {
  try {
    const baseUrl = localStorage.getItem(AUTH_KEYS.BASE_URL);
    const token = localStorage.getItem(AUTH_KEYS.TOKEN);
    if (!baseUrl || !token) return;

    const base = normalizeBaseUrl(baseUrl);
    const url = `${base.replace(/\/+$/, "")}/logout.json`;

    await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Silently fail - client-side state is cleared regardless via clearAuth()
  }
};

// Clear all auth data
export const clearAuth = (): void => {
  localStorage.removeItem(AUTH_KEYS.USER);
  localStorage.removeItem(AUTH_KEYS.TOKEN);
  localStorage.removeItem(AUTH_KEYS.TEMP_PHONE);
  localStorage.removeItem(AUTH_KEYS.TEMP_EMAIL);
  localStorage.removeItem(AUTH_KEYS.BASE_URL);
  localStorage.clear();
  posthog.reset();
};
const hostname = window.location.hostname;

const isOmanSite = hostname.includes("oig.gophygital.work");
const isViSite =
  hostname.includes("web.gophygital.work") ||
  hostname.includes("lockated.gophygital.work") ||
  hostname.includes("community.gophygital.work")

const isViUatSite = hostname === "vi-uat.gophygital.work";

const isViLiveSite = hostname === ("vi-web.gophygital.work")

// OTP verify / resend: Vi UAT has its own API host; every other site uses live-api.
export const getViOtpApiBase = () =>
  isViUatSite ? "https://vi-uat-api.gophygital.work" : "https://live-api.gophygital.work";

const isFmSite =
  hostname === "fm-uat.gophygital.work" ||
  hostname === "fm.gophygital.work" ||
  hostname === "fm-matrix.lockated.com" || hostname === "localhost"

const isDevSite = hostname === "dev-fm-matrix.lockated.com";

const isPulseSite = hostname === "pulse.lockated.com";

const isPanchshilUatSite = hostname === "pulse-uat.panchshil.com";

const isPanchshilPulseProd = hostname === "pulse.panchshil.com";

const isClubSite = hostname.includes("club.lockated.com");

const isPanchshilClubSite =
  // hostname.includes("club.lockated.com");
  hostname === "recess-club.panchshil.com";

export const getOrganizationsByEmail = async (
  email: string
): Promise<Organization[]> => {
  if (isFmSite) {
    const response = await fetch(
      `https://fm-uat-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );
    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isOmanSite) {
    const response = await fetch(
      `https://uat.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );
    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }


  if (isViSite) {
    const response = await fetch(
      `https://live-api.gophygital.work/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isViUatSite) {
    const response = await fetch(
      `https://vi-uat-api.gophygital.work/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isViLiveSite) {
    const response = await fetch(
      `https://vi-prod-api.gophygital.work/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isDevSite) {
    const response = await fetch(
      `https://dev-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isPulseSite) {
    const response = await fetch(
      `https://pulse-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isClubSite) {
    const response = await fetch(
      `https://club-uat-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isPanchshilUatSite) {
    const response = await fetch(
      `https://pulse-uat-api.panchshil.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isClubSite) {
    const response = await fetch(
      `https://club-uat-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }
  if (isPanchshilClubSite) {
    const response = await fetch(
      `https://recess-club-api.panchshil.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  if (isPanchshilPulseProd) {
    const response = await fetch(
      `https://pulse-api.panchshil.com/api/users/get_organizations_by_email.json?email=${email}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch organizations");
    }

    const data = await response.json();
    return data.organizations || [];
  }

  // Default fallback for other sitess
  const response = await fetch(
    `https://uat.lockated.com/api/users/get_organizations_by_email.json?email=${email}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch organizations");
  }

  const data = await response.json();
  return data.organizations || [];
};

// Asset module access restrictions for specific users
const ASSET_RESTRICTED_EMAILS = [
  "reception1@gmail.com",
  // "reception.pune@zycus.com",
  // "reception.blr@zycus.com",
  // "Reception@zycusitis.onmicrosoft.com",
].map((email) => email.toLowerCase());

export const isAssetRestrictedUser = (
  user: User | null | undefined
): boolean => {
  if (!user?.email) return false;
  return ASSET_RESTRICTED_EMAILS.includes(user.email.toLowerCase());
};

export const loginUser = async (
  email: string,
  password: string,
  baseUrl: string,
  organizationId?: number,
  recaptchaToken?: string
): Promise<User> => {
  // Build request body
  const requestBody: any = {
    email,
    password,
  };

  // Add organization_id if provided
  if (organizationId) {
    requestBody.organization_id = organizationId;
  }

  // Include reCAPTCHA v3 token when available
  if (recaptchaToken) {
    requestBody.recaptcha_token = recaptchaToken;
  }

  // VITE_LOCAL_BACKEND_URL overrides the org's backend for local testing
  // e.g. VITE_LOCAL_BACKEND_URL=http://localhost:3000
  const localOverride = (import.meta as any).env?.VITE_LOCAL_BACKEND_URL;
  const signInUrl = localOverride
    ? `${localOverride}/api/users/sign_in.json`
    : `https://${baseUrl}/api/users/sign_in.json`;

  const response = await fetch(signInUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    // Try to get error details from response
    let errorMessage = "Login failed";
    let errorData = null;

    try {
      errorData = await response.json();
      if (errorData?.error) {
        errorMessage = errorData.error;
      }
    } catch (e) {
      // If response is not JSON, use status text
      errorMessage = response.statusText || "Login failed";
    }

    const error = new Error(errorMessage) as any;
    error.status = response.status;
    error.data = errorData;
    throw error;
  }

  // The body may carry the payload as `encrypted_data`.
  const data = await unwrap(await response.json());
  return data;
};

// Login with email and password
// export const loginWithEmail = async (email: string, password: string): Promise<LoginResponse> => {
//   const response = await fetch('https://fm-uat-api.lockated.com/api/users/sign_in.json', {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//     },
//     body: JSON.stringify({
//       email,
//       password
//     }),
//   });

//   if (!response.ok) {
//     throw new Error('Login failed');
//   }

//   const data = await response.json();
//   return data;
// };

// Login with phone and password (first step)
export const loginWithPhone = async (
  phone: string,
  password: string
): Promise<{ success: boolean; message: string }> => {
  // Simulate API call for phone login
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Store temp phone for OTP verification
  localStorage.setItem(AUTH_KEYS.TEMP_PHONE, phone);

  // For now, simulate success - replace with actual API call
  return {
    success: true,
    message: "OTP sent to your phone number",
  };
};

// Verify OTP after phone login
export const verifyOTP = async (otp: string): Promise<LoginResponse> => {
  const email = localStorage.getItem("temp_email");
  const otptoken = localStorage.getItem("temp_token");
  const baseUrl = getBaseUrl();
  const token = getToken();

  if (!email) {
    throw new Error(
      "Session expired. Please login again to receive a new OTP."
    );
  }

  if (!baseUrl) {
    throw new Error("Base URL not found. Please login again.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Add Bearer token if available
  if (otptoken) {
    headers["Authorization"] = `Bearer ${otptoken}`;
  }

  // https://pulse-api.lockated.com/get_otps/verify_otp.json?email=sumitra.patil@lockated.com&otp=999999
  const response = await fetch(
    `${getViOtpApiBase()}/verify_code.json`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        email: email,
        otp: otp,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("OTP verification failed");
  }

  const data = await response.json();

  // Adapter for existing UI logic that expects 'verified: true'
  if ((data.code === 200 || data.access_token) && !data.verified) {
    data.verified = true;
  }

  // Only clear temp email after successful verification
  // Check if the response indicates success (you might need to adjust this based on your API response structure)
  if (data && (data.access_token || data.id)) {
    localStorage.removeItem("temp_email");
    localStorage.removeItem("temp_token");
  }

  return data;
};

// Send forgot password OTP
export const sendForgotPasswordOTP = async (
  emailOrMobile: string
): Promise<OTPResponse> => {
  const baseUrl = getBaseUrl();

  if (!baseUrl) {
    throw new Error("Base URL not configured");
  }

  // Determine if input is email or mobile
  const isEmail = emailOrMobile.includes("@");
  const requestBody: any = {
    request_otp: 1,
  };

  if (isEmail) {
    requestBody.mobile = emailOrMobile;
    // Store temp email for password reset
    localStorage.setItem(AUTH_KEYS.TEMP_EMAIL, emailOrMobile);
  } else {
    requestBody.mobile = emailOrMobile;
    // Store temp mobile for password reset
    localStorage.setItem(AUTH_KEYS.TEMP_PHONE, emailOrMobile);
  }

  const response = await fetch(
    `${baseUrl}/api/users/forgot_password_otp.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to send OTP");
  }

  const data = await response.json();

  return data;
};

// Verify forgot password OTP and reset password
export const verifyForgotPasswordOTPAndResetPassword = async (
  emailOrMobile: string,
  otp: string,
  newPassword: string,
  confirmPassword: string
): Promise<{ success: boolean; message: string }> => {
  const baseUrl = getBaseUrl();

  if (!baseUrl) {
    throw new Error("Base URL not configured");
  }

  if (newPassword !== confirmPassword) {
    throw new Error("Passwords do not match");
  }

  // Determine if input is email or mobile
  const isEmail = emailOrMobile.includes("@");
  const requestBody: any = {
    verify_otp: 1,
    otp: otp,
    newpassword: newPassword,
    newpassword_confirm: confirmPassword,
  };

  if (isEmail) {
    requestBody.mobile = emailOrMobile;
  } else {
    requestBody.mobile = emailOrMobile;
  }

  const response = await fetch(
    `${baseUrl}/api/users/forgot_password_otp.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to reset password");
  }

  const data = await response.json();

  // Clear temp data
  localStorage.removeItem(AUTH_KEYS.TEMP_EMAIL);
  localStorage.removeItem(AUTH_KEYS.TEMP_PHONE);

  return {
    success: true,
    message: data.message || "Password reset successfully",
  };
};

// Verify forgot password OTP (kept for backward compatibility)
export const verifyForgotPasswordOTP = async (
  otp: string
): Promise<{ success: boolean; message: string }> => {
  // This function is now mainly for validation, actual reset happens in the combined function above
  if (!otp) {
    throw new Error("OTP is required");
  }

  return {
    success: true,
    message: "OTP verified successfully",
  };
};

// Reset password (kept for backward compatibility)
export const resetPassword = async (
  newPassword: string,
  confirmPassword: string
): Promise<{ success: boolean; message: string }> => {
  if (newPassword !== confirmPassword) {
    throw new Error("Passwords do not match");
  }

  if (newPassword.length < 6) {
    throw new Error("Password must be at least 6 characters long");
  }

  return {
    success: true,
    message: "Password validation successful",
  };
};

// Get organizations by email and auto-select based on orgId
export const getOrganizationsByEmailAndAutoSelect = async (
  email: string,
  orgId?: string
): Promise<{
  organizations: Organization[];
  selectedOrg: Organization | null;
}> => {
  const hostname = window.location.hostname;

  const isOmanSite = hostname.includes("oig.gophygital.work");
  const isViSite =
    hostname.includes("vi-web.gophygital.work") ||
    hostname.includes("web.gophygital.work") ||
    hostname === "localhost";
  const isFmSite =
    hostname.includes("fm-uat.gophygital.work") ||
    hostname.includes("fm.gophygital.work") ||
    hostname === "fm-matrix.lockated.com";

  const isDevSite = hostname === "dev-fm-matrix.lockated.com";
  const isPanchshilUatSite = hostname === "pulse-uat.panchshil.com";

  let apiUrl = "";

  if (isOmanSite || isFmSite) {
    apiUrl = `https://uat.lockated.com/api/users/get_organizations_by_email.json?email=${email}`;
  } else if (isViSite) {
    apiUrl = `https://live-api.gophygital.work/api/users/get_organizations_by_email.json?email=${email}`;
  } else if (isDevSite) {
    apiUrl = `https://dev-api.lockated.com/api/users/get_organizations_by_email.json?email=${email}`;
  } else if (isPanchshilUatSite) {
    apiUrl = `https://pulse-uat-api.panchshil.com/api/users/get_organizations_by_email.json?email=${email}`;
  } else {
    // Default fallback
    apiUrl = `https://live-api.gophygital.work/api/users/get_organizations_by_email.json?email=${email}`;
  }

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Failed to fetch organizations");
  }

  const data = await response.json();
  const organizations = data.organizations || [];

  // Auto-select organization if orgId is provided
  let selectedOrg: Organization | null = null;
  if (orgId) {
    const orgIdNum = parseInt(orgId, 10);
    selectedOrg =
      organizations.find((org: Organization) => org.id === orgIdNum) || null;
  }

  return { organizations, selectedOrg };
};