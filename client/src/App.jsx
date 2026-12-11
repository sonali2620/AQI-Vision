import React from 'react';
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './layouts/ProtectedRoute';

// Pages that we will create next
import DashboardPage from './pages/DashboardPage';
import LiveAQIPage from './pages/LiveAQIPage';
import PredictionPage from './pages/PredictionPage';
import ExplainabilityPage from './pages/ExplainabilityPage';
import PollutantsPage from './pages/PollutantsPage';
import HistoryPage from './pages/HistoryPage';
import HealthPage from './pages/HealthPage';
import AlertsPage from './pages/AlertsPage';
import ProfilePage from './pages/ProfilePage';
import SatellitePage from './pages/SatellitePage';

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* =========================
            PUBLIC ROUTES
        ========================= */}

                <Route path="/" element={<LandingPage />} />

                <Route path="/login" element={<LoginPage />} />

                <Route path="/register" element={<RegisterPage />} />


                {/* =========================
            PROTECTED APPLICATION
        ========================= */}

                <Route
                    element={
                        <ProtectedRoute>
                            <MainLayout />
                        </ProtectedRoute>
                    }
                >

                    {/* Dashboard */}
                    <Route
                        path="/dashboard"
                        element={<DashboardPage />}
                    />

                    {/* Live AQI */}
                    <Route
                        path="/live"
                        element={<LiveAQIPage />}
                    />

                    {/* Satellite Remote Sensing */}
                    <Route
                        path="/satellite"
                        element={<SatellitePage />}
                    />

                    {/* Prediction */}
                    <Route
                        path="/prediction"
                        element={<PredictionPage />}
                    />

                    {/* Explainable AI */}
                    <Route
                        path="/explain"
                        element={<ExplainabilityPage />}
                    />

                    {/* Pollutants */}
                    <Route
                        path="/pollutants"
                        element={<PollutantsPage />}
                    />

                    {/* Historical Data */}
                    <Route
                        path="/history"
                        element={<HistoryPage />}
                    />

                    {/* Health Guidance */}
                    <Route
                        path="/health"
                        element={<HealthPage />}
                    />

                    {/* Alerts */}
                    <Route
                        path="/alerts"
                        element={<AlertsPage />}
                    />

                    {/* Profile */}
                    <Route
                        path="/profile"
                        element={<ProfilePage />}
                    />

                </Route>


                {/* =========================
            FALLBACK
        ========================= */}

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;