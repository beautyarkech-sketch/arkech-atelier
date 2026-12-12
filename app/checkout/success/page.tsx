import Link from "next/link";
import { Check, MessageCircle, ArrowRight, Building2 } from "lucide-react";
import { SITE_INFO } from "@/lib/config";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; method?: string; simulated?: string }>;
}) {
  const params = await searchParams;
  const orderNumber = params.order || "N/D";
  const method = params.method || "cod";
  const isSimulated = params.simulated === "true";

  const methodLabel =
    method === "stripe"
      ? "Carta di Credito / Stripe"
      : method === "paypal"
      ? "PayPal"
      : method === "bank_transfer"
      ? "Bonifico Bancario SEPA"
      : "Contrassegno (Pagamento alla consegna)";

  const waText = encodeURIComponent(
    `Buongiorno Arkech Atelier! Confermo il mio ordine #${orderNumber} (${methodLabel}).`
  );

  return (
    <main className="checkout-success-view">
      <div className="success-box-card">
        <div className="success-icon-badge">
          <Check size={32} />
        </div>
        <p className="section-eyebrow">ORDINE CONFERMATO</p>
        <h1 className="section-title-serif">Grazie per la tua fiducia</h1>
        <p className="success-desc">
          Il tuo ordine <strong>#{orderNumber}</strong> è stato registrato con successo nel nostro atelier.
        </p>

        {isSimulated && (
          <div
            style={{
              background: "#fffbeb",
              border: "1px solid #fde68a",
              color: "#92400e",
              padding: "10px 14px",
              borderRadius: "6px",
              fontSize: "12px",
              marginBottom: "18px",
            }}
          >
            Modalità di test attiva (le chiavi live di pagamento non sono ancora configurate in produzione).
          </div>
        )}

        <div className="success-order-details">
          <p>
            <strong>Numero ordine:</strong> #{orderNumber}
          </p>
          <p>
            <strong>Modalità di pagamento:</strong> {methodLabel}
          </p>
        </div>

        {method === "bank_transfer" && (
          <div className="bank-details-box" style={{ textAlign: "left", marginBottom: "20px" }}>
            <div className="bank-header-line">
              <Building2 size={16} />
              <span>Coordinate per il Bonifico SEPA</span>
            </div>
            <p>
              <strong>Beneficiario:</strong> {SITE_INFO.bankDetails.beneficiary}
            </p>
            <p>
              <strong>IBAN:</strong> <code>{SITE_INFO.bankDetails.iban}</code>
            </p>
            <p>
              <strong>Causale:</strong> Ordine #{orderNumber}
            </p>
            <p className="bank-instructions">
              Invia la ricevuta a <strong>{SITE_INFO.email}</strong> o su WhatsApp al{" "}
              <strong>{SITE_INFO.whatsappNumber}</strong> per velocizzare la spedizione.
            </p>
          </div>
        )}

        <div className="success-actions-row">
          <a
            href={`${SITE_INFO.whatsappUrl}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="success-whatsapp-btn"
          >
            <MessageCircle size={18} />
            <span>Conferma su WhatsApp ({SITE_INFO.whatsappNumber})</span>
          </a>

          <Link href="/" className="checkout-cta-btn">
            <span>TORNA ALLA HOME</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </main>
  );
}
