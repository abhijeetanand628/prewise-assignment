import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID_TRANSITION"
  | "INTERNAL_ERROR";

export interface ErrorPayload {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function validationError(
  message: string,
  details?: Record<string, unknown>
): AppError {
  return new AppError(400, "VALIDATION_ERROR", message, details);
}

export function unauthorizedError(message: string): AppError {
  return new AppError(401, "UNAUTHORIZED", message);
}

export function forbiddenError(
  message: string,
  details?: Record<string, unknown>
): AppError {
  return new AppError(403, "FORBIDDEN", message, details);
}

export function notFoundError(message: string): AppError {
  return new AppError(404, "NOT_FOUND", message);
}

export function invalidTransitionError(
  message: string,
  details?: Record<string, unknown>
): AppError {
  return new AppError(409, "INVALID_TRANSITION", message, details);
}

export function toErrorResponse(error: unknown): NextResponse<ErrorPayload> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }

    const firstIssue = error.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.length > 0 ? `${firstIssue.path.join(".")}: ` : ""}${firstIssue.message}`
      : "Request validation failed.";

    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message,
          details: { fieldErrors },
        },
      },
      { status: 400 }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 }
  );
}
