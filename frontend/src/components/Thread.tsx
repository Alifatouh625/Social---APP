import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { api, errorText } from "../lib/api";
import { useMe } from "../lib/auth";
import { fullName, personColor, timeAgo } from "../lib/format";
import type { Comment } from "../lib/types";
import { Avatar, Composer, DeleteButton, ErrorText } from "./ui";

interface ThreadProps {
    postId: string;
    postOwnerId?: string;
}

export const Thread = ({ postId, postOwnerId }: ThreadProps) => {
    const [comments, setComments] = useState<Comment[] | null>(null);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const result = await api<{ comments: Comment[] }>("GET", `/posts/${postId}/comments`);
        setComments(result.comments);
        setError("");
    }, [postId]);

    useEffect(() => {
        load().catch((problem) => setError(errorText(problem)));
    }, [load]);

    const add = async (content: string, parentId?: string) => {
        await api("POST", `/posts/${postId}/comments`, { content, parent_id: parentId });
        await load();
    };

    return (
        <section className="thread" aria-label="Comments">
            <Composer label="Write a comment" action="Comment" maxLength={1000} onSubmit={(content) => add(content)} />
            <ErrorText>{error}</ErrorText>
            {!comments && !error && <p className="quiet">Loading comments…</p>}
            {comments?.length === 0 && <p className="quiet">No comments yet. Yours can be the first.</p>}
            {comments && comments.length > 0 && (
                <ul className="comments">
                    {comments.map((comment) => (
                        <CommentItem
                            key={comment._id}
                            comment={comment}
                            depth={0}
                            postOwnerId={postOwnerId}
                            onReply={add}
                            reload={load}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
};

interface CommentItemProps {
    comment: Comment;
    depth: number;
    postOwnerId?: string;
    onReply: (content: string, parentId: string) => Promise<void>;
    reload: () => Promise<void>;
}

const CommentItem = ({ comment, depth, postOwnerId, onReply, reload }: CommentItemProps) => {
    const me = useMe();
    const [mode, setMode] = useState<"read" | "edit" | "reply">("read");
    const [error, setError] = useState("");
    const isMine = comment.user?._id === me.id;
    const canDelete = isMine || postOwnerId === me.id;

    const remove = async () => {
        try {
            await api("DELETE", `/comments/${comment._id}`);
            await reload();
        } catch (problem) {
            setError(errorText(problem));
        }
    };

    return (
        <li className={depth >= 4 ? "comment deep" : "comment"}>
            <div className="comment-body">
                <Avatar id={comment.user?._id} person={comment.user} size={32} />
                <div className="comment-main">
                    <p className="byline">
                        <strong>{fullName(comment.user)}</strong>
                        <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
                    </p>

                    {mode === "edit" ? (
                        <Composer
                            label="Edit your comment"
                            action="Save"
                            maxLength={1000}
                            initial={comment.content}
                            autoFocus
                            onCancel={() => setMode("read")}
                            onSubmit={async (content) => {
                                await api("PATCH", `/comments/${comment._id}`, { content });
                                await reload();
                                setMode("read");
                            }}
                        />
                    ) : (
                        <p className="content" dir="auto">{comment.content}</p>
                    )}

                    <div className="actions">
                        <button className="text-button" onClick={() => setMode(mode === "reply" ? "read" : "reply")}>Reply</button>
                        {isMine && <button className="text-button" onClick={() => setMode("edit")}>Edit</button>}
                        {canDelete && (
                            <DeleteButton
                                question={comment.replies.length ? "Delete with its replies?" : "Delete this comment?"}
                                onDelete={() => void remove()}
                            />
                        )}
                    </div>
                    <ErrorText>{error}</ErrorText>

                    {mode === "reply" && (
                        <Composer
                            label={`Reply to ${comment.user?.firstName ?? "this comment"}`}
                            action="Reply"
                            maxLength={1000}
                            autoFocus
                            onCancel={() => setMode("read")}
                            onSubmit={async (content) => {
                                await onReply(content, comment._id);
                                setMode("read");
                            }}
                        />
                    )}
                </div>
            </div>

            {comment.replies.length > 0 && (
                <ul
                    className="replies"
                    style={{ "--parent": personColor(comment.user?._id) } as CSSProperties}
                >
                    {comment.replies.map((reply) => (
                        <CommentItem
                            key={reply._id}
                            comment={reply}
                            depth={depth + 1}
                            postOwnerId={postOwnerId}
                            onReply={onReply}
                            reload={reload}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
};
