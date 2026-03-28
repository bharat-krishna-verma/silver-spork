import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

/**
 * API Utility
 * 
 * Axios instance configured to automatically attach Clerk session tokens
 * to all API requests via the Authorization header.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

/**
 * Request Interceptor
 * 
 * Automatically attaches the Clerk session token to every request.
 * The token is retrieved from Clerk's session storage.
 */
api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
        try {
            // Get the session token from Clerk
            // This uses Clerk's internal session management
            const token = await (window as any).__clerk_session_token;

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (error) {
            console.error('Error attaching auth token:', error);
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

/**
 * Response Interceptor
 * 
 * Handles common error scenarios like 401 Unauthorized
 */
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid - redirect to login
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

/**
 * Helper function to get session token for manual use
 * 
 * Usage:
 * const token = await getSessionToken();
 */
export const getSessionToken = async (): Promise<string | null> => {
    try {
        // Access Clerk's session via the global Clerk object
        const clerk = (window as any).Clerk;
        if (clerk?.session) {
            return await clerk.session.getToken();
        }
        return null;
    } catch (error) {
        console.error('Error getting session token:', error);
        return null;
    }
};

/**
 * API Methods
 * 
 * Example usage of the configured axios instance
 */

// Pipelines API
export const pipelinesAPI = {
    getAll: () => api.get('/pipelines'),
    getById: (id: string) => api.get(`/pipelines/${id}`),
    create: (data: any) => api.post('/pipelines', data),
    update: (id: string, data: any) => api.put(`/pipelines/${id}`, data),
    delete: (id: string) => api.delete(`/pipelines/${id}`),
};

// Integrations API
export const integrationsAPI = {
    getAll: () => api.get('/integrations'),
    connect: (provider: string, data: any) => api.post(`/integrations/${provider}`, data),
    disconnect: (id: string) => api.delete(`/integrations/${id}`),
};

// User API
export const userAPI = {
    getProfile: () => api.get('/user/profile'),
    updateProfile: (data: any) => api.put('/user/profile', data),
};

export default api;
