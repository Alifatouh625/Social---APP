import { useEffect, useRef, useState, type ReactNode } from "react";
import { errorText } from "../lib/api";
import { fullName, personColor } from "../lib/format";

const PATHS = {
    home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    bell: <path d="M6 10a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6m4 9.500a2.200 2.200 0 0 0 4 0" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0" /></>,
    heart: <path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 8 1.700C20 15 12 20 12 20" />,
    comment: <path d="M5 4v8a4 4 0 0 0 4 4h10m-4-4 4 4-4 4" />
};

export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>
);

interface AvatarProps {
    id?: string;
    person: { firstName: string; lastName: string; profilePicture?: string } | null;
    size?: number;
}

export const Avatar = ({ id, person, size = 44 }: AvatarProps) => {
    const style = { width: size, height: size, fontSize: size * 0.4 };

    return person?.profilePicture ? (
        <img className="avatar" style={style} src={person.profilePicture} alt="" />
    ) : (
        <span className="avatar" style={{ ...style, background: personColor(id) }} aria-hidden="true">
            {(person ? fullName(person)[0] : "?").toUpperCase()}
        </span>
    );
};

// First click asks, second click deletes
export const DeleteButton = ({ question, onDelete }: { question: string; onDelete: () => void }) => {
    const [asking, setAsking] = useState(false);

    return asking ? (
        <span className="confirm">
            {question}
            <button className="text-button danger" onClick={() => { setAsking(false); onDelete(); }}>Delete</button>
            <button className="text-button" autoFocus onClick={() => setAsking(false)}>Keep</button>
        </span>
    ) : (
        <button className="text-button" onClick={() => setAsking(true)}>Delete</button>
    );
};

interface ComposerProps {
    label: string;
    action: string;
    maxLength: number;
    initial?: string;
    autoFocus?: boolean;
    onSubmit: (text: string) => Promise<void>;
    onCancel?: () => void;
}

// Used to write or edit posts, comments and replies
export const Composer = ({ label, action, maxLength, initial = "", autoFocus, onSubmit, onCancel }: ComposerProps) => {
    const [text, setText] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const field = useRef<HTMLTextAreaElement>(null);

    // Grow with the text
    useEffect(() => {
        const element = field.current!;
        element.style.height = "auto";
        element.style.height = `${element.scrollHeight + 3}px`;
    }, [text]);

    const submit = async () => {
        if (!text.trim() || busy) return;
        setBusy(true);
        setError("");

        try {
            await onSubmit(text.trim());
            setText("");
        } catch (problem) {
            setError(errorText(problem));
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="composer" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <textarea
                ref={field}
                rows={1}
                dir="auto"
                value={text}
                autoFocus={autoFocus}
                maxLength={maxLength}
                placeholder={label}
                aria-label={label}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) void submit();
                }}
            />
            <div className="composer-actions">
                {onCancel && <button type="button" className="text-button" onClick={onCancel}>Cancel</button>}
                <button className="button small" disabled={busy || !text.trim()}>{action}</button>
            </div>
            <ErrorText>{error}</ErrorText>
        </form>
    );
};

export const ErrorText = ({ children }: { children: ReactNode }) =>
    children ? <p className="error" role="alert">{children}</p> : null;

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
    <div className="empty">
        <h2>{title}</h2>
        {children && <p>{children}</p>}
    </div>
);
