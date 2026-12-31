import AppIcon from "./AppIcon";
import { NavLink } from "react-router-dom";
import "./Navbar.css";
import { AwayHistory } from "./ResearchTools";
import { useLocation } from "react-router-dom";

function Navbar() {
  const { pathname } = useLocation();
  const links = [
    { path: "/", label: "Research", icon: "home" as const },
    { path: "/search", label: "Web search", icon: "globe" as const },
    { path: "/evidence", label: "Evidence", icon: "shield" as const },
    { path: "/saved-sources", label: "Saved sources", icon: "book" as const }
  ];

  return (
    <nav className="main-navbar" aria-label="Main navigation">

      <div className="navbar-container">

        <NavLink to="/" className="navbar-logo">
          <span className="navbar-icon"><AppIcon name="shield" size={23} /></span>
          Proofline<span className="pl-brand-dot">.</span>
        </NavLink>

        <div className="navbar-links">
          {links.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end
              className={({ isActive }) =>
                isActive ? "nav-item nav-active" : "nav-item"
              }
            >
              <AppIcon name={link.icon} size={17} /><span>{link.label}</span>
            </NavLink>
          ))}
        </div>

        <div id="history-slot">{pathname !== "/" && <AwayHistory />}</div>
      </div>

    </nav>
  );
}

export default Navbar;
