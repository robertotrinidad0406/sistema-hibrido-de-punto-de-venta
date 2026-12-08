ALTER TABLE "products"
  ADD CONSTRAINT "products_cost_nonnegative" CHECK ("cost" >= 0),
  ADD CONSTRAINT "products_price_nonnegative" CHECK ("price" >= 0),
  ADD CONSTRAINT "products_stock_nonnegative" CHECK ("stock" >= 0),
  ADD CONSTRAINT "products_min_stock_nonnegative" CHECK ("min_stock" >= 0);

ALTER TABLE "cart_items"
  ADD CONSTRAINT "cart_items_quantity_positive" CHECK ("quantity" > 0);

ALTER TABLE "cash_registers"
  ADD CONSTRAINT "cash_registers_opening_amount_nonnegative" CHECK ("opening_amount" >= 0),
  ADD CONSTRAINT "cash_registers_closing_amount_nonnegative" CHECK ("closing_amount" IS NULL OR "closing_amount" >= 0),
  ADD CONSTRAINT "cash_registers_status_consistency" CHECK (
    ("status" = 'open' AND "closed_by" IS NULL AND "closed_at" IS NULL AND "closing_amount" IS NULL)
    OR ("status" = 'closed' AND "closed_by" IS NOT NULL AND "closed_at" IS NOT NULL AND "closing_amount" IS NOT NULL)
  );

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_total_nonnegative" CHECK ("total" >= 0);

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_unit_price_nonnegative" CHECK ("unit_price" >= 0),
  ADD CONSTRAINT "order_items_unit_cost_nonnegative" CHECK ("unit_cost" >= 0),
  ADD CONSTRAINT "order_items_subtotal_matches_quantity" CHECK ("subtotal" = "quantity" * "unit_price");

ALTER TABLE "sales"
  ADD CONSTRAINT "sales_total_nonnegative" CHECK ("total" >= 0);

ALTER TABLE "sale_items"
  ADD CONSTRAINT "sale_items_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "sale_items_unit_price_nonnegative" CHECK ("unit_price" >= 0),
  ADD CONSTRAINT "sale_items_unit_cost_nonnegative" CHECK ("unit_cost" >= 0),
  ADD CONSTRAINT "sale_items_subtotal_matches_quantity" CHECK ("subtotal" = "quantity" * "unit_price");

ALTER TABLE "cash_movements"
  ADD CONSTRAINT "cash_movements_amount_nonzero" CHECK ("amount" <> 0);

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_quantity_change_nonzero" CHECK ("quantity_change" <> 0),
  ADD CONSTRAINT "inventory_movements_stock_after_nonnegative" CHECK ("stock_after" >= 0);
