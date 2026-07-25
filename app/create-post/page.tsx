'use client';

import AuthGuard from '@/components/AuthGuard';
import PostForm from '@/components/features/PostForm';

export default function CreatePostPage() {
    return (
        <AuthGuard>
            <div className="shell-container py-3">
                <PostForm />
            </div>
        </AuthGuard>
    );
}
