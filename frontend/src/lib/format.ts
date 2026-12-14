import type { Person } from "./types";

// Every person keeps one color everywhere: avatar and conversation thread
const COLORS = ["#2440D8", "#B4236B", "#0B7568", "#A8480B", "#6B3FC4", "#1B6A9C"];

export const personColor = (id = ""): string => {
    let hash = 0;
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return COLORS[hash % COLORS.length];
};

export const fullName = (person: Pick<Person, "firstName" | "lastName"> | null): string =>
    person ? `${person.firstName} ${person.lastName}` : "Deleted account";

export const timeAgo = (date: string): string => {
    const seconds = (Date.now() - new Date(date).getTime()) / 1000;

    if (seconds < 60) return "now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;

    return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
