import { Resend } from "resend";
import { SITE_INFO } from "@/lib/config";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const FROM_EMAIL =
  process.env.EMAIL_FROM || `Arkech Atelier <${SITE_INFO.email}>`;

type EmailType = "order_received" | "payment_confirmed" | "admin_order_alert";

type EmailItem = {
  name: string;
  size?: string;
  qty: number;
  price: string;
};

type EmailPayload = {
  to: string;
  orderNumber: string;
  totalFormatted: string;
  paymentMethod?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: Record<string, any>;
  items?: EmailItem[];
  bankDetails?: {
    beneficiary: string;
    iban: string;
    email: string;
  };
  siteUrl?: string;
};

function renderWrap(subject: string, content: string) {
  const brandGold = "#C5A059";
  const brandDark = "#111111";
  return {
    subject,
    html: `<!DOCTYPE html>
<html lang="it">
<head><meta charset="UTF-8" /><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f4f2ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;background:#f4f2ee;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,0.06);">
        <tr>
          <td style="background:${brandDark};padding:28px;text-align:center;border-bottom:3px solid ${brandGold};">
            <h1 style="margin:0;color:#fff;font-family:Georgia,serif;font-size:26px;letter-spacing:3px;">ARKECH ATELIER</h1>
            <p style="margin:6px 0 0;color:${brandGold};font-size:11px;letter-spacing:3px;text-transform:uppercase;">Rebirth Collection</p>
          </td>
        </tr>
        <tr><td style="padding:36px 32px;color:#2c2c2c;font-size:14px;line-height:1.6;">${content}</td></tr>
        <tr>
          <td style="background:#f8f6f2;padding:22px;text-align:center;border-top:1px solid #e6e1d8;font-size:12px;color:#666;">
            <p style="margin:0 0 6px;"><strong>${SITE_INFO.legalName}</strong> • P.IVA: ${SITE_INFO.vatNumber}</p>
            <p style="margin:0 0 6px;">${SITE_INFO.address}</p>
            <p style="margin:0;"><a href="mailto:${SITE_INFO.email}" style="color:${brandGold};text-decoration:none;">${SITE_INFO.email}</a> • WhatsApp: ${SITE_INFO.whatsappNumber}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}

function renderItemsTable(items?: EmailItem[]): string {
  if (!items || !items.length) return "";
  return `<table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;margin:18px 0;font-size:13px;">
    <thead>
      <tr style="background:#f8f6f2;border-bottom:1px solid #ddd;text-align:left;">
        <th>Capo</th><th>Qtà</th><th style="text-align:right;">Prezzo</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map(
          (i) => `<tr style="border-bottom:1px solid #eee;">
        <td>${i.name}${i.size ? ` <span style="color:#888;">(${i.size})</span>` : ""}</td>
        <td>${i.qty}</td>
        <td style="text-align:right;">${i.price}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>`;
}

export async function sendEmail(type: EmailType, data: EmailPayload) {
  let rendered: { subject: string; html: string };

  if (type === "order_received") {
    const bankBlock = data.bankDetails
      ? `<div style="background:#fbf8f1;border:1px solid #e2d1a7;border-radius:8px;padding:16px;margin:18px 0;">
          <h3 style="margin:0 0 8px;color:#111;font-size:14px;">Coordinate per il Bonifico Bancario SEPA</h3>
          <p style="margin:4px 0;"><strong>Beneficiario:</strong> ${data.bankDetails.beneficiary}</p>
          <p style="margin:4px 0;"><strong>IBAN:</strong> <code style="font-size:14px;background:#fff;padding:2px 6px;border-radius:4px;">${data.bankDetails.iban}</code></p>
          <p style="margin:4px 0;"><strong>Causale:</strong> Ordine #${data.orderNumber}</p>
          <p style="margin:8px 0 0;font-size:12px;color:#666;">Invia la ricevuta a ${data.bankDetails.email} o su WhatsApp (${SITE_INFO.whatsappNumber}) per accelerare la spedizione.</p>
        </div>`
      : "";

    rendered = renderWrap(
      `Ordine ricevuto #${data.orderNumber} — Arkech Atelier`,
      `<h2 style="font-family:Georgia,serif;margin-top:0;">Grazie per il tuo ordine!</h2>
       <p>Abbiamo registrato il tuo ordine <strong>#${data.orderNumber}</strong>.</p>
       ${renderItemsTable(data.items)}
       <p style="font-size:16px;"><strong>Totale: ${data.totalFormatted}</strong></p>
       ${bankBlock}
       <p>Per assistenza immediata scrivici su WhatsApp al <strong>${SITE_INFO.whatsappNumber}</strong>.</p>`
    );
  } else if (type === "payment_confirmed") {
    rendered = renderWrap(
      `Pagamento confermato #${data.orderNumber} — Arkech Atelier`,
      `<h2 style="font-family:Georgia,serif;margin-top:0;">Pagamento confermato</h2>
       <p>Il pagamento di <strong>${data.totalFormatted}</strong> per l'ordine <strong>#${data.orderNumber}</strong> è stato ricevuto con successo.</p>
       <p>Il nostro atelier sta preparando la tua spedizione con cura.</p>`
    );
  } else {
    const addr = data.shippingAddress || {};
    rendered = renderWrap(
      `[NUOVO ORDINE] #${data.orderNumber} — ${data.totalFormatted}`,
      `<h2 style="font-family:Georgia,serif;margin-top:0;">Nuovo ordine ricevuto</h2>
       <p><strong>Ordine:</strong> #${data.orderNumber}<br/>
          <strong>Metodo:</strong> ${data.paymentMethod || "-"}<br/>
          <strong>Totale:</strong> ${data.totalFormatted}</p>
       <p><strong>Cliente:</strong> ${data.customerName || "-"}<br/>
          <strong>Email:</strong> ${data.customerEmail || "-"}<br/>
          <strong>Telefono:</strong> ${data.customerPhone || "-"}<br/>
          <strong>Indirizzo:</strong> ${addr.address || ""}, ${addr.postalCode || ""} ${addr.city || ""}</p>
       ${renderItemsTable(data.items)}
       ${data.siteUrl ? `<p><a href="${data.siteUrl}/admin/orders" style="background:#111;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;">Apri Pannello Admin</a></p>` : ""}`
    );
  }

  if (!resend) {
    console.log(`[EMAIL SIM] type=${type} to=${data.to} subject="${rendered.subject}"`);
    return { simulated: true };
  }

  return resend.emails.send({
    from: FROM_EMAIL,
    to: data.to,
    subject: rendered.subject,
    html: rendered.html,
  });
}

export async function sendAdminOrderAlert(
  payload: Omit<EmailPayload, "to">
) {
  return sendEmail("admin_order_alert", {
    ...payload,
    to: SITE_INFO.notificationEmail,
  });
}
