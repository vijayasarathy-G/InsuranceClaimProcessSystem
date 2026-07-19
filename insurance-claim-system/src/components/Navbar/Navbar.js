import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Navbar.css";
import { FaClock, FaGlobe, FaUser, FaCog, FaExchangeAlt, FaSignOutAlt, FaChevronDown } from "react-icons/fa";
import { useTranslation } from "../../Context/LanguageContext";
import { stopSignalRConnection } from "../../services/SignalRService";
import API from "../../services/api";

function Navbar() {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const { lang, setLang, t } = useTranslation();
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Real-time clock update & Click outside dropdown listener
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    }, 1000);

    const handleOutsideClick = (e) => {
      if (!e.target.closest(".profile-dropdown-wrapper")) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleOutsideClick);

    return () => {
      clearInterval(timer);
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    stopSignalRConnection();
    setDropdownOpen(false);
    navigate("/");
  };

  const handleSwitchAccount = async () => {
    try {
      const response = await API.post(`/Auth/switch-role?currentRole=${role}`);
      const data = response.data;

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("user", JSON.stringify({
        userId: data.userId,
        fullName: data.fullName,
        email: data.email,
        role: data.role
      }));

      stopSignalRConnection();
      setDropdownOpen(false);

      if (data.role === "Admin") {
        navigate("/admin/dashboard");
      } else {
        navigate("/dashboard");
      }

      window.location.reload();
    } catch (err) {
      console.error("Account switch failed:", err);
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user");
      stopSignalRConnection();
      setDropdownOpen(false);
      navigate("/login");
    }
  };

  const handleLanguageChange = (e) => {
    setLang(e.target.value);
  };

  return (
    <nav className="navbar">
      <div className="logo">
        <Link to="/" style={{ textDecoration: "none" }}>
          <h2>Insurance Claim System</h2>
        </Link>
      </div>

      <ul className="nav-links">
        <li>
          <Link to="/">{t('home')}</Link>
        </li>
        <li>
          <Link to="/policies">{t('policies')}</Link>
        </li>
        <li>
          <Link to="/submit-claim">{t('claims')}</Link>
        </li>
        <li>
          <Link to="/fraud">{t('fraud_detection')}</Link>
        </li>
        <li>
          <Link to="/tracking">{t('customer_tracking')}</Link>
        </li>
        <li>
          <Link to="/reports">{t('reports')}</Link>
        </li>
        <li>
          <Link to="/about">{t('about')}</Link>
        </li>
        <li>
          <Link to="/contact">{t('contact')}</Link>
        </li>
      </ul>

      <div className="navbar-right-utilities">
        {/* Real-time Clock */}
        <div className="navbar-clock">
          <FaClock className="util-icon" />
          <span>{currentTime}</span>
        </div>

        {/* Language Selector */}
        <div className="navbar-lang">
          <FaGlobe className="util-icon" />
          <select value={lang} onChange={handleLanguageChange} className="navbar-lang-select">
            <option value="en">English (EN)</option>
            <option value="ta">தமிழ் (TA)</option>
            <option value="hi">हिन्दी (HI)</option>
            <option value="ml">മലയാളം (ML)</option>
          </select>
        </div>

        {/* Navigation Auth Buttons */}
        <div className="nav-buttons">
          {token ? (
            <div className="profile-dropdown-wrapper" style={{ position: "relative" }}>
              <button 
                className="profile-dropdown-btn" 
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen(!dropdownOpen);
                }}
              >
                👤 {role === "Admin" ? t('admin') : t('customer')}
                <FaChevronDown className={`arrow-icon ${dropdownOpen ? 'open' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="profile-dropdown-menu">
                  <div className="dropdown-header">
                    <span>Profile</span>
                  </div>
                  <hr className="dropdown-divider" />
                  
                  <Link 
                    to={role === "Admin" ? "/admin/settings" : "/profile"} 
                    className="dropdown-item"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <FaUser className="item-icon" /> My Profile
                  </Link>

                  <Link 
                    to={role === "Admin" ? "/admin/settings" : "/profile"} 
                    className="dropdown-item"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <FaCog className="item-icon" /> Settings
                  </Link>

                  <button 
                    className="dropdown-item-btn" 
                    onClick={handleSwitchAccount}
                  >
                    <FaExchangeAlt className="item-icon" /> Switch Account
                  </button>

                  <button 
                    className="dropdown-item-btn logout" 
                    onClick={handleLogout}
                  >
                    <FaSignOutAlt className="item-icon" /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button className="login-btn" onClick={() => navigate("/login")}>
                Login
              </button>
              <button className="register-btn" onClick={() => navigate("/register")}>
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;