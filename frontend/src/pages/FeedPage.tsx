import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PostItem } from "../components/PostItem";
import { Composer, Empty, ErrorText } from "../components/ui";
import { api, errorText } from "../lib/api";
import type { Post } from "../lib/types";

// The feed has your posts and the posts of people you follow
export const usePosts = () => {
    const [posts, setPosts] = useState<Post[] | null>(null);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            setPosts((await api<{ posts: Post[] }>("GET", "/posts/feed")).posts);
            setError("");
        } catch (problem) {
            setError(errorText(problem));
        }
    }, []);

    useEffect(() => { void load(); }, [load]);

    return {
        posts,
        error,
        load,
        change: (post: Post) =>
            setPosts((current) => current?.map((item) => (item._id === post._id ? post : item)) ?? null),
        remove: (postId: string) =>
            setPosts((current) => current?.filter((item) => item._id !== postId) ?? null)
    };
};

export const FeedPage = () => {
    const { posts, error, load, change, remove } = usePosts();

    return (
        <>
            <h1 className="page-title">Home</h1>
            <div className="new-post">
                <Composer
                    label="What's going on?"
                    action="Post"
                    maxLength={5000}
                    onSubmit={async (content) => {
                        await api("POST", "/posts", { content });
                        await load();
                    }}
                />
            </div>
            <ErrorText>{error}</ErrorText>
            {!posts && !error && <p className="quiet pad">Loading posts…</p>}
            {posts?.length === 0 && (
                <Empty title="Nothing here yet">
                    Write your first post, or <Link to="/people">find people to follow</Link>.
                </Empty>
            )}
            {posts?.map((post) => <PostItem key={post._id} post={post} onChange={change} onDelete={remove} />)}
        </>
    );
};
