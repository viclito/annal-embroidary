import { NextResponse } from "next/server";
import { runScheduledDebtReminders } from "@/lib/debt-reminders";

function isAuthorizedCron(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  if (req.headers.get("x-vercel-cron") === "1") {
    return true;
  }
  return false;
}

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await runScheduledDebtReminders();
  return NextResponse.json({ ok: true, ...summary });
}

export async function POST(req: Request) {
  return GET(req);
}
