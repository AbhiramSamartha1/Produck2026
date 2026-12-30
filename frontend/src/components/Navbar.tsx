import { NavLink } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const links = [
    { path: "/", label: "Ask Evidence" },
    { path: "/search", label: "Web Search" },
    { path: "/saved-sources", label: "Saved Sources" },
    { path: "/backend-status", label: "Backend Status" }
  ];

  return (
    <nav className="main-navbar" aria-label="Main navigation">

      <div className="navbar-container">

        <NavLink to="/" className="navbar-logo">
          <span className="navbar-icon">P</span>
          Proofline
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
              {link.label}
            </NavLink>
          ))}
        </div>

      </div>

    </nav>
  );
}

export default Navbar;
