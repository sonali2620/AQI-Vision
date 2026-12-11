import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    // Wait until authentication state is determined
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="text-2xl font-semibold">
                        Loading AQI Vision...
                    </div>

                    <p className="mt-2 text-gray-500">
                        Checking your session
                    </p>
                </div>
            </div>
        );
    }

    // Not logged in
    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    // Logged in
    return children;
}

export default ProtectedRoute;