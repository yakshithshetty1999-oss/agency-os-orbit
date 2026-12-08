/** Pure rules for the OR-E waitlist (Account Setup) and the owner-only review queue.
 * No React, no Supabase: every rule here is unit tested and reused by the server functions,
 * the Account Setup form and the Access Requests console. */

export const INTENDED_USES = [
  "Run a marketing / growth agency",
  "Manage multiple brands (D2C / eCommerce)",
  "For an in-house marketing / brand team",
  "As a freelancer / consultant",
  "Explore for future use",
] as const;
export type IntendedUse = (typeof INTENDED_USES)[number];

export const OPERATIONAL_CHALLENGES = [
  "Managing multiple clients and brands",
  "Managing projects, tasks and deadlines",
  "Managing team members and workload",
  "Tracking marketing performance and reports",
  "Managing approvals and team collaboration",
  "Connecting different tools and workflows",
  "Improving overall business operations",
  "Other",
] as const;
export type OperationalChallenge = (typeof OPERATIONAL_CHALLENGES)[number];

/** Selecting this challenge reveals the free-text "Other" field. */
export const OTHER_CHALLENGE = "Other";

export const ACCESS_REQUEST_STATUSES = ["pending", "approved", "rejected"] as const;
export type AccessRequestStatus = (typeof ACCESS_REQUEST_STATUSES)[number];

export const REVIEW_ACTIONS = ["approve", "reject", "keep_pending", "note"] as const;
export type ReviewAction = (typeof REVIEW_ACTIONS)[number];

export const APPROVED_PRODUCTS = ["agency", "brand"] as const;
export type ApprovedProduct = (typeof APPROVED_PRODUCTS)[number];

export const BRAND_ROLES = ["Brand Owner", "Brand Manager"] as const;
export type BrandRole = (typeof BRAND_ROLES)[number];

export const WHATSAPP_DISPLAY_NUMBER = "+91 89044 50145";
export const WHATSAPP_E164 = "918904450145";
export const WHATSAPP_MESSAGE =
  "Hi, I'm interested in getting access to OR-E.\nI'd like to know more about the account approval process.";

/** Opens WhatsApp with the message pre-filled; the visitor still presses Send. */
export function whatsappLink(message: string = WHATSAPP_MESSAGE): string {
  return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(message)}`;
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const email = normaliseEmail(value);
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isIntendedUse(value: string): value is IntendedUse {
  return (INTENDED_USES as readonly string[]).includes(value);
}

export function isOperationalChallenge(value: string): value is OperationalChallenge {
  return (OPERATIONAL_CHALLENGES as readonly string[]).includes(value);
}

export function needsOtherChallenge(challenge: string): boolean {
  return challenge === OTHER_CHALLENGE;
}

export type AccessRequestInput = {
  fullName: string;
  email: string;
  companyName: string;
  intendedUse: string;
  operationalChallenge: string;
  otherChallenge: string;
};

export type ValidatedAccessRequest = {
  fullName: string;
  email: string;
  normalizedEmail: string;
  companyName: string;
  intendedUse: IntendedUse;
  operationalChallenge: OperationalChallenge | null;
  otherChallenge: string | null;
};

export type AccessRequestField =
  | "fullName"
  | "email"
  | "companyName"
  | "intendedUse"
  | "operationalChallenge"
  | "otherChallenge";

export type ValidationErrors = Partial<Record<AccessRequestField, string>>;

export type ValidationOutcome =
  | { ok: true; value: ValidatedAccessRequest }
  | { ok: false; errors: ValidationErrors };

/** Server-side and client-side validation of one waitlist application. */
export function validateAccessRequest(input: AccessRequestInput): ValidationOutcome {
  const errors: ValidationErrors = {};
  const fullName = input.fullName.trim();
  const companyName = input.companyName.trim();
  const intendedUse = input.intendedUse.trim();
  const operationalChallenge = input.operationalChallenge.trim();
  const otherChallenge = input.otherChallenge.trim();

  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > 120) errors.fullName = "Keep your name under 120 characters.";

  if (!input.email.trim()) errors.email = "Enter your email address.";
  else if (!isValidEmail(input.email)) errors.email = "Enter a valid email address.";

  if (companyName.length > 120) errors.companyName = "Keep the company name under 120 characters.";

  if (!intendedUse) errors.intendedUse = "Choose how you plan to use OR-E.";
  else if (!isIntendedUse(intendedUse)) errors.intendedUse = "Choose one of the listed options.";

  if (operationalChallenge && !isOperationalChallenge(operationalChallenge)) {
    errors.operationalChallenge = "Choose one of the listed options.";
  }
  if (needsOtherChallenge(operationalChallenge) && otherChallenge.length < 3) {
    errors.otherChallenge = "Tell us briefly what the challenge is.";
  } else if (otherChallenge.length > 600) {
    errors.otherChallenge = "Keep your answer under 600 characters.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      fullName,
      email: normaliseEmail(input.email),
      normalizedEmail: normaliseEmail(input.email),
      companyName,
      intendedUse: intendedUse as IntendedUse,
      operationalChallenge: operationalChallenge ? (operationalChallenge as OperationalChallenge) : null,
      // The explanation belongs to the "Other" challenge and is dropped for every
      // other option, so a crafted request cannot attach free text to a fixed choice.
      otherChallenge: needsOtherChallenge(operationalChallenge) && otherChallenge ? otherChallenge : null,
    },
  };
}

/** The status a review action produces. Notes and "keep pending" never change the status. */
export function statusForAction(action: ReviewAction): AccessRequestStatus {
  if (action === "approve") return "approved";
  if (action === "reject") return "rejected";
  return "pending";
}

/** Only a pending application blocks a new application for the same email. */
export function isDuplicatePending(
  requests: { status: string; normalizedEmail: string }[],
  email: string,
): boolean {
  const target = normaliseEmail(email);
  return requests.some((request) => request.status === "pending" && request.normalizedEmail === target);
}

export function countByStatus(requests: { status: string }[]): {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
} {
  return {
    total: requests.length,
    pending: requests.filter((request) => request.status === "pending").length,
    approved: requests.filter((request) => request.status === "approved").length,
    rejected: requests.filter((request) => request.status === "rejected").length,
  };
}

/** Approval always needs an explicit product, workspace and role choice. */
export function approvalIsComplete(plan: {
  product?: ApprovedProduct | string | undefined;
  workspaceId?: string | undefined;
  roleId?: string | undefined;
  brandRole?: string | undefined;
}): boolean {
  if (plan.product === "agency") return Boolean(plan.workspaceId && plan.roleId);
  if (plan.product === "brand") return Boolean(plan.workspaceId && plan.brandRole);
  return false;
}

/** A rejected application can never provision an account. */
export function canProvision(status: string): boolean {
  return status === "approved";
}
