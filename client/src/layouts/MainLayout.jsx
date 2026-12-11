import React from 'react';
import { Outlet } from 'react-router-dom';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function MainLayout() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

            {/* Navigation */}
            <Navbar />

            {/* Page Content */}
            <main style={{ flex: 1, width: '100%' }}>
                <Outlet />
            </main>

            {/* Footer */}
            <Footer />

        </div>
    );
}

export default MainLayout;