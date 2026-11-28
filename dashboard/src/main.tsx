import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/geist/latin-400.css";
import "@fontsource/geist/latin-500.css";
import "@fontsource/geist-mono/latin-400.css";
import "@fontsource/geist-mono/latin-500.css";
import "./styles/app.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { App } from "./App";
import { SessionProvider } from "./lib/session";
import { TechProvider } from "./lib/tech";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <TechProvider>
        <SessionProvider>
          <App />
        </SessionProvider>
      </TechProvider>
    </BrowserRouter>
  </StrictMode>,
);
