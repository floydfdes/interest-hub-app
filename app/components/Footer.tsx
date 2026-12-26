import Link from "next/link";
import BrandMark from "@/components/BrandMark";

export default function Footer() {
    return (
        <footer className="app-footer border-t border-slate-200/70 bg-white/75 py-8 backdrop-blur">
            <div className="shell-container flex flex-col items-center justify-between gap-5 text-sm text-slate-500 sm:flex-row">
                <div className="flex items-center gap-3 font-semibold text-slate-700">
                    <span className="flex shrink-0 items-center justify-center">
                        <BrandMark size={30} />
                    </span>
                    InterestHub
                </div>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-5">
                    <Link href="/about" className="inline-flex min-h-10 items-center px-2 transition hover:text-slate-900">About</Link>
                    <Link href="/contact" className="inline-flex min-h-10 items-center px-2 transition hover:text-slate-900">Contact</Link>
                    <Link href="/privacy-policy" className="inline-flex min-h-10 items-center px-2 transition hover:text-slate-900">Privacy</Link>
                    <Link href="/terms-of-service" className="inline-flex min-h-10 items-center px-2 transition hover:text-slate-900">Terms</Link>
                </div>
                <p>&copy; {new Date().getFullYear()} InterestHub</p>
            </div>
        </footer>
    );
}
