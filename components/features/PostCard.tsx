'use client';

import { Avatar, Button } from 'antd';
import {
    CommentOutlined,
    DeleteOutlined,
    LikeFilled,
    LikeOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Archive, EyeOff, Flag, Globe2, MoreHorizontal, Pin, PinOff, Share2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { archivePost, hidePost, likePost, pinPost, unlikePost, unpinPost } from '@/app/api/api';
import { IPost, IUser } from '@/app/types/user';
import { formatRelativeTime } from '@/app/utils/date';
import BookmarkButton from './BookmarkButton';
import ReportModal from './ReportModal';
import ShareModal from './ShareModal';
import RichText from './RichText';

interface PostCardProps {
    post: IPost;
    onDelete?: (id: string) => void;
    currentUser: IUser | null;
    isBookmarked?: boolean;
    onBookmarkChange?: (postId: string, bookmarked: boolean) => void;
    onHide?: (postId: string) => void;
    onArchive?: (postId: string) => void;
}

const PostCard = ({ post, onDelete, currentUser, isBookmarked, onBookmarkChange, onHide, onArchive }: PostCardProps) => {
    const [likesCount, setLikesCount] = useState(post.likesCount ?? post.likes?.length ?? 0);
    const [likedByMe, setLikedByMe] = useState(Boolean(post.isLikedByMe));
    const [likePending, setLikePending] = useState(false);
    const [actionsOpen, setActionsOpen] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const [pinned, setPinned] = useState(Boolean(post.isPinned));
    const actionMenuRef = useRef<HTMLDivElement>(null);
    const isLiked = Boolean(currentUser && likedByMe);
    const isOwner = Boolean(currentUser && post.author?._id === currentUser._id);
    const canPin = isOwner && post.status !== 'draft' && !post.isArchived && !post.needsReview;
    const postImage = post.image || '/default_image.png';

    useEffect(() => {
        if (!actionsOpen) return;

        const closeActionsOnOutsideClick = (event: MouseEvent) => {
            if (!actionMenuRef.current?.contains(event.target as Node)) {
                setActionsOpen(false);
            }
        };

        document.addEventListener('mousedown', closeActionsOnOutsideClick);
        return () => document.removeEventListener('mousedown', closeActionsOnOutsideClick);
    }, [actionsOpen]);

    const handleLike = async () => {
        if (!currentUser || likePending) return;

        const prevLiked = isLiked;
        const prevCount = likesCount;
        const nextLiked = !prevLiked;

        setLikePending(true);
        setLikedByMe(nextLiked);
        setLikesCount(Math.max(0, prevCount + (nextLiked ? 1 : -1)));
        try {
            const response = await (prevLiked ? unlikePost(post._id) : likePost(post._id));
            setLikedByMe(response.isLikedByMe);
            setLikesCount(response.likesCount);
        } catch {
            setLikedByMe(prevLiked);
            setLikesCount(prevCount);
        } finally {
            setLikePending(false);
        }
    };

    const handleHide = async () => {
        setActionsOpen(false);
        try {
            await hidePost(post._id);
            onHide?.(post._id);
        } catch {
            // Leave the post visible if the server did not confirm the hide.
        }
    };

    const handleArchive = async () => {
        setActionsOpen(false);
        try {
            await archivePost(post._id);
            onArchive?.(post._id);
        } catch {
            // Leave the post visible if archiving did not complete.
        }
    };

    const handlePinToggle = async () => {
        setActionsOpen(false);
        try {
            if (pinned) {
                await unpinPost(post._id);
                setPinned(false);
            } else {
                await pinPost(post._id);
                setPinned(true);
            }
        } catch {
            // Keep the current pinned state if the server rejects the action.
        }
    };

    return (
        <article className="surface overflow-hidden border border-slate-200/60 bg-white/78 shadow-[0_24px_52px_-36px_rgba(15,23,42,0.24)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_30px_60px_-36px_rgba(15,23,42,0.3)] backdrop-blur">
            <div className="h-1.5 bg-blue-100" />
            <div className="p-5 sm:p-6">
                <header className="flex items-start justify-between gap-4 border-b border-slate-100/70 pb-4">
                        <Link href={post.author?._id ? `/users/${post.author._id}` : '/users'} className="flex items-center gap-3">
                            <Avatar
                                size={46}
                                src={post.author?.profilePic || undefined}
                                icon={!post.author?.name ? <UserOutlined /> : undefined}
                                className="shrink-0 !bg-blue-600 !font-bold !text-white"
                            >
                                {post.author?.name?.charAt(0)?.toUpperCase() || 'U'}
                            </Avatar>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-semibold text-slate-950 hover:text-blue-600">{post.author?.name || 'Unknown User'}</p>
                                    {pinned && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[0.68rem] font-semibold text-blue-700">
                                            <Pin size={11} /> Pinned
                                        </span>
                                    )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                                    <span>{formatRelativeTime(post.createdAt)}</span>
                                    <span>·</span>
                                    <Globe2 size={12} />
                                </div>
                            </div>
                        </Link>
                    {post.category && <span className="tag-pill">{post.category}</span>}
                </header>

                <Link href={`/posts/${post._id}`} className="block">
                    {post.title && <h3 className="mt-5 text-xl font-semibold tracking-tight text-slate-950 hover:text-blue-700">{post.title}</h3>}
                </Link>
                <p className="mt-2 whitespace-pre-line text-[0.96rem] leading-7 text-slate-600"><RichText text={post.content} /></p>
                <Link href={`/posts/${post._id}`} className="block">
                    <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-100/70 bg-slate-100/70">
                        <Image
                            src={postImage}
                            alt={post.title || 'Post content'}
                            width={900}
                            height={540}
                            unoptimized={postImage.startsWith('data:')}
                            className="max-h-[29rem] w-full object-cover transition duration-300 hover:scale-[1.01]"
                        />
                    </div>
                </Link>

                <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.4rem] bg-white/70 px-4 py-3 backdrop-blur">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Button
                            type="text"
                            aria-label={isLiked ? `Unlike post (${likesCount})` : `Like post (${likesCount})`}
                            aria-pressed={isLiked}
                            disabled={likePending}
                            icon={isLiked ? <LikeFilled /> : <LikeOutlined />}
                            onClick={() => void handleLike()}
                            className={`flex items-center rounded-full border px-3 py-2 ${isLiked ? 'border-blue-200 bg-blue-50 text-blue-600' : 'border-slate-200 bg-white/80 text-slate-500'}`}
                        >
                            {likesCount}
                        </Button>
                        <Link
                            href={`/posts/${post._id}`}
                            aria-label={`View comments (${post.commentsCount ?? post.comments?.length ?? 0})`}
                            className="inline-flex h-8 items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 text-sm text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        >
                            <CommentOutlined />
                            <span>{post.commentsCount ?? post.comments?.length ?? 0}</span>
                        </Link>
                        <BookmarkButton
                            postId={post._id}
                            currentUser={currentUser}
                            initialBookmarked={isBookmarked ?? post.isSavedByMe ?? post.isBookmarked}
                            onBookmarkChange={onBookmarkChange}
                        />
                    </div>
                    <div ref={actionMenuRef} className="relative flex items-center gap-2">
                    {currentUser && (
                        <>
                            <Button
                                type="text"
                                aria-label="More post actions"
                                aria-expanded={actionsOpen}
                                icon={<MoreHorizontal size={18} />}
                                onClick={() => setActionsOpen((open) => !open)}
                                className="rounded-full border border-slate-200 bg-white/80 text-slate-500"
                            />
                            {actionsOpen && (
                                <div className="absolute bottom-11 right-0 z-30 min-w-44 rounded-2xl border border-slate-200/70 bg-white/92 p-1.5 shadow-[0_18px_42px_-30px_rgba(15,23,42,0.28)] backdrop-blur-xl">
                                    {isOwner ? (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActionsOpen(false);
                                                    setShareOpen(true);
                                                }}
                                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <Share2 size={15} /> Share
                                            </button>
                                            {canPin && (
                                                <button
                                                    type="button"
                                                    onClick={() => void handlePinToggle()}
                                                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                                >
                                                    {pinned ? <PinOff size={15} /> : <Pin size={15} />} {pinned ? 'Unpin from profile' : 'Pin to profile'}
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => void handleArchive()}
                                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <Archive size={15} /> Archive
                                            </button>
                                            {onDelete && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActionsOpen(false);
                                                        onDelete(post._id);
                                                    }}
                                                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                                                >
                                                    <DeleteOutlined /> Remove
                                                </button>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActionsOpen(false);
                                                    setShareOpen(true);
                                                }}
                                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <Share2 size={15} /> Share
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleHide()}
                                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <EyeOff size={15} /> Hide post
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActionsOpen(false);
                                                    setReportOpen(true);
                                                }}
                                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                                            >
                                                <Flag size={15} /> Report
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                    </div>
                </footer>
            </div>
            {shareOpen && (
                <ShareModal
                    targetType="post"
                    targetId={post._id}
                    targetLabel={post.title}
                    currentUserId={currentUser?._id}
                    onClose={() => setShareOpen(false)}
                />
            )}
            {reportOpen && (
                <ReportModal
                    targetType="post"
                    targetId={post._id}
                    targetLabel={post.title}
                    onClose={() => setReportOpen(false)}
                />
            )}
        </article>
    );
};

export default PostCard;
