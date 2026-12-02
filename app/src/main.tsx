import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { app } from "./lib/firebase";
import "./style.css";
createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
console.info("Firebase SDK initialized for project:", app.options.projectId);
