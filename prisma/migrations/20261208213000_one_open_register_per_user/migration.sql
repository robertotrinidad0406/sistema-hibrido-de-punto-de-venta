CREATE UNIQUE INDEX "cash_registers_one_open_per_user_key"
ON "cash_registers" ("opened_by")
WHERE "status" = 'open';
