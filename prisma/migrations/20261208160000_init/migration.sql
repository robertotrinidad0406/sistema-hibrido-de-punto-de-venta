-- Add indexes omitted from the original initial migration.
CREATE INDEX "users_role_id_idx" ON "users"("role_id");
CREATE INDEX "products_category_id_idx" ON "products"("category_id");
CREATE INDEX "addresses_customer_id_idx" ON "addresses"("customer_id");
CREATE INDEX "carts_customer_id_idx" ON "carts"("customer_id");
CREATE INDEX "cart_items_product_id_idx" ON "cart_items"("product_id");
CREATE INDEX "cash_registers_opened_by_idx" ON "cash_registers"("opened_by");
CREATE INDEX "cash_registers_closed_by_idx" ON "cash_registers"("closed_by");
CREATE INDEX "orders_customer_id_idx" ON "orders"("customer_id");
CREATE INDEX "orders_recorded_by_idx" ON "orders"("recorded_by");
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at");
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");
CREATE INDEX "order_status_history_order_id_changed_at_idx" ON "order_status_history"("order_id", "changed_at");
CREATE INDEX "order_status_history_changed_by_idx" ON "order_status_history"("changed_by");
CREATE INDEX "sales_user_id_idx" ON "sales"("user_id");
CREATE INDEX "sales_customer_id_idx" ON "sales"("customer_id");
CREATE INDEX "sales_cash_register_id_idx" ON "sales"("cash_register_id");
CREATE INDEX "sales_created_at_idx" ON "sales"("created_at");
CREATE INDEX "sale_items_sale_id_idx" ON "sale_items"("sale_id");
CREATE INDEX "sale_items_product_id_idx" ON "sale_items"("product_id");
CREATE INDEX "cash_movements_cash_register_id_created_at_idx" ON "cash_movements"("cash_register_id", "created_at");
CREATE INDEX "cash_movements_user_id_idx" ON "cash_movements"("user_id");
CREATE INDEX "cash_movements_sale_id_idx" ON "cash_movements"("sale_id");
CREATE INDEX "inventory_movements_product_id_created_at_idx" ON "inventory_movements"("product_id", "created_at");
CREATE INDEX "inventory_movements_user_id_idx" ON "inventory_movements"("user_id");
CREATE INDEX "inventory_movements_sale_id_idx" ON "inventory_movements"("sale_id");
CREATE INDEX "inventory_movements_order_id_idx" ON "inventory_movements"("order_id");

-- Match the cascading deletes declared by the Prisma schema.
ALTER TABLE "cart_items" DROP CONSTRAINT "cart_items_cart_id_fkey";
ALTER TABLE "cart_items"
  ADD CONSTRAINT "cart_items_cart_id_fkey"
  FOREIGN KEY ("cart_id") REFERENCES "carts"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_items" DROP CONSTRAINT "order_items_order_id_fkey";
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_status_history" DROP CONSTRAINT "order_status_history_order_id_fkey";
ALTER TABLE "order_status_history"
  ADD CONSTRAINT "order_status_history_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sale_items" DROP CONSTRAINT "sale_items_sale_id_fkey";
ALTER TABLE "sale_items"
  ADD CONSTRAINT "sale_items_sale_id_fkey"
  FOREIGN KEY ("sale_id") REFERENCES "sales"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
