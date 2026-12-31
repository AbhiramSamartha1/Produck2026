import React from "react";
import ReactDOM from "react-dom/client";
import AppRouter from "./AppRouter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/dm-sans";
import "./styles.css";
import "./design.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppRouter />
  </React.StrictMode>
);
