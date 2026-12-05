import nodemailer from "nodemailer";
import { db } from "@/db";
import { notificationLogs, type Order } from "@/db/schema";
import { formatDisplayDate, getPaymentSummary, getStageMeta } from "@/lib/order-utils";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/+$/, "");
}

function getOwnerEmail(): string {
  return (
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.SMTP_USER ||
    "annalprincy22@gmail.com"
  ).trim();
}

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildOrderTrackLink(order: Pick<Order, "orderCode" | "phone">): string {
  const digits = order.phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  return `${getSiteOrigin()}/track?code=${encodeURIComponent(order.orderCode)}&last4=${last4}`;
}

export function buildHighlightedDebtWhatsappUrl(
  order: Pick<
    Order,
    "orderCode" | "customerName" | "phone" | "workType" | "totalAmount" | "advanceAmount"
  >
): string {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const digits = order.phone.replace(/\D/g, "");
  const waTarget = digits.length === 10 ? `91${digits}` : digits;
  const trackUrl = buildOrderTrackLink(order);

  const text = [
    `*${SHOP_INFO.name.toUpperCase()} — PAYMENT REMINDER*`,
    `Hello ${order.customerName},`,
    ``,
    `Your embroidered garment was delivered under Order *#${order.orderCode}*.`,
    `Product / Work: *${order.workType}*`,
    `Total Bill: ${formatInr(payment.total)}`,
    `Paid So Far: ${formatInr(payment.advance)} (${payment.advancePercent}%)`,
    ``,
    `⚠️ *PENDING DEBT AMOUNT: ${formatInr(payment.balance)}* ⚠️`,
    ``,
    `Kindly clear the balance via GPay / PhonePe (+91 ${SHOP_INFO.phoneDisplay}) or at our ${SHOP_INFO.city} shop.`,
    `Receipt & status: ${trackUrl}`,
  ].join("\n");

  return `https://wa.me/${waTarget}?text=${encodeURIComponent(text)}`;
}

async function sendAndLogEmail(params: {
  orderId: number | null;
  orderCode: string;
  eventType: "order_created" | "order_completed" | "debt_reminder";
  to: string[];
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const uniqueRecipients = Array.from(
    new Set(
      params.to
        .map((r) => r.trim().toLowerCase())
        .filter((r) => r.length > 3 && r.includes("@"))
    )
  );
  if (uniqueRecipients.length === 0) {
    return { ok: true };
  }

  const recipientLabel = uniqueRecipients.join(", ");
  const transporter = getTransporter();
  if (!transporter) {
    await db.insert(notificationLogs).values({
      orderId: params.orderId,
      orderCode: params.orderCode,
      channel: "email",
      eventType: params.eventType,
      recipient: recipientLabel,
      subject: params.subject,
      status: "failed",
      errorMessage: "SMTP environment variables are not configured.",
    });
    return { ok: false, error: "SMTP not configured" };
  }

  const from =
    process.env.SMTP_FROM?.trim() ||
    `${SHOP_INFO.name} <${process.env.SMTP_USER}>`;

  try {
    await transporter.sendMail({
      from,
      to: uniqueRecipients.join(", "),
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    await db.insert(notificationLogs).values({
      orderId: params.orderId,
      orderCode: params.orderCode,
      channel: "email",
      eventType: params.eventType,
      recipient: recipientLabel,
      subject: params.subject,
      status: "sent",
    });
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown SMTP send error";
    await db.insert(notificationLogs).values({
      orderId: params.orderId,
      orderCode: params.orderCode,
      channel: "email",
      eventType: params.eventType,
      recipient: recipientLabel,
      subject: params.subject,
      status: "failed",
      errorMessage: message.slice(0, 280),
    });
    return { ok: false, error: message };
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
  <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#F4F1F8; padding:24px; color:#191421;">
    <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #D6CBE3; border-radius:16px; overflow:hidden;">
      <div style="background:#583E74; color:#FFFFFF; padding:18px 24px;">
        <p style="margin:0; font-size:11px; text-transform:uppercase; letter-spacing:0.12em; opacity:0.85;">${escapeHtml(SHOP_INFO.name)} · ${escapeHtml(SHOP_INFO.city)}</p>
        <h1 style="margin:6px 0 0; font-size:18px; font-weight:600;">${escapeHtml(title)}</h1>
      </div>
      <div style="padding:22px 24px; font-size:14px; line-height:1.55;">
        ${bodyHtml}
      </div>
      <div style="padding:14px 24px; background:#FAF8FC; border-top:1px solid #EAE3F2; font-size:12px; color:#645975;">
        ${escapeHtml(SHOP_INFO.name)} · +91 ${escapeHtml(SHOP_INFO.phoneDisplay)} · ${escapeHtml(SHOP_INFO.city)}
      </div>
    </div>
  </div>`;
}

export async function sendOrderCreatedEmail(order: Order): Promise<void> {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const trackUrl = buildOrderTrackLink(order);
  const stage = getStageMeta(order.stage).label;
  const dueText = order.dueDate ? formatDisplayDate(order.dueDate) : "Will confirm shortly";

  const recipients = [getOwnerEmail()];
  if (order.customerEmail) recipients.push(order.customerEmail);

  const subject = `Order #${order.orderCode} Logged — ${order.workType} (${order.customerName})`;
  const html = wrapEmailLayout(
    `Order Confirmed · #${order.orderCode}`,
    `<p style="margin-top:0;">Hello <strong>${escapeHtml(order.customerName)}</strong>,</p>
     <p>Your embroidery order has been logged with <strong>${escapeHtml(SHOP_INFO.name)}</strong>.</p>
     <div style="background:#F4F1F8; border-radius:12px; padding:14px 16px; margin:16px 0;">
       <p style="margin:4px 0;"><strong>Order ID:</strong> #${escapeHtml(order.orderCode)}</p>
       <p style="margin:4px 0;"><strong>Work Type:</strong> ${escapeHtml(order.workType)}</p>
       <p style="margin:4px 0;"><strong>Stage:</strong> ${escapeHtml(stage)}</p>
       <p style="margin:4px 0;"><strong>Due Date:</strong> ${escapeHtml(dueText)}</p>
       <p style="margin:8px 0 4px;"><strong>Total:</strong> ${formatInr(payment.total)} &nbsp;|&nbsp; <strong>Advance:</strong> ${formatInr(payment.advance)} (${payment.advancePercent}%)</p>
       <p style="margin:4px 0; font-size:15px; color:#583E74;"><strong>Remaining Balance: ${formatInr(payment.balance)}</strong></p>
     </div>
     <p><a href="${escapeHtml(trackUrl)}" style="display:inline-block; background:#583E74; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:999px; font-weight:600; font-size:13px;">Track Order Live</a></p>`
  );

  const text = [
    `${SHOP_INFO.name} — Order #${order.orderCode}`,
    `Customer: ${order.customerName} (${order.phone})`,
    `Work: ${order.workType}`,
    `Stage: ${stage}`,
    `Due: ${dueText}`,
    `Total: ${formatInr(payment.total)} | Advance: ${formatInr(payment.advance)} (${payment.advancePercent}%) | Balance: ${formatInr(payment.balance)}`,
    `Track: ${trackUrl}`,
  ].join("\n");

  await sendAndLogEmail({
    orderId: order.id,
    orderCode: order.orderCode,
    eventType: "order_created",
    to: recipients,
    subject,
    html,
    text,
  });
}

export async function sendOrderCompletedEmail(order: Order): Promise<void> {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const trackUrl = buildOrderTrackLink(order);
  const isPickedUp = order.stage === "picked_up";
  const hasDebt = isPickedUp && payment.balance > 0;

  const recipients = [getOwnerEmail()];
  if (order.customerEmail) recipients.push(order.customerEmail);

  const title = isPickedUp
    ? hasDebt
      ? `Delivered with Pending Balance · #${order.orderCode}`
      : `Order Completed & Delivered · #${order.orderCode}`
    : `Ready for Pickup · #${order.orderCode}`;

  const subject = isPickedUp
    ? hasDebt
      ? `[DEBT ALERT ₹${payment.balance}] Order #${order.orderCode} Delivered — ${order.customerName}`
      : `Order Completed #${order.orderCode} — ${order.customerName}`
    : `Order Ready for Pickup #${order.orderCode} — ${order.customerName}`;

  const balanceBox = hasDebt
    ? `<div style="background:#FEF2F2; border:2px solid #DC2626; border-radius:12px; padding:14px 16px; margin:16px 0;">
         <p style="margin:0; font-size:12px; font-weight:700; color:#B91C1C; text-transform:uppercase; letter-spacing:0.08em;">Pending Debt Balance</p>
         <p style="margin:4px 0 0; font-size:22px; font-weight:700; color:#991B1B;">${formatInr(payment.balance)}</p>
         <p style="margin:6px 0 0; font-size:12px; color:#7F1D1D;">Pay via GPay / PhonePe (+91 ${escapeHtml(SHOP_INFO.phoneDisplay)}) or at the shop counter.</p>
       </div>`
    : `<div style="background:#F4F1F8; border-radius:12px; padding:14px 16px; margin:16px 0;">
         <p style="margin:0; font-weight:600; color:#583E74;">Balance Due: ${formatInr(payment.balance)} ${payment.balance === 0 ? "(Fully Paid)" : ""}</p>
       </div>`;

  const html = wrapEmailLayout(
    title,
    `<p style="margin-top:0;">Hello <strong>${escapeHtml(order.customerName)}</strong>,</p>
     <p>${
       isPickedUp
         ? `Your embroidery order <strong>#${escapeHtml(order.orderCode)}</strong> (${escapeHtml(order.workType)}) has been marked <strong>Picked Up / Delivered</strong>.`
         : `Great news! Your embroidery order <strong>#${escapeHtml(order.orderCode)}</strong> (${escapeHtml(order.workType)}) is <strong>Ready for Pickup</strong>.`
     }</p>
     <p>Total: <strong>${formatInr(payment.total)}</strong> · Paid: <strong>${formatInr(payment.advance)} (${payment.advancePercent}%)</strong></p>
     ${balanceBox}
     <p><a href="${escapeHtml(trackUrl)}" style="display:inline-block; background:#583E74; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:999px; font-weight:600; font-size:13px;">View Receipt &amp; Status</a></p>`
  );

  const text = [
    title,
    `Customer: ${order.customerName} (${order.phone})`,
    `Product: ${order.workType}`,
    `Total: ${formatInr(payment.total)} | Paid: ${formatInr(payment.advance)} | Balance: ${formatInr(payment.balance)}`,
    `Receipt: ${trackUrl}`,
  ].join("\n");

  await sendAndLogEmail({
    orderId: order.id,
    orderCode: order.orderCode,
    eventType: isPickedUp && hasDebt ? "debt_reminder" : "order_completed",
    to: recipients,
    subject,
    html,
    text,
  });
}

export async function sendDebtReminderEmailsForOrder(
  order: Order,
  slotLabel: string
): Promise<{ ok: boolean; error?: string }> {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  if (payment.balance <= 0) return { ok: true };

  const trackUrl = buildOrderTrackLink(order);
  const waUrl = buildHighlightedDebtWhatsappUrl(order);

  // Send highlighted customer email if provided
  if (order.customerEmail) {
    const custSubject = `Payment Reminder: ${formatInr(payment.balance)} Pending for Order #${order.orderCode} — ${SHOP_INFO.name}`;
    const custHtml = wrapEmailLayout(
      `Pending Balance Reminder · #${order.orderCode}`,
      `<p style="margin-top:0;">Hello <strong>${escapeHtml(order.customerName)}</strong>,</p>
       <p>This is a friendly ${escapeHtml(slotLabel.toLowerCase())} reminder regarding your delivered embroidery order:</p>
       <p><strong>Order #${escapeHtml(order.orderCode)}</strong> — ${escapeHtml(order.workType)}<br/>Total: ${formatInr(payment.total)} · Paid: ${formatInr(payment.advance)}</p>
       <div style="background:#FEF2F2; border:2px solid #DC2626; border-radius:12px; padding:14px 16px; margin:16px 0;">
         <p style="margin:0; font-size:12px; font-weight:700; color:#B91C1C; text-transform:uppercase;">Highlighted Pending Amount</p>
         <p style="margin:4px 0 0; font-size:22px; font-weight:700; color:#991B1B;">${formatInr(payment.balance)}</p>
       </div>
       <p>You can pay via GPay / PhonePe to <strong>+91 ${escapeHtml(SHOP_INFO.phoneDisplay)}</strong> or visit ${escapeHtml(SHOP_INFO.name)}, ${escapeHtml(SHOP_INFO.city)}.</p>
       <p><a href="${escapeHtml(trackUrl)}" style="display:inline-block; background:#583E74; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:999px; font-weight:600; font-size:13px;">Open Order Receipt</a></p>`
    );
    await sendAndLogEmail({
      orderId: order.id,
      orderCode: order.orderCode,
      eventType: "debt_reminder",
      to: [order.customerEmail],
      subject: custSubject,
      html: custHtml,
      text: `Payment Reminder — Order #${order.orderCode} (${order.workType}): Pending debt ${formatInr(payment.balance)}. Pay +91 ${SHOP_INFO.phoneDisplay}. Receipt: ${trackUrl}`,
    });
  }

  // Always notify owner inbox with direct 1-tap WhatsApp reminder link
  const ownerSubject = `[${slotLabel} Debt Reminder] ${formatInr(payment.balance)} — ${order.customerName} (#${order.orderCode})`;
  const ownerHtml = wrapEmailLayout(
    `${slotLabel} Debt Follow-up · #${order.orderCode}`,
    `<p style="margin-top:0;"><strong>${escapeHtml(order.customerName)}</strong> (${escapeHtml(order.phone)}) received <strong>${escapeHtml(order.workType)}</strong> under Order <strong>#${escapeHtml(order.orderCode)}</strong>.</p>
     <div style="background:#FEF2F2; border:2px solid #DC2626; border-radius:12px; padding:14px 16px; margin:16px 0;">
       <p style="margin:0; font-size:12px; font-weight:700; color:#B91C1C; text-transform:uppercase;">Highlighted Customer Debt</p>
       <p style="margin:4px 0 0; font-size:22px; font-weight:700; color:#991B1B;">${formatInr(payment.balance)}</p>
       <p style="margin:4px 0 0; font-size:12px; color:#7F1D1D;">Total ${formatInr(payment.total)} · Advance ${formatInr(payment.advance)}</p>
     </div>
     <p><a href="${escapeHtml(waUrl)}" style="display:inline-block; background:#15803D; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:999px; font-weight:600; font-size:13px;">Send Highlighted WhatsApp Reminder Now</a></p>`
  );

  return sendAndLogEmail({
    orderId: order.id,
    orderCode: order.orderCode,
    eventType: "debt_reminder",
    to: [getOwnerEmail()],
    subject: ownerSubject,
    html: ownerHtml,
    text: `${slotLabel} Debt Reminder: #${order.orderCode} ${order.customerName} (${order.phone}) — ${order.workType} — PENDING DEBT: ${formatInr(payment.balance)}. WhatsApp link: ${waUrl}`,
  });
}
