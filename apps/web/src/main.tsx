import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Providers } from "@/app/providers";
import App from "@/App";
import "@/styles/globals.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root container was not found");
}

createRoot(container).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>,
);
