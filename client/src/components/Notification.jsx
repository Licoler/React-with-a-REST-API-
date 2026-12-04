import React from "react";

const icons = { info: "ℹ", warning: "⚠", error: "✕" };

export default function Notification({ notice, onClose }) {
  if (!notice) return null;
  return (
    <aside className={`notice notice-${notice.type}`} role="status">
      <span className="notice-icon" aria-hidden="true">{icons[notice.type] || icons.info}</span>
      <div className="notice-body"><strong>{notice.title}</strong><span>{notice.message}</span></div>
      <button className="btn notice-close" type="button" onClick={onClose} aria-label="Закрыть уведомление">×</button>
    </aside>
  );
}
