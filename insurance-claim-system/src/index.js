import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import AuthProvider from "./Context/authContext";
import { LanguageProvider } from "./Context/LanguageContext";
import "./index.css";
import "./assets/styles/global.css";
import "./assets/styles/theme.css";
import "./assets/styles/variables.css";
import "./assets/styles/animations.css"; // or animations.css if that's the actual filename

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);