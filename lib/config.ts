export const SITE_INFO = {
  brandName: "ARKECH ATELIER",
  legalName: "Arkech di Ahmed Rabih",
  vatNumber: "05447570267",
  address: "Vicolo Antonio Caccianiga 48, 31052 Maserada sul Piave (TV), Italia",
  email: "info@arkechatelier.com",
  notificationEmail: process.env.ORDER_NOTIFICATION_EMAIL || "beautyarkech@gmail.com",
  whatsappNumber: "+39 377 365 8005",
  whatsappUrl: "https://wa.me/393773658005",
  bankDetails: {
    beneficiary: "Arkech di Ahmed rabih",
    iban: "IT23I0623012031000015633481",
    email: "info@arkechatelier.com",
    altEmail: "beautyarkech@gmail.com",
  },
  shipping: {
    standardCents: 690, // 6,90 €
    freeThresholdCents: 15000, // Gratuit dès 150 €
  },
} as const;

export function formatEURFromCents(cents: number): string {
  return `${(cents / 100).toLocaleString("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}
