'use client';

import { Skeleton } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

type AuthGuardProps = {
    children: React.ReactNode;
};

export default function AuthGuard({ children }: AuthGuardProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');

        if (!token) {
            router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
            return;
        }

        setCheckingAuth(false);
    }, [pathname, router]);

    if (checkingAuth) {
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
