import type { NextRequest } from "next/server";
import { requestController } from "@/backend/controllers/requestController";

export async function GET(req: NextRequest) {
  return requestController.listRequests(req);
}

export async function POST(req: NextRequest) {
  return requestController.createRequest(req);
}
