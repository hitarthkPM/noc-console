import { ticket } from "@/lib/tickets";

/** `GET /api/incidents/{id}` — one ticket as it stands now, for the page watching it. */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await ticket(id);
  return found ? Response.json(found) : Response.json({ message: "No such incident." }, { status: 404 });
}
