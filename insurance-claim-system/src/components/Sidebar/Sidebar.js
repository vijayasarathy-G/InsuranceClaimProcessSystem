import React from "react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";
import { useTranslation } from "../../Context/LanguageContext";

import {
  FaHome,
  FaFileInvoice,
  FaClipboardList,
  FaHistory,
  FaUser,
  FaBell,
  FaSignOutAlt
} from "react-icons/fa";

function Sidebar() {
  const { t } = useTranslation();

  return (
    <div className="sidebar">
      <h2 className="sidebar-title">
        {t('customer')}
      </h2>

      <ul className="sidebar-menu">
        <li>
          <NavLink to="/dashboard">
            <FaHome className="icon" />
            {t('dashboard')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/policies">
            <FaFileInvoice className="icon" />
            {t('policies')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/submit-claim">
            <FaClipboardList className="icon" />
            {t('submit_claim')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/claim-history">
            <FaHistory className="icon" />
            {t('claim_history')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/profile">
            <FaUser className="icon" />
            {t('profile')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/notifications">
            <FaBell className="icon" />
            {t('notifications')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/claim-tracker">
            <FaClipboardList className="icon" />
            {t('claim_tracker')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/receipts">
            <FaFileInvoice className="icon" />
            {t('receipts')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/">
            <FaSignOutAlt className="icon" />
            {t('logout')}
          </NavLink>
        </li>
      </ul>
    </div>
  );
}

export default Sidebar;