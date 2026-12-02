import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { app } from "./lib/firebase";
import "./style.css";
createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
console.info("Firebase SDK initialized for project:", app.options.projectId);
