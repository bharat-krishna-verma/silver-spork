import React from 'react';
import { SignIn } from '@clerk/clerk-react';
import { Activity } from 'lucide-react';

/**
 * LoginPage Component
 * 
 * Displays Clerk's SignIn component styled to match the dark grid-based
 * aesthetic of the CI/CD Dashboard.
 */
const LoginPage: React.FC = () => {
    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            {/* Background Grid Pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20"></div>

            {/* Login Container */}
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
                        Sign in to access your pipeline monitoring dashboard
                    </p>
                </div>

                {/* Clerk SignIn Component */}
                <div className="flex justify-center">
                    <SignIn
                        appearance={{
                            elements: {
                                rootBox: 'w-full',
                                card: 'bg-slate-900 border border-slate-800 shadow-2xl',
                                headerTitle: 'text-white',
                                headerSubtitle: 'text-gray-400',
                                socialButtonsBlockButton: 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700',
                                formButtonPrimary: 'bg-violet-600 hover:bg-violet-700 text-white',
                                formFieldInput: 'bg-slate-800 border-slate-700 text-white',
                                formFieldLabel: 'text-gray-300',
                                footerActionLink: 'text-violet-400 hover:text-violet-300',
                                identityPreviewText: 'text-white',
                                identityPreviewEditButton: 'text-violet-400',
                                formFieldInputShowPasswordButton: 'text-gray-400 hover:text-gray-300',
                                dividerLine: 'bg-slate-700',
                                dividerText: 'text-gray-500',
                                otpCodeFieldInput: 'bg-slate-800 border-slate-700 text-white',
                                formResendCodeLink: 'text-violet-400 hover:text-violet-300',
                                alertText: 'text-red-400',
                            },
                        }}
                        redirectUrl="/dashboard"
                        signUpUrl="/sign-up"
                    />
                </div>

                {/* Footer */}
                <div className="mt-8 text-center">
                    <p className="text-xs text-gray-500">
                        Secured by{' '}
                        <a
                            href="https://clerk.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-violet-400 hover:text-violet-300 transition-colors"
                        >
                            Clerk
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
