import React from "react";
import ProductCard from "../components/ProductCard.jsx";

export default function CatalogPage({ products, categories, user, search, setSearch, categoryId, setCategoryId, sortBy, setSortBy, loading, error, onSelect }) {
  return <>
    <div className="page-bar"><div><p className="eyebrow">КОЛЛЕКЦИЯ ОБУВИ</p><h1>Каталог товаров</h1></div><span className="results-count">{loading ? "Загрузка..." : `${products.length} моделей`}</span></div>
    {user ? <section className="filters-bar" aria-label="Поиск и фильтры">
      <input className="input" aria-label="Поиск" placeholder="Поиск по названию и описанию..." value={search} onChange={(event) => setSearch(event.target.value)} />
      <select className="select" aria-label="Категория" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} disabled={loading}><option value="">Все категории</option>{categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}</select>
      <select className="select" aria-label="Сортировка по цене" value={sortBy} onChange={(event) => setSortBy(event.target.value)} disabled={loading}><option value="">Без сортировки</option><option value="price_asc">Цена: по возрастанию</option><option value="price_desc">Цена: по убыванию</option></select>
    </section> : <p className="guest-note">Гостевой режим: каталог доступен для просмотра. Войдите, чтобы искать, фильтровать и оформлять заказы.</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {loading ? <div className="panel">Загрузка...</div> : <section className="catalog-list">{products.length ? products.map((product) => <ProductCard key={product.id} product={product} onSelect={onSelect} />) : !error && <div className="panel empty-state">По вашему запросу товары не найдены.</div>}</section>}
  </>;
}
