import type { NextRequest } from "next/server";
import { requestController } from "@/backend/controllers/requestController";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return requestController.getRequestById(req, id);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return requestController.updateDraftRequest(req, id);
}
