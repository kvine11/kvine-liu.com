import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { pickVariant } from "./variants";
import VariantSwitcher from "./variants/VariantSwitcher";
import "./index.css";

// test-ux only: alternative directions, loaded on demand so the current
// site is unchanged at the bare URL.
const VARIANT_APPS = {
  refined: lazy(() => import("./variants/refined/App")),
  telemetry: lazy(() => import("./variants/telemetry/App")),
  drafting: lazy(() => import("./variants/drafting/App")),
};

const variant = pickVariant(window.location.search);
const Page = VARIANT_APPS[variant] ?? App;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
    {import.meta.env.DEV && <VariantSwitcher current={variant} />}
  </StrictMode>
);
