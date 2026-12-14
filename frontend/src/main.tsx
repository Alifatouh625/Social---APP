import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "@fontsource-variable/readex-pro";
import "./styles.css";
import { Layout } from "./components/Layout";
import { AuthProvider, useAuth } from "./lib/auth";
import { LoginPage, RegisterPage, VerifyPage } from "./pages/AuthPages";
import { FeedPage } from "./pages/FeedPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PeoplePage } from "./pages/PeoplePage";
import { PostPage } from "./pages/PostPage";
import { ProfilePage } from "./pages/ProfilePage";

const App = () => {
    const { me } = useAuth();

    return me ? (
        <Routes>
            <Route element={<Layout />}>
                <Route index element={<FeedPage />} />
                <Route path="posts/:postId" element={<PostPage />} />
                <Route path="people" element={<PeoplePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
        </Routes>
    ) : (
        <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="verify" element={<VerifyPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
    );
};

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>
);
