import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./i18n"; // inicializa a internacionalização antes de montar o App
import "./style/global.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
