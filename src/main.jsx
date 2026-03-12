import React from "react";
import { createRoot } from "react-dom/client";
import OpticsLab from "./OpticsLab.jsx";

const container = document.getElementById("root");
const root = createRoot(container);

root.render(
  <React.StrictMode>
    <OpticsLab />
  </React.StrictMode>
);
