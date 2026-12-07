import type { NextRequest } from "next/server";
import { requestController } from "@/backend/controllers/requestController";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return requestController.transitionByAction(req, id, "Submitted");
}
