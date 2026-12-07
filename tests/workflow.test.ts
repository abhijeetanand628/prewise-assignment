import { describe, expect, it } from "vitest";
import {
  getAllowedTransitionsForRole,
  validateStatusTransition,
} from "@/backend/domain/workflow";
import { AppError } from "@/backend/errors/httpErrors";

describe("Centralized Workflow Validation (validateStatusTransition)", () => {
  it("allows Creator to submit Draft -> Submitted and cancel Draft/Submitted -> Cancelled", () => {
    expect(
      validateStatusTransition({
        currentStatus: "Draft",
        targetStatus: "Submitted",
        actorRole: "Creator",
      })
    ).toEqual({ valid: true, from: "Draft", to: "Submitted" });

    expect(
      validateStatusTransition({
        currentStatus: "Draft",
        targetStatus: "Cancelled",
        actorRole: "Creator",
      })
    ).toEqual({ valid: true, from: "Draft", to: "Cancelled" });

    expect(
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Cancelled",
        actorRole: "Creator",
      })
    ).toEqual({ valid: true, from: "Submitted", to: "Cancelled" });
  });

  it("allows Reviewer to approve or reject Submitted requests", () => {
    expect(
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Approved",
        actorRole: "Reviewer",
      })
    ).toEqual({ valid: true, from: "Submitted", to: "Approved" });

    expect(
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Rejected",
        actorRole: "Reviewer",
      })
    ).toEqual({ valid: true, from: "Submitted", to: "Rejected" });
  });

  it("blocks Creator from approving or rejecting Submitted requests (403 Forbidden)", () => {
    try {
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Approved",
        actorRole: "Creator",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
      expect((err as AppError).code).toBe("FORBIDDEN");
    }

    try {
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Rejected",
        actorRole: "Creator",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
    }
  });

  it("blocks Reviewer from submitting or cancelling requests (403 Forbidden)", () => {
    try {
      validateStatusTransition({
        currentStatus: "Draft",
        targetStatus: "Submitted",
        actorRole: "Reviewer",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
    }

    try {
      validateStatusTransition({
        currentStatus: "Submitted",
        targetStatus: "Cancelled",
        actorRole: "Reviewer",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
    }
  });

  it("blocks Creator from cancelling an Approved request (409 Conflict)", () => {
    try {
      validateStatusTransition({
        currentStatus: "Approved",
        targetStatus: "Cancelled",
        actorRole: "Creator",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("INVALID_TRANSITION");
      expect(appErr.message).toContain("Approved requests cannot be cancelled");
    }
  });

  it("blocks Reviewer from approving or rejecting a Draft request (409 Conflict)", () => {
    try {
      validateStatusTransition({
        currentStatus: "Draft",
        targetStatus: "Approved",
        actorRole: "Reviewer",
      });
      expect.unreachable("Should have thrown AppError");
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(409);
      expect((err as AppError).code).toBe("INVALID_TRANSITION");
    }
  });

  it("blocks transitions out of terminal states (Rejected, Cancelled)", () => {
    expect(() =>
      validateStatusTransition({
        currentStatus: "Rejected",
        targetStatus: "Cancelled",
        actorRole: "Creator",
      })
    ).toThrowError(AppError);

    expect(() =>
      validateStatusTransition({
        currentStatus: "Cancelled",
        targetStatus: "Submitted",
        actorRole: "Creator",
      })
    ).toThrowError(AppError);
  });

  it("computes allowed transitions accurately per role", () => {
    expect(getAllowedTransitionsForRole("Draft", "Creator")).toEqual([
      "Submitted",
      "Cancelled",
    ]);
    expect(getAllowedTransitionsForRole("Draft", "Reviewer")).toEqual([]);
    expect(getAllowedTransitionsForRole("Submitted", "Creator")).toEqual([
      "Cancelled",
    ]);
    expect(getAllowedTransitionsForRole("Submitted", "Reviewer")).toEqual([
      "Approved",
      "Rejected",
    ]);
    expect(getAllowedTransitionsForRole("Approved", "Creator")).toEqual([]);
    expect(getAllowedTransitionsForRole("Approved", "Reviewer")).toEqual([]);
  });
});
