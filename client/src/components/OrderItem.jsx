import React from "react";
import { formatPrice } from "../utils/catalogLogic.js";

export default function OrderItem({ item }) {
  const product = item.product || {};
  const name = product.name || `Товар №${item.productId}`;
  const unitPrice = Number(item.unitPrice || 0);
  return <div className="order-line"><div><strong>{name}</strong><span className="line-sub">{item.size ? `Размер ${item.size} · ` : ""}{item.quantity} шт. × {formatPrice(unitPrice)}</span></div><strong>{formatPrice(item.quantity * unitPrice)}</strong></div>;
}
