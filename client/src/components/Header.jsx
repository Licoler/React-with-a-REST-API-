import React from "react";

export default function Header({ companyName, user, onCatalog, onLogin, onLogout, onOrders }) {
  return <header className="app-header">
    <button className="brand brand-button" type="button" onClick={onCatalog}><img src="/logo.png" alt="" /><span><span className="brand-title">{companyName}</span><span className="brand-subtitle">Обувь для вашего шага</span></span></button>
    <div className="header-actions">
      {user && <button className="btn" type="button" onClick={onOrders}>Заказы</button>}
      {user ? <><div className="user-badge"><div className="user-fio">{user.fullName}</div><div className="user-role">{user.role}</div></div><button className="btn" type="button" onClick={onLogout}>Выйти</button></> : <button className="btn btn-primary" type="button" onClick={onLogin}>Войти</button>}
    </div>
  </header>;
}
