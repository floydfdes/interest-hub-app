'use client';

import { getErrorMessage, getPostById, getPostComments } from '@/app/api/api';
import { useCurrentUser } from '@/app/hooks/useCurrentUser';
import { IComment, IPost } from '@/app/types/user';
import { filterVisibleComments, isUnderReview } from '@/app/utils/moderation';
import CommentList from '@/components/features/CommentList';
import PostCard from '@/components/features/PostCard';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Skeleton } from 'antd';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

export default function PostDetailPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [post, setPost] = useState<IPost | null>(null);
    const [comments, setComments] = useState<IComment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const currentUser = useCurrentUser();

    const fetchComments = useCallback(async () => {
        const response = await getPostComments(id);
        setComments(filterVisibleComments(response.items));
    }, [id]);

    const loadPost = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [nextPost, commentsResponse] = await Promise.all([
                getPostById(id),
                getPostComments(id),
            ]);
            if (isUnderReview(nextPost)) {
                setPost(null);
                setComments([]);
                return;
            }
            setPost(nextPost);
            setComments(filterVisibleComments(commentsResponse.items));
        } catch (err: unknown) {
            setPost(null);
            setError(getErrorMessage(err, 'Failed to load post.'));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            setLoading(true);
            setError('');
            try {
                const [nextPost, commentsResponse] = await Promise.all([
                    getPostById(id),
                    getPostComments(id),
                ]);
                if (cancelled) return;
                if (isUnderReview(nextPost)) {
                    setPost(null);
                    setComments([]);
                    return;
                }
                setPost(nextPost);
                setComments(filterVisibleComments(commentsResponse.items));
            } catch (err: unknown) {
                if (!cancelled) {
                    setPost(null);
                    setError(getErrorMessage(err, 'Failed to load post.'));
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void run();
        return () => {
            cancelled = true;
        };
    }, [id]);

    const handleBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            router.back();
        } else {
            router.push('/');
        }
    };

    if (loading) {
        return (
            <div className="shell-container max-w-3xl py-8">
                <div className="surface p-6"><Skeleton active avatar paragraph={{ rows: 4 }} /></div>
            </div>
        );
    }

    if (!post) {
        return (
            <div className="surface shell-container max-w-xl p-10 text-center">
                <h1 className="text-2xl font-semibold text-slate-900">Post unavailable</h1>
                <p className="mt-2 text-slate-500">{error || 'This post could not be found or is under review.'}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {error && (
                        <button type="button" onClick={() => void loadPost()} className="primary-button">
                            Try again
                        </button>
                    )}
                    <Link href="/explore" className="secondary-button">Browse explore</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="shell-container max-w-3xl">
            <Button
                type="text"
                icon={<ArrowLeftOutlined />}
                onClick={handleBack}
                className="!mb-5 !rounded-xl !text-slate-500"
            >
                Back
            </Button>
            <PostCard post={post} currentUser={currentUser} onArchive={() => router.push('/profile/archived-posts')} />
            <CommentList
                comments={comments}
                postId={post._id}
                onCommentAdded={fetchComments}
            />
        </div>
    );
}
