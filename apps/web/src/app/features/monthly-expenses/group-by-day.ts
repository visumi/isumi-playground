export interface DayGroup<T> {
  key: string;
  label: string;
  items: T[];
}

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Agrupa por dia local de `createdAt`, mantendo a ordem de chegada dentro do dia.
export function groupByDay<T extends { createdAt: string }>(items: T[], now = new Date()): DayGroup<T>[] {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const today = dayKey(now);
  const yesterdayKey = dayKey(yesterday);
  const groups = new Map<string, DayGroup<T>>();

  for (const item of [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const date = new Date(item.createdAt);
    const key = dayKey(date);
    let group = groups.get(key);
    if (!group) {
      const label = key === today ? "Hoje"
        : key === yesterdayKey ? "Ontem"
        : date.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
      group = { key, label, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }

  return [...groups.values()];
}

export type SortOrder = "recent" | "oldest" | "highest" | "lowest";

// Por data mantém os grupos por dia; por valor vira uma lista única.
export function sortAndGroup<T extends { createdAt: string; amountCents: number }>(
  items: T[],
  order: SortOrder,
  now = new Date()
): DayGroup<T>[] {
  if (order === "recent" || order === "oldest") {
    const groups = groupByDay(items, now);
    return order === "recent" ? groups : groups.reverse().map((group) => ({ ...group, items: group.items.reverse() }));
  }

  if (items.length === 0) {
    return [];
  }

  const direction = order === "highest" ? -1 : 1;
  const sorted = [...items].sort((a, b) =>
    direction * (a.amountCents - b.amountCents) || b.createdAt.localeCompare(a.createdAt));

  return [{ key: order, label: order === "highest" ? "Maiores valores" : "Menores valores", items: sorted }];
}
