import React from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
    children: React.ReactNode;
}

/**
 * ProtectedRoute Component
 * 
 * Wrapper component that protects routes from unauthenticated access.
 * Redirects to login page if user is not authenticated.
 * Shows loading state while checking authentication status.
 */
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
    const { isLoaded, isSignedIn } = useAuth();

    // Show loading state while Clerk is initializing
    if (!isLoaded) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading...</p>
                </div>
            </div>
        );
    }

    // Redirect to login if not authenticated
    if (!isSignedIn) {
        return <Navigate to="/sign-in" replace />;
    }

    // Render protected content
    return <>{children}</>;
};

export default ProtectedRoute;
