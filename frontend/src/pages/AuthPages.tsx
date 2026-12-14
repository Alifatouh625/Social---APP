import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ErrorText } from "../components/ui";
import { api, errorText } from "../lib/api";
import { useAuth } from "../lib/auth";

// A small conversation that shows what the app is about
const SAMPLE = [
    { name: "Mona", text: "مين نازل إسكندرية الجمعة؟", depth: 0, color: "#B4236B" },
    { name: "Karim", text: "Me! Leaving at 8.", depth: 1, color: "#0B7568" },
    { name: "Salma", text: "استنوني معاكم", depth: 2, color: "#A8480B" },
    { name: "Youssef", text: "Bring the good speaker", depth: 1, color: "#6B3FC4" }
];

const AuthFrame = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="auth">
        <section className="auth-side" aria-hidden="true">
            <p className="brand">Social App</p>
            <div className="sample">
                {SAMPLE.map((line) => (
                    <div
                        key={line.name}
                        className="sample-line"
                        style={{ marginInlineStart: `${line.depth * 2.5}rem` }}
                    >
                        <span className="avatar" style={{ background: line.color }}>{line.name[0]}</span>
                        <p><strong>{line.name}</strong><span dir="auto">{line.text}</span></p>
                    </div>
                ))}
            </div>
            <p className="auth-line">See who is answering who.</p>
        </section>
        <main className="auth-form">
            <h1>{title}</h1>
            {children}
        </main>
    </div>
);

const useForm = (run: (values: Record<string, string>) => Promise<void>) => {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
        setBusy(true);
        setError("");

        try {
            await run(values);
        } catch (problem) {
            setError(errorText(problem));
        } finally {
            setBusy(false);
        }
    };

    return { busy, error, setError, onSubmit };
};

export const LoginPage = () => {
    const { login } = useAuth();
    const notice = (useLocation().state as { notice?: string } | null)?.notice;
    const [email, setEmail] = useState("");
    const form = useForm((values) => login(values.email, values.password));

    return (
        <AuthFrame title="Log in">
            {notice && <p className="notice" role="status">{notice}</p>}
            <form onSubmit={(event) => void form.onSubmit(event)}>
                <label>Email<input name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                <label>Password<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
                <ErrorText>{form.error}</ErrorText>
                {form.error.includes("verify your email") && (
                    <Link to="/verify" state={{ email }}>Enter your verification code</Link>
                )}
                <button className="button" disabled={form.busy}>Log in</button>
            </form>
            <p>New here? <Link to="/register">Create an account</Link></p>
        </AuthFrame>
    );
};

export const RegisterPage = () => {
    const navigate = useNavigate();
    const form = useForm(async (values) => {
        await api("POST", "/auth/register", values);
        navigate("/verify", { state: { email: values.email } });
    });

    return (
        <AuthFrame title="Create an account">
            <form onSubmit={(event) => void form.onSubmit(event)}>
                <div className="pair">
                    <label>First name<input name="firstName" autoComplete="given-name" minLength={2} maxLength={30} required /></label>
                    <label>Last name<input name="lastName" autoComplete="family-name" minLength={2} maxLength={30} required /></label>
                </div>
                <label>
                    Username
                    <input name="username" autoComplete="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" title="Letters, numbers, dots and underscores" required />
                </label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={64} required /></label>
                <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required /></label>
                <ErrorText>{form.error}</ErrorText>
                <button className="button" disabled={form.busy}>{form.busy ? "Creating account…" : "Create account"}</button>
            </form>
            <p>Already have an account? <Link to="/login">Log in</Link></p>
        </AuthFrame>
    );
};

export const VerifyPage = () => {
    const navigate = useNavigate();
    const startEmail = (useLocation().state as { email?: string } | null)?.email ?? "";
    const [email, setEmail] = useState(startEmail);
    const [sent, setSent] = useState("");
    const form = useForm(async (values) => {
        await api("POST", "/auth/verify-email", values);
        navigate("/login", { state: { notice: "Email verified. You can log in now." } });
    });

    const resend = async () => {
        setSent("");
        form.setError("");

        try {
            await api("POST", "/auth/resend-otp", { email });
            setSent(`New code sent to ${email}.`);
        } catch (problem) {
            form.setError(errorText(problem));
        }
    };

    return (
        <AuthFrame title="Verify your email">
            <p>Enter the 6-digit code we emailed you. It expires after 5 minutes.</p>
            <form onSubmit={(event) => void form.onSubmit(event)}>
                <label>Email<input name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                <label>Code<input name="otp" className="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} title="6 digits" required /></label>
                <ErrorText>{form.error}</ErrorText>
                {sent && <p className="notice" role="status">{sent}</p>}
                <button className="button" disabled={form.busy}>Verify email</button>
            </form>
            <div className="actions">
                <button className="text-button" disabled={!email} onClick={() => void resend()}>Send a new code</button>
                <Link to="/login">Log in</Link>
            </div>
        </AuthFrame>
    );
};
