import { getCurrentAdmin } from "@/lib/auth";
import { getRecentNotificationLogs } from "@/lib/orders";
import { SHOP_INFO } from "@/lib/whatsapp";

export default async function AdminShopPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("overview");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to view Shop Info.
      </section>
    );
  }

  const logs = await getRecentNotificationLogs(20);
  const smtpConfigured = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
          Shop Details &amp; Automation
        </h1>
        <dl className="mt-5 divide-y divide-[#b5a4c8]/25 text-sm">
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Shop Name</dt>
            <dd className="font-medium text-[#191421]">{SHOP_INFO.name}</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Location</dt>
            <dd className="font-medium text-[#191421]">
              {SHOP_INFO.city}, {SHOP_INFO.state}
            </dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Phone &amp; WhatsApp</dt>
            <dd className="tabular-nums font-medium text-[#191421]">
              +91 {SHOP_INFO.phoneDisplay}
            </dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Machine</dt>
            <dd className="font-medium text-[#191421]">
              {SHOP_INFO.machineName} (12-Needle, 20×48″)
            </dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Gmail SMTP Notifications</dt>
            <dd>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  smtpConfigured
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {smtpConfigured
                  ? `Active (${process.env.SMTP_USER})`
                  : "Not Configured"}
              </span>
            </dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-[#645975]">Debt Reminder Schedule</dt>
            <dd className="font-medium text-[#191421]">
              2× Daily (10:00 AM &amp; 6:00 PM IST)
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
          Recent Email &amp; WhatsApp Notification Logs
        </h2>
        <p className="text-xs text-[#645975]">
          Auto-triggered logs for New Orders, Completed Orders, and Debt
          Reminders.
        </p>

        {logs.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#F4F1F8] p-5 text-center text-xs text-[#645975]">
            No notifications sent yet. Logs appear automatically when orders are
            created, completed, or reminded.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#b5a4c8]/20 text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <span className="rounded bg-[#F4F1F8] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#583E74]">
                    {log.channel}
                  </span>
                  {log.orderCode ? (
                    <span className="tabular-nums ml-2 font-semibold text-[#583E74]">
                      #{log.orderCode}
                    </span>
                  ) : null}
                  <span className="ml-2 font-medium text-[#191421]">
                    {log.subject || log.eventType}
                  </span>
                  <span className="ml-1.5 text-[#645975]">→ {log.recipient}</span>
                  {log.errorMessage ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {log.errorMessage}
                    </p>
                  ) : null}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    log.status === "sent"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
