import { useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../lib/api";
import { useMe } from "../lib/auth";
import { fullName, timeAgo } from "../lib/format";
import type { Post } from "../lib/types";
import { Thread } from "./Thread";
import { Avatar, Composer, DeleteButton, ErrorText, Icon } from "./ui";

interface PostItemProps {
    post: Post;
    openThread?: boolean;
    onChange: (post: Post) => void;
    onDelete: (postId: string) => void;
}

export const PostItem = ({ post, openThread = false, onChange, onDelete }: PostItemProps) => {
    const me = useMe();
    const [threadOpen, setThreadOpen] = useState(openThread);
    const [editing, setEditing] = useState(false);
    const [liking, setLiking] = useState(false);
    const [error, setError] = useState("");
    const isMine = post.user?._id === me.id;

    const toggleLike = async () => {
        if (liking) return;
        setLiking(true);
        setError("");

        try {
            const result = await api<{ likesCount: number }>(
                post.isLiked ? "DELETE" : "POST",
                `/posts/${post._id}/like`
            );
            onChange({ ...post, isLiked: !post.isLiked, likesCount: result.likesCount });
        } catch (problem) {
            setError(errorText(problem));
        } finally {
            setLiking(false);
        }
    };

    const remove = async () => {
        try {
            await api("DELETE", `/posts/${post._id}`);
            onDelete(post._id);
        } catch (problem) {
            setError(errorText(problem));
        }
    };

    return (
        <article className="post">
            <header>
                <Avatar id={post.user?._id} person={post.user} />
                <div>
                    <strong>{fullName(post.user)}</strong>
                    <p className="quiet byline">
                        {post.user && <span>@{post.user.username}</span>}
                        <Link to={`/posts/${post._id}`}>
                            <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
                        </Link>
                    </p>
                </div>
            </header>

            {editing ? (
                <Composer
                    label="Edit your post"
                    action="Save"
                    maxLength={5000}
                    initial={post.content}
                    autoFocus
                    onCancel={() => setEditing(false)}
                    onSubmit={async (content) => {
                        await api("PATCH", `/posts/${post._id}`, { content });
                        onChange({ ...post, content });
                        setEditing(false);
                    }}
                />
            ) : (
                <p className="content" dir="auto">{post.content}</p>
            )}

            <div className="actions">
                <button
                    className={post.isLiked ? "icon-button liked" : "icon-button"}
                    aria-pressed={post.isLiked}
                    aria-label={`Like, ${post.likesCount} so far`}
                    onClick={() => void toggleLike()}
                >
                    <Icon name="heart" />
                    {post.likesCount}
                </button>
                <button
                    className="icon-button"
                    aria-expanded={threadOpen}
                    onClick={() => setThreadOpen(!threadOpen)}
                >
                    <Icon name="comment" />
                    Comments
                </button>
                {isMine && (
                    <span className="owner-actions">
                        <button className="text-button" onClick={() => setEditing(true)}>Edit</button>
                        <DeleteButton question="Delete this post?" onDelete={() => void remove()} />
                    </span>
                )}
            </div>
            <ErrorText>{error}</ErrorText>

            {threadOpen && <Thread postId={post._id} postOwnerId={post.user?._id} />}
        </article>
    );
};
