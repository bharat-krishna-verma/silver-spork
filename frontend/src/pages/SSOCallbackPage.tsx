import React, { useEffect } from 'react';
import { AuthenticateWithRedirectCallback, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Activity } from 'lucide-react';

/**
 * SSOCallbackPage
 *
 * This page handles two scenarios:
 *
 * A) Sign-in / Sign-up via social provider (GitHub, GitLab, Bitbucket)
 *    Clerk redirects here after OAuth. AuthenticateWithRedirectCallback
 *    completes the session and redirects to /dashboard.
 *
 * B) Already signed-in user adding a new external account from the
 *    Integrations page. After the OAuth flow, Clerk redirects back here.
 *    We detect the user is already signed in and redirect to /integrations
 *    so the page can auto-sync the new connection.
 *
 * URL: /sso-callback
 * Set as redirectUrl when calling user.createExternalAccount().
 */
const SSOCallbackPage: React.FC = () => {
    const { isSignedIn, isLoaded } = useUser();
    const navigate                 = useNavigate();

    useEffect(() => {
        // If the user is already signed in (scenario B — adding an external account),
        // skip AuthenticateWithRedirectCallback and go straight to /integrations.
        // The ?connected=true flag tells IntegrationsPage to auto-sync.
        if (isLoaded && isSignedIn) {
            navigate('/integrations?connected=true', { replace: true });
        }
    }, [isLoaded, isSignedIn, navigate]);

    // Show spinner while Clerk resolves
    if (!isLoaded || isSignedIn) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-md flex items-center justify-center">
                        <Activity className="w-6 h-6 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">CI/CD Hub</h1>
                </div>
                <div className="flex items-center gap-3 text-gray-400">
                    <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm">Completing connection...</p>
                </div>
            </div>
        );
    }

    // Scenario A: not yet signed in — Clerk will complete the sign-in/sign-up
    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-6">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-md flex items-center justify-center">
                    <Activity className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-white">CI/CD Hub</h1>
            </div>
            <div className="flex items-center gap-3 text-gray-400">
                <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm">Signing you in...</p>
            </div>
            {/* Clerk completes the OAuth flow and redirects to afterSignInUrl */}
            <AuthenticateWithRedirectCallback
                afterSignInUrl="/dashboard"
                afterSignUpUrl="/dashboard"
            />
        </div>
    );
};

export default SSOCallbackPage;
