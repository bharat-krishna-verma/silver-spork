import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import SSOCallbackPage from './pages/SSOCallbackPage';

// Protected Pages
import DashboardPage from './pages/CICDDashboard';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailsPage from './pages/PipelineDetailsPage';
import RunDetailsPage from './pages/RunDetailsPage';
import IntegrationsPage from './pages/IntegrationsPage';
import DeploymentsPage from './pages/DeploymentsPage';
import SettingsPage from './pages/SettingsPage';
import AnalyticsDashboard from './pages/AnalyticsDashboard';

/**
 * Main App Component
 *
 * Clerk authentication with protected routes.
 * - Public routes: /, /sign-in, /sign-up
 * - Protected routes: everything else — redirects to sign-in if not authenticated.
 * - Unknown routes redirect to /dashboard (if signed in) or landing page.
 */
const App: React.FC = () => {
    return (
        <BrowserRouter>
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/sign-in/*" element={<SignInPage />} />
                <Route path="/sign-up/*" element={<SignUpPage />} />
                {/* OAuth callback — must be public so Clerk can redirect here */}
                <Route path="/sso-callback" element={<SSOCallbackPage />} />

                {/* Protected Dashboard Routes */}
                <Route
                    path="/*"
                    element={
                        <>
                            <SignedIn>
                                <DashboardLayout />
                            </SignedIn>
                            <SignedOut>
                                <RedirectToSignIn redirectUrl={window.location.href} />
                            </SignedOut>
                        </>
                    }
                >
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="pipelines" element={<PipelinesPage />} />
                    <Route path="pipelines/:id" element={<PipelineDetailsPage />} />
                    <Route path="pipelines/:id/run/:runId" element={<RunDetailsPage />} />
                    <Route path="integrations" element={<IntegrationsPage />} />
                    <Route path="deployments" element={<DeploymentsPage />} />
                    <Route path="analytics" element={<AnalyticsDashboard />} />
                    <Route path="settings" element={<SettingsPage />} />
                    {/* Unknown protected sub-routes fall back to dashboard */}
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default App;
