import { notifyAuthChanged } from '@/app/hooks/useCurrentUser';

export function getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem('token');
    } catch {
        return null;
    }
}

export function hasAuthToken(): boolean {
    return Boolean(getAuthToken());
}

export function clearAuthSession(): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('user');
    } catch {
        // Ignore storage errors in restricted browsing contexts.
    }
    notifyAuthChanged();
}
