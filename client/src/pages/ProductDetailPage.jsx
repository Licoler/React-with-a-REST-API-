import React, { useState } from "react";
import { formatPrice } from "../utils/catalogLogic.js";

export default function ProductDetailPage({ product, loading, error, user, submitting, onOrder, onBack }) {
  const [quantity, setQuantity] = useState("1");
  const stock = Number(product?.stock || 0);
  const finalPrice = Number(product?.finalPrice ?? product?.price ?? 0);
  const image = product?.image || product?.image_name || "/picture.png";
  const submit = (event) => {
    event.preventDefault();
    const value = Number(quantity);
    if (!Number.isInteger(value) || value < 1 || value > stock) return;
    onOrder(value);
  };
  const onImageError = (event) => { if (event.currentTarget.dataset.fallback === "true") return; event.currentTarget.dataset.fallback = "true"; event.currentTarget.src = "/picture.png"; };
  if (loading) return <section className="panel">Загрузка...</section>;
  if (error && !product) return <section className="panel"><p className="field-error" role="alert">{error}</p><button className="btn" type="button" onClick={onBack}>← Назад</button></section>;
  if (!product) return <section className="panel">Товар не найден.</section>;
  return <>
    <div className="page-bar"><div><p className="eyebrow">КАРТОЧКА ТОВАРА</p><h1>{product.name}</h1></div><button className="btn" type="button" onClick={onBack}>← Назад</button></div>
    <div className="detail-grid panel">
      <img className="detail-image" src={image} alt={product.name} onError={onImageError} />
      <div><p className="eyebrow">{product.manufacturerName || product.name} · {product.category?.name || "Без категории"}</p><h2>{product.name}</h2>
        <p>{product.description || "Описание отсутствует."}</p>
        {product.composition && <p><strong>Состав:</strong> {product.composition}</p>}
        <p><strong>Остаток:</strong> {stock}</p>
        <div className="detail-price">{Number(product.discountPercent) > 0 && <span className="price-old">{formatPrice(product.price)}</span>}<span className="price-current">{formatPrice(finalPrice)}</span>{Number(product.discountPercent) > 0 && <span className="discount-badge">−{product.discountPercent}%</span>}</div>
        {user ? <form className="add-row" onSubmit={submit}>
          <label className="quantity-label" htmlFor="quantity">Количество</label><input id="quantity" className="input quantity-input" type="number" min="1" max={stock} step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} disabled={submitting || stock < 1} />
          <button className="btn btn-primary" type="submit" disabled={submitting || stock < 1 || !Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > stock}>{submitting ? "Загрузка..." : "Оформить заказ"}</button>
          {stock < 1 && <span className="field-hint">Товара нет в наличии.</span>}
        </form> : <p className="guest-note">Войдите, чтобы оформить заказ.</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
    </div>
  </>;
}
