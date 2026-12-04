import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/app.css";

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Application render failed:", error);
  }

  render() {
    if (this.state.hasError) {
      return <main className="container"><section className="panel"><h1>Не удалось открыть приложение</h1><p>Перезагрузите страницу. Если проблема повторяется, очистите сохранённые данные сайта.</p></section></main>;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(<AppErrorBoundary><React.StrictMode><App /></React.StrictMode></AppErrorBoundary>);
