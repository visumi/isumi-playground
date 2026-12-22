import { groupByDay, sortAndGroup, SortOrder } from "./group-by-day";

describe("groupByDay", () => {
  const now = new Date(2026, 10, 20, 12);
  const at = (day: number) => new Date(2026, 10, day, 10).toISOString();

  it("rotula Hoje e Ontem e agrupa o resto por data, do mais recente ao mais antigo", () => {
    const groups = groupByDay(
      [{ id: "a", createdAt: at(19) }, { id: "b", createdAt: at(20) }, { id: "c", createdAt: at(10) }, { id: "d", createdAt: at(20) }],
      now
    );

    expect(groups.map((group) => group.label)).toEqual(["Hoje", "Ontem", "10 de novembro"]);
    expect(groups[0].items.length).toBe(2);
  });

  it("ordena por data ou por valor, desempatando pelo mais recente", () => {
    const items = [
      { id: "a", createdAt: at(10), amountCents: 500 },
      { id: "b", createdAt: at(20), amountCents: 100 },
      { id: "c", createdAt: at(19), amountCents: 500 }
    ];
    const ids = (order: SortOrder) => sortAndGroup(items, order, now).flatMap((group) => group.items.map((item) => item.id));

    expect(ids("recent")).toEqual(["b", "c", "a"]);
    expect(ids("oldest")).toEqual(["a", "c", "b"]);
    expect(ids("highest")).toEqual(["c", "a", "b"]);
    expect(ids("lowest")).toEqual(["b", "c", "a"]);
    expect(sortAndGroup(items, "highest", now).length).toBe(1);
    expect(sortAndGroup([], "highest", now)).toEqual([]);
  });
});
