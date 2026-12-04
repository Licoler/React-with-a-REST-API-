import React, { useCallback, useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import Notification from "./components/Notification.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import { api } from "./services/api.js";

const USER_KEY = "stepmarket_user";
const companyName = "СтепМаркет";
const readUser = () => {
  try {
    const value = JSON.parse(localStorage.getItem(USER_KEY));
    if (!value || !["id", "login", "fullName", "role"].every((key) => key in value)) return null;
    return { id: value.id, login: value.login, fullName: value.fullName, role: value.role };
  } catch { return null; }
};

export default function App() {
  const [user, setUser] = useState(readUser);
  const [screen, setScreen] = useState("catalog");
  const [previousScreen, setPreviousScreen] = useState("catalog");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [login, setLogin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState({ catalog: false, categories: false, product: false, orders: false, login: false, order: false, action: false });
  const [catalogError, setCatalogError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [productError, setProductError] = useState("");
  const canManageOrders = user?.role === "manager" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  const setBusy = (key, value) => setLoading((current) => ({ ...current, [key]: value }));
  const showNotice = (type, title, message) => setNotice({ type, title, message });

  const loadCatalog = useCallback(async (filters = {}) => {
    setBusy("catalog", true); setCatalogError("");
    try { setProducts(await api.products(filters)); }
    catch (error) { setCatalogError(error.message); }
    finally { setBusy("catalog", false); }
  }, []);

  const loadCategories = useCallback(async () => {
    setBusy("categories", true);
    try { setCategories(await api.categories()); }
    catch (error) { setCatalogError((current) => current || error.message); }
    finally { setBusy("categories", false); }
  }, []);

  const loadOrders = useCallback(async (activeUser = user) => {
    if (!activeUser) return;
    setBusy("orders", true); setOrdersError("");
    try { setOrders(await api.orders(activeUser.id)); }
    catch (error) { setOrdersError(error.message); }
    finally { setBusy("orders", false); }
  }, [user]);

  useEffect(() => { void loadCategories(); }, [loadCategories]);
  useEffect(() => {
    if (screen !== "catalog") return;
    void loadCatalog(user ? { search, categoryId, sort: sortBy } : {});
  }, [screen, user, search, categoryId, sortBy, loadCatalog]);
  useEffect(() => { if (screen === "orders" && user) void loadOrders(user); }, [screen, user, loadOrders]);

  const navigate = (next) => { setPreviousScreen(screen); setScreen(next); };
  const openProduct = async (id) => {
    setSelectedProduct(null); setProductError(""); setBusy("product", true); navigate("detail");
    try { setSelectedProduct(await api.product(id)); }
    catch (error) { setProductError(error.message); }
    finally { setBusy("product", false); }
  };
  const back = () => setScreen(previousScreen === "orders" && canManageOrders ? "orders" : "catalog");

  const handleLogin = async (event) => {
    event.preventDefault(); setLoginError("");
    const cleaned = login.trim();
    if (!cleaned) { setLoginError("Введите логин пользователя."); return; }
    setBusy("login", true);
    try {
      const authenticated = await api.login(cleaned);
      const safeUser = { id: authenticated.id, login: authenticated.login, fullName: authenticated.fullName, role: authenticated.role };
      localStorage.setItem(USER_KEY, JSON.stringify(safeUser));
      setUser(safeUser); setLogin(""); setScreen("catalog");
      showNotice("info", "Вход выполнен", `Добро пожаловать, ${safeUser.fullName}.`);
    } catch (error) { setLoginError(error.message); }
    finally { setBusy("login", false); }
  };

  const handleLogout = () => {
    localStorage.removeItem(USER_KEY); setUser(null); setOrders([]); setSearch(""); setCategoryId(""); setSortBy("");
    setScreen("catalog"); setPreviousScreen("catalog");
  };

  const handleOrder = async (quantity) => {
    if (!user || !selectedProduct) return;
    setBusy("order", true); setProductError("");
    try {
      await api.createOrder(user.id, { productId: selectedProduct.id, quantity });
      showNotice("info", "Заказ оформлен", "Заказ успешно сохранён.");
      const [freshProduct] = await Promise.allSettled([
        api.product(selectedProduct.id).then((value) => setSelectedProduct(value)),
        loadCatalog({ search, categoryId, sort: sortBy }),
      ]);
      if (freshProduct.status === "rejected") setProductError("Заказ сохранён, но не удалось обновить остаток товара. Обновите страницу.");
    } catch (error) { setProductError(error.message); }
    finally { setBusy("order", false); }
  };

  const handleOrderAction = async (orderId, status) => {
    if (!user) return;
    setBusy("action", true);
    try {
      await api.updateOrder(user.id, orderId, status);
      await Promise.all([loadOrders(user), loadCatalog(user ? { search, categoryId, sort: sortBy } : {})]);
      showNotice("info", status === "cancelled" ? "Заказ отменён" : "Заказ завершён", "Состояние заказа обновлено.");
    } catch (error) { setOrdersError(error.message); }
    finally { setBusy("action", false); }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!user || !isAdmin) return;
    setBusy("action", true);
    try {
      await api.deleteOrder(user.id, orderId);
      setOrders((current) => current.filter((order) => order.id !== orderId));
      await loadCatalog({ search, categoryId, sort: sortBy });
      showNotice("info", "Заказ удалён", `Заказ №${orderId} удалён.`);
    } catch (error) { setOrdersError(error.message); }
    finally { setBusy("action", false); }
  };

  return <div className="app-shell">
    <Header companyName={companyName} user={user} onCatalog={() => setScreen("catalog")} onLogin={() => navigate("login")} onLogout={handleLogout} onOrders={() => navigate("orders")} />
    <main className="container">
      <Notification notice={notice} onClose={() => setNotice(null)} />
      {screen === "catalog" && <CatalogPage products={products} categories={categories} user={user} search={search} setSearch={setSearch} categoryId={categoryId} setCategoryId={setCategoryId} sortBy={sortBy} setSortBy={setSortBy} loading={loading.catalog || loading.categories} error={catalogError} onSelect={openProduct} />}
      {screen === "login" && <LoginPage login={login} setLogin={(value) => { setLogin(value); setLoginError(""); }} error={loginError} loading={loading.login} onSubmit={handleLogin} onBack={back} />}
      {screen === "detail" && <ProductDetailPage product={selectedProduct} loading={loading.product} error={productError} user={user} submitting={loading.order} onOrder={handleOrder} onBack={back} />}
      {screen === "orders" && user && <OrdersPage orders={orders} user={user} loading={loading.orders} busy={loading.action} error={ordersError} onStatusChange={handleOrderAction} onDelete={handleDeleteOrder} onBack={() => setScreen("catalog")} />}
    </main>
    <footer className="app-footer">{companyName} <span>·</span> Коллекция, созданная для движения</footer>
  </div>;
}
