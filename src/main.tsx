import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { TestModeProvider } from "./contexts/TestModeContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
createRoot(document.getElementById("root")!).render(
  <TestModeProvider>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </TestModeProvider>
);
