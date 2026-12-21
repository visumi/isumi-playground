export interface InstallmentItem {
  amountCents: number;
  installmentNumber: number;
  installmentTotal: number;
  installmentGroupId: string;
}

export interface InstallmentsInProgress {
  purchases: number;
  upcomingInstallments: number;
  upcomingCents: number;
}

// shortcut: estima pela parcela do mês, a última pode diferir em centavos; trocar se a API passar a expor o saldo.
export function installmentsInProgress(items: InstallmentItem[], monthsAhead = 3): InstallmentsInProgress {
  const open = items
    .filter((item) => item.installmentTotal > 1 && item.installmentNumber < item.installmentTotal)
    .map((item) => ({ ...item, upcoming: Math.min(monthsAhead, item.installmentTotal - item.installmentNumber) }));

  return {
    purchases: new Set(open.map((item) => item.installmentGroupId)).size,
    upcomingInstallments: open.reduce((total, item) => total + item.upcoming, 0),
    upcomingCents: open.reduce((total, item) => total + item.upcoming * item.amountCents, 0)
  };
}
