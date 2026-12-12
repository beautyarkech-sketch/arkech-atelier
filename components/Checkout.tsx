"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Lock,
  ArrowRight,
  ShieldCheck,
  Truck,
  Building2,
  CreditCard,
  Loader2,
  Wallet,
} from "lucide-react";
import { useCart } from "./CartProvider";
import { SITE_INFO } from "@/lib/config";

const ITALIAN_CITIES = [
  { name: "Roma", delay: "Consegna in 24/48h" },
  { name: "Milano", delay: "Consegna in 24/48h" },
  { name: "Napoli", delay: "Consegna in 24/48h" },
  { name: "Torino", delay: "Consegna in 24/48h" },
  { name: "Firenze", delay: "Consegna in 24/48h" },
  { name: "Bologna", delay: "Consegna in 24/48h" },
  { name: "Venezia", delay: "Consegna in 24/48h" },
  { name: "Treviso", delay: "Consegna in 24h" },
  { name: "Palermo", delay: "Consegna in 48h" },
  { name: "Genova", delay: "Consegna in 24/48h" },
  { name: "Verona", delay: "Consegna in 24/48h" },
  { name: "Bari", delay: "Consegna in 24/48h" },
  { name: "Catania", delay: "Consegna in 48h" },
  { name: "Altra città in Italia / UE", delay: "Consegna in 48/72h" },
];

type PaymentChoice = "stripe" | "paypal" | "cod" | "bank_transfer";

export default function Checkout() {
  const { items, total, clear, formatPrice } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentChoice>("stripe");
  const [city, setCity] = useState("Milano");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const currentCityObj =
    ITALIAN_CITIES.find((c) => c.name === city) || ITALIAN_CITIES[0];

  const shippingFee = total >= 150 ? 0 : 6.9;
  const finalTotal = total + shippingFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          paymentMethod,
          shipping: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city,
            postalCode: postalCode.trim(),
          },
          items: items.map((i) => ({
            slug: i.product.slug,
            size: i.size,
            qty: i.qty,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.url) {
        setError(data?.error || "Errore durante la creazione dell'ordine.");
        setSubmitting(false);
        return;
      }

      clear();
      window.location.href = data.url;
    } catch {
      setError("Errore di rete. Riprova tra qualche istante.");
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return (
      <main className="cart-empty-view">
        <div className="empty-box-container">
          <p className="section-eyebrow">ORDINE</p>
          <h1 className="section-title-serif">La tua selezione è vuota</h1>
          <p className="empty-desc">
            Aggiungi un capo al carrello prima di procedere al pagamento.
          </p>
          <Link href="/collections" className="cart-continue-btn-black">
            <span>ESPLORA LE COLLEZIONI</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page-view">
      <div className="checkout-page-container">
        <form onSubmit={handleSubmit} className="checkout-layout-grid">
          {/* Left Column: Form */}
          <div className="checkout-form-column">
            {/* Informazioni di spedizione */}
            <div className="form-group-section">
              <h2 className="form-section-title">Informazioni di Spedizione</h2>

              <div className="form-row-two-cols">
                <div className="form-field-wrap">
                  <label htmlFor="fullName">Nome e Cognome *</label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    placeholder="Mario Rossi"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="form-field-wrap">
                  <label htmlFor="phone">Numero di Telefono *</label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    placeholder="+39 3XX XXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field-wrap full-width">
                <label htmlFor="email">Email (per conferma ordine) *</label>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="nome@esempio.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-field-wrap full-width">
                <label htmlFor="address">Indirizzo e Numero Civico *</label>
                <input
                  id="address"
                  type="text"
                  required
                  placeholder="Via / Piazza, Civico, Scala..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="form-row-two-cols">
                <div className="form-field-wrap">
                  <label htmlFor="city">Città *</label>
                  <select
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="city-select-input"
                  >
                    {ITALIAN_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.delay})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field-wrap">
                  <label htmlFor="postal">CAP *</label>
                  <input
                    id="postal"
                    type="text"
                    required
                    placeholder="00100"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
              </div>

              <div className="city-delivery-notice">
                <Truck size={15} className="gold-icon" />
                <span>
                  Stima per {city}: <strong>{currentCityObj.delay}</strong> con
                  corriere tracciato.
                </span>
              </div>
            </div>

            {/* Metodo di pagamento (same 4 methods as Arkech Beauty) */}
            <div className="form-group-section payment-methods-section">
              <h2 className="form-section-title">Metodo di Pagamento</h2>

              {/* Option 1: Stripe */}
              <div
                className={`payment-option-card ${
                  paymentMethod === "stripe" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("stripe")}
              >
                <div className="option-radio-icon">
                  {paymentMethod === "stripe" ? (
                    <CheckCircle2 size={20} className="radio-active" />
                  ) : (
                    <Circle size={20} className="radio-inactive" />
                  )}
                </div>
                <div className="option-text-desc">
                  <span className="option-main-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <CreditCard size={16} />
                    Carta di Credito / Debito / Apple Pay (Stripe)
                  </span>
                  <span className="option-sub-desc">
                    Transazione sicura e crittografata SSL 256-bit (Visa, Mastercard, Amex, PostePay).
                  </span>
                </div>
              </div>

              {/* Option 2: PayPal */}
              <div
                className={`payment-option-card ${
                  paymentMethod === "paypal" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("paypal")}
              >
                <div className="option-radio-icon">
                  {paymentMethod === "paypal" ? (
                    <CheckCircle2 size={20} className="radio-active" />
                  ) : (
                    <Circle size={20} className="radio-inactive" />
                  )}
                </div>
                <div className="option-text-desc">
                  <span className="option-main-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Wallet size={16} />
                    PayPal
                  </span>
                  <span className="option-sub-desc">
                    Paga rapidamente con il tuo account PayPal o in 3 rate senza interessi.
                  </span>
                </div>
              </div>

              {/* Option 3: COD */}
              <div
                className={`payment-option-card ${
                  paymentMethod === "cod" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("cod")}
              >
                <div className="option-radio-icon">
                  {paymentMethod === "cod" ? (
                    <CheckCircle2 size={20} className="radio-active" />
                  ) : (
                    <Circle size={20} className="radio-inactive" />
                  )}
                </div>
                <div className="option-text-desc">
                  <span className="option-main-title">
                    Contrassegno (Pagamento alla consegna)
                  </span>
                  <span className="option-sub-desc">
                    Paga comodamente in contanti direttamente al corriere al momento della consegna.
                  </span>
                </div>
              </div>

              {/* Option 4: Bank transfer */}
              <div
                className={`payment-option-card ${
                  paymentMethod === "bank_transfer" ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod("bank_transfer")}
              >
                <div className="option-radio-icon">
                  {paymentMethod === "bank_transfer" ? (
                    <CheckCircle2 size={20} className="radio-active" />
                  ) : (
                    <Circle size={20} className="radio-inactive" />
                  )}
                </div>
                <div className="option-text-desc">
                  <span className="option-main-title">
                    Bonifico Bancario SEPA
                  </span>
                  <span className="option-sub-desc">
                    Bonifico anticipato con coordinate bancarie ufficiali Arkech di Ahmed Rabih.
                  </span>
                </div>
              </div>

              {paymentMethod === "bank_transfer" && (
                <div className="bank-details-box">
                  <div className="bank-header-line">
                    <Building2 size={16} />
                    <span>Coordinate Bancarie Ufficiali</span>
                  </div>
                  <p>
                    <strong>Beneficiario:</strong>{" "}
                    {SITE_INFO.bankDetails.beneficiary}
                  </p>
                  <p>
                    <strong>IBAN:</strong>{" "}
                    <code>{SITE_INFO.bankDetails.iban}</code>
                  </p>
                  <p>
                    <strong>P.IVA:</strong> {SITE_INFO.vatNumber}
                  </p>
                  <p>
                    <strong>Causale:</strong> Numero ordine + Nome e Cognome
                  </p>
                  <p className="bank-instructions">
                    L&apos;ordine verrà elaborato non appena ricevuto l&apos;accredito o la ricevuta del bonifico via email ({SITE_INFO.email}) o WhatsApp ({SITE_INFO.whatsappNumber}).
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  padding: "12px 16px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  marginBottom: "16px",
                }}
              >
                {error}
              </div>
            )}

            {/* Confirm CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="confirm-order-btn"
              style={{ opacity: submitting ? 0.75 : 1 }}
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>ELABORAZIONE ORDINE...</span>
                </>
              ) : (
                <>
                  <span>
                    {paymentMethod === "stripe"
                      ? "PROCEDI AL PAGAMENTO STRIPE"
                      : paymentMethod === "paypal"
                      ? "PROCEDI CON PAYPAL"
                      : "CONFERMA L'ORDINE"}
                  </span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            {/* Security note */}
            <div className="security-notice">
              <Lock size={15} />
              <span>I tuoi dati personali sono protetti e crittografati SSL 256-bit</span>
            </div>
          </div>

          {/* Right Column: Order Recap */}
          <aside className="checkout-summary-card">
            <h2 className="summary-title">Il Tuo Ordine</h2>

            <div className="checkout-items-mini-list">
              {items.map((i) => (
                <div
                  key={i.product.slug + i.size}
                  className="mini-checkout-item"
                >
                  <img src={i.product.image} alt={i.product.name} />
                  <div className="mini-item-details">
                    <h4>{i.product.name}</h4>
                    <p>
                      Qtà: {i.qty} · Taglia: {i.size}
                    </p>
                  </div>
                  <span className="mini-item-price">
                    {formatPrice(i.product.price * i.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="summary-divider" />

            <div className="summary-row">
              <span className="summary-label">Subtotale</span>
              <span className="summary-value">{formatPrice(total)}</span>
            </div>

            <div className="summary-row">
              <span className="summary-label">Spedizione</span>
              <span className={`summary-value ${shippingFee === 0 ? "green-text" : ""}`}>
                {shippingFee === 0 ? "Gratuita" : formatPrice(shippingFee)}
              </span>
            </div>

            <div className="summary-divider" />

            <div className="summary-row total-row">
              <span className="summary-total-label">Totale</span>
              <span className="summary-total-value">{formatPrice(finalTotal)}</span>
            </div>

            <div className="checkout-trust-badge">
              <ShieldCheck size={20} />
              <span>Spedizione rapida e tracciata in tutta Italia</span>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
