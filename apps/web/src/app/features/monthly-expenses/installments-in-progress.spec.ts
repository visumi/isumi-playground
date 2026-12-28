import { installmentsInProgress } from "./installments-in-progress";

const item = (installmentNumber: number, installmentTotal: number, installmentGroupId = "g1", amountCents = 10_000) =>
  ({ amountCents, installmentNumber, installmentTotal, installmentGroupId });

describe("installmentsInProgress", () => {
  it("ignora gastos à vista", () => {
    expect(installmentsInProgress([item(1, 1)])).toEqual({ purchases: 0, monthCents: 0, remainingCents: 0, nextCents: [0, 0, 0], monthsLeft: 0 });
  });

  it("soma o mês, o que falta e cada um dos próximos meses", () => {
    expect(installmentsInProgress([item(3, 10, "a"), item(1, 2, "b", 5_000), item(4, 4, "c", 1_000)])).toEqual({
      purchases: 3,
      monthCents: 16_000,
      remainingCents: 7 * 10_000 + 5_000,
      nextCents: [15_000, 10_000, 10_000],
      monthsLeft: 7
    });
  });
});
