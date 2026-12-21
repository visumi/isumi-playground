import { installmentsInProgress } from "./installments-in-progress";

const item = (installmentNumber: number, installmentTotal: number, installmentGroupId = "g1", amountCents = 10_000) =>
  ({ amountCents, installmentNumber, installmentTotal, installmentGroupId });

describe("installmentsInProgress", () => {
  it("ignora gastos à vista e parcelamentos na última parcela", () => {
    expect(installmentsInProgress([item(1, 1), item(10, 10)])).toEqual({ purchases: 0, upcomingInstallments: 0, upcomingCents: 0 });
  });

  it("limita aos próximos 3 meses e conta compras distintas", () => {
    expect(installmentsInProgress([item(3, 10, "a"), item(1, 2, "b", 5_000)])).toEqual({
      purchases: 2,
      upcomingInstallments: 4,
      upcomingCents: 3 * 10_000 + 5_000
    });
  });
});
