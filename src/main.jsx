import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { init as initMusic } from "./lib/music";
import "./index.css";

initMusic();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
