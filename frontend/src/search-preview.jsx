import React from "react";
import { createRoot } from "react-dom/client";
import SearchBar from "./components/SearchBar";
import "./styles.css";
import "./design.css";

createRoot(document.getElementById("root")).render(
  <SearchBar />
);
