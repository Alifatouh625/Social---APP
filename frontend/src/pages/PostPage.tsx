import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PostItem } from "../components/PostItem";
import { Empty } from "../components/ui";
import { api, ApiError, errorText } from "../lib/api";
import type { Post } from "../lib/types";

export const PostPage = () => {
    const { postId } = useParams();
    const navigate = useNavigate();
    const [post, setPost] = useState<Post | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setPost(null);
        setError("");

        api<{ post: Post }>("GET", `/posts/${postId}`)
            .then((result) => { if (active) setPost(result.post); })
            .catch((problem) => {
                if (!active) return;
                setError(problem instanceof ApiError && problem.status === 404
                    ? "This post was deleted or never existed."
                    : errorText(problem));
            });

        return () => { active = false; };
    }, [postId]);

    return (
        <>
            <h1 className="page-title">Post</h1>
            {error && <Empty title="Can't show this post">{error} <Link to="/">Go to Home</Link></Empty>}
            {!post && !error && <p className="quiet pad">Loading post…</p>}
            {post && <PostItem key={post._id} post={post} openThread onChange={setPost} onDelete={() => navigate("/")} />}
        </>
    );
};
