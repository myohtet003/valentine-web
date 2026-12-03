// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Index from "./pages/Index";
import ScrapBook from "./pages/ScrapBook";
import Memory from "./pages/Memory";
import LoveScore from "./pages/LoveScore";
import BirthdayMemories from "./pages/BirthdayMemories";
import { CoupleProvider } from "./components/couple/CoupleProvider";
import { OfflineAppStatus } from "./components/couple/OfflineAppStatus";

function App() {
  return (
    <CoupleProvider>
      <OfflineAppStatus />
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/scrapbook" element={<ScrapBook />} />
            <Route path="/audio" element={<Navigate to="/" replace />} />
            <Route path="/memory" element={<Memory />} />
            <Route path="/birthday-memories" element={<BirthdayMemories />} />
            <Route path="/lovescore" element={<LoveScore />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CoupleProvider>
  );
}

export default App;
