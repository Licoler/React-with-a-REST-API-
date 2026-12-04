import React from "react";
import OrdersView from "../components/OrdersView.jsx";

export default function OrdersPage({ orders, user, loading, busy, error, onStatusChange, onDelete, onBack }) {
  return <>
    <div className="page-bar"><div><p className="eyebrow">ИСТОРИЯ ПОКУПОК</p><h1>Заказы</h1></div><button className="btn" type="button" onClick={onBack}>← В каталог</button></div>
    {error && <p className="field-error" role="alert">{error}</p>}
    {loading ? <section className="panel">Загрузка...</section> : <OrdersView orders={orders} user={user} busy={busy} onStatusChange={onStatusChange} onDelete={onDelete} />}
  </>;
}
