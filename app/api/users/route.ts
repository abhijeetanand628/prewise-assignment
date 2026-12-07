import { requestController } from "@/backend/controllers/requestController";

export async function GET() {
  return requestController.listUsers();
}
