import React from "react";
import { formatPrice } from "../utils/catalogLogic.js";

export default function ProductCard({ product, onSelect }) {
  const image = product.image || product.image_name || "/picture.png";
  const stock = Number(product.stock || 0);
  const manufacturer = product.manufacturerName || product.name;
  const category = product.category?.name || "Без категории";
  const finalPrice = Number(product.finalPrice ?? product.price ?? 0);
  const onImageError = (event) => {
    if (event.currentTarget.dataset.fallback === "true") return;
    event.currentTarget.dataset.fallback = "true";
    event.currentTarget.src = "/picture.png";
  };
  return (
    <article className={`product-card ${stock <= 3 ? "low-stock" : ""}`} role="button" tabIndex={0} onClick={() => onSelect(product.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSelect(product.id); }}>
      <img className="product-thumb" src={image} alt={product.name} onError={onImageError} />
      <div>
        <h2 className="product-title">{manufacturer} | {product.name}</h2>
        <div className="product-meta"><span>Категория: {category}</span><span>Количество: {stock > 5 ? "Много" : stock > 0 ? "Мало" : "Нет в наличии"} ({stock})</span><span>Состав: {product.composition || product.description || "Не указан"}</span></div>
      </div>
      <div className="product-price-col">
        {Number(product.discountPercent) > 0 && <span className="price-old">{formatPrice(product.price)}</span>}
        <span className="price-current">{formatPrice(finalPrice)}</span>
        {Number(product.discountPercent) > 0 ? <span className="discount-badge">Скидка −{product.discountPercent}%</span> : <span className="price-note">Без скидки</span>}
      </div>
    </article>
  );
}
