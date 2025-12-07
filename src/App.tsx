import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { RecorrProvider } from "./context/RecorrContext";
import { Navbar } from "./components/Navbar";
import { WalletSync } from "./components/WalletSync";
import { SwapPage } from "./pages/SwapPage";
import { IntentsPage } from "./pages/IntentsPage";
import { OperatorPage } from "./pages/OperatorPage";
import "./index.css";

function App() {
  return (
    <RecorrProvider>
      <BrowserRouter>
        <WalletSync />
        <div className="min-h-screen bg-background">
          <Navbar />
          <Routes>
            <Route path="/" element={<SwapPage />} />
            <Route path="/intents" element={<IntentsPage />} />
            <Route path="/operator" element={<OperatorPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </RecorrProvider>
  );
}

export default App;
