export interface InstallmentItem {
  amountCents: number;
  installmentNumber: number;
  installmentTotal: number;
  installmentGroupId: string;
}

export interface InstallmentsInProgress {
  purchases: number;
  monthCents: number;
  remainingCents: number;
  nextCents: number[];
  monthsLeft: number;
}

// shortcut: estima pela parcela do mês, a última pode diferir em centavos; trocar se a API passar a expor o saldo.
export function installmentsInProgress(items: InstallmentItem[], monthsAhead = 3): InstallmentsInProgress {
  const parceled = items
    .filter((item) => item.installmentTotal > 1)
    .map((item) => ({ ...item, left: item.installmentTotal - item.installmentNumber }));
  const sum = (times: (left: number) => number) => parceled.reduce((total, item) => total + times(item.left) * item.amountCents, 0);

  return {
    purchases: new Set(parceled.map((item) => item.installmentGroupId)).size,
    monthCents: sum(() => 1),
    remainingCents: sum((left) => left),
    nextCents: Array.from({ length: monthsAhead }, (_, index) => sum((left) => left > index ? 1 : 0)),
    monthsLeft: Math.max(0, ...parceled.map((item) => item.left))
  };
}
