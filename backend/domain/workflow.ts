import type { RequestStatus, Role } from "../domain/types";
import { forbiddenError, invalidTransitionError } from "../errors/httpErrors";

interface TransitionRule {
  target: RequestStatus;
  allowedRoles: readonly Role[];
}

/**
 * Centralized workflow state machine:
 * Draft -> Submitted | Cancelled
 * Submitted -> Approved | Rejected | Cancelled
 * Approved / Rejected / Cancelled -> (terminal states)
 */
export const WORKFLOW_TRANSITIONS: Record<
  RequestStatus,
  readonly TransitionRule[]
> = {
  Draft: [
    { target: "Submitted", allowedRoles: ["Creator"] },
    { target: "Cancelled", allowedRoles: ["Creator"] },
  ],
  Submitted: [
    { target: "Approved", allowedRoles: ["Reviewer"] },
    { target: "Rejected", allowedRoles: ["Reviewer"] },
    { target: "Cancelled", allowedRoles: ["Creator"] },
  ],
  Approved: [],
  Rejected: [],
  Cancelled: [],
};

const ACTION_ALLOWED_ROLES: Record<RequestStatus, readonly Role[]> = {
  Draft: ["Creator"],
  Submitted: ["Creator"],
  Approved: ["Reviewer"],
  Rejected: ["Reviewer"],
  Cancelled: ["Creator"],
};

export interface ValidateTransitionInput {
  currentStatus: RequestStatus;
  targetStatus: RequestStatus;
  actorRole: Role;
}

export interface ValidateTransitionSuccess {
  valid: true;
  from: RequestStatus;
  to: RequestStatus;
}

/**
 * Centralized status transition and role permission validation function.
 * Throws a structured AppError (403 Forbidden or 409 Conflict) on failure.
 */
export function validateStatusTransition({
  currentStatus,
  targetStatus,
  actorRole,
}: ValidateTransitionInput): ValidateTransitionSuccess {
  const allowedActionRoles = ACTION_ALLOWED_ROLES[targetStatus];
  if (!allowedActionRoles.includes(actorRole)) {
    throw forbiddenError(
      `Role '${actorRole}' is not authorized to transition requests to '${targetStatus}'.`,
      {
        currentStatus,
        targetStatus,
        actorRole,
        requiredRoles: allowedActionRoles,
      }
    );
  }

  if (currentStatus === targetStatus) {
    throw invalidTransitionError(
      `Request is already in '${currentStatus}' status.`,
      {
        currentStatus,
        targetStatus,
        allowedTransitions: getAllowedTransitionsForRole(
          currentStatus,
          actorRole
        ),
      }
    );
  }

  const rulesFromCurrent = WORKFLOW_TRANSITIONS[currentStatus];
  const matchedRule = rulesFromCurrent.find(
    (rule) => rule.target === targetStatus
  );

  if (!matchedRule) {
    const specificReason = getInvalidTransitionReason(
      currentStatus,
      targetStatus
    );
    throw invalidTransitionError(specificReason, {
      currentStatus,
      targetStatus,
      allowedTransitions: getAllowedTransitionsForRole(
        currentStatus,
        actorRole
      ),
    });
  }

  if (!matchedRule.allowedRoles.includes(actorRole)) {
    throw forbiddenError(
      `Role '${actorRole}' cannot transition a request from '${currentStatus}' to '${targetStatus}'.`,
      {
        currentStatus,
        targetStatus,
        actorRole,
        requiredRoles: matchedRule.allowedRoles,
      }
    );
  }

  return {
    valid: true,
    from: currentStatus,
    to: targetStatus,
  };
}

function getInvalidTransitionReason(
  currentStatus: RequestStatus,
  targetStatus: RequestStatus
): string {
  if (targetStatus === "Cancelled" && currentStatus === "Approved") {
    return "Approved requests cannot be cancelled.";
  }
  if (targetStatus === "Cancelled" && currentStatus === "Rejected") {
    return "Rejected requests are already finalized and cannot be cancelled.";
  }
  if (
    (targetStatus === "Approved" || targetStatus === "Rejected") &&
    currentStatus !== "Submitted"
  ) {
    return `Only 'Submitted' requests can be moved to '${targetStatus}'. Current status is '${currentStatus}'.`;
  }
  if (targetStatus === "Submitted" && currentStatus !== "Draft") {
    return `Only 'Draft' requests can be submitted. Current status is '${currentStatus}'.`;
  }
  return `Invalid status transition from '${currentStatus}' to '${targetStatus}'.`;
}

export function getAllowedTransitionsForRole(
  currentStatus: RequestStatus,
  actorRole: Role
): RequestStatus[] {
  return WORKFLOW_TRANSITIONS[currentStatus]
    .filter((rule) => rule.allowedRoles.includes(actorRole))
    .map((rule) => rule.target);
}
