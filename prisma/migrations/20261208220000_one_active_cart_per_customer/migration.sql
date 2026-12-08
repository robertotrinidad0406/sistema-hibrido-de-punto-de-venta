CREATE UNIQUE INDEX "carts_one_active_per_customer_key"
ON "carts" ("customer_id")
WHERE "status" = 'active';
