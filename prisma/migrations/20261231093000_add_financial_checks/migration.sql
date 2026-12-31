-- Enforce positive amounts and distinct settlement participants at the database layer
ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_amount_satang_positive" CHECK ("amount_satang" > 0);

ALTER TABLE "expense_splits"
  ADD CONSTRAINT "expense_splits_owed_satang_nonnegative" CHECK ("owed_satang" >= 0);

ALTER TABLE "settlements"
  ADD CONSTRAINT "settlements_amount_satang_positive" CHECK ("amount_satang" > 0),
  ADD CONSTRAINT "settlements_distinct_users" CHECK ("from_user_id" <> "to_user_id");
