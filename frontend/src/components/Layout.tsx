import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Icon } from "./ui";

export const Layout = () => {
    const { unseen, logout } = useAuth();

    return (
        <div className="shell">
            <nav className="nav" aria-label="Main">
                <p className="brand">Social App</p>
                <NavLink to="/" end><Icon name="home" /><span>Home</span></NavLink>
                <NavLink to="/people"><Icon name="search" /><span>Find people</span></NavLink>
                <NavLink to="/notifications">
                    <Icon name="bell" />
                    <span>Notifications</span>
                    {unseen > 0 && <b className="badge" aria-label={`${unseen} unseen`}>{unseen > 99 ? "99+" : unseen}</b>}
                </NavLink>
                <NavLink to="/profile"><Icon name="user" /><span>Profile</span></NavLink>
                <button className="text-button logout" onClick={() => void logout()}>Log out</button>
            </nav>
            <main className="sheet"><Outlet /></main>
        </div>
    );
};
