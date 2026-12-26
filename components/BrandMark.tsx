import { useId } from 'react';

type BrandMarkProps = {
    className?: string;
    size?: number;
};

const BrandMark = ({ className, size = 40 }: BrandMarkProps) => {
    const uid = useId().replace(/:/g, '');
    const bgId = `ih-bg-${uid}`;
    const shineId = `ih-shine-${uid}`;

    return (
        <svg
            aria-hidden="true"
            className={className}
            width={size}
            height={size}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <linearGradient id={bgId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#1D4ED8" />
                    <stop offset="55%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#0EA5E9" />
                </linearGradient>
                <radialGradient id={shineId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(15 11) rotate(45) scale(34)">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
            </defs>

            <rect width="48" height="48" rx="14" fill={`url(#${bgId})`} />
            <rect width="48" height="48" rx="14" fill={`url(#${shineId})`} />

            {/* Four rounded converging petals symbolizing distinct interests meeting at one hub */}
            <g fill="#FFFFFF">
                <circle cx="24" cy="14" r="4.5" opacity="0.96" />
                <circle cx="34" cy="24" r="4.5" opacity="0.9" />
                <circle cx="24" cy="34" r="4.5" opacity="0.96" />
                <circle cx="14" cy="24" r="4.5" opacity="0.9" />
            </g>

            {/* Connecting hub arcs forming a crisp diamond-spark silhouette */}
            <path
                d="M24 14L34 24L24 34L14 24L24 14Z"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinejoin="round"
                opacity="0.88"
            />

            {/* Bright central hub node */}
            <circle cx="24" cy="24" r="4.2" fill="#FFFFFF" />
            <circle cx="24" cy="24" r="1.8" fill="#1D4ED8" />
        </svg>
    );
};

export default BrandMark;
