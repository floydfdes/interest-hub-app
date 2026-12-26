'use client';

import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'theme';
const THEME_CHANGE_EVENT = 'theme:change';

function applyTheme(theme: ThemeMode) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
}

function subscribe(onStoreChange: () => void) {
    const onThemeChange = () => onStoreChange();
    const onStorage = (event: StorageEvent) => {
        if (event.key === THEME_STORAGE_KEY) {
            onStoreChange();
        }
    };
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
    window.addEventListener('storage', onStorage);

    return () => {
        window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
        window.removeEventListener('storage', onStorage);
    };
}

function getSnapshot(): ThemeMode {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function getServerSnapshot(): ThemeMode {
    return 'light';
}

export function setTheme(theme: ThemeMode) {
    if (typeof window !== 'undefined') {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
        applyTheme(theme);
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    }
}

export function useTheme(): ThemeMode {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
