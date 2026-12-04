import test from "node:test";
import assert from "node:assert/strict";
import { formatPrice } from "../utils/catalogLogic.js";

test("formats server prices with Russian locale and ruble currency", () => {
  assert.equal(formatPrice(12500), "12 500 ₽");
  assert.equal(formatPrice("750.5"), "750,5 ₽");
});
