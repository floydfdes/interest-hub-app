'use client';

import Avatar from 'react-avatar';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Bell,
    Bookmark,
    Compass,
    LayoutGrid,
    LogOut,
    Menu,
    Moon,
    PenLine,
    Search,
    Settings2,
    ShieldCheck,
    Sun,
    UserRound,
    UsersRound,
    X,
} from 'lucide-react';

import { notifyAuthChanged, useCurrentUser } from '@/app/hooks/useCurrentUser';
import { setTheme, useTheme } from '@/app/hooks/useTheme';
import BrandMark from '@/components/BrandMark';

type NavLink = {
    href: string;
    label: string;
    icon: typeof Compass;
};

export default function Navbar() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const user = useCurrentUser();
    const theme = useTheme();
    const dropdownRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const router = useRouter();

    const navLinks = useMemo<NavLink[]>(() => ([
        { href: '/', label: 'Home', icon: LayoutGrid },
        { href: '/explore', label: 'Explore', icon: Compass },
        { href: '/users', label: 'People', icon: UsersRound },
        { href: '/saved', label: 'Saved', icon: Bookmark },
        { href: '/search', label: 'Search', icon: Search },
    ]), []);

    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || Boolean(pathname?.startsWith(`${href}/`)));

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleTheme = () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        notifyAuthChanged();
        setDropdownOpen(false);
        setIsMobileMenuOpen(false);
        router.push('/login');
    };

    const handleMobileNav = (href: string) => {
        setIsMobileMenuOpen(false);
        router.push(href);
    };

    return (
        <>
        <nav className="app-navbar sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 text-slate-900 backdrop-blur-xl">
            <div className="shell-container flex items-center gap-4 py-3">
                <Link href="/" aria-label="InterestHub home" className="app-navbar-logo group flex shrink-0 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/85 px-3 py-2 shadow-[0_14px_30px_-26px_rgba(15,23,42,0.22)]">
                    <span className="flex shrink-0 items-center justify-center shadow-[0_8px_18px_-10px_rgba(29,78,216,0.55)] rounded-[11px]">
                        <BrandMark size={36} />
                    </span>
                    <span className="hidden flex-col sm:flex">
                        <span className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-slate-400">Social hub</span>
                        <span className="text-sm font-bold tracking-tight text-slate-900">InterestHub</span>
                    </span>
                </Link>

                <div className="mx-auto hidden items-center gap-1 rounded-full border border-slate-200/70 bg-white/75 p-1 backdrop-blur lg:flex">
                    {navLinks.map(({ href, label, icon: Icon }) => {
                        const active = isActive(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                                    active
                                        ? 'app-navbar-pill-active'
                                        : 'app-sidebar-link hover:bg-slate-100'
                                }`}
                            >
                                <Icon size={15} />
                                {label}
                            </Link>
                        );
                    })}
                </div>

                <div className="ml-auto hidden items-center gap-2.5 lg:flex" ref={dropdownRef}>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="theme-toggle h-10 w-10 rounded-full"
                        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    >
                        {theme === 'dark' ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} />}
                    </button>

                    {user && (
                        <>
                            <Link
                                href="/create-post"
                                className="primary-button !min-h-10 !rounded-full !px-4 !py-2 !text-sm"
                            >
                                <PenLine size={15} />
                                Create
                            </Link>
                            <Link
                                href="/notifications"
                                className="app-navbar-control inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/70 bg-white/85 text-slate-600 transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-600"
                                aria-label="Notifications"
                            >
                                <Bell size={17} />
                            </Link>
                        </>
                    )}

                    {user ? (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setDropdownOpen((open) => !open)}
                                className="app-navbar-control flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/85 px-2 py-1 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-slate-900"
                            >
                                <Avatar
                                    name={user.name}
                                    src={user.profilePic || undefined}
                                    round
                                    size="30"
                                    textSizeRatio={2}
                                />
                                <span className="max-w-24 truncate pr-1">{user.name}</span>
                            </button>

                            {dropdownOpen && (
                                <div className="absolute right-0 z-50 mt-3 w-52 overflow-hidden rounded-2xl border border-slate-200/70 bg-white/95 p-2 shadow-[0_24px_54px_-36px_rgba(15,23,42,0.28)] backdrop-blur-xl">
                                    <Link
                                        href="/profile"
                                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                                        onClick={() => setDropdownOpen(false)}
                                    >
                                        <UserRound size={15} /> Profile
                                    </Link>
                                    <Link
                                        href="/profile/settings"
                                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                                        onClick={() => setDropdownOpen(false)}
                                    >
                                        <Settings2 size={15} /> Settings
                                    </Link>
                                    <Link
                                        href="/saved"
                                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                                        onClick={() => setDropdownOpen(false)}
                                    >
                                        <Bookmark size={15} /> Saved
                                    </Link>
                                    {user.role === 'admin' && (
                                        <Link
                                            href="/admin"
                                            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
                                            onClick={() => setDropdownOpen(false)}
                                        >
                                            <ShieldCheck size={15} /> Admin
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                                    >
                                        <LogOut size={15} /> Log out
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link href="/login" className="secondary-button !min-h-10 !rounded-full !px-4 !py-2">
                                Log in
                            </Link>
                            <Link href="/register" className="primary-button !min-h-10 !rounded-full !px-4 !py-2">
                                Get started
                            </Link>
                        </div>
                    )}
                </div>

                <div className="ml-auto flex items-center gap-2 lg:hidden">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="theme-toggle h-10 w-10 rounded-full"
                        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                        {theme === 'dark' ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} />}
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsMobileMenuOpen(true)}
                        className="app-navbar-control inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/70 bg-white/85 text-slate-600 transition hover:border-blue-300 hover:text-blue-600"
                        aria-label="Open menu"
                    >
                        <Menu size={18} />
                    </button>
                </div>
            </div>
        </nav>

            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-sm lg:hidden"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsMobileMenuOpen(false);
                    }}
                >
                    <div className="ml-auto flex h-full w-[84vw] max-w-xs flex-col overflow-y-auto bg-white p-5 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.35)]">
                        <div className="mb-5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <BrandMark size={30} />
                                <div>
                                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-slate-400">Menu</p>
                                    <p className="text-sm font-bold text-slate-900">InterestHub</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500"
                                aria-label="Close menu"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-2">
                            {navLinks.map(({ href, label, icon: Icon }) => (
                                <button
                                    key={href}
                                    type="button"
                                    onClick={() => handleMobileNav(href)}
                                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${
                                        isActive(href)
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    <Icon size={16} />
                                    {label}
                                </button>
                            ))}
                            {user && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => handleMobileNav('/create-post')}
                                        className="flex w-full items-center gap-3 rounded-2xl bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                                    >
                                        <PenLine size={16} />
                                        Create post
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleMobileNav('/notifications')}
                                        className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                                    >
                                        <Bell size={16} />
                                        Notifications
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="mt-auto space-y-3 pt-6">
                            {user ? (
                                <>
                                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3">
                                        <Avatar
                                            name={user.name}
                                            src={user.profilePic || undefined}
                                            round
                                            size="36"
                                            textSizeRatio={2}
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                                            <p className="truncate text-xs text-slate-500">{user.email || 'Signed in'}</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <Link href="/profile" className="secondary-button justify-center" onClick={() => setIsMobileMenuOpen(false)}>
                                            Profile
                                        </Link>
                                        <Link href="/profile/settings" className="secondary-button justify-center" onClick={() => setIsMobileMenuOpen(false)}>
                                            Settings
                                        </Link>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="primary-button w-full"
                                    >
                                        <LogOut size={16} />
                                        Log out
                                    </button>
                                </>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    <Link href="/login" className="secondary-button justify-center" onClick={() => setIsMobileMenuOpen(false)}>
                                        Log in
                                    </Link>
                                    <Link href="/register" className="primary-button justify-center" onClick={() => setIsMobileMenuOpen(false)}>
                                        Join now
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
