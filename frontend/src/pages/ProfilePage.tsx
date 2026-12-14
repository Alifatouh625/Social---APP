import { useState, type ChangeEvent, type FormEvent } from "react";
import { PostItem } from "../components/PostItem";
import { Avatar, Empty, ErrorText } from "../components/ui";
import { api, errorText } from "../lib/api";
import { useAuth, useMe } from "../lib/auth";
import { fullName } from "../lib/format";
import { usePosts } from "./FeedPage";

export const ProfilePage = () => {
    const me = useMe();
    const { reloadMe } = useAuth();
    const { posts, error, load, change, remove } = usePosts();
    const [panel, setPanel] = useState<"none" | "edit" | "password">("none");
    const [photoError, setPhotoError] = useState("");
    const mine = posts?.filter((post) => post.user?._id === me.id);

    const upload = async (event: ChangeEvent<HTMLInputElement>) => {
        const input = event.target;
        const file = input.files?.[0];
        if (!file) return;

        setPhotoError("");

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
            setPhotoError("Choose a JPG, PNG or WEBP photo up to 5 MB.");
            input.value = "";
            return;
        }

        const body = new FormData();
        body.append("profilePicture", file);

        try {
            await api("PATCH", "/users/me/profile-picture", body);
            await Promise.all([reloadMe(), load()]);
        } catch (problem) {
            setPhotoError(errorText(problem));
        } finally {
            input.value = "";
        }
    };

    return (
        <>
            <section className="profile">
                <Avatar id={me.id} person={me} size={96} />
                <div>
                    <h1>{fullName(me)}</h1>
                    <p className="quiet">@{me.username}{me.isPrivate && " (private account)"}</p>
                    {me.bio && <p className="content" dir="auto">{me.bio}</p>}
                    <p><strong>{me.followers}</strong> followers <strong className="gap">{me.following}</strong> following</p>
                    <div className="actions">
                        <button className="text-button" onClick={() => setPanel(panel === "edit" ? "none" : "edit")}>Edit profile</button>
                        <label className="text-button file">
                            Change photo
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void upload(event)} />
                        </label>
                        <button className="text-button" onClick={() => setPanel(panel === "password" ? "none" : "password")}>Change password</button>
                    </div>
                    <ErrorText>{photoError}</ErrorText>
                </div>
            </section>

            {panel === "edit" && <EditForm onDone={() => { setPanel("none"); void load(); }} />}
            {panel === "password" && <PasswordForm />}

            <h2 className="section-title">Your posts</h2>
            <ErrorText>{error}</ErrorText>
            {mine?.length === 0 && <Empty title="No posts yet">Posts you write on Home show up here.</Empty>}
            {mine?.map((post) => <PostItem key={post._id} post={post} onChange={change} onDelete={remove} />)}
        </>
    );
};

const EditForm = ({ onDone }: { onDone: () => void }) => {
    const me = useMe();
    const { reloadMe } = useAuth();
    const [error, setError] = useState("");

    const save = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);

        try {
            await api("PATCH", "/users/me", {
                firstName: data.get("firstName"),
                lastName: data.get("lastName"),
                username: data.get("username"),
                bio: data.get("bio"),
                isPrivate: data.get("isPrivate") === "on"
            });
            await reloadMe();
            onDone();
        } catch (problem) {
            setError(errorText(problem));
        }
    };

    return (
        <form className="panel" onSubmit={(event) => void save(event)}>
            <div className="pair">
                <label>First name<input name="firstName" defaultValue={me.firstName} minLength={2} maxLength={30} required /></label>
                <label>Last name<input name="lastName" defaultValue={me.lastName} minLength={2} maxLength={30} required /></label>
            </div>
            <label>Username<input name="username" defaultValue={me.username} minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" title="Letters, numbers, dots and underscores" required /></label>
            <label>Bio<textarea name="bio" dir="auto" rows={3} defaultValue={me.bio} maxLength={160} /></label>
            <label className="check"><input name="isPrivate" type="checkbox" defaultChecked={me.isPrivate} />Private account: people ask before they follow you</label>
            <ErrorText>{error}</ErrorText>
            <button className="button">Save changes</button>
        </form>
    );
};

const PasswordForm = () => {
    const { logout } = useAuth();
    const [error, setError] = useState("");

    const save = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        try {
            await api("PATCH", "/users/me/change-password", Object.fromEntries(new FormData(event.currentTarget)));
            await logout();
        } catch (problem) {
            setError(errorText(problem));
        }
    };

    return (
        <form className="panel" onSubmit={(event) => void save(event)}>
            <p>You will log in again after changing it.</p>
            <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" minLength={8} required /></label>
            <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={64} required /></label>
            <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" required /></label>
            <ErrorText>{error}</ErrorText>
            <button className="button">Change password</button>
        </form>
    );
};
