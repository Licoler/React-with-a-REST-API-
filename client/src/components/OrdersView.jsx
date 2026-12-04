import React from "react";
import OrderItem from "./OrderItem.jsx";
import { formatPrice } from "../utils/catalogLogic.js";

const statusLabels = { new: "Новый", completed: "Завершён", cancelled: "Отменён" };
const formatDate = (value) => value ? new Date(value).toLocaleString("ru-RU") : "Дата не указана";

export default function OrdersView({ orders, user, busy, onStatusChange, onDelete }) {
  const manager = user?.role === "manager" || user?.role === "admin";
  const admin = user?.role === "admin";
  return <section className="orders-list">
    {orders.length === 0 && <div className="panel empty-state">Заказов пока нет.</div>}
    {orders.map((order) => <article className="panel order-card" key={order.id}>
      <div className="order-heading"><div><h2>Заказ №{order.id}</h2><p>{order.user?.fullName || "Клиент"} · {formatDate(order.createdAt)}</p></div>
        <div className="order-controls"><span className={`status-badge status-${order.status}`}>{statusLabels[order.status] || order.status}</span><strong className="order-total">{formatPrice(order.totalPrice)}</strong></div>
      </div>
      <div className="order-lines">{(order.items || []).length ? order.items.map((item) => <OrderItem key={item.id} item={item} />) : <p className="field-hint">В заказе нет позиций.</p>}</div>
      <div className="draft-actions">
        {order.status !== "cancelled" && <button className="btn btn-danger" type="button" disabled={busy} onClick={() => onStatusChange(order.id, "cancelled")}>{busy ? "Загрузка..." : "Отменить заказ"}</button>}
        {manager && order.status === "new" && <button className="btn btn-primary" type="button" disabled={busy} onClick={() => onStatusChange(order.id, "completed")}>{busy ? "Загрузка..." : "Завершить заказ"}</button>}
        {admin && <button className="btn btn-danger" type="button" disabled={busy} onClick={() => onDelete(order.id)}>{busy ? "Загрузка..." : "Удалить заказ"}</button>}
      </div>
    </article>)}
  </section>;
}
