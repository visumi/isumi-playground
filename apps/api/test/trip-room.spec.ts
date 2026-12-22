import { env } from "cloudflare:workers";
import type { Client } from "@libsql/client/web";
import { describe, expect, it, vi } from "vitest";
import { assertActiveAccess } from "../src/access";
import { createMonthlyExpensePendingFromShortcut } from "../src/monthly-expenses";
import type { Env } from "../src/shared";
import { disconnectUserFromTrips } from "../src/trip-routes";
import { parseTripClientMessage } from "../src/trip-room";

describe("trip room websocket contract", () => {
  it("normalizes a valid move operation", () => {
    const parsed = parseTripClientMessage(JSON.stringify({
      type: "move_item",
      operation: {
        operationId: "operation-1",
        type: "move_item",
        entityVersion: 3,
        itemId: "item-1",
        targetDayId: "day-2",
        targetPosition: 1
      }
    }));

    expect(parsed).toEqual({
      ok: true,
      message: {
        type: "move_item",
        operation: {
          operationId: "operation-1",
          type: "move_item",
          entityVersion: 3,
          itemId: "item-1",
          targetDayId: "day-2",
          targetPosition: 1
        }
      }
    });
  });

  it("rejects malformed move operations while preserving a valid operation id", () => {
    const parsed = parseTripClientMessage(JSON.stringify({
      type: "move_item",
      operation: {
        operationId: "operation-1",
        type: "move_item",
        entityVersion: 3,
        itemId: "item-1",
        targetDayId: "day-2",
        targetPosition: -1
      }
    }));

    expect(parsed).toEqual({
      ok: false,
      error: "invalid_target_position",
      operationId: "operation-1"
    });
  });

  it("rejects invalid JSON before touching the operation handler", () => {
    expect(parseTripClientMessage("{invalid")).toEqual({
      ok: false,
      error: "invalid_json"
    });
  });

  it("validates presence selection ids", () => {
    expect(parseTripClientMessage(JSON.stringify({
      type: "presence",
      selectedItemId: "item-1"
    }))).toEqual({
      ok: true,
      message: {
        type: "presence",
        selectedItemId: "item-1"
      }
    });

    expect(parseTripClientMessage(JSON.stringify({
      type: "presence",
      selectedItemId: ""
    }))).toEqual({
      ok: false,
      error: "invalid_selected_item"
    });
  });
});

describe("access revocation", () => {
  it("closes only the revoked user's trip connections", async () => {
    const testEnv = env as unknown as Env;
    const room = testEnv.TRIP_ROOM.getByName("room-revoked");
    const connect = async (userId: string) => {
      const response = await room.fetch("http://api.local/realtime", {
        headers: { Upgrade: "websocket", "X-Trip-Room": "room-revoked", "X-Trip-User": userId, "X-Trip-Name": userId }
      });
      const socket = response.webSocket!;
      socket.accept();
      return socket;
    };
    const revoked = await connect("user-1");
    const active = await connect("user-2");
    const activeClosed = vi.fn();
    active.addEventListener("close", activeClosed);
    const closed = new Promise<CloseEvent>((resolve) => revoked.addEventListener("close", resolve));
    const db = {
      execute: vi.fn().mockResolvedValue({ rows: [{ room_id: "room-revoked", user_id: "user-1" }] })
    } as unknown as Client;

    await disconnectUserFromTrips(testEnv, db, "member@example.com");

    expect((await closed).code).toBe(1008);
    expect(activeClosed).not.toHaveBeenCalled();
    active.close(1000, "done");
  });

  it("rejects the shortcut token of a revoked user before writing", async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce({ rows: [{ id: "token-1", user_id: "user-1" }] })
      .mockResolvedValueOnce({ rows: [{ email: "member@example.com", active: 0 }] });
    const request = new Request("http://api.local", { headers: { Authorization: "Bearer mexp_test" } });

    await expect(createMonthlyExpensePendingFromShortcut(
      { execute } as unknown as Client, request, { OWNER_EMAIL: "owner@example.com" }, {}
    )).rejects.toThrowError("forbidden");
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("requires a current grant, except for the owner", async () => {
    const check = (row?: { email: string; active: number | null }) => assertActiveAccess(
      { execute: vi.fn().mockResolvedValue({ rows: row ? [row] : [] }) } as unknown as Client,
      "user-1",
      { OWNER_EMAIL: "owner@example.com" }
    );

    await expect(check({ email: "member@example.com", active: 1 })).resolves.toBeUndefined();
    await expect(check({ email: "owner@example.com", active: null })).resolves.toBeUndefined();
    await expect(check({ email: "member@example.com", active: 0 })).rejects.toThrowError("forbidden");
    await expect(check({ email: "member@example.com", active: null })).rejects.toThrowError("forbidden");
    await expect(check()).rejects.toThrowError("forbidden");
  });
});
