import React from "react";
import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { Toaster } from "./components/ui/sonner";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import CategoriesPage from "./pages/CategoriesPage";
import CategoryPage from "./pages/CategoryPage";
import CompetitionPage from "./pages/CompetitionPage";
import BattlePage from "./pages/BattlePage";
import TournamentsPage from "./pages/TournamentsPage";
import TournamentPage from "./pages/TournamentPage";
import ProfilePage from "./pages/ProfilePage";
import WalletPage from "./pages/WalletPage";
import WithdrawPage from "./pages/WithdrawPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import UploadPage from "./pages/UploadPage";
import AdminPage from "./pages/AdminPage";
import ReferralPage from "./pages/ReferralPage";
import HighlightsPage from "./pages/HighlightsPage";
import HighlightDetailPage from "./pages/HighlightDetailPage";
import MessagesPage from "./pages/MessagesPage";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="auth" element={<AuthPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="categories/:slug" element={<CategoryPage />} />
              <Route path="competition/:id" element={<CompetitionPage />} />
              <Route path="battle/:id" element={<BattlePage />} />
              <Route path="tournaments" element={<TournamentsPage />} />
              <Route path="tournaments/:id" element={<TournamentPage />} />
              <Route path="profile/:id" element={<ProfilePage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="withdraw" element={<WithdrawPage />} />
              <Route path="leaderboard" element={<LeaderboardPage />} />
              <Route path="upload" element={<UploadPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="referrals" element={<ReferralPage />} />
              <Route path="highlights" element={<HighlightsPage />} />
              <Route path="highlights/:id" element={<HighlightDetailPage />} />
              <Route path="messages" element={<MessagesPage />} />
            </Route>
          </Routes>
          <Toaster position="top-center" richColors />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
