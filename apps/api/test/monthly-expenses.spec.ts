import { describe, expect, it } from "vitest";
import { approveMonthlyExpensePendingItem, createMonthlyExpenseItem, deleteMonthlyExpenseItem, importMonthlyExpenseCsv, listMonthlyExpensePendingItems } from "../src/monthly-expenses";
import {
  calculateMonthlyExpenseSummary,
  migrateMonthlyFixedExpensesToNextMonth,
  type MonthlyExpenseMonthRow,
  parseMonthlyExpenseCsv,
  parseShortcutMoneyAmount,
  sanitizeMonthlyExpenseShortcutPendingInput,
  serializeMonthlyExpenseCsv,
  splitInstallmentAmounts
} from "../src/index";

type MonthlyExpenseItemRow = {
  id: string;
  user_id: string;
  month_id: string;
  category_id: string;
  payment_method_id: string;
  description: string;
  amount_cents: number;
  total_purchase_cents: number;
  installment_number: number;
  installment_total: number;
  expense_type: "FIXO" | "VARIAVEL" | "RESERVA" | "ENTRADA" | "ENTRADA_FIXA";
  installment_group_id: string;
  created_at: string;
  updated_at: string;
};

function monthlyExpenseMonth(overrides: Partial<MonthlyExpenseMonthRow>): MonthlyExpenseMonthRow {
  return {
    id: "month-id",
    user_id: "user-1",
    year: 2026,
    month: 6,
    variable_limit_cents: 0,
    created_at: "2026-06-01 00:00:00",
    updated_at: "2026-06-01 00:00:00",
    ...overrides
  };
}

function monthlyExpenseItem(overrides: Partial<MonthlyExpenseItemRow>): MonthlyExpenseItemRow {
  return {
    id: "item-id",
    user_id: "user-1",
    month_id: "source-month",
    category_id: "moradia",
    payment_method_id: "pix",
    description: "Aluguel",
    amount_cents: 150000,
    total_purchase_cents: 150000,
    installment_number: 1,
    installment_total: 1,
    expense_type: "FIXO",
    installment_group_id: "original-group",
    created_at: "2026-06-01 00:00:00",
    updated_at: "2026-06-01 00:00:00",
    ...overrides
  };
}

function monthlyExpenseMigrationDb(initialMonths: MonthlyExpenseMonthRow[], initialItems: MonthlyExpenseItemRow[]) {
  const months = [...initialMonths];
  const items = [...initialItems];
  const execute = async ({ sql, args }: { sql: string; args: unknown[] }) => {
    if (sql.includes("FROM monthly_expense_months") && sql.includes("WHERE id = ?")) {
      const [monthId, userId] = args;
      return { rows: months.filter((item) => item.id === monthId && item.user_id === userId) };
    }

    if (sql.includes("FROM monthly_expense_months") && sql.includes("WHERE user_id = ? AND year = ? AND month = ?")) {
      const [userId, year, month] = args;
      return { rows: months.filter((item) => item.user_id === userId && item.year === year && item.month === month) };
    }

    if (sql.includes("FROM monthly_expense_months") && sql.includes("ORDER BY year DESC, month DESC")) {
      const [userId, yearValue, repeatedYearValue, monthValue] = args;
      const year = Number(yearValue);
      const repeatedYear = Number(repeatedYearValue);
      const month = Number(monthValue);
      return {
        rows: months
          .filter((item) => item.user_id === userId && (item.year < year || (item.year === repeatedYear && item.month < month)))
          .sort((a, b) => b.year - a.year || b.month - a.month)
          .slice(0, 1)
      };
    }

    if (sql.includes("INSERT INTO monthly_expense_months")) {
      const [id, userId, year, month, variableLimitCents] = args;
      months.push(monthlyExpenseMonth({
        id: String(id),
        user_id: String(userId),
        year: Number(year),
        month: Number(month),
        variable_limit_cents: Number(variableLimitCents)
      }));
      return { rows: [] };
    }

    if (sql.includes("FROM monthly_expense_items") && sql.includes("SELECT")) {
      const [userId, monthId] = args;
      return { rows: items.filter((item) => item.user_id === userId && item.month_id === monthId) };
    }

    if (sql.startsWith("DELETE FROM monthly_expense_items")) {
      const matches = sql.includes("installment_group_id = ?")
        ? (item: MonthlyExpenseItemRow) => item.user_id === args[0] && item.installment_group_id === args[1] && item.installment_total > 1
        : (item: MonthlyExpenseItemRow) => item.id === args[0] && item.user_id === args[1] && item.month_id === args[2];
      items.splice(0, items.length, ...items.filter((item) => !matches(item)));
      return { rows: [] };
    }

    if (sql.includes("INSERT INTO monthly_expense_items")) {
      const [
        id,
        userId,
        monthId,
        categoryId,
        paymentMethodId,
        description,
        amountCents,
        totalPurchaseCents,
        installmentNumber,
        installmentTotal,
        expenseType,
        installmentGroupId
      ] = args;
      items.push(monthlyExpenseItem({
        id: String(id),
        user_id: String(userId),
        month_id: String(monthId),
        category_id: String(categoryId),
        payment_method_id: String(paymentMethodId),
        description: String(description),
        amount_cents: Number(amountCents),
        total_purchase_cents: Number(totalPurchaseCents),
        installment_number: Number(installmentNumber),
        installment_total: Number(installmentTotal),
        expense_type: expenseType as MonthlyExpenseItemRow["expense_type"],
        installment_group_id: String(installmentGroupId)
      }));
      return { rows: [] };
    }

    throw new Error(`Unexpected SQL: ${sql}`);
  };

  return {
    months,
    items,
    db: {
      execute,
      batch: async (statements: Array<{ sql: string; args: unknown[] }>) => {
        for (const statement of statements) {
          await execute(statement);
        }
        return [];
      }
    }
  };
}

describe("monthly expense calculations", () => {
  it("calculates the monthly summary numbers", () => {
    expect(calculateMonthlyExpenseSummary({
      variableLimitCents: 350000,
      items: [
        { amountCents: 1000000, expenseType: "ENTRADA_FIXA" },
        { amountCents: 276307, expenseType: "ENTRADA" },
        { amountCents: 722331, expenseType: "FIXO" },
        { amountCents: 151304, expenseType: "VARIAVEL" },
        { amountCents: 62000, expenseType: "RESERVA" }
      ]
    })).toEqual({
      incomeCents: 1276307,
      variableLimitCents: 350000,
      variableSpentCents: 151304,
      variableRemainingCents: 198696,
      fixedTotalCents: 722331,
      reserveTotalCents: 62000,
      monthTotalCents: 935635,
      unallocatedCents: 203976
    });
  });

  it("splits installment cents by putting remainders first", () => {
    expect(splitInstallmentAmounts(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitInstallmentAmounts(82599, 2)).toEqual([41300, 41299]);
  });
});

describe("monthly expense fixed migration", () => {
  it("copies only simple fixed expenses to the next month when requested", async () => {
    const sourceMonth = monthlyExpenseMonth({ id: "june-2026", year: 2026, month: 6 });
    const simpleFixed = monthlyExpenseItem({
      id: "fixed-1",
      month_id: sourceMonth.id,
      description: "Condomínio",
      amount_cents: 64000,
      total_purchase_cents: 64000,
      installment_group_id: "fixed-group"
    });
    const { db, items } = monthlyExpenseMigrationDb([sourceMonth], [
      simpleFixed,
      monthlyExpenseItem({ id: "variable-1", month_id: sourceMonth.id, expense_type: "VARIAVEL" }),
      monthlyExpenseItem({ id: "reserve-1", month_id: sourceMonth.id, expense_type: "RESERVA" }),
      monthlyExpenseItem({
        id: "fixed-installment-1",
        month_id: sourceMonth.id,
        expense_type: "FIXO",
        installment_number: 1,
        installment_total: 3,
        installment_group_id: "installment-group"
      })
    ]);

    const result = await migrateMonthlyFixedExpensesToNextMonth(db as never, "user-1", sourceMonth.id);
    const copiedItems = items.filter((item) => item.month_id === result.detail.month.id);

    expect(result.copied).toBe(1);
    expect(result.detail.month.year).toBe(2026);
    expect(result.detail.month.month).toBe(7);
    expect(copiedItems).toHaveLength(1);
    expect(copiedItems[0]).toMatchObject({
      category_id: simpleFixed.category_id,
      payment_method_id: simpleFixed.payment_method_id,
      description: simpleFixed.description,
      amount_cents: simpleFixed.amount_cents,
      total_purchase_cents: simpleFixed.total_purchase_cents,
      installment_number: 1,
      installment_total: 1,
      expense_type: "FIXO"
    });
    expect(copiedItems[0].id).not.toBe(simpleFixed.id);
    expect(copiedItems[0].installment_group_id).not.toBe(simpleFixed.installment_group_id);
  });

  it("uses January as the next month when migrating December", async () => {
    const december = monthlyExpenseMonth({ id: "december-2026", year: 2026, month: 12 });
    const { db } = monthlyExpenseMigrationDb([december], [
      monthlyExpenseItem({ month_id: december.id, description: "Internet" })
    ]);

    const result = await migrateMonthlyFixedExpensesToNextMonth(db as never, "user-1", december.id);

    expect(result.copied).toBe(1);
    expect(result.detail.month.year).toBe(2027);
    expect(result.detail.month.month).toBe(1);
    expect(result.detail.items[0].description).toBe("Internet");
  });

  it("does not duplicate fixed expenses already present in the next month", async () => {
    const june = monthlyExpenseMonth({ id: "june-2026", year: 2026, month: 6 });
    const july = monthlyExpenseMonth({ id: "july-2026", year: 2026, month: 7 });
    const sourceItem = monthlyExpenseItem({ id: "source-fixed", month_id: june.id });
    const existingTargetItem = monthlyExpenseItem({
      id: "target-fixed",
      month_id: july.id,
      installment_group_id: "target-group"
    });
    const { db, items } = monthlyExpenseMigrationDb([june, july], [sourceItem, existingTargetItem]);

    const result = await migrateMonthlyFixedExpensesToNextMonth(db as never, "user-1", june.id);

    expect(result.copied).toBe(0);
    expect(items.filter((item) => item.month_id === july.id)).toHaveLength(1);
  });
});

describe("monthly expense deletion", () => {
  const june = monthlyExpenseMonth({ id: "june-2026", month: 6 });
  const july = monthlyExpenseMonth({ id: "july-2026", month: 7 });
  const august = monthlyExpenseMonth({ id: "august-2026", month: 8 });
  const installment = (id: string, monthId: string, number: number, overrides: Partial<MonthlyExpenseItemRow> = {}) =>
    monthlyExpenseItem({
      id, month_id: monthId, installment_number: number, installment_total: 3, installment_group_id: "purchase", ...overrides
    });
  const setup = () => monthlyExpenseMigrationDb([june, july, august], [
    installment("p1", june.id, 1),
    installment("p2", july.id, 2),
    installment("p3", august.id, 3),
    // parcela editada: virou avulsa, mas manteve o grupo
    installment("edited", july.id, 1, { installment_total: 1 }),
    installment("other-purchase", july.id, 1, { installment_group_id: "other" }),
    installment("other-user", july.id, 2, { user_id: "user-2" }),
    monthlyExpenseItem({ id: "single", month_id: july.id, installment_group_id: "single-group" })
  ]);

  it("removes every installment of the purchase across months", async () => {
    const { db, items } = setup();

    await deleteMonthlyExpenseItem(db as never, "user-1", july.id, "p2");

    expect(items.map((item) => item.id)).toEqual(["edited", "other-purchase", "other-user", "single"]);
  });

  it.each(["single", "edited"])("removes only the %s expense", async (itemId) => {
    const { db, items } = setup();

    await deleteMonthlyExpenseItem(db as never, "user-1", july.id, itemId);

    expect(items).toHaveLength(6);
    expect(items.map((item) => item.id)).not.toContain(itemId);
  });
});

describe("monthly income", () => {
  const june = monthlyExpenseMonth({ id: "june-2026" });
  const base = { description: "Salário", paymentMethodId: "pix", totalPurchaseCents: 500000, installmentTotal: 3 };

  it("forces the income category and a single installment", async () => {
    const { db, items } = monthlyExpenseMigrationDb([june], []);

    const detail = await createMonthlyExpenseItem(db as never, "user-1", june.id, {
      ...base, categoryId: "mercado", expenseType: "ENTRADA"
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ category_id: "entrada", installment_total: 1, amount_cents: 500000 });
    expect(detail.summary).toMatchObject({ incomeCents: 500000, monthTotalCents: 0 });
  });

  it("rejects an expense using the income category", async () => {
    const { db } = monthlyExpenseMigrationDb([june], []);

    await expect(createMonthlyExpenseItem(db as never, "user-1", june.id, {
      ...base, categoryId: "entrada", expenseType: "VARIAVEL"
    })).rejects.toThrow("invalid_category");
  });

  it("migrates only the recurring income, keeping its type", async () => {
    const { db } = monthlyExpenseMigrationDb([june], [
      monthlyExpenseItem({ id: "salary", month_id: june.id, category_id: "entrada", expense_type: "ENTRADA_FIXA" }),
      monthlyExpenseItem({ id: "bonus", month_id: june.id, category_id: "entrada", expense_type: "ENTRADA" })
    ]);

    const result = await migrateMonthlyFixedExpensesToNextMonth(db as never, "user-1", june.id);

    expect(result.detail.items.map((item) => item.expenseType)).toEqual(["ENTRADA_FIXA"]);
  });

  it.each([
    ["Entrada", "VARIAVEL", "1", "categoria_incompativel_com_tipo"],
    ["Mercado", "ENTRADA", "1", "categoria_incompativel_com_tipo"],
    ["Entrada", "ENTRADA", "2", "entrada_sem_parcelas"]
  ])("rejects a CSV row with category %s, type %s and %s installment(s)", async (categoria, tipo, parcelas, message) => {
    const { db, items } = monthlyExpenseMigrationDb([june], []);
    const csv = serializeMonthlyExpenseCsv([{
      descricao: "Linha",
      categoria,
      valor_total: "10,00",
      numero_parcelas: parcelas,
      parcela_atual: "1",
      metodo_pagamento: "PIX",
      tipo
    }]);

    const result = await importMonthlyExpenseCsv(db as never, "user-1", june.id, { csv });

    expect(result.errors).toEqual([{ line: 2, message }]);
    expect(items).toHaveLength(0);
  });
});

describe("monthly expense CSV", () => {
  it("serializes and parses the editable monthly CSV columns", () => {
    const csv = serializeMonthlyExpenseCsv([{
      descricao: "Cinema, pipoca",
      categoria: "Lazer",
      valor_total: "100,00",
      numero_parcelas: "1",
      parcela_atual: "1",
      metodo_pagamento: "PIX",
      tipo: "VARIAVEL"
    }]);

    expect(parseMonthlyExpenseCsv(csv)).toEqual([{
      descricao: "Cinema, pipoca",
      categoria: "Lazer",
      valor_total: "100,00",
      numero_parcelas: "1",
      parcela_atual: "1",
      metodo_pagamento: "PIX",
      tipo: "VARIAVEL"
    }]);
  });
});

describe("monthly expense shortcut payload", () => {
  it("accepts merchant, amount, and optional source id in the shortcut body", () => {
    const input = sanitizeMonthlyExpenseShortcutPendingInput({
      merchant: "Mercado Exemplo",
      amount: "R$ 45,90",
      sourceId: "atalho-2026-07-03T01:00:00"
    });

    expect(input).toEqual({
      description: "Mercado Exemplo",
      amountCents: 4590,
      transactionDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      merchantName: "Mercado Exemplo",
      sourceId: "atalho-2026-07-03T01:00:00"
    });
  });

  it("rejects shortcut bodies with legacy or extra fields", () => {
    expect(() => sanitizeMonthlyExpenseShortcutPendingInput({
      merchant: "Mercado Exemplo",
      amount: "R$ 45,90",
      description: "Compra antiga"
    } as never)).toThrow("invalid_shortcut_payload");

    expect(() => sanitizeMonthlyExpenseShortcutPendingInput({
      Merchant: "Mercado Exemplo",
      amount: "R$ 45,90"
    } as never)).toThrow("invalid_shortcut_payload");

    expect(() => sanitizeMonthlyExpenseShortcutPendingInput({
      merchant: "Mercado Exemplo"
    } as never)).toThrow("invalid_shortcut_payload");
  });

  it("parses money strings sent by iPhone shortcuts", () => {
    expect(parseShortcutMoneyAmount("R$ 45,90")).toBe(4590);
    expect(parseShortcutMoneyAmount("$45.90")).toBe(4590);
    expect(parseShortcutMoneyAmount("R$ 1.234,56")).toBe(123456);
    expect(parseShortcutMoneyAmount("US$1,234.56")).toBe(123456);
  });

  it("rejects invalid money strings", () => {
    expect(() => parseShortcutMoneyAmount("R$ 0,00")).toThrow("invalid_amount");
    expect(() => parseShortcutMoneyAmount("sem valor")).toThrow("invalid_amount");
  });
});

describe("monthly expense pending items", () => {
  it("lists pending purchases from every month for the authenticated user", async () => {
    const selectedMonth = monthlyExpenseMonth({ id: "june-2026" });
    const pendingRows = [
      {
        id: "pending-july",
        user_id: "user-1",
        month_id: "july-2026",
        description: "Mercado",
        amount_cents: 4590,
        transaction_date: "2026-07-03",
        merchant_name: "Mercado",
        raw_source: null,
        source_id: null,
        status: "PENDING",
        approved_item_id: null,
        created_at: "2026-07-03 00:00:00",
        updated_at: "2026-07-03 00:00:00"
      },
      {
        id: "pending-may",
        user_id: "user-1",
        month_id: "may-2026",
        description: "Farmácia",
        amount_cents: 1990,
        transaction_date: "2026-05-20",
        merchant_name: "Farmácia",
        raw_source: null,
        source_id: null,
        status: "PENDING",
        approved_item_id: null,
        created_at: "2026-05-20 00:00:00",
        updated_at: "2026-05-20 00:00:00"
      }
    ];
    const calls: Array<{ sql: string; args: unknown[] }> = [];
    const db = {
      execute: async ({ sql, args }: { sql: string; args: unknown[] }) => {
        calls.push({ sql, args });
        if (sql.includes("FROM monthly_expense_months")) {
          return { rows: [selectedMonth] };
        }

        if (sql.includes("FROM monthly_expense_pending_items")) {
          return { rows: pendingRows };
        }

        throw new Error(`Unexpected SQL: ${sql}`);
      }
    };

    const result = await listMonthlyExpensePendingItems(db as never, "user-1", selectedMonth.id);

    expect(result.map((item) => item.monthId)).toEqual(["july-2026", "may-2026"]);
    expect(calls.at(-1)?.args).toEqual(["user-1"]);
    expect(calls.at(-1)?.sql).not.toContain("month_id = ?");
  });

  it("approves a pending purchase into the selected month", async () => {
    const activeMonth = monthlyExpenseMonth({ id: "june-2026", month: 6 });
    const pendingRow = {
      id: "pending-may",
      user_id: "user-1",
      month_id: "may-2026",
      description: "Mercado",
      amount_cents: 4590,
      transaction_date: "2026-05-20",
      merchant_name: "Mercado",
      raw_source: null,
      source_id: null,
      status: "PENDING",
      approved_item_id: null,
      created_at: "2026-05-20 00:00:00",
      updated_at: "2026-05-20 00:00:00"
    };
    const items: Array<Record<string, unknown>> = [];
    const batchStatements: Array<{ sql: string; args: unknown[] }> = [];
    const db = {
      execute: async ({ sql, args }: { sql: string; args: unknown[] }) => {
        if (sql.includes("FROM monthly_expense_months")) {
          return { rows: [activeMonth] };
        }

        if (sql.includes("FROM monthly_expense_pending_items")) {
          return { rows: [pendingRow] };
        }

        if (sql.includes("FROM monthly_expense_items")) {
          return { rows: items };
        }

        throw new Error(`Unexpected SQL: ${sql}`);
      },
      batch: async (statements: Array<{ sql: string; args: unknown[] }>) => {
        batchStatements.push(...statements);
        const insert = statements.find((statement) => statement.sql.includes("INSERT INTO monthly_expense_items"));
        if (insert) {
          const [, userId, monthId, categoryId, paymentMethodId, description, amountCents, totalPurchaseCents, installmentNumber, installmentTotal, expenseType, installmentGroupId] = insert.args;
          items.push({
            id: insert.args[0],
            user_id: userId,
            month_id: monthId,
            category_id: categoryId,
            payment_method_id: paymentMethodId,
            description,
            amount_cents: amountCents,
            total_purchase_cents: totalPurchaseCents,
            installment_number: installmentNumber,
            installment_total: installmentTotal,
            expense_type: expenseType,
            installment_group_id: installmentGroupId,
            created_at: "2026-06-01 00:00:00",
            updated_at: "2026-06-01 00:00:00"
          });
        }
        pendingRow.status = "APPROVED";
        return [];
      }
    };

    const result = await approveMonthlyExpensePendingItem(db as never, "user-1", activeMonth.id, pendingRow.id, {
      categoryId: "mercado",
      paymentMethodId: "pix",
      installmentTotal: 1,
      expenseType: "VARIAVEL"
    });

    expect(result.month.id).toBe(activeMonth.id);
    expect(result.items[0]?.monthId).toBe(activeMonth.id);
    expect(result.items[0]?.categoryName).toBe("Mercado");
    expect(result.items[0]?.paymentMethodName).toBe("PIX");
    expect(pendingRow.status).toBe("APPROVED");
    expect(batchStatements.at(-1)?.sql).not.toContain("month_id = ?");
  });

  it("rejects a category or payment method outside the fixed lists", async () => {
    const db = {
      execute: async (statement: { sql: string }) => {
        if (statement.sql.includes("FROM monthly_expense_months")) return { rows: [monthlyExpenseMonth({})] };
        throw new Error(`Unexpected SQL: ${statement.sql}`);
      }
    };
    const base = { description: "Teste", totalPurchaseCents: 1000, installmentTotal: 1, expenseType: "VARIAVEL" as const };

    await expect(createMonthlyExpenseItem(db as never, "user-1", "month-1", { ...base, categoryId: "inexistente", paymentMethodId: "pix" }))
      .rejects.toThrow("invalid_category");
    await expect(createMonthlyExpenseItem(db as never, "user-1", "month-1", { ...base, categoryId: "mercado", paymentMethodId: "inexistente" }))
      .rejects.toThrow("invalid_payment_method");
  });
});
