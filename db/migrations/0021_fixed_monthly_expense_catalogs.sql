PRAGMA foreign_keys = OFF;

-- Categorias e métodos de pagamento passam a ser listas fixas no código (apps/api/src/monthly-expenses.ts).
-- category_id e payment_method_id agora guardam o código fixo, não o id de uma linha de catálogo.

-- Se foreign_keys não puder ser desligado nesta conexão, o DROP abaixo zeraria approved_item_id; guardamos para restaurar.
CREATE TABLE _pending_approved_backup AS
  SELECT id, approved_item_id FROM monthly_expense_pending_items WHERE approved_item_id IS NOT NULL;

CREATE TABLE monthly_expense_items_new (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  month_id TEXT NOT NULL,
  category_id TEXT NOT NULL CHECK (category_id IN (
    'moradia', 'mercado', 'alimentacao', 'transporte', 'saude', 'educacao', 'lazer',
    'compras', 'assinaturas', 'contas', 'pets', 'viagem', 'reserva', 'outros'
  )),
  payment_method_id TEXT NOT NULL CHECK (payment_method_id IN ('caixa', 'picpay', 'pix', 'voucher', 'outros')),
  description TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  total_purchase_cents INTEGER NOT NULL CHECK (total_purchase_cents > 0),
  installment_number INTEGER NOT NULL DEFAULT 1 CHECK (installment_number > 0),
  installment_total INTEGER NOT NULL DEFAULT 1 CHECK (installment_total > 0),
  expense_type TEXT NOT NULL CHECK (expense_type IN ('FIXO', 'VARIAVEL', 'RESERVA')),
  installment_group_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (month_id) REFERENCES monthly_expense_months(id) ON DELETE CASCADE
);

-- SQLite só dobra caixa de ASCII, então as variantes com acento são listadas explicitamente.
INSERT INTO monthly_expense_items_new (
  id, user_id, month_id, category_id, payment_method_id, description, amount_cents, total_purchase_cents,
  installment_number, installment_total, expense_type, installment_group_id, created_at, updated_at
)
SELECT
  i.id, i.user_id, i.month_id,
  CASE
    WHEN c.name IN ('ALIMENTAÇÃO', 'Alimentação', 'alimentação', 'ALIMENTACAO', 'Alimentacao', 'alimentacao') THEN 'alimentacao'
    WHEN lower(c.name) = 'assinaturas' THEN 'assinaturas'
    WHEN lower(c.name) = 'casa' THEN 'moradia'
    WHEN lower(c.name) = 'conta' THEN 'contas'
    WHEN lower(c.name) = 'investimento' THEN 'reserva'
    WHEN lower(c.name) = 'lazer' THEN 'lazer'
    WHEN lower(c.name) = 'transporte' THEN 'transporte'
    ELSE 'outros'
  END,
  CASE
    WHEN lower(p.name) = 'caixa' THEN 'caixa'
    WHEN lower(p.name) = 'picpay' THEN 'picpay'
    WHEN lower(p.name) = 'pix' THEN 'pix'
    ELSE 'outros'
  END,
  i.description, i.amount_cents, i.total_purchase_cents,
  i.installment_number, i.installment_total, i.expense_type, i.installment_group_id, i.created_at, i.updated_at
FROM monthly_expense_items i
LEFT JOIN monthly_expense_categories c ON c.id = i.category_id
LEFT JOIN monthly_expense_payment_methods p ON p.id = i.payment_method_id;

DROP TABLE monthly_expense_items;
ALTER TABLE monthly_expense_items_new RENAME TO monthly_expense_items;

CREATE INDEX IF NOT EXISTS idx_monthly_expense_items_month
  ON monthly_expense_items (month_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_monthly_expense_items_group
  ON monthly_expense_items (installment_group_id, installment_number);

UPDATE monthly_expense_pending_items
SET approved_item_id = (SELECT b.approved_item_id FROM _pending_approved_backup b WHERE b.id = monthly_expense_pending_items.id)
WHERE id IN (SELECT id FROM _pending_approved_backup)
  AND approved_item_id IS NULL
  AND (SELECT b.approved_item_id FROM _pending_approved_backup b WHERE b.id = monthly_expense_pending_items.id) IN (SELECT id FROM monthly_expense_items);

DROP TABLE _pending_approved_backup;
DROP TABLE monthly_expense_categories;
DROP TABLE monthly_expense_payment_methods;

PRAGMA foreign_keys = ON;
