import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { RecorrProvider } from "./context/RecorrContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Navbar } from "./components/Navbar";
import { WalletSync } from "./components/WalletSync";
import { SwapPage } from "./pages/SwapPage";
import { IntentsPage } from "./pages/IntentsPage";
import { OperatorPage } from "./pages/OperatorPage";
import "./index.css";

function App() {
  return (
    <ErrorBoundary>
      <RecorrProvider>
        <BrowserRouter>
          <WalletSync />
          <div className="min-h-screen bg-background">
            <Navbar />
            <Routes>
              <Route path="/" element={<SwapPage />} />
              <Route path="/intents" element={<ErrorBoundary><IntentsPage /></ErrorBoundary>} />
              <Route path="/operator" element={<ErrorBoundary><OperatorPage /></ErrorBoundary>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </RecorrProvider>
    </ErrorBoundary>
  );
}

export default App;
