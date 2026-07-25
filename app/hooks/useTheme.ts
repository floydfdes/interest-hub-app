'use client';

import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark';

const THEME_CHANGE_EVENT = 'theme:change';

function applyTheme(theme: ThemeMode) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
}

function subscribe(onStoreChange: () => void) {
    const onThemeChange = () => onStoreChange();
    window.addEventListener('theme:change', onThemeChange);

    return () => {
        window.removeEventListener('theme:change', onThemeChange);
    };
}

function getSnapshot(): ThemeMode {
    return 'light';
}

function getServerSnapshot(): ThemeMode {
    return 'light';
}

export function setTheme(theme: ThemeMode) {
    applyTheme('light');
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function useTheme(): ThemeMode {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
