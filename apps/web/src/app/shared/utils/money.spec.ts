import { formatBrl, maskMoney, parseMoneyCents } from "./money";

describe("money utils", () => {
  it("parses money strings to cents", () => {
    expect(parseMoneyCents("1.234,56")).toBe(123456);
    expect(parseMoneyCents("12,30")).toBe(1230);
    expect(parseMoneyCents("0,00")).toBeNull();
    expect(parseMoneyCents("0,00", { allowZero: true })).toBe(0);
    expect(parseMoneyCents("")).toBeNull();
    expect(parseMoneyCents("", { allowZero: true })).toBe(0);
  });

  it("formats cents for display", () => {
    expect(formatBrl(123456)).toContain("1.234,56");
  });

  it("masks typed digits as currency and round-trips through parseMoneyCents", () => {
    expect(maskMoney("1")).toBe("0,01");
    expect(maskMoney("12345")).toBe("123,45");
    expect(maskMoney("123456789")).toBe("1.234.567,89");
    expect(parseMoneyCents(maskMoney("123456789"))).toBe(123456789);
  });
});
