'use client';

import { Avatar, Empty, Skeleton, message } from 'antd';
import {
    ArrowRight,
    Bookmark,
    Compass,
    LayoutGrid,
    PenLine,
    Plus,
    RefreshCw,
    Search,
    Settings2,
    UserPlus,
    UserRound,
    UsersRound,
    WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';

import {
    acceptFollowRequest,
    followUser,
    getAllPosts,
    getErrorMessage,
    getFollowRequests,
    getFollowingPosts,
    getHomeContacts,
    getHomeStories,
    getHomeSummary,
    getUnreadNotificationCount,
    rejectFollowRequest,
} from '@/app/api/api';
import { HomeContact, HomeStory, HomeSummaryResponse } from '@/app/api/home';
import { useCurrentUser } from '@/app/hooks/useCurrentUser';
import { BasicUserSummary, IPost, IUser, Pagination } from '@/app/types/user';
import { filterVisiblePosts } from '@/app/utils/moderation';
import PostCard from '@/components/features/PostCard';

const feedPageSize = 5;
const requestPageSize = 3;

type SidebarLink = {
    label: string;
    href: string;
    icon: typeof LayoutGrid;
    badge?: number;
};

function unwrapItems<T>(response: unknown, keys: string[]): T[] {
    if (Array.isArray(response)) return response as T[];
    if (!response || typeof response !== 'object') return [];

    const record = response as Record<string, unknown>;
    for (const key of keys) {
        const value = record[key];
        if (Array.isArray(value)) return value as T[];
    }

    return [];
}

function pickCount(summary: HomeSummaryResponse | null, ...keys: string[]) {
    const containers = [summary?.badgeCounts, summary?.counts];
    for (const container of containers) {
        if (!container) continue;
        for (const key of keys) {
            const value = container[key as keyof typeof container];
            if (typeof value === 'number' && Number.isFinite(value)) return value;
        }
    }
    return 0;
}

function storyDisplay(story: HomeStory) {
    const id = story._id || story.id || '';
    const authorName = story.author?.name || story.name || 'Story';
    const authorUsername = story.author?.username || story.username;
    const avatar = story.author?.profilePic || story.profilePic || null;
    const cover = story.image || avatar || null;
    const href = story.href || (story.author && id ? `/posts/${id}` : '/explore');
    const subtitle = story.title || (authorUsername ? `@${authorUsername}` : 'Open story');

    return {
        key: id || authorName,
        name: authorName,
        subtitle,
        avatar,
        cover,
        href,
    };
}

function contactHref(contact: HomeContact) {
    const id = contact._id || contact.id;
    return id ? `/users/${id}` : '/users';
}

export default function Home() {
    const pathname = usePathname();
    const cachedUser = useCurrentUser();

    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [summary, setSummary] = useState<HomeSummaryResponse | null>(null);
    const [currentUser, setCurrentUser] = useState<IUser | null>(cachedUser);
    const [suggestedUsers, setSuggestedUsers] = useState<IUser[]>([]);
    const [stories, setStories] = useState<HomeStory[]>([]);
    const [contacts, setContacts] = useState<HomeContact[]>([]);
    const [feedPosts, setFeedPosts] = useState<IPost[]>([]);
    const [feedMode, setFeedMode] = useState<'following' | 'public'>('public');
    const [feedPagination, setFeedPagination] = useState<Pagination | null>(null);
    const [requests, setRequests] = useState<BasicUserSummary[]>([]);
    const [requestPagination, setRequestPagination] = useState<Pagination | null>(null);
    const [unreadCount, setUnreadCount] = useState(0);

    const [storiesLoading, setStoriesLoading] = useState(true);
    const [contactsLoading, setContactsLoading] = useState(true);
    const [feedLoading, setFeedLoading] = useState(true);
    const [requestsLoading, setRequestsLoading] = useState(true);
    const [unreadLoading, setUnreadLoading] = useState(true);
    const [followActionId, setFollowActionId] = useState('');
    const [suggestedActionId, setSuggestedActionId] = useState('');
    const [loadingMoreFeed, setLoadingMoreFeed] = useState(false);
    const [loadingMoreRequests, setLoadingMoreRequests] = useState(false);

    const [storiesError, setStoriesError] = useState('');
    const [contactsError, setContactsError] = useState('');
    const [feedError, setFeedError] = useState('');
    const [requestsError, setRequestsError] = useState('');
    const [unreadError, setUnreadError] = useState('');

    const sidebarLinks = useMemo<SidebarLink[]>(() => {
        const base: SidebarLink[] = [
            { label: 'News Feed', href: '/', icon: LayoutGrid },
            { label: 'Explore', href: '/explore', icon: Compass },
            { label: 'People', href: '/users', icon: UsersRound, badge: pickCount(summary, 'people') || contacts.length },
            { label: 'Saved', href: '/saved', icon: Bookmark },
            { label: 'Search', href: '/search', icon: Search },
        ];
        if (isAuthenticated) {
            base.push(
                { label: 'Profile', href: '/profile', icon: UserRound },
                { label: 'Settings', href: '/profile/settings', icon: Settings2 },
            );
        }
        return base;
    }, [summary, contacts.length, isAuthenticated]);

    const displayName = currentUser?.name || summary?.user?.name || summary?.currentUser?.name || 'InterestHub';
    const displayAvatar = currentUser?.profilePic || summary?.user?.profilePic || summary?.currentUser?.profilePic || '';

    const feedBadge = feedPagination?.total ?? feedPosts.length;
    const requestsBadge = requestPagination?.total ?? requests.length;
    const peopleBadge = pickCount(summary, 'people') || suggestedUsers.length || contacts.length;

    const loadPublicFeed = async () => {
        setFeedLoading(true);
        setFeedError('');
        try {
            const response = await getAllPosts(1, feedPageSize);
            setFeedPosts(filterVisiblePosts(response.items));
            setFeedPagination(response.pagination);
            setFeedMode('public');
        } catch (err: unknown) {
            setFeedPosts([]);
            setFeedError(getErrorMessage(err, 'Failed to load posts.'));
        } finally {
            setFeedLoading(false);
        }
    };

    const loadFeed = async () => {
        setFeedLoading(true);
        setFeedError('');
        try {
            const response = await getFollowingPosts(1, feedPageSize);
            const visible = filterVisiblePosts(response.items);
            if (visible.length > 0) {
                setFeedPosts(visible);
                setFeedPagination(response.pagination);
                setFeedMode('following');
            } else {
                const publicResponse = await getAllPosts(1, feedPageSize);
                setFeedPosts(filterVisiblePosts(publicResponse.items));
                setFeedPagination(publicResponse.pagination);
                setFeedMode('public');
            }
        } catch (err: unknown) {
            try {
                const publicResponse = await getAllPosts(1, feedPageSize);
                setFeedPosts(filterVisiblePosts(publicResponse.items));
                setFeedPagination(publicResponse.pagination);
                setFeedMode('public');
            } catch {
                setFeedPosts([]);
                setFeedError(getErrorMessage(err, 'Failed to load your feed.'));
            }
        } finally {
            setFeedLoading(false);
        }
    };

    const loadRequests = async () => {
        setRequestsLoading(true);
        setRequestsError('');
        try {
            const response = await getFollowRequests(1, requestPageSize);
            setRequests(response.items);
            setRequestPagination(response.pagination);
        } catch (err: unknown) {
            setRequests([]);
            setRequestsError(getErrorMessage(err, 'Failed to load follow requests.'));
        } finally {
            setRequestsLoading(false);
        }
    };

    const loadStories = async () => {
        setStoriesLoading(true);
        setStoriesError('');
        try {
            const response = await getHomeStories();
            setStories(unwrapItems<HomeStory>(response, ['items', 'stories']));
        } catch (err: unknown) {
            setStories([]);
            setStoriesError(getErrorMessage(err, 'Failed to load stories.'));
        } finally {
            setStoriesLoading(false);
        }
    };

    const loadContacts = async () => {
        setContactsLoading(true);
        setContactsError('');
        try {
            const response = await getHomeContacts();
            setContacts(unwrapItems<HomeContact>(response, ['items', 'contacts']));
        } catch (err: unknown) {
            setContacts([]);
            setContactsError(getErrorMessage(err, 'Failed to load contacts.'));
        } finally {
            setContactsLoading(false);
        }
    };

    const loadUnreadCount = async () => {
        setUnreadLoading(true);
        setUnreadError('');
        try {
            const response = await getUnreadNotificationCount();
            setUnreadCount(response.count);
        } catch (err: unknown) {
            setUnreadError(getErrorMessage(err, 'Failed to load notifications.'));
        } finally {
            setUnreadLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const bootstrap = async () => {
            const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token'));
            setIsAuthenticated(hasToken);

            if (!hasToken) {
                setStoriesLoading(false);
                setContactsLoading(false);
                setRequestsLoading(false);
                setUnreadLoading(false);
                await loadPublicFeed();
                return;
            }

            try {
                const response = await getHomeSummary();
                if (cancelled) return;

                setSummary(response);
                setCurrentUser(response.user || response.currentUser || cachedUser);
                setSuggestedUsers(response.suggestedUsers || response.suggestions || []);
            } catch (err: unknown) {
                if (!cancelled) {
                    message.error(getErrorMessage(err, 'Failed to load your home summary.'));
                }
            }

            if (cancelled) return;
            void Promise.allSettled([
                loadStories(),
                loadContacts(),
                loadFeed(),
                loadRequests(),
                loadUnreadCount(),
            ]);
        };

        void bootstrap();
        return () => {
            cancelled = true;
        };
        // Intentionally run once on mount using cached user as an initial fallback.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleFollowSuggestion = async (userId: string) => {
        setSuggestedActionId(userId);
        try {
            const response = await followUser(userId);
            if (response.status !== 'requested') {
                setSuggestedUsers((current) => current.filter((user) => user._id !== userId));
            } else {
                setSuggestedUsers((current) => current.map((user) => (user._id === userId ? { ...user, hasRequestedFollow: true } : user)));
            }
            message.success(response.status === 'requested' ? 'Follow request sent.' : 'User followed.');
        } catch (err: unknown) {
            message.error(getErrorMessage(err, 'Failed to follow user.'));
        } finally {
            setSuggestedActionId('');
        }
    };

    const resolveRequest = async (user: BasicUserSummary, accept: boolean) => {
        setFollowActionId(user._id);
        try {
            await (accept ? acceptFollowRequest(user._id) : rejectFollowRequest(user._id));

            setRequests((current) => current.filter((requestUser) => requestUser._id !== user._id));
            setRequestPagination((current) => current ? { ...current, total: Math.max(0, current.total - 1) } : current);
            message.success(accept ? 'Follow request accepted.' : 'Follow request declined.');
        } catch (err: unknown) {
            message.error(getErrorMessage(err, `Failed to ${accept ? 'accept' : 'reject'} request.`));
        } finally {
            setFollowActionId('');
        }
    };

    const loadMoreFeed = async () => {
        if (!feedPagination?.hasNextPage) return;
        setLoadingMoreFeed(true);
        try {
            const loader = feedMode === 'following' && isAuthenticated ? getFollowingPosts : getAllPosts;
            const response = await loader(feedPagination.page + 1, feedPagination.limit);
            setFeedPosts((current) => {
                const seen = new Set(current.map((post) => post._id));
                const next = filterVisiblePosts(response.items).filter((post) => !seen.has(post._id));
                return [...current, ...next];
            });
            setFeedPagination(response.pagination);
        } catch (err: unknown) {
            message.error(getErrorMessage(err, 'Failed to load more posts.'));
        } finally {
            setLoadingMoreFeed(false);
        }
    };

    const loadMoreRequests = async () => {
        if (!requestPagination?.hasNextPage) return;
        setLoadingMoreRequests(true);
        try {
            const response = await getFollowRequests(requestPagination.page + 1, requestPagination.limit);
            setRequests((current) => [...current, ...response.items]);
            setRequestPagination(response.pagination);
        } catch (err: unknown) {
            message.error(getErrorMessage(err, 'Failed to load more follow requests.'));
        } finally {
            setLoadingMoreRequests(false);
        }
    };

    const handleBookmarkChange = (postId: string, bookmarked: boolean) => {
        setFeedPosts((current) => current.map((post) => (
            post._id === postId ? { ...post, isSavedByMe: bookmarked, isBookmarked: bookmarked } : post
        )));
    };

    const handleHidePost = (postId: string) => {
        setFeedPosts((current) => current.filter((post) => post._id !== postId));
    };

    const hasStories = isAuthenticated && (stories.length > 0 || storiesLoading || Boolean(storiesError));

    return (
        <div className="shell-container">
            <div className="mx-auto max-w-[1680px]">
                <div className="grid gap-5 py-5 lg:grid-cols-[17rem_minmax(0,1fr)_20rem]">
                    <aside className="hidden space-y-4 lg:block">
                        <nav className="surface overflow-hidden divide-y divide-slate-100 rounded-[1.6rem] p-1">
                            {sidebarLinks.map((item) => {
                                const active = item.href === '/' ? pathname === '/' : pathname === item.href || Boolean(pathname?.startsWith(`${item.href}/`));
                                const badge = item.badge && item.badge > 0 ? item.badge : null;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={`flex items-center justify-between rounded-[1.1rem] px-4 py-3.5 text-sm font-semibold transition ${
                                            active
                                                ? 'app-sidebar-link-active'
                                                : 'app-sidebar-link hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="flex items-center gap-3">
                                            <item.icon size={18} className={active ? 'text-blue-600' : 'text-slate-400'} />
                                            {item.label}
                                        </span>
                                        {badge ? (
                                            <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                                                {badge > 99 ? '99+' : badge}
                                            </span>
                                        ) : null}
                                    </Link>
                                );
                            })}
                        </nav>

                        {suggestedUsers.length > 0 && (
                            <section className="surface rounded-[1.6rem] p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Discover</p>
                                        <h2 className="mt-1 text-base font-bold text-slate-900">Suggested people</h2>
                                    </div>
                                    <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                                        {peopleBadge}
                                    </span>
                                </div>

                                <div className="mt-4 space-y-2.5">
                                    {suggestedUsers.slice(0, 3).map((user) => (
                                        <div key={user._id} className="flex items-center gap-3 rounded-[1.15rem] bg-slate-50/80 p-2.5">
                                            <Link href={`/users/${user._id}`} className="flex min-w-0 flex-1 items-center gap-3">
                                                <Avatar size={38} src={user.profilePic || null}>
                                                    {user.name.charAt(0)}
                                                </Avatar>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                                                    <p className="truncate text-xs text-slate-500">{user.username ? `@${user.username}` : 'Suggested'}</p>
                                                </div>
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => void handleFollowSuggestion(user._id)}
                                                disabled={suggestedActionId === user._id || Boolean(user.hasRequestedFollow)}
                                                className="inline-flex items-center justify-center rounded-full bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
                                                aria-label={`Follow ${user.name}`}
                                            >
                                                <UserPlus size={15} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </aside>

                    <div id="feed" className="min-w-0 space-y-5">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">
                                    {feedMode === 'following' ? 'Following feed' : 'Community feed'}
                                </p>
                                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-[2.5rem]">What&apos;s new today?</h1>
                            </div>
                            <Link href="/explore" className="inline-flex shrink-0 items-center gap-1 pt-1 text-sm font-semibold text-blue-600 transition hover:text-blue-700">
                                Explore
                                <ArrowRight size={15} />
                            </Link>
                        </div>

                        {hasStories && (
                            <section className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold text-slate-500">Latest from people you follow</p>
                                    <span className="text-xs font-medium text-slate-400">{storiesLoading ? 'Loading…' : `${stories.length} stories`}</span>
                                </div>

                                {storiesLoading ? (
                                    <div className="flex gap-3 overflow-hidden">
                                        {Array.from({ length: 4 }).map((_, index) => (
                                            <div key={index} className="h-[14rem] w-[10.5rem] shrink-0 rounded-[1.5rem] bg-slate-100 p-4">
                                                <Skeleton active title={false} paragraph={{ rows: 4 }} />
                                            </div>
                                        ))}
                                    </div>
                                ) : stories.length > 0 ? (
                                    <div className="flex gap-3 overflow-x-auto pb-1">
                                        <Link
                                            href="/create-post"
                                            className="story-card flex h-[14rem] min-w-[9.5rem] shrink-0 flex-col justify-end rounded-[1.5rem] bg-gradient-to-b from-blue-500 to-slate-900 p-4 text-white shadow-[0_16px_34px_-28px_rgba(15,23,42,0.3)] sm:min-w-[10.5rem]"
                                        >
                                            <span className="mb-auto inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/45 bg-white/20 text-white backdrop-blur">
                                                <Plus size={18} />
                                            </span>
                                            <span className="text-base font-bold">New post</span>
                                        </Link>

                                        {stories.map((rawStory) => {
                                            const story = storyDisplay(rawStory);
                                            return (
                                                <Link
                                                    key={story.key}
                                                    href={story.href}
                                                    className="story-card relative flex h-[14rem] min-w-[9.5rem] shrink-0 overflow-hidden rounded-[1.5rem] bg-slate-100 p-4 shadow-[0_16px_34px_-28px_rgba(15,23,42,0.22)] sm:min-w-[10.5rem]"
                                                >
                                                    <div
                                                        className="absolute inset-0 bg-cover bg-center"
                                                        style={story.cover ? { backgroundImage: `url(${story.cover})` } : { background: 'linear-gradient(180deg, #dbeafe 0%, #60a5fa 100%)' }}
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-slate-950/75" />
                                                    <div className="relative z-10 flex h-full flex-col justify-between text-white">
                                                        <Avatar size={34} src={story.avatar} className="border-2 border-white/80">
                                                            {story.name.charAt(0)}
                                                        </Avatar>
                                                        <div>
                                                            <p className="truncate text-sm font-semibold">{story.name}</p>
                                                            <p className="truncate text-xs text-white/80">{story.subtitle}</p>
                                                        </div>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                ) : storiesError ? (
                                    <div className="rounded-[1.5rem] border border-dashed border-rose-200 bg-rose-50 p-5 text-center text-sm text-rose-600">
                                        {storiesError}
                                    </div>
                                ) : null}
                            </section>
                        )}

                        <section className="surface rounded-[1.6rem] p-4 sm:p-5">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-center gap-3">
                                    <Avatar size={44} src={displayAvatar || null} className="shrink-0 !bg-blue-600 !font-bold !text-white">
                                        {displayName.charAt(0)}
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-900">
                                            {isAuthenticated ? 'Share something' : 'Join the conversation'}
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            {isAuthenticated
                                                ? 'Start a new post, save a draft, or jump into discovery.'
                                                : 'Explore community posts or sign in to follow creators and share ideas.'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                                    {isAuthenticated ? (
                                        <Link href="/create-post" className="primary-button whitespace-nowrap">
                                            <PenLine size={16} />
                                            Post it!
                                        </Link>
                                    ) : (
                                        <Link href="/explore" className="primary-button whitespace-nowrap">
                                            Start exploring
                                        </Link>
                                    )}
                                    <Link href="/search" className="secondary-button whitespace-nowrap">
                                        <Search size={16} />
                                        Search
                                    </Link>
                                </div>
                            </div>
                        </section>

                        <section className="space-y-5">
                            {feedLoading ? (
                                <div className="surface rounded-[1.6rem] p-5">
                                    <Skeleton active avatar paragraph={{ rows: 5 }} />
                                </div>
                            ) : feedError && feedPosts.length === 0 ? (
                                <div className="surface flex flex-col items-center gap-3 rounded-[1.6rem] p-8 text-center">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                                        <WifiOff size={20} />
                                    </span>
                                    <p className="max-w-sm text-sm text-slate-500">{feedError}</p>
                                    <button
                                        type="button"
                                        onClick={() => void (isAuthenticated ? loadFeed() : loadPublicFeed())}
                                        className="secondary-button mt-1"
                                    >
                                        <RefreshCw size={15} />
                                        Retry
                                    </button>
                                </div>
                            ) : feedPosts.length === 0 ? (
                                <div className="surface rounded-[1.6rem] p-8">
                                    <Empty description="No posts yet. Be the first to share an interest." />
                                </div>
                            ) : (
                                feedPosts.map((post) => (
                                    <PostCard
                                        key={post._id}
                                        post={post}
                                        currentUser={currentUser}
                                        isBookmarked={post.isSavedByMe ?? post.isBookmarked}
                                        onBookmarkChange={handleBookmarkChange}
                                        onHide={handleHidePost}
                                        onArchive={handleHidePost}
                                    />
                                ))
                            )}

                            {feedPagination?.hasNextPage && (
                                <div className="flex justify-center">
                                    <button type="button" onClick={() => void loadMoreFeed()} disabled={loadingMoreFeed} className="secondary-button">
                                        {loadingMoreFeed ? 'Loading...' : 'Load more posts'}
                                    </button>
                                </div>
                            )}
                        </section>
                    </div>

                    <aside className="space-y-4">
                        {isAuthenticated ? (
                            <>
                                <section className="surface rounded-[1.6rem] p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Requests</p>
                                            <h2 className="mt-1 text-base font-bold text-slate-900">Follow requests</h2>
                                        </div>
                                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-blue-600 px-2 text-xs font-semibold text-white">
                                            {requestsBadge}
                                        </span>
                                    </div>

                                    {requestsLoading ? (
                                        <div className="mt-4 space-y-3">
                                            <Skeleton active avatar paragraph={{ rows: 2 }} />
                                        </div>
                                    ) : requestsError && requests.length === 0 ? (
                                        <p className="mt-4 text-sm text-rose-600">{requestsError}</p>
                                    ) : requests.length === 0 ? (
                                        <p className="mt-4 rounded-[1.2rem] bg-slate-50 p-4 text-sm text-slate-500">No follow requests right now.</p>
                                    ) : (
                                        <div className="mt-4 space-y-3">
                                            {requests.map((user) => (
                                                <div key={user._id} className="rounded-[1.25rem] bg-slate-50/80 p-3.5">
                                                    <Link href={`/users/${user._id}`} className="flex items-center gap-3">
                                                        <Avatar size={40} src={user.profilePic || null}>
                                                            {user.name.charAt(0)}
                                                        </Avatar>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                                                            <p className="text-xs text-slate-500">wants to follow you</p>
                                                        </div>
                                                    </Link>
                                                    <div className="mt-3 flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => void resolveRequest(user, true)}
                                                            disabled={followActionId === user._id}
                                                            className="primary-button !min-h-9 flex-1 !py-1.5 !text-sm"
                                                        >
                                                            Accept
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => void resolveRequest(user, false)}
                                                            disabled={followActionId === user._id}
                                                            className="secondary-button !min-h-9 flex-1 !py-1.5 !text-sm"
                                                        >
                                                            Decline
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}

                                            {requestPagination?.hasNextPage && (
                                                <button type="button" onClick={() => void loadMoreRequests()} disabled={loadingMoreRequests} className="secondary-button w-full">
                                                    {loadingMoreRequests ? 'Loading...' : 'Load more'}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </section>

                                <section className="surface rounded-[1.6rem] p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Following</p>
                                            <h2 className="mt-1 text-base font-bold text-slate-900">Your circle</h2>
                                        </div>
                                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-slate-200 px-2 text-xs font-semibold text-slate-700">
                                            {contacts.length}
                                        </span>
                                    </div>

                                    {contactsLoading ? (
                                        <div className="mt-4 space-y-3">
                                            <Skeleton active avatar paragraph={{ rows: 1 }} />
                                            <Skeleton active avatar paragraph={{ rows: 1 }} />
                                        </div>
                                    ) : contactsError && contacts.length === 0 ? (
                                        <p className="mt-4 text-sm text-rose-600">{contactsError}</p>
                                    ) : contacts.length === 0 ? (
                                        <p className="mt-4 rounded-[1.2rem] bg-slate-50 p-4 text-sm text-slate-500">Follow people to see them here.</p>
                                    ) : (
                                        <div className="mt-4 space-y-1.5">
                                            {contacts.slice(0, 7).map((contact) => (
                                                <Link
                                                    key={contact._id || contact.id || contact.name}
                                                    href={contactHref(contact)}
                                                    className="flex items-center justify-between rounded-[1.1rem] px-2 py-2 transition hover:bg-slate-50"
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <Avatar size={36} src={contact.profilePic || null}>
                                                            {contact.name?.charAt(0) || 'C'}
                                                        </Avatar>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold text-slate-900">{contact.name}</p>
                                                            <p className="truncate text-xs text-slate-500">{contact.username ? `@${contact.username}` : 'View profile'}</p>
                                                        </div>
                                                    </div>
                                                    <ArrowRight size={14} className="shrink-0 text-slate-400" />
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </section>

                                <section className="surface rounded-[1.6rem] p-4">
                                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Quick stats</p>
                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                        <Link href="/notifications" className="rounded-[1.2rem] bg-slate-50 p-4 transition hover:bg-blue-50">
                                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Unread</p>
                                            <p className="mt-1.5 text-2xl font-bold text-slate-900">{unreadLoading ? '…' : unreadCount}</p>
                                        </Link>
                                        <div className="rounded-[1.2rem] bg-slate-50 p-4">
                                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Feed</p>
                                            <p className="mt-1.5 text-2xl font-bold text-slate-900">{feedBadge}</p>
                                        </div>
                                    </div>
                                    {unreadError && <p className="mt-3 text-sm text-rose-600">{unreadError}</p>}
                                </section>
                            </>
                        ) : (
                            <section className="surface rounded-[1.6rem] p-5">
                                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Welcome</p>
                                <h2 className="mt-1 text-lg font-bold text-slate-900">Find your people.</h2>
                                <p className="mt-2 text-sm leading-6 text-slate-500">
                                    Sign in to follow creators, save collections, react to posts, and manage your interests.
                                </p>
                                <div className="mt-4 flex flex-col gap-2">
                                    <Link href="/register" className="primary-button w-full">Create account</Link>
                                    <Link href="/login" className="secondary-button w-full">Log in</Link>
                                </div>
                            </section>
                        )}
                    </aside>
                </div>
            </div>
        </div>
    );
}
