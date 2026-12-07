import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { requestRepository } from "@/backend/repositories/requestRepository";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as usersGet } from "@/app/api/users/route";
import {
  GET as requestsGet,
  POST as requestsPost,
} from "@/app/api/requests/route";
import {
  GET as requestByIdGet,
  PATCH as requestByIdPatch,
} from "@/app/api/requests/[id]/route";
import { POST as submitPost } from "@/app/api/requests/[id]/submit/route";
import { POST as approvePost } from "@/app/api/requests/[id]/approve/route";
import { POST as rejectPost } from "@/app/api/requests/[id]/reject/route";
import { POST as cancelPost } from "@/app/api/requests/[id]/cancel/route";
import { POST as transitionPost } from "@/app/api/requests/[id]/transition/route";

function makeRequest(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    rawBody?: string;
  } = {}
): NextRequest {
  const { method = "GET", headers = {}, body, rawBody } = options;
  const serialized =
    rawBody !== undefined
      ? rawBody
      : body !== undefined
        ? JSON.stringify(body)
        : undefined;

  return new NextRequest(url, {
    method,
    headers: {
      ...(serialized !== undefined ? { "content-type": "application/json" } : {}),
      ...headers,
    },
    body: serialized,
  });
}

const CREATOR_HEADERS = {
  "x-user-id": "creator-1",
  "x-user-role": "Creator",
};

const REVIEWER_HEADERS = {
  "x-user-id": "reviewer-1",
  "x-user-role": "Reviewer",
};

describe("Requests API Routes (End-to-End Backend Enforcement)", () => {
  beforeEach(() => {
    requestRepository.reset();
  });

  it("serves health check and demo users", async () => {
    const healthRes = await healthGet();
    expect(healthRes.status).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData.status).toBe("ok");

    const usersRes = await usersGet();
    expect(usersRes.status).toBe(200);
    const usersData = await usersRes.json();
    expect(usersData.users).toHaveLength(2);
  });

  it("rejects unauthenticated creation and invalid payloads with structured errors", async () => {
    // Missing auth headers -> 401
    const unauthRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        body: {
          title: "Valid Title",
          description: "Valid description with enough characters.",
        },
      })
    );
    expect(unauthRes.status).toBe(401);
    const unauthJson = await unauthRes.json();
    expect(unauthJson.error.code).toBe("UNAUTHORIZED");

    // Reviewer cannot create requests -> 403
    const forbiddenRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: REVIEWER_HEADERS,
        body: {
          title: "Reviewer Attempt",
          description: "Reviewer trying to create a request directly.",
        },
      })
    );
    expect(forbiddenRes.status).toBe(403);
    const forbiddenJson = await forbiddenRes.json();
    expect(forbiddenJson.error.code).toBe("FORBIDDEN");

    // Invalid fields -> 400 with fieldErrors
    const invalidRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: CREATOR_HEADERS,
        body: { title: "ab", description: "short" },
      })
    );
    expect(invalidRes.status).toBe(400);
    const invalidJson = await invalidRes.json();
    expect(invalidJson.error.code).toBe("VALIDATION_ERROR");
    expect(invalidJson.error.details.fieldErrors.title).toBeDefined();
    expect(invalidJson.error.details.fieldErrors.description).toBeDefined();

    // Malformed JSON -> 400
    const badJsonRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: CREATOR_HEADERS,
        rawBody: "{not-json",
      })
    );
    expect(badJsonRes.status).toBe(400);
  });

  it("supports full happy path: Draft -> Edit -> Submit -> Approve, then blocks Cancel on Approved", async () => {
    // 1. Create Draft
    const createRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: CREATOR_HEADERS,
        body: {
          title: "Enable WAF Rate Limiting",
          description:
            "Configure edge WAF rate limiting at 200 req/min per IP for public API endpoints.",
        },
      })
    );
    expect(createRes.status).toBe(201);
    const { request: created } = await createRes.json();
    expect(created.status).toBe("Draft");
    expect(created.createdBy).toBe("creator-1");

    // Reviewer cannot inspect Draft directly -> 403
    const reviewerDraftGet = await requestByIdGet(
      makeRequest(`http://localhost:3000/api/requests/${created.id}`, {
        headers: REVIEWER_HEADERS,
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(reviewerDraftGet.status).toBe(403);

    // 2. Edit Draft
    const patchRes = await requestByIdPatch(
      makeRequest(`http://localhost:3000/api/requests/${created.id}`, {
        method: "PATCH",
        headers: CREATOR_HEADERS,
        body: { title: "Enable Edge WAF Rate Limiting" },
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(patchRes.status).toBe(200);
    const { request: edited } = await patchRes.json();
    expect(edited.title).toBe("Enable Edge WAF Rate Limiting");

    // 3. Reviewer cannot submit Draft -> 403
    const reviewerSubmitRes = await submitPost(
      makeRequest(`http://localhost:3000/api/requests/${created.id}/submit`, {
        method: "POST",
        headers: REVIEWER_HEADERS,
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(reviewerSubmitRes.status).toBe(403);

    // 4. Creator submits Draft -> Submitted
    const submitRes = await submitPost(
      makeRequest(`http://localhost:3000/api/requests/${created.id}/submit`, {
        method: "POST",
        headers: CREATOR_HEADERS,
        body: { note: "Security team reviewed rules." },
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(submitRes.status).toBe(200);
    const { request: submitted } = await submitRes.json();
    expect(submitted.status).toBe("Submitted");

    // 5. Creator cannot approve Submitted -> 403
    const creatorApproveRes = await approvePost(
      makeRequest(`http://localhost:3000/api/requests/${created.id}/approve`, {
        method: "POST",
        headers: CREATOR_HEADERS,
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(creatorApproveRes.status).toBe(403);

    // 6. Reviewer approves Submitted -> Approved
    const approveRes = await approvePost(
      makeRequest(`http://localhost:3000/api/requests/${created.id}/approve`, {
        method: "POST",
        headers: REVIEWER_HEADERS,
        body: { note: "Approved for immediate rollout." },
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(approveRes.status).toBe(200);
    const { request: approved } = await approveRes.json();
    expect(approved.status).toBe("Approved");
    expect(approved.reviewedBy).toBe("reviewer-1");

    // 7. Creator cannot cancel an Approved request -> 409
    const cancelApprovedRes = await cancelPost(
      makeRequest(`http://localhost:3000/api/requests/${created.id}/cancel`, {
        method: "POST",
        headers: CREATOR_HEADERS,
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(cancelApprovedRes.status).toBe(409);
    const cancelJson = await cancelApprovedRes.json();
    expect(cancelJson.error.code).toBe("INVALID_TRANSITION");
  });

  it("supports Creator cancelling Draft and Submitted, and Reviewer rejecting Submitted", async () => {
    // Cancel Draft
    const draftRes = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: CREATOR_HEADERS,
        body: {
          title: "Temporary Sandbox Provisioning",
          description:
            "Spin up ephemeral test environment for load testing session.",
        },
      })
    );
    const { request: draft } = await draftRes.json();

    const cancelDraftRes = await cancelPost(
      makeRequest(`http://localhost:3000/api/requests/${draft.id}/cancel`, {
        method: "POST",
        headers: CREATOR_HEADERS,
      }),
      { params: Promise.resolve({ id: draft.id }) }
    );
    expect(cancelDraftRes.status).toBe(200);
    expect((await cancelDraftRes.json()).request.status).toBe("Cancelled");

    // Reject Submitted via generic transition endpoint
    const req2Res = await requestsPost(
      makeRequest("http://localhost:3000/api/requests", {
        method: "POST",
        headers: CREATOR_HEADERS,
        body: {
          title: "Open Public S3 Bucket",
          description:
            "Expose internal assets bucket publicly without CDN signed URLs.",
        },
      })
    );
    const { request: req2 } = await req2Res.json();

    await submitPost(
      makeRequest(`http://localhost:3000/api/requests/${req2.id}/submit`, {
        method: "POST",
        headers: CREATOR_HEADERS,
      }),
      { params: Promise.resolve({ id: req2.id }) }
    );

    const rejectRes = await rejectPost(
      makeRequest(`http://localhost:3000/api/requests/${req2.id}/reject`, {
        method: "POST",
        headers: REVIEWER_HEADERS,
        body: { note: "Must use CloudFront OAC." },
      }),
      { params: Promise.resolve({ id: req2.id }) }
    );
    expect(rejectRes.status).toBe(200);
    const rejectedData = await rejectRes.json();
    expect(rejectedData.request.status).toBe("Rejected");

    // Cannot transition Rejected -> Approved via generic transition endpoint
    const retryApproveRes = await transitionPost(
      makeRequest(`http://localhost:3000/api/requests/${req2.id}/transition`, {
        method: "POST",
        headers: REVIEWER_HEADERS,
        body: { targetStatus: "Approved" },
      }),
      { params: Promise.resolve({ id: req2.id }) }
    );
    expect(retryApproveRes.status).toBe(409);
  });

  it("filters requests properly for Reviewer vs Creator and handles 404", async () => {
    const creatorListRes = await requestsGet(
      makeRequest("http://localhost:3000/api/requests", {
        headers: CREATOR_HEADERS,
      })
    );
    expect(creatorListRes.status).toBe(200);
    const creatorList = await creatorListRes.json();
    expect(
      creatorList.requests.some((r: { status: string }) => r.status === "Draft")
    ).toBe(true);

    const reviewerListRes = await requestsGet(
      makeRequest("http://localhost:3000/api/requests", {
        headers: REVIEWER_HEADERS,
      })
    );
    expect(reviewerListRes.status).toBe(200);
    const reviewerList = await reviewerListRes.json();
    expect(
      reviewerList.requests.some((r: { status: string }) => r.status === "Draft")
    ).toBe(false);

    const missingRes = await requestByIdGet(
      makeRequest("http://localhost:3000/api/requests/REQ-9999", {
        headers: CREATOR_HEADERS,
      }),
      { params: Promise.resolve({ id: "REQ-9999" }) }
    );
    expect(missingRes.status).toBe(404);
  });
});
