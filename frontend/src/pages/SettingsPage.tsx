import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, User, Bell, Shield, Palette, Save, Check, RefreshCw } from 'lucide-react';
import { useUser, useAuth } from '@clerk/clerk-react';
import axios from 'axios';

/**
 * SettingsPage Component
 *
 * User preferences with interactive toggles and form controls.
 */

interface ToggleProps {
    enabled: boolean;
    onChange: (val: boolean) => void;
    label: string;
    description?: string;
}

const Toggle: React.FC<ToggleProps> = ({ enabled, onChange, label, description }) => (
    <div className="flex items-center justify-between py-3 border-b border-slate-800 last:border-0">
        <div>
            <p className="text-sm font-medium text-white">{label}</p>
            {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
        </div>
        <button
            onClick={() => onChange(!enabled)}
            className={`relative w-11 h-6 rounded-full transition-colors ${enabled ? 'bg-violet-600' : 'bg-slate-700'}`}
        >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
    </div>
);

const SettingsPage: React.FC = () => {
    const { user } = useUser();
    const { getToken } = useAuth();
    
    // Flat settings object mapping exactly to Prisma schema UserSettings
    const [settings, setSettings] = useState({
        notifyOnFailure: true,
        notifyOnSuccess: false,
        notifyOnDeployment: true,
        emailAlerts: true,
        weeklyDigest: false,
        compactMode: false,
        animationsEnabled: true,
        showTimestamps: true,
    });

    const [loading, setLoading] = useState(true);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const token = await getToken();
                const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
                const res = await axios.get(`${API_URL}/api/settings`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.data.success && res.data.data) {
                    // Extract only the fields we care about to exclude id/userId etc from state explicitly if wanted,
                    // but directly spreading is fine too since PUT ignores them.
                    setSettings(prev => ({ ...prev, ...res.data.data }));
                }
            } catch (err) {
                console.error("Failed to load settings", err);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, [getToken]);

    const handleSave = async () => {
        try {
            const token = await getToken();
            const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
            await axios.put(`${API_URL}/api/settings`, settings, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        } catch (err) {
            console.error("Failed to save settings", err);
        }
    };

    const toggleSetting = (key: keyof typeof settings) => (val: boolean) => {
        setSettings(prev => ({ ...prev, [key]: val }));
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center text-violet-400">
                <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
                    <p className="text-gray-400">Manage your account and preferences</p>
                </div>
                <button
                    onClick={handleSave}
                    className={`flex items-center gap-2 px-5 py-2 rounded-md font-semibold transition-all ${
                        saved
                            ? 'bg-emerald-600 text-white'
                            : 'bg-violet-600 hover:bg-violet-700 text-white'
                    }`}
                >
                    {saved ? <><Check className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Changes</>}
                </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Profile Settings */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                            <User className="w-5 h-5 text-blue-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">Profile</h3>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                            <div className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-white text-sm">
                                {user?.fullName || '—'}
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Email</label>
                            <div className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-md text-white text-sm">
                                {user?.primaryEmailAddress?.emailAddress || '—'}
                            </div>
                        </div>
                        <p className="text-xs text-gray-500">
                            Name and email are managed via your Clerk account. Click your avatar → Manage Account to update.
                        </p>
                    </div>
                </div>

                {/* Notification Settings */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                            <Bell className="w-5 h-5 text-yellow-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">Notifications</h3>
                    </div>

                    <Toggle enabled={settings.notifyOnFailure}     onChange={toggleSetting('notifyOnFailure')}     label="Pipeline Failed"         description="Alert when a pipeline run fails" />
                    <Toggle enabled={settings.notifyOnSuccess}     onChange={toggleSetting('notifyOnSuccess')}     label="Pipeline Success"        description="Notify on successful runs" />
                    <Toggle enabled={settings.notifyOnDeployment}  onChange={toggleSetting('notifyOnDeployment')}  label="Deployment Complete"      description="Notify when a deployment finishes" />
                    <Toggle enabled={settings.emailAlerts}         onChange={toggleSetting('emailAlerts')}         label="Email Alerts"            description="Receive notifications via email" />
                    <Toggle enabled={settings.weeklyDigest}        onChange={toggleSetting('weeklyDigest')}        label="Weekly Digest"           description="Summary email every Monday" />
                </div>

                {/* Security Settings */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                            <Shield className="w-5 h-5 text-emerald-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">Security</h3>
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between py-3 border-b border-slate-800">
                            <div>
                                <p className="text-sm font-medium text-white">Two-Factor Authentication</p>
                                <p className="text-xs text-gray-500 mt-0.5">Managed via Clerk</p>
                            </div>
                            <span className="px-2 py-1 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded">
                                {user ? 'Active' : '—'}
                            </span>
                        </div>
                        <div className="py-2">
                            <p className="text-xs text-gray-500">
                                Advanced security settings (2FA, active sessions, connected accounts) are managed through your Clerk account page.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Appearance Settings */}
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="flex items-center gap-3 mb-5">
                        <div className="w-10 h-10 bg-violet-500/20 rounded-lg flex items-center justify-center">
                            <Palette className="w-5 h-5 text-violet-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">Appearance</h3>
                    </div>

                    <Toggle enabled={settings.compactMode}         onChange={toggleSetting('compactMode')}         label="Compact Mode"       description="Reduce padding and spacing" />
                    <Toggle enabled={settings.animationsEnabled}   onChange={toggleSetting('animationsEnabled')}   label="Animations"         description="Enable UI transition animations" />
                    <Toggle enabled={settings.showTimestamps}      onChange={toggleSetting('showTimestamps')}      label="Show Timestamps"    description="Display absolute time on events" />
                </div>
            </div>

            {/* Danger Zone */}
            <div className="mt-6 p-6 bg-slate-900 border border-red-500/20 rounded-lg">
                <div className="flex items-center gap-3 mb-4">
                    <SettingsIcon className="w-5 h-5 text-red-400" />
                    <h3 className="text-lg font-bold text-red-400">Danger Zone</h3>
                </div>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-white font-medium">Delete Account</p>
                        <p className="text-xs text-gray-500">Permanently remove your account and all data.</p>
                    </div>
                    <button className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-md text-sm font-semibold transition-colors">
                        Delete Account
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
