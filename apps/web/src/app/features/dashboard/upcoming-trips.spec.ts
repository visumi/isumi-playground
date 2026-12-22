import { upcomingTrips } from "./upcoming-trips";

describe("upcomingTrips", () => {
  it("descarta as passadas, ordena pela mais próxima e rotula pelo dia local", () => {
    const trips = [
      { startDate: "2027-01-01", endDate: "2027-01-05" },
      { startDate: "2026-12-23", endDate: "2026-12-24" },
      { startDate: "2026-12-10", endDate: "2026-12-21" },
      { startDate: "2026-12-22", endDate: "2026-12-22" },
      { startDate: "2026-12-20", endDate: "2026-12-22" }
    ];

    const result = upcomingTrips(trips, new Date(2026, 11, 22, 23, 30));

    expect(result.map((item) => item.label)).toEqual(["Em andamento", "Começa hoje", "Amanhã", "Em 10 dias"]);
  });
});
