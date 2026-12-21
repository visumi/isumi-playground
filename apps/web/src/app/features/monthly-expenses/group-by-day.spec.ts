import { groupByDay } from "./group-by-day";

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
});
