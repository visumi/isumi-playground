import {
  LucideBanknoteArrowUp,
  LucideBrickWall,
  LucideCar,
  LucideGoal,
  LucideEllipsis,
  LucideGraduationCap,
  LucideHeartPulse,
  LucideHouse,
  LucidePawPrint,
  LucidePiggyBank,
  LucidePlane,
  LucidePopcorn,
  LucideQrCode,
  LucideReceipt,
  LucideRepeat,
  LucideShoppingBag,
  LucideShoppingCart,
  LucideTicket,
  LucideUtensils,
  LucideWallet
} from "@lucide/angular";
import type { IsumiTagTone } from "../../shared/ui";

// Chaves = ids fixos definidos em apps/api/src/monthly-expenses.ts.
export const CATEGORY_ICONS = {
  moradia: LucideHouse,
  mercado: LucideShoppingCart,
  alimentacao: LucideUtensils,
  transporte: LucideCar,
  saude: LucideHeartPulse,
  educacao: LucideGraduationCap,
  lazer: LucidePopcorn,
  compras: LucideShoppingBag,
  assinaturas: LucideRepeat,
  contas: LucideReceipt,
  pets: LucidePawPrint,
  viagem: LucidePlane,
  reserva: LucidePiggyBank,
  outros: LucideEllipsis,
  entrada: LucideBanknoteArrowUp
} as const;

export const PAYMENT_ICONS = {
  caixa: LucideWallet,
  picpay: LucideWallet,
  pix: LucideQrCode,
  voucher: LucideTicket,
  outros: LucideWallet
} as const;

// Métodos com logo em SVG; o ícone acima é o fallback se o arquivo não existir.
export const PAYMENT_LOGOS: Record<string, string> = {
  caixa: "payment-logos/caixa.svg",
  picpay: "payment-logos/picpay.svg"
};

export const PAYMENT_TONES: Record<string, IsumiTagTone> = {
  picpay: "emerald",
  caixa: "blue",
  voucher: "zinc",
  pix: "violet",
  outros: "slate"
};

export function paymentTone(id: string): IsumiTagTone {
  return PAYMENT_TONES[id] ?? "slate";
}

// Mesmos ícones dos cards de composição (Fixos, Reserva, Variáveis).
export const TYPE_ICONS = {
  FIXO: LucideBrickWall,
  RESERVA: LucidePiggyBank,
  VARIAVEL: LucideGoal,
  ENTRADA: LucideBanknoteArrowUp,
  ENTRADA_FIXA: LucideBanknoteArrowUp
} as const;

export function typeIcon(type: string) {
  return TYPE_ICONS[type as keyof typeof TYPE_ICONS] ?? LucideEllipsis;
}

export function categoryIcon(id: string) {
  return CATEGORY_ICONS[id as keyof typeof CATEGORY_ICONS] ?? LucideEllipsis;
}

export function paymentIcon(id: string) {
  return PAYMENT_ICONS[id as keyof typeof PAYMENT_ICONS] ?? LucideWallet;
}
