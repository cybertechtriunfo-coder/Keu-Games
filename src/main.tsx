import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("[KeuGames] Falha ao renderizar a página:", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <main style={{ minHeight: "100vh", display: "grid", placeContent: "center", padding: 24, background: "#080d1b", color: "#edf4ff", fontFamily: "Arial, sans-serif", textAlign: "center" }}>
          <h1 style={{ color: "#36d9ff" }}>KeuGames</h1>
          <p>Ocorreu um erro ao carregar a biblioteca.</p>
          <p style={{ color: "#aab8ce" }}>Atualize a página. Se continuar, envie esta tela para o suporte.</p>
        </main>
      );
    }
    return this.props.children;
  }
}

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <AppErrorBoundary><App /></AppErrorBoundary>
    </React.StrictMode>
  );
}