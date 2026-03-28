import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';

/**
 * DashboardLayout Component
 * 
 * Main layout wrapper for all protected dashboard pages.
 * Includes fixed sidebar navigation and top navigation bar.
 * DARK MODE ONLY - Hardcoded slate colors
 */
const DashboardLayout: React.FC = () => {
    return (
        <div className="flex h-screen bg-slate-950 text-gray-100 overflow-hidden">
            {/* Fixed Sidebar - Game/IDE style toolbar */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Top Navigation Bar */}
                <TopNav />

                {/* Page Content - Scrollable */}
                <main className="flex-1 overflow-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
