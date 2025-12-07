import { useContext } from "react";
import { Link, NavLink } from "react-router-dom";
import { useNavigate } from "react-router-dom";

import { AppContext } from "~/context/AppContext";
import Account from "~/components/Account/Account";
import routeConfig from "~/config/routeConfig";
import "./Header.scss";

function Header() {
  const { userData, setUserData } = useContext(AppContext);
  const navigate = useNavigate();

  return (
    <div className="header">
      <div className="header-content">
        <Link to={routeConfig.home} className="logo">
          <span>Pickleball</span>
          <span>The Word</span>
        </Link>

        <nav className="header-nav">
          <NavLink to={routeConfig.home} className="navlink">
            Home
          </NavLink>

          <NavLink to={routeConfig.sportFields} className="navlink">
            Court List
          </NavLink>

          <a href="#footer" className="navlink">
            About
          </a>

          <a href="#footer" className="navlink">
            Policy
          </a>

          <a href="#footer" className="navlink">
            Contact
          </a>
        </nav>
        {userData ? (
          <Account userData={userData} setUserData={setUserData} />
        ) : (
          <div className="group-btn">
            <button
              className="btn btn-dark"
              onClick={() => navigate(routeConfig.login)}
            >
              Login
            </button>
            <button
              className="btn btn-light"
              onClick={() => navigate(routeConfig.register)}
            >
              Register
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Header;
