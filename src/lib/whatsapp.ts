export const SHOP_INFO = {
  name: "Annal Embroidery",
  shortName: "Annal",
  city: "Kallakurichi",
  state: "Tamil Nadu",
  phoneDisplay: "97501 37201",
  phoneRaw: "9750137201",
  whatsappE164: "919750137201",
  machineName: "HSW Ultra 2048 Duo",
} as const;

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SHOP_INFO.whatsappE164}?text=${encodeURIComponent(message)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
