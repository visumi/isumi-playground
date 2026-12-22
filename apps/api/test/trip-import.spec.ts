import type { Client } from "@libsql/client/web";
import { afterEach, describe, expect, it, vi } from "vitest";
import { googleMapsListId, guessPlaceCategory, parseGoogleMapsList } from "../src/trip-import";
import { fillTripPlaceAddresses, importTripPlaces } from "../src/trips";

const entry = (name: string, latitude: number, longitude: number, note = "") =>
  [null, [null, null, "", null, "", [null, null, latitude, longitude]], name, note];
const body = (entries: unknown[]) => `)]}'\n${JSON.stringify([[null, null, null, null, "Japan", "", null, null, entries]])}`;
const url = "https://www.google.com/maps/@35.1,136.3,8z/data=!4m2!11m1!2sAbc_-123?entry=ttu";

describe("google maps list import", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the list id only from Google Maps links", () => {
    expect(googleMapsListId(new URL(url))).toBe("Abc_-123");
    expect(googleMapsListId(new URL("https://www.google.com/maps/placelists/list/xyz"))).toBe("xyz");
    expect(googleMapsListId(new URL("https://evil.example/maps/placelists/list/xyz"))).toBeNull();
    expect(googleMapsListId(new URL("http://www.google.com/maps/placelists/list/xyz"))).toBeNull();
  });

  it("guesses the category, preferring the note", () => {
    expect(guessPlaceCategory("Tōdai-ji", "")).toBe("culture");
    expect(guessPlaceCategory("Parque de Nara", "")).toBe("nature");
    expect(guessPlaceCategory("Tomoya", "Sushi")).toBe("food");
    expect(guessPlaceCategory("Ameyoko Market", "")).toBe("shopping");
    expect(guessPlaceCategory("Tokyo Skytree", "")).toBe("other");
  });

  it("rejects an unexpected response and skips entries without coordinates", () => {
    expect(() => parseGoogleMapsList("<html>")).toThrowError("import_list_unavailable");
    expect(parseGoogleMapsList(body([entry("Ok", 1, 2), [null, null, "Sem coordenada"]]))).toHaveLength(1);
  });

  it("fills missing addresses and keeps what it got when the geocoder blocks", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ display_name: "Hase, Kamakura" }))
      .mockResolvedValueOnce(new Response("", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    let statements: Array<{ sql: string; args: unknown[] }> = [];
    const db = {
      execute: vi.fn()
        .mockResolvedValueOnce({ rows: [{ role: "member" }] })
        .mockResolvedValueOnce({ rows: [{ id: "a", latitude: 1, longitude: 2 }, { id: "b", latitude: 3, longitude: 4 }] }),
      batch: vi.fn().mockImplementation(async (next: Array<{ sql: string; args: unknown[] }>) => {
        statements = next;
        throw new Error("stop_after_address_batch");
      })
    } as unknown as Client;

    await expect(fillTripPlaceAddresses(db, "user-1", "room-1")).rejects.toThrowError("stop_after_address_batch");

    const updates = statements.filter((statement) => statement.sql.includes("UPDATE trip_places"));
    expect(updates).toHaveLength(1);
    expect(updates[0].args).toEqual(["Hase, Kamakura", "Hase, Kamakura", "resolved", "a", "room-1"]);
  });

  it("inserts only places that are not saved yet", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body([
      entry("Hase-dera", 35.3124772, 139.5330975),
      entry("Tokyo Skytree", 35.71, 139.81),
      entry("Tokyo Skytree", 35.71, 139.81)
    ]))));
    let statements: Array<{ sql: string; args: unknown[] }> = [];
    const db = {
      execute: vi.fn()
        .mockResolvedValueOnce({ rows: [{ role: "member" }] })
        .mockResolvedValueOnce({ rows: [{ name: "hase-dera", latitude: 35.312477, longitude: 139.533097 }] }),
      batch: vi.fn().mockImplementation(async (next: Array<{ sql: string; args: unknown[] }>) => {
        statements = next;
        throw new Error("stop_after_import_batch");
      })
    } as unknown as Client;

    await expect(importTripPlaces(db, "user-1", "room-1", { url })).rejects.toThrowError("stop_after_import_batch");

    const inserts = statements.filter((statement) => statement.sql.includes("INSERT INTO trip_places"));
    expect(inserts).toHaveLength(1);
    expect(inserts[0].args).toContain("Tokyo Skytree");
  });
});
