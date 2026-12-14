import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, errorText, refreshSession, session, type Tokens } from "./api";
import type { Me } from "./types";

interface AuthValue {
    me: Me | null;
    unseen: number;
    setUnseen: (count: number) => void;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    reloadMe: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [me, setMe] = useState<Me | null>(null);
    const [ready, setReady] = useState(false);
    const [startError, setStartError] = useState("");
    const [unseen, setUnseen] = useState(0);

    const reloadMe = useCallback(async () => {
        setMe((await api<{ user: Me }>("GET", "/users/me")).user);
    }, []);

    const start = useCallback(async () => {
        setStartError("");

        try {
            if (session.refreshToken()) {
                if (await refreshSession()) await reloadMe();
                else session.clear();
            }
            setReady(true);
        } catch (error) {
            setStartError(errorText(error));
        }
    }, [reloadMe]);

    useEffect(() => {
        session.onEnd(() => setMe(null));
        void start();
    }, [start]);

    // Keep the unseen badge up to date
    const myId = me?.id;
    useEffect(() => {
        if (!myId) return;

        const check = () =>
            api<{ unseenCount: number }>("GET", "/notifications/unseen-count")
                .then((result) => setUnseen(result.unseenCount))
                .catch(() => {});

        void check();
        const timer = setInterval(check, 30_000);
        return () => clearInterval(timer);
    }, [myId]);

    const login = async (email: string, password: string) => {
        const result = await api<{ tokens: Tokens }>("POST", "/auth/login", { email, password });
        session.save(result.tokens);
        await reloadMe();
    };

    const logout = async () => {
        const refreshToken = session.refreshToken();

        if (refreshToken) {
            await api("POST", "/auth/logout", { refreshToken }).catch(() => {});
        }

        session.clear();
        setUnseen(0);
        setMe(null);
    };

    if (!ready) {
        return (
            <div className="splash">
                {startError ? (
                    <>
                        <p>{startError}</p>
                        <button className="button" onClick={() => void start()}>Try again</button>
                    </>
                ) : (
                    <p>Opening Social App…</p>
                )}
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ me, unseen, setUnseen, login, logout, reloadMe }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const value = useContext(AuthContext);
    if (!value) throw new Error("useAuth must be used inside AuthProvider");
    return value;
};

export const useMe = () => useAuth().me!;
