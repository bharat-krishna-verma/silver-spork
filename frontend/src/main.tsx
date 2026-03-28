import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import App from './App';
import './index.css';

// Import Clerk Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
    throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY. Please add it to your .env.local file');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <ClerkProvider
            publishableKey={PUBLISHABLE_KEY}
            afterSignInUrl="/dashboard"
            afterSignUpUrl="/dashboard"
            appearance={{
                variables: {
                    colorPrimary: '#7c3aed', // violet-600
                    colorBackground: '#0f172a', // slate-900
                    colorInputBackground: '#1e293b', // slate-800
                    colorInputText: '#ffffff',
                    colorText: '#ffffff',
                    colorTextSecondary: '#94a3b8', // slate-400
                    colorDanger: '#ef4444', // red-500
                },
                elements: {
                    card: 'bg-slate-900 border border-slate-800 shadow-2xl',
                    rootBox: 'w-full',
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
                }
            }}
        >
            <App />
        </ClerkProvider>
    </React.StrictMode>
);
