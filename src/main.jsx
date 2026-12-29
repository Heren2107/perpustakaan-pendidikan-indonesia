import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import LibraryApp from "./libraryApp.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LibraryApp />
    </BrowserRouter>
  </React.StrictMode>,
);
