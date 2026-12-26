'use client';

import { Skeleton } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';

type AuthGuardProps = {
    children: React.ReactNode;
};

function subscribe(onStoreChange: () => void) {
    window.addEventListener('storage', onStoreChange);
    window.addEventListener('auth:change', onStoreChange);
    return () => {
        window.removeEventListener('storage', onStoreChange);
        window.removeEventListener('auth:change', onStoreChange);
    };
}

function getTokenSnapshot() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
}

function getServerSnapshot() {
    return undefined;
}

export default function AuthGuard({ children }: AuthGuardProps) {
    const router = useRouter();
    const pathname = usePathname();
    const token = useSyncExternalStore(subscribe, getTokenSnapshot, getServerSnapshot);

    useEffect(() => {
        if (token === null) {
            router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
        }
    }, [pathname, router, token]);

    if (!token) {
        return (
            <div className="shell-container max-w-4xl">
                <div className="surface p-7">
                    <Skeleton active paragraph={{ rows: 6 }} />
                </div>
            </div>
        );
    }

    return children;
}
