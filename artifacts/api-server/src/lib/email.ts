import nodemailer from "nodemailer";

function isConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let _transport: nodemailer.Transporter | null = null;

function getTransport(): nodemailer.Transporter | null {
  if (!isConfigured()) return null;
  if (!_transport) {
    _transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT ?? "587"),
      secure: process.env.SMTP_PORT === "465",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return _transport;
}

const FROM = `401k-Maxxing <${process.env.EMAIL_FROM ?? process.env.SMTP_USER ?? "noreply@401k-maxxing.com"}>`;

export function emailEnabled(): boolean {
  return isConfigured();
}

export async function sendRebalanceAlert(
  client: { email: string; fullName: string; portfolioName: string },
  signal: { signalType: string; summaryText: string; driftScore: number }
): Promise<void> {
  const t = getTransport();
  if (!t) return;
  try {
    await t.sendMail({
      from: FROM,
      to: client.email,
      subject: `📊 Rebalance Alert: ${client.portfolioName}`,
      html: rebalanceAlertHtml(client, signal),
    });
  } catch {
    // swallow — caller logs warning
  }
}

export async function sendNewsDigest(
  client: { email: string; fullName: string; portfolioName: string },
  articles: Array<{ title: string; sentiment?: string; regimes?: string[]; source?: string }>
): Promise<void> {
  const t = getTransport();
  if (!t) return;
  try {
    await t.sendMail({
      from: FROM,
      to: client.email,
      subject: `📰 Weekly Market Digest — 401k-Maxxing`,
      html: newsDigestHtml(client, articles),
    });
  } catch {
    // swallow — caller logs warning
  }
}

function brandHeader(subtitle: string) {
  return `
    <div style="background:linear-gradient(135deg,#1C0F2E 0%,#3D2060 100%);padding:28px 32px;">
      <div style="color:#FF3D8F;font-size:22px;font-weight:800;letter-spacing:-0.5px;">401k-Maxxing</div>
      <div style="color:rgba(255,255,255,0.55);font-size:13px;margin-top:4px;">${subtitle}</div>
    </div>`;
}

function brandFooter() {
  const appUrl = process.env.APP_URL ?? "https://your-app.replit.app";
  return `
    <div style="background:#f8f6fc;padding:16px 32px;text-align:center;color:#9a8aaa;font-size:12px;border-top:1px solid #ede9f8;">
      You're receiving this because notifications are enabled for your 401k-Maxxing account. ·
      <a href="${appUrl}" style="color:#FF3D8F;text-decoration:none;">Open Dashboard</a>
    </div>`;
}

function rebalanceAlertHtml(
  client: { fullName: string; portfolioName: string },
  signal: { signalType: string; summaryText: string; driftScore: number }
): string {
  const appUrl = process.env.APP_URL ?? "https://your-app.replit.app";
  const drift = (signal.driftScore * 100).toFixed(1);
  const type = signal.signalType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return `<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#f5f3fa;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:580px;margin:0 auto;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(28,15,46,0.10);">
    ${brandHeader("Rebalance Alert")}
    <div style="background:white;padding:32px;">
      <p style="color:#1C0F2E;font-size:16px;margin:0 0 16px;">Hi <strong>${client.fullName}</strong>,</p>
      <p style="color:#5a5a72;font-size:14px;line-height:1.6;margin:0 0 20px;">
        Your portfolio <strong>${client.portfolioName}</strong> has a new rebalancing recommendation based on the current market regime.
      </p>
      <div style="background:#FFF0F7;border-left:4px solid #FF3D8F;padding:16px 20px;border-radius:0 10px 10px 0;margin-bottom:24px;">
        <div style="color:#FF3D8F;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">${type}</div>
        <div style="color:#1C0F2E;font-size:15px;font-weight:500;line-height:1.4;margin-bottom:6px;">${signal.summaryText}</div>
        <div style="color:#8a7a99;font-size:12px;font-family:monospace;">Drift Score: ${drift}%</div>
      </div>
      <a href="${appUrl}" style="display:inline-block;background:#FF3D8F;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">Review Rebalance →</a>
    </div>
    ${brandFooter()}
  </div>
</body></html>`;
}

function newsDigestHtml(
  client: { fullName: string },
  articles: Array<{ title: string; sentiment?: string; regimes?: string[]; source?: string }>
): string {
  const items = articles.slice(0, 8).map((a) => {
    const bg = a.sentiment === "bullish" ? "#d1fae5" : a.sentiment === "bearish" ? "#fee2e2" : "#f3f4f6";
    const fg = a.sentiment === "bullish" ? "#065f46" : a.sentiment === "bearish" ? "#991b1b" : "#6b7280";
    return `
      <div style="border-bottom:1px solid #f0edf8;padding:14px 0;">
        <div style="margin-bottom:5px;">
          <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:${bg};color:${fg};">${a.sentiment ?? "neutral"}</span>
          ${a.source ? `<span style="font-size:11px;color:#9a8aaa;margin-left:6px;">${a.source}</span>` : ""}
        </div>
        <div style="color:#1C0F2E;font-size:14px;font-weight:500;line-height:1.5;">${a.title}</div>
        ${a.regimes?.length ? `<div style="color:#9a8aaa;font-size:11px;margin-top:4px;">📌 ${a.regimes.join(", ")}</div>` : ""}
      </div>`;
  }).join("");

  return `<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#f5f3fa;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:580px;margin:0 auto;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(28,15,46,0.10);">
    ${brandHeader("Weekly Market Digest")}
    <div style="background:white;padding:32px;">
      <p style="color:#1C0F2E;font-size:16px;margin:0 0 8px;">Hi <strong>${client.fullName}</strong> 👋</p>
      <p style="color:#5a5a72;font-size:14px;line-height:1.6;margin:0 0 24px;">Here's your weekly snapshot of market-moving news relevant to your 401k portfolio.</p>
      ${items || '<p style="color:#9a8aaa;font-size:14px;">No significant news this week.</p>'}
    </div>
    ${brandFooter()}
  </div>
</body></html>`;
}
