import { BasicUserSummary, IPost, IUser, IUserPreview, PaginatedResponse } from "@/app/types/user";
import { request } from "./client";

export interface HomeSummaryCounts {
    requests?: number;
    followRequests?: number;
    notifications?: number;
    unreadNotifications?: number;
    followers?: number;
    following?: number;
    hiddenPosts?: number;
    contacts?: number;
    stories?: number;
    people?: number;
    settings?: number;
}

export interface HomeSummaryResponse {
    user?: IUser | null;
    currentUser?: IUser | null;
    counts?: HomeSummaryCounts;
    badgeCounts?: HomeSummaryCounts;
    suggestedUsers?: IUser[];
    suggestions?: IUser[];
}

export interface HomeStory {
    _id?: string;
    id?: string;
    title?: string;
    name?: string;
    username?: string;
    image?: string | null;
    profilePic?: string | null;
    href?: string;
    isOwn?: boolean;
    author?: IUserPreview;
}

export interface HomeContact {
    _id?: string;
    id?: string;
    name?: string;
    username?: string;
    profilePic?: string | null;
    bio?: string;
    unreadCount?: number;
    isOnline?: boolean;
}

export type HomeFollowingFeedResponse = PaginatedResponse<IPost>;

export type HomeFollowRequestsResponse = PaginatedResponse<BasicUserSummary>;

export const getHomeSummary = () => request<HomeSummaryResponse>("GET", "/home/summary");
export const getHomeStories = () => request<HomeStory[] | { items?: HomeStory[]; stories?: HomeStory[] }>("GET", "/home/stories");
export const getHomeContacts = () => request<HomeContact[] | { items?: HomeContact[]; contacts?: HomeContact[] }>("GET", "/home/contacts");
