import { useEffect, useState } from "react";
import { Avatar, Empty, ErrorText } from "../components/ui";
import { api, errorText } from "../lib/api";
import { fullName } from "../lib/format";
import type { FoundPerson } from "../lib/types";

export const PeoplePage = () => {
    const [query, setQuery] = useState("");
    const [people, setPeople] = useState<FoundPerson[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const text = query.trim();
        setError("");

        if (!text) {
            setPeople(null);
            return;
        }

        let active = true;
        const timer = setTimeout(() => {
            api<{ users: FoundPerson[] }>("GET", `/users/search?query=${encodeURIComponent(text)}`)
                .then((result) => { if (active) setPeople(result.users); })
                .catch((problem) => { if (active) setError(errorText(problem)); });
        }, 300);

        return () => { active = false; clearTimeout(timer); };
    }, [query]);

    return (
        <>
            <h1 className="page-title">Find people</h1>
            <div className="pad">
                <input type="search" dir="auto" autoFocus maxLength={50} placeholder="Search by name or username" aria-label="Search by name or username" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <ErrorText>{error}</ErrorText>
            {people?.length === 0 && <Empty title="No one found">Try a shorter name or another spelling.</Empty>}
            <ul className="rows">
                {people?.map((person) => <PersonRow key={person._id} person={person} />)}
            </ul>
        </>
    );
};

const PersonRow = ({ person }: { person: FoundPerson }) => {
    const [status, setStatus] = useState<"none" | "following" | "requested">(
        person.isFollowing ? "following" : person.isRequested ? "requested" : "none"
    );
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const toggle = async () => {
        setBusy(true);
        setError("");

        try {
            const result = await api<{ message: string }>(
                status === "following" ? "DELETE" : "POST",
                `/users/${person._id}/follow`
            );
            setStatus(
                status === "following" ? "none" :
                result.message.includes("request") ? "requested" : "following"
            );
        } catch (problem) {
            setError(errorText(problem));
        } finally {
            setBusy(false);
        }
    };

    return (
        <li className="row">
            <Avatar id={person._id} person={person} />
            <div className="row-main">
                <strong>{fullName(person)}</strong>
                <p className="quiet">@{person.username}</p>
                {person.bio && <p dir="auto">{person.bio}</p>}
                <ErrorText>{error}</ErrorText>
            </div>
            <button
                className={status === "none" ? "button small" : "button small secondary"}
                disabled={busy || status === "requested"}
                onClick={() => void toggle()}
            >
                {{ none: "Follow", following: "Unfollow", requested: "Requested" }[status]}
            </button>
        </li>
    );
};
