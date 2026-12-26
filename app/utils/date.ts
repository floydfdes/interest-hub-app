import { formatDistanceToNow, formatDistanceToNowStrict, isYesterday } from 'date-fns';

export function formatRelativeTime(value?: string | Date | null): string {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return formatDistanceToNow(date, { addSuffix: true });
}

export function formatCompactRelativeTime(value?: string | Date | null): string {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    if (isYesterday(date)) return 'Yesterday';

    return formatDistanceToNowStrict(date, { addSuffix: true })
        .replace(/^about /, '')
        .replace(' hours', 'hrs')
        .replace(' hour', 'hr')
        .replace(' minutes', 'min')
        .replace(' minute', 'min')
        .replace(' seconds', 'sec')
        .replace(' second', 'sec')
        .replace(' years', 'yrs')
        .replace(' year', 'yr');
}
