import { render, screen } from '@testing-library/react';
import Home from '../app/page';
import '@testing-library/jest-dom';

jest.mock('@/app/api/api', () => ({
    getAllPosts: jest.fn(() => Promise.resolve({
        items: [],
        pagination: { page: 1, limit: 5, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
    })),
    getFollowingPosts: jest.fn(() => Promise.resolve({
        items: [],
        pagination: { page: 1, limit: 5, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
    })),
    getHomeSummary: jest.fn(() => Promise.resolve({ counts: {}, suggestedUsers: [] })),
    getHomeStories: jest.fn(() => Promise.resolve({ items: [] })),
    getHomeContacts: jest.fn(() => Promise.resolve({ items: [] })),
    getFollowRequests: jest.fn(() => Promise.resolve({
        items: [],
        pagination: { page: 1, limit: 3, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
    })),
    getUnreadNotificationCount: jest.fn(() => Promise.resolve({ count: 0 })),
    acceptFollowRequest: jest.fn(() => Promise.resolve({ message: 'Accepted' })),
    rejectFollowRequest: jest.fn(() => Promise.resolve({ message: 'Rejected' })),
    followUser: jest.fn(() => Promise.resolve({ message: 'Followed', status: 'followed' })),
    getBookmarkedPosts: jest.fn(() => Promise.resolve([])),
    getErrorMessage: jest.fn((_err: unknown, fallback: string) => fallback),
}));

jest.mock('next/navigation', () => ({
    useRouter: () => ({
        push: jest.fn(),
    }),
    usePathname: () => '/',
}));

describe('Home Page', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('renders the heading and empty public feed state', async () => {
        render(<Home />);
        const heading = await screen.findByRole('heading', { name: /What's new today\?/i });
        expect(heading).toBeInTheDocument();
        expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
    });

    it('renders welcome card when logged out', async () => {
        render(<Home />);
        expect(await screen.findByRole('heading', { name: /Find your people/i })).toBeInTheDocument();
    });
});
