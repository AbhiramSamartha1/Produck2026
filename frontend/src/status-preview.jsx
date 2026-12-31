import React from "react";
import { createRoot } from "react-dom/client";
import BackendStatus from "./components/BackendStatus";
import "./styles.css";
import "./design.css";

createRoot(document.getElementById("root")).render(
  <BackendStatus />
);
