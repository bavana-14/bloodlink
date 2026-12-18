"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { api } from "@/src/services/api";
import { dashboardPath } from "@/src/utils/auth";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const [error, setError] = useState("");
  const menuOpen = Boolean(pathname && menuOpenPath === pathname);

  useEffect(() => {
    let active = true;
    api.get("/auth/session")
      .then(({ data }) => {
        if (active) {
          setUser(data.user);
          setError("");
        }
      })
      .catch((requestError) => {
        if (!active) return;
        setUser(null);
        setError(requestError.response?.status === 401 ? "" : "Unable to verify your account session.");
      })
      .finally(() => {
        if (active) setSessionChecked(true);
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  const dashboardHref = user ? dashboardPath(user.role) : "/dashboard";
  const historyHref = user?.role === "admin" ? "/admin/requests" : "/request-history";
  const navItems = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Find Donors", path: "/find-donors" },
    { name: "Emergency", path: "/emergency" },
    { name: "Dashboard", path: dashboardHref },
    { name: "Request History", path: historyHref },
  ];

  const isActive = (path) => {
    if (path === "/") return pathname === path;
    if (path === "/request-history" && pathname === "/donor/request-history") return true;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const logout = async () => {
    setError("");
    try {
      await api.post("/auth/logout");
      setUser(null);
      setMenuOpenPath(null);
      router.replace("/");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to log out. Please try again.");
    }
  };

  return (
    <header className="navbar">
      <Link href="/" className="logo" onClick={() => setMenuOpenPath(null)}>
        🩸 BLOODLINK
      </Link>

      <button
        type="button"
        className="menu-btn"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpenPath((openPath) => openPath === pathname ? null : pathname)}
      >
        {menuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      <nav className={`nav-links${menuOpen ? " open" : ""}`} aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.path}
            className={isActive(item.path) ? "nav-link active" : "nav-link"}
            aria-current={isActive(item.path) ? "page" : undefined}
            onClick={() => setMenuOpenPath(null)}
          >
            {item.name}
          </Link>
        ))}
        {sessionChecked && user ? (
          <>
            <span className="nav-user" aria-label="Signed-in user">
              {user.fullName || user.name}
            </span>
            <Link className="nav-link" href="/profile" onClick={() => setMenuOpenPath(null)}>Profile</Link>
            <Link className="nav-link" href="/search-history" onClick={() => setMenuOpenPath(null)}>Search History</Link>
            <Link className="nav-link" href="/notifications" onClick={() => setMenuOpenPath(null)}>Notifications</Link>
            <button type="button" className="nav-link nav-logout" onClick={logout}>Log out</button>
          </>
        ) : sessionChecked ? (
          <>
            <Link className="nav-link" href="/login" onClick={() => setMenuOpenPath(null)}>Log in</Link>
            <Link className="btn btn-primary" href="/register" onClick={() => setMenuOpenPath(null)}>Join now</Link>
          </>
        ) : null}
      </nav>
      {error && <p className="nav-error" role="alert">{error}</p>}
    </header>
  );
}
