'use client';

import { useSyncExternalStore } from 'react';
import { IUser } from '@/app/types/user';

const AUTH_CHANGE_EVENT = 'auth:change';

let cachedRawUser: string | null = null;
let cachedParsedUser: IUser | null = null;

function subscribe(onStoreChange: () => void) {
    window.addEventListener('storage', onStoreChange);
    window.addEventListener(AUTH_CHANGE_EVENT, onStoreChange);

    return () => {
        window.removeEventListener('storage', onStoreChange);
        window.removeEventListener(AUTH_CHANGE_EVENT, onStoreChange);
    };
}

function getSnapshot(): IUser | null {
    const serializedUser = localStorage.getItem('user');

    if (!serializedUser) {
        cachedRawUser = null;
        cachedParsedUser = null;
        return null;
    }

    if (serializedUser === cachedRawUser) {
        return cachedParsedUser;
    }

    try {
        cachedRawUser = serializedUser;
        cachedParsedUser = JSON.parse(serializedUser) as IUser;
        return cachedParsedUser;
    } catch {
        cachedRawUser = serializedUser;
        cachedParsedUser = null;
        return null;
    }
}

function getServerSnapshot(): IUser | null {
    return null;
}

export function notifyAuthChanged() {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function useCurrentUser(): IUser | null {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
