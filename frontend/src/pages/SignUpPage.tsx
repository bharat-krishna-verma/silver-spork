import React from 'react';
import { SignUp, useAuth } from '@clerk/clerk-react';
import { Activity } from 'lucide-react';
import { Navigate } from 'react-router-dom';

/**
 * SignUpPage Component
 * 
 * Clerk sign-up page with dark theme styling matching slate-900 aesthetic.
 * Configured for proper routing and post-registration navigation.
 */
const SignUpPage: React.FC = () => {
    const { isSignedIn, isLoaded } = useAuth();

    if (isLoaded && isSignedIn) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            {/* Background Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20"></div>

            {/* Sign Up Container */}
            <div className="relative z-10 w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-600 rounded-lg flex items-center justify-center">
                            <Activity className="w-7 h-7 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-white">CI/CD Hub</h1>
                    </div>
                    <p className="text-gray-400 text-sm">
                        Create your account to start monitoring pipelines
                    </p>
                </div>

                {/* Clerk SignUp Component */}
                <div className="flex justify-center">
                    <SignUp
                        routing="path"
                        path="/sign-up"
                        signInUrl="/sign-in"
                        afterSignUpUrl="/dashboard"
                        appearance={{
                            elements: {
                                rootBox: 'w-full',
                                card: 'bg-slate-900 border border-slate-800 shadow-2xl',
                                headerTitle: 'text-white',
                                headerSubtitle: 'text-gray-400',
                                socialButtonsBlockButton: 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700 transition-colors',
                                formButtonPrimary: 'bg-violet-600 hover:bg-violet-700 text-white transition-colors',
                                formFieldInput: 'bg-slate-800 border-slate-700 text-white placeholder:text-gray-500',
                                formFieldLabel: 'text-gray-300',
                                footerActionLink: 'text-violet-400 hover:text-violet-300 transition-colors',
                                identityPreviewText: 'text-white',
                                identityPreviewEditButton: 'text-violet-400',
                                formFieldInputShowPasswordButton: 'text-gray-400 hover:text-gray-300',
                                dividerLine: 'bg-slate-700',
                                dividerText: 'text-gray-500',
                            },
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

export default SignUpPage;
