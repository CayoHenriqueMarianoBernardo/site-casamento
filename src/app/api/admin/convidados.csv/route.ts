import { getCurrentAdmin } from "@/server/auth/session";
import { rsvpsToCsv } from "@/server/services/rsvp";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getCurrentAdmin())) return new Response("Não autorizado", { status: 401 });
  const csv = await rsvpsToCsv();
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="convidados-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
