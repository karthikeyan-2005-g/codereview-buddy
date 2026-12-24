import { Code2, LogOut, Plus, User } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Code2 size={18} />
          </span>
          <span className="brand-text">
            CodeReview <span className="brand-accent">Buddy</span>
          </span>
        </Link>

        {isAuthenticated ? (
          <nav className="nav-actions" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              Feed
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <User size={15} />
              <span>{user?.username}</span>
            </NavLink>
            <Link to="/submissions/new" className="btn btn-primary btn-sm">
              <Plus size={15} />
              <span>New Submission</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ghost btn-sm"
              title="Log out"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </nav>
        ) : (
          <div className="nav-actions">
            <Link to="/auth" className="btn btn-primary btn-sm">
              Sign in
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
