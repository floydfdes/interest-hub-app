"use client";

import { Archive, Edit, EyeOff, Flag, Flame, Hash, LayoutGrid, List, MessageCircle, MoreHorizontal, PenLine, Pin, PinOff, RefreshCw, RotateCcw, Search, Share2, SlidersHorizontal, Sparkles, ThumbsUp, Trash2, UsersRound, VolumeX, WifiOff } from "lucide-react";
import { Select } from "antd";
import { FormEvent, useEffect, useRef, useState } from "react";
import { advancedSearchPosts, archivePost, deletePost, getBookmarkedPosts, getErrorMessage, getFollowingPosts, getRecommendedPosts, getTagPosts, getTrendingPosts, getTrendingTags, hidePost, muteUser, pinPost, PostAdvancedSearchFilters, searchPosts, TrendingPeriod, unpinPost } from "../api/api";
import { IPost, Pagination, TrendingTag } from "../types/user";
import { filterVisiblePosts } from "../utils/moderation";
import { formatDistanceToNow } from "date-fns";
import Image from "next/image";
import Link from "next/link";
import Swal from "sweetalert2";
import { useCurrentUser } from "../hooks/useCurrentUser";
import BookmarkButton from "@/components/features/BookmarkButton";
import SuggestedUsers from "@/components/features/SuggestedUsers";
import ReportModal from "@/components/features/ReportModal";
import RichText from "@/components/features/RichText";
import ShareModal from "@/components/features/ShareModal";

type ViewMode = "cards" | "list";
type SearchMode = "quick" | "advanced";
type DiscoveryFeed = "recommended" | "following" | "trending";

export default function Explore() {
  const [posts, setPosts] = useState<IPost[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [trendingTags, setTrendingTags] = useState<TrendingTag[]>([]);
  const [selectedTag, setSelectedTag] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [searchMode, setSearchMode] = useState<SearchMode>("quick");
  const [feed, setFeed] = useState<DiscoveryFeed>("trending");
  const [trendingPeriod, setTrendingPeriod] = useState<TrendingPeriod>("week");
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [quickQuery, setQuickQuery] = useState("");
  const [filters, setFilters] = useState<PostAdvancedSearchFilters>({});
  const [searching, setSearching] = useState(true);
  const [searchError, setSearchError] = useState("");
  const [resultLabel, setResultLabel] = useState("");
  const [actionMenuPostId, setActionMenuPostId] = useState<string | null>(null);
  const [reportPost, setReportPost] = useState<IPost | null>(null);
  const [sharePost, setSharePost] = useState<IPost | null>(null);
  const currentUser = useCurrentUser();
  const actionMenuRef = useRef<HTMLDivElement>(null);

  const withBookmarkState = (nextPosts: IPost[]) => filterVisiblePosts(nextPosts).map((post) => ({
    ...post,
    isBookmarked: bookmarkedIds.has(post._id) || Boolean(post.isSavedByMe ?? post.isBookmarked),
  }));

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const hasToken = Boolean(localStorage.getItem("token"));
        const [weeklyPosts, bookmarks, nextTags] = await Promise.all([
          getTrendingPosts("week"),
          hasToken ? getBookmarkedPosts().catch(() => []) : Promise.resolve([]),
          getTrendingTags().catch(() => []),
        ]);
        let nextPosts = weeklyPosts;
        if (weeklyPosts.length === 0) {
          nextPosts = await getTrendingPosts("all").catch(() => []);
          if (nextPosts.length > 0) setTrendingPeriod("all");
        }
        const nextBookmarkedIds = new Set(bookmarks.map((post) => post._id));
        setBookmarkedIds(nextBookmarkedIds);
        setTrendingTags(nextTags);
        setPosts(filterVisiblePosts(nextPosts).map((post) => ({ ...post, isBookmarked: nextBookmarkedIds.has(post._id) || Boolean(post.isSavedByMe ?? post.isBookmarked) })));
      } catch (err: unknown) {
        setSearchError(getErrorMessage(err, "Failed to fetch posts."));
      } finally {
        setSearching(false);
      }
    };

    void fetchPosts();
  }, []);

  useEffect(() => {
    if (!actionMenuPostId) return;

    const closeActionsOnOutsideClick = (event: MouseEvent) => {
      if (!actionMenuRef.current?.contains(event.target as Node)) {
        setActionMenuPostId(null);
      }
    };

    document.addEventListener("mousedown", closeActionsOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeActionsOnOutsideClick);
  }, [actionMenuPostId]);

  const loadDiscoveryFeed = async (nextFeed: DiscoveryFeed, period: TrendingPeriod) => {
    setFeed(nextFeed);
    setTrendingPeriod(period);
    setSelectedTag("");
    setResultLabel("");
    setSearching(true);
    setSearchError("");

    if (nextFeed !== "trending" && !localStorage.getItem("token")) {
      setPosts([]);
      setSearchError("Log in to view personalized discovery posts.");
      setSearching(false);
      return;
    }

    try {
      const followingResponse = nextFeed === "following" ? await getFollowingPosts() : null;
      const nextPosts = followingResponse
        ? followingResponse.items
        : nextFeed === "recommended"
          ? await getRecommendedPosts()
          : await getTrendingPosts(period);
      setPagination(followingResponse?.pagination || null);
      setPosts(withBookmarkState(nextPosts));
    } catch (err: unknown) {
      setPosts([]);
      setSearchError(getErrorMessage(err, "Failed to fetch posts."));
    } finally {
      setSearching(false);
    }
  };

  const loadTagPosts = async (tag: string, page = 1, append = false) => {
    const normalizedTag = tag.trim().toLowerCase();
    if (!normalizedTag) return;

    setSelectedTag(normalizedTag);
    setFeed("trending");
    setResultLabel(`#${normalizedTag}`);
    setSearching(true);
    setSearchError("");

    try {
      const response = await getTagPosts(normalizedTag, page);
      const nextPosts = withBookmarkState(response.items);
      setPosts((currentPosts) => append ? [...currentPosts, ...nextPosts] : nextPosts);
      setPagination(response.pagination);
    } catch (err: unknown) {
      setPosts([]);
      setSearchError(getErrorMessage(err, "Failed to fetch tag posts."));
    } finally {
      setSearching(false);
    }
  };

  const loadMoreFollowingPosts = async () => {
    if (!pagination?.hasNextPage) return;

    setSearching(true);
    setSearchError("");
    try {
      const response = await getFollowingPosts(pagination.page + 1, pagination.limit);
      setPosts((currentPosts) => [
        ...currentPosts,
        ...withBookmarkState(response.items),
      ]);
      setPagination(response.pagination);
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to fetch posts."));
    } finally {
      setSearching(false);
    }
  };

  const loadMoreTagPosts = async () => {
    if (!selectedTag || !pagination?.hasNextPage) return;
    await loadTagPosts(selectedTag, pagination.page + 1, true);
  };

  const setBookmarkState = (postId: string, bookmarked: boolean) => {
    setBookmarkedIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (bookmarked) nextIds.add(postId);
      else nextIds.delete(postId);
      return nextIds;
    });
    setPosts((currentPosts) => currentPosts.map((post) => (
      post._id === postId ? { ...post, isBookmarked: bookmarked } : post
    )));
  };

  const handleQuickSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = quickQuery.trim();
    if (!query) {
      setSearchError("Enter a keyword to search posts.");
      return;
    }

    setSelectedTag("");
    setPagination(null);
    setSearching(true);
    setSearchError("");
    try {
      const nextPosts = await searchPosts(query);
      setPosts(withBookmarkState(nextPosts));
      setResultLabel(`Results for "${query}"`);
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to search posts."));
    } finally {
      setSearching(false);
    }
  };

  const handleAdvancedSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSelectedTag("");
    setPagination(null);
    setSearching(true);
    setSearchError("");
    try {
      const nextPosts = await advancedSearchPosts(filters);
      setPosts(withBookmarkState(nextPosts));
      setResultLabel("Advanced search results");
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to search posts."));
    } finally {
      setSearching(false);
    }
  };

  const handleClearSearch = async () => {
    setQuickQuery("");
    setFilters({});
    setSearchError("");
    await loadDiscoveryFeed(feed, trendingPeriod);
  };

  const handleSearchModeChange = async (nextMode: SearchMode) => {
    if (nextMode === searchMode) return;

    setSearchMode(nextMode);
    setQuickQuery("");
    setFilters({});
    setSearchError("");
    await loadDiscoveryFeed(feed, trendingPeriod);
  };

  const updateFilter = (name: keyof PostAdvancedSearchFilters, value: string) => {
    setFilters((previous) => ({ ...previous, [name]: value }));
  };

  const handleDelete = async (postId: string) => {
    const result = await Swal.fire({
      title: "Delete this post?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete post",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#4f46e5",
    });

    if (result.isConfirmed) {
      try {
        await deletePost(postId);
        setPosts((previous) => previous.filter((post) => post._id !== postId));
        void Swal.fire("Deleted", "Your post has been removed.", "success");
      } catch (err: unknown) {
        void Swal.fire("Error", getErrorMessage(err, "Failed to delete post"), "error");
      }
    }
  };

  const handleHide = async (postId: string) => {
    setActionMenuPostId(null);
    try {
      await hidePost(postId);
      setPosts((previous) => previous.filter((post) => post._id !== postId));
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to hide post."));
    }
  };

  const handleMuteAuthor = async (authorId: string) => {
    setActionMenuPostId(null);
    try {
      await muteUser(authorId);
      await loadDiscoveryFeed(feed, trendingPeriod);
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to mute user."));
    }
  };

  const handleArchive = async (postId: string) => {
    setActionMenuPostId(null);
    try {
      await archivePost(postId);
      setPosts((previous) => previous.filter((post) => post._id !== postId));
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, "Failed to archive post."));
    }
  };

  const handlePinToggle = async (post: IPost) => {
    setActionMenuPostId(null);
    try {
      if (post.isPinned) {
        await unpinPost(post._id);
        setPosts((previous) => previous.map((item) => item._id === post._id ? { ...item, isPinned: false, pinnedAt: null } : item));
      } else {
        await pinPost(post._id);
        setPosts((previous) => previous.map((item) => ({
          ...item,
          isPinned: item._id === post._id,
          pinnedAt: item._id === post._id ? new Date().toISOString() : item.pinnedAt,
        })));
      }
    } catch (err: unknown) {
      setSearchError(getErrorMessage(err, post.isPinned ? "Failed to unpin post." : "Failed to pin post."));
    }
  };

  return (
    <div className="shell-container">
      <header className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow"><Sparkles size={12} /> Discover</span>
          <h1 className="gradient-heading mt-4 text-4xl font-bold">Explore interests</h1>
          <p className="mt-2 text-base text-slate-500">Find posts, ideas, and people worth following.</p>
        </div>
        {currentUser ? (
          <Link href="/create-post" className="primary-button">
            <PenLine size={16} />
            Create post
          </Link>
        ) : (
          <Link href="/login" className="primary-button">
            Log in to post
          </Link>
        )}
      </header>

      <section className="surface mb-7 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2" aria-label="Discovery feed">
            <button
              type="button"
              onClick={() => void loadDiscoveryFeed("trending", trendingPeriod)}
              aria-pressed={feed === "trending"}
              className={`secondary-button !min-h-0 !py-2 ${feed === "trending" ? "!border-indigo-200 !bg-indigo-50 !text-indigo-700" : ""}`}
            >
              <Flame size={15} /> Trending
            </button>
            <button
              type="button"
              onClick={() => void loadDiscoveryFeed("recommended", trendingPeriod)}
              aria-pressed={feed === "recommended"}
              className={`secondary-button !min-h-0 !py-2 ${feed === "recommended" ? "!border-indigo-200 !bg-indigo-50 !text-indigo-700" : ""}`}
            >
              <Sparkles size={15} /> Recommended
            </button>
            <button
              type="button"
              onClick={() => void loadDiscoveryFeed("following", trendingPeriod)}
              aria-pressed={feed === "following"}
              className={`secondary-button !min-h-0 !py-2 ${feed === "following" ? "!border-indigo-200 !bg-indigo-50 !text-indigo-700" : ""}`}
            >
              <UsersRound size={15} /> Following
            </button>
          </div>
          {feed === "trending" && (
            <Select<TrendingPeriod>
              aria-label="Trending period"
              value={trendingPeriod}
              onChange={(value) => void loadDiscoveryFeed("trending", value)}
              className="min-w-[10rem]"
              size="large"
              options={[
                { value: "day", label: "Today" },
                { value: "week", label: "This week" },
                { value: "month", label: "This month" },
                { value: "all", label: "All time" },
              ]}
            />
          )}
        </div>
      </section>

      {trendingTags.length > 0 && (
        <section className="surface mb-7 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Hash size={16} className="text-blue-600" />
            Trending tags
          </div>
          <div className="flex flex-wrap gap-2">
            {trendingTags.map((tag) => (
              <button
                key={tag.tag}
                type="button"
                onClick={() => void loadTagPosts(tag.tag)}
                aria-pressed={selectedTag === tag.tag}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                  selectedTag === tag.tag
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
                }`}
              >
                #{tag.tag}
                <span className="ml-1 text-xs font-medium text-slate-400">{tag.postsCount}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="surface mb-7 p-4 sm:p-5">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1" aria-label="Search type">
            <button
              type="button"
              data-testid="quick-search-mode"
              onClick={() => void handleSearchModeChange("quick")}
              aria-pressed={searchMode === "quick"}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                searchMode === "quick" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"
              }`}
            >
              <Search size={16} />
              Quick
            </button>
            <button
              type="button"
              data-testid="advanced-search-mode"
              onClick={() => void handleSearchModeChange("advanced")}
              aria-pressed={searchMode === "advanced"}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                searchMode === "advanced" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"
              }`}
            >
              <SlidersHorizontal size={16} />
              Advanced
            </button>
          </div>
          <button type="button" onClick={() => void handleClearSearch()} className="secondary-button" disabled={searching}>
            <RotateCcw size={15} />
            Clear results
          </button>
        </div>

        {searchMode === "quick" ? (
          <form onSubmit={handleQuickSearch} className="flex min-w-0 flex-col gap-3 sm:flex-row">
            <input
              data-testid="post-search-input"
              value={quickQuery}
              onChange={(event) => setQuickQuery(event.target.value)}
              placeholder="Search title, content, category, or tags..."
              className="soft-input min-w-0 flex-1 px-4 text-sm outline-none"
            />
            <button data-testid="post-search-submit" type="submit" className="primary-button" disabled={searching}>
              <Search size={16} />
              Search
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdvancedSearch}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                data-testid="advanced-search-title"
                value={filters.title || ""}
                onChange={(event) => updateFilter("title", event.target.value)}
                placeholder="Title contains"
                className="soft-input px-4 text-sm outline-none"
              />
              <input
                data-testid="advanced-search-content"
                value={filters.content || ""}
                onChange={(event) => updateFilter("content", event.target.value)}
                placeholder="Content contains"
                className="soft-input px-4 text-sm outline-none"
              />
              <input
                data-testid="advanced-search-category"
                value={filters.category || ""}
                onChange={(event) => updateFilter("category", event.target.value)}
                placeholder="Category"
                className="soft-input px-4 text-sm outline-none"
              />
              <input
                data-testid="advanced-search-tags"
                value={filters.tags || ""}
                onChange={(event) => updateFilter("tags", event.target.value)}
                placeholder="Tags, comma separated"
                className="soft-input px-4 text-sm outline-none"
              />
            </div>
            <p className="mt-3 text-xs text-slate-400">When multiple tags are entered, posts must match all of them.</p>
            <button data-testid="advanced-search-submit" type="submit" className="primary-button mt-4" disabled={searching}>
              <Search size={16} />
              Apply filters
            </button>
          </form>
        )}

      </section>

      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          {resultLabel && <p className="text-sm font-semibold text-slate-700">{resultLabel}</p>}
          <p className="text-sm font-medium text-slate-500">
            {searching ? "Searching..." : `${posts.length} ${posts.length === 1 ? "post" : "posts"}`}
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" aria-label="Post view">
          <button
            type="button"
            data-testid="cards-view-toggle"
            aria-pressed={viewMode === "cards"}
            onClick={() => setViewMode("cards")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              viewMode === "cards"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutGrid size={16} />
            Cards
          </button>
          <button
            type="button"
            data-testid="list-view-toggle"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              viewMode === "list"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <List size={16} />
            List
          </button>
        </div>
      </div>

      {!searching && posts.length === 0 && (
        searchError && !searchError.includes("Log in") ? (
          <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <WifiOff size={20} />
            </span>
            <p className="max-w-sm text-sm text-slate-500">{searchError}</p>
            <button type="button" onClick={() => void loadDiscoveryFeed(feed, trendingPeriod)} className="secondary-button mt-1">
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : (
          <div className="surface px-6 py-14 text-center text-slate-500">
            {searchError.includes("Log in")
              ? searchError
              : resultLabel ? "No posts matched your search." : "No posts available in this feed yet."}
            {searchError.includes("Log in") && <div><Link href="/login" className="primary-button mt-5">Log in to continue</Link></div>}
          </div>
        )
      )}

      {searchError && posts.length > 0 && (
        <p role="alert" className="surface mb-5 p-3.5 text-sm font-medium text-rose-600">{searchError}</p>
      )}

      <div className={viewMode === "cards" ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" : "space-y-4"}>
        {posts.map((post) => (
          <article
            key={post._id}
            className={`surface overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-[0_24px_48px_-27px_rgba(15,23,42,0.32)] ${
              viewMode === "list" ? "p-4 sm:p-5" : ""
            }`}
          >
            <div className={viewMode === "cards" ? "block" : "flex flex-col gap-4 sm:flex-row"}>
              <Link href={`/posts/${post._id}`} className={viewMode === "cards" ? "block" : "block shrink-0"}>
                <Image
                  src={post.image || "/default_image.png"}
                  alt={post.title}
                  width={480}
                  height={300}
                  unoptimized={post.image?.startsWith("data:")}
                  className={viewMode === "cards" ? "h-52 w-full object-cover" : "h-40 w-full shrink-0 rounded-2xl object-cover sm:w-56"}
                />
              </Link>
              <div className={viewMode === "cards" ? "p-5" : "min-w-0 flex-1 py-1"}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tag-pill">{post.category}</span>
                  {post.isPinned && <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700"><Pin size={12} /> Pinned</span>}
                </div>
                <Link href={`/posts/${post._id}`} className="block">
                  <h2 className={`${viewMode === "cards" ? "mt-4" : "mt-3"} text-xl font-semibold tracking-tight text-slate-900 hover:text-blue-700`}>{post.title}</h2>
                </Link>
                <p className={`mt-2 text-sm leading-6 text-slate-500 ${viewMode === "cards" ? "line-clamp-2" : "line-clamp-3"}`}><RichText text={post.content} /></p>
                <Link href={post.author?._id ? `/users/${post.author._id}` : "/users"} className={`${viewMode === "cards" ? "mt-5" : "mt-4"} flex items-center gap-2 text-sm text-slate-500`}>
                  <Image
                    src={post.author?.profilePic || "/DefaultAvatar.png"}
                    alt={post.author?.name || "User"}
                    width={30}
                    height={30}
                    className="rounded-full"
                  />
                  <span className="font-medium text-slate-700">{post.author?.name || "Unknown"}</span>
                  <span className="ml-auto text-xs">
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                  </span>
                </Link>
              </div>
            </div>
            <div className={`flex items-center justify-between border-t border-slate-100 text-sm text-slate-500 ${viewMode === "cards" ? "px-5 py-3" : "mt-4 pt-4"}`}>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5"><ThumbsUp size={14} />{post.likesCount ?? post.likes?.length ?? 0}</span>
                <span className="flex items-center gap-1.5"><MessageCircle size={14} />{post.commentsCount ?? post.comments?.length ?? 0}</span>
                <BookmarkButton
                  postId={post._id}
                  currentUser={currentUser}
                  initialBookmarked={post.isSavedByMe ?? post.isBookmarked}
                  onBookmarkChange={setBookmarkState}
                />
              </div>
              {post.author?._id === currentUser?._id && (
                <div className="flex items-center gap-3">
                  <Link data-testid="post-edit-link" href={`/explore/post/${post._id}/edit`} className="text-indigo-600 transition hover:text-indigo-800">
                    <Edit size={15} />
                  </Link>
                  <div ref={actionMenuPostId === post._id ? actionMenuRef : undefined} className="relative">
                    <button type="button" aria-label={`More actions for ${post.title}`} aria-expanded={actionMenuPostId === post._id} onClick={() => setActionMenuPostId((openId) => openId === post._id ? null : post._id)} className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700">
                      <MoreHorizontal size={17} />
                    </button>
                    {actionMenuPostId === post._id && (
                      <div className="absolute bottom-8 right-0 z-10 min-w-36 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg">
                        <button type="button" onClick={() => { setActionMenuPostId(null); setSharePost(post); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                          <Share2 size={15} /> Share
                        </button>
                        {post.status !== "draft" && !post.isArchived && !post.needsReview && (
                          <button type="button" onClick={() => void handlePinToggle(post)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                            {post.isPinned ? <PinOff size={15} /> : <Pin size={15} />} {post.isPinned ? "Unpin from profile" : "Pin to profile"}
                          </button>
                        )}
                        <button type="button" onClick={() => void handleArchive(post._id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                          <Archive size={15} /> Archive
                        </button>
                        <button data-testid="post-delete-button" type="button" onClick={() => void handleDelete(post._id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50">
                          <Trash2 size={15} /> Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {currentUser && post.author?._id !== currentUser._id && (
                <div ref={actionMenuPostId === post._id ? actionMenuRef : undefined} className="relative">
                  <button
                    type="button"
                    aria-label={`More actions for ${post.title}`}
                    aria-expanded={actionMenuPostId === post._id}
                    onClick={() => setActionMenuPostId((openId) => openId === post._id ? null : post._id)}
                    className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                  >
                    <MoreHorizontal size={17} />
                  </button>
                  {actionMenuPostId === post._id && (
                    <div className="absolute bottom-8 right-0 z-10 min-w-36 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg">
                      <button type="button" onClick={() => { setActionMenuPostId(null); setSharePost(post); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                        <Share2 size={15} /> Share
                      </button>
                      {(feed === "following" || feed === "recommended") && (
                        <button type="button" onClick={() => void handleMuteAuthor(post.author._id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                          <VolumeX size={15} /> Mute user
                        </button>
                      )}
                      <button type="button" onClick={() => void handleHide(post._id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50">
                        <EyeOff size={15} /> Hide post
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActionMenuPostId(null);
                          setReportPost(post);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                      >
                        <Flag size={15} /> Report
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      {feed === "following" && !resultLabel && pagination?.hasNextPage && (
        <button type="button" onClick={() => void loadMoreFollowingPosts()} disabled={searching} className="secondary-button mx-auto mt-7 flex">
          {searching ? "Loading..." : "Load more"}
        </button>
      )}
      {selectedTag && pagination?.hasNextPage && (
        <button type="button" onClick={() => void loadMoreTagPosts()} disabled={searching} className="secondary-button mx-auto mt-7 flex">
          {searching ? "Loading..." : "Load more"}
        </button>
      )}

      <div className="mt-7">
        <SuggestedUsers authenticated={Boolean(currentUser)} />
      </div>
      {sharePost && (
        <ShareModal
          targetType="post"
          targetId={sharePost._id}
          targetLabel={sharePost.title}
          currentUserId={currentUser?._id}
          onClose={() => setSharePost(null)}
        />
      )}
      {reportPost && (
        <ReportModal
          targetType="post"
          targetId={reportPost._id}
          targetLabel={reportPost.title}
          onClose={() => setReportPost(null)}
        />
      )}
    </div>
  );
}
