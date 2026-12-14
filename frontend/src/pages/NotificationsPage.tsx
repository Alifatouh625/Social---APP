import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Empty, ErrorText } from "../components/ui";
import { api, errorText } from "../lib/api";
import { useAuth } from "../lib/auth";
import { fullName, timeAgo } from "../lib/format";
import type { FollowRequest, Notification } from "../lib/types";

const TEXT: Record<Notification["type"], string> = {
    follow: "started following you",
    comment: "commented on your post",
    reply: "replied to your comment",
    like: "liked your post"
};

export const NotificationsPage = () => {
    const { unseen, setUnseen } = useAuth();
    const navigate = useNavigate();
    const [items, setItems] = useState<Notification[] | null>(null);
    const [requests, setRequests] = useState<FollowRequest[]>([]);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const [list, pending] = await Promise.all([
            api<{ data: Notification[]; unseenCount: number }>("GET", "/notifications"),
            api<{ requests: FollowRequest[] }>("GET", "/users/follow-requests")
        ]);
        setItems(list.data);
        setUnseen(list.unseenCount);
        setRequests(pending.requests);
    }, [setUnseen]);

    const run = useCallback(async (action: () => Promise<unknown>) => {
        setError("");
        try {
            await action();
        } catch (problem) {
            setError(errorText(problem));
        }
    }, []);

    useEffect(() => { void run(load); }, [run, load]);

    const open = (item: Notification) => run(async () => {
        if (!item.is_seen) {
            await api("PATCH", `/notifications/${item.notification_id}/seen`);
            await load();
        }
        if (item.type !== "follow") navigate(`/posts/${item.target_id}`);
    });

    const answer = (request: FollowRequest, decision: "accept" | "reject") => run(async () => {
        await api("PATCH", `/users/follow-requests/${request._id}/${decision}`);
        await load();
    });

    return (
        <>
            <header className="page-head">
                <h1 className="page-title">Notifications</h1>
                {unseen > 0 && (
                    <button className="text-button" onClick={() => void run(async () => {
                        await api("PATCH", "/notifications/seen-all");
                        await load();
                    })}>
                        Mark all as seen
                    </button>
                )}
            </header>
            <ErrorText>{error}</ErrorText>

            {requests.length > 0 && (
                <section>
                    <h2 className="section-title">Follow requests</h2>
                    <ul className="rows">
                        {requests.map((request) => (
                            <li className="row" key={request._id}>
                                <Avatar id={request.requester?._id} person={request.requester} />
                                <div className="row-main">
                                    <strong>{fullName(request.requester)}</strong>
                                    {request.requester && <p className="quiet">@{request.requester.username}</p>}
                                </div>
                                <button className="button small" onClick={() => void answer(request, "accept")}>Accept</button>
                                <button className="button small secondary" onClick={() => void answer(request, "reject")}>Decline</button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {!items && !error && <p className="quiet pad">Loading notifications…</p>}
            {items?.length === 0 && requests.length === 0 && (
                <Empty title="You're all caught up">Likes, comments, replies and new followers show up here.</Empty>
            )}
            <ul className="rows">
                {items?.map((item) => (
                    <li className={item.is_seen ? "row" : "row unseen"} key={item.notification_id}>
                        <button className="row-link" onClick={() => void open(item)}>
                            <Avatar id={item.sender_id?._id} person={item.sender_id} />
                            <span className="row-main">
                                <strong>{fullName(item.sender_id)}</strong> {TEXT[item.type]}
                                <span className="quiet block">
                                    <time dateTime={item.created_at}>{timeAgo(item.created_at)}</time>
                                    {!item.is_seen && <span className="sr-only"> (new)</span>}
                                </span>
                            </span>
                        </button>
                        <button className="text-button" onClick={() => void run(async () => {
                            await api("DELETE", `/notifications/${item.notification_id}`);
                            await load();
                        })}>
                            Delete
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
};
