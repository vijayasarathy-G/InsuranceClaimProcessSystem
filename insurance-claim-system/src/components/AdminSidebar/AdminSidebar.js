import React from "react";
import { NavLink } from "react-router-dom";
import "./AdminSidebar.css";
import { useTranslation } from "../../Context/LanguageContext";

import {
  FaTachometerAlt,
  FaUsers,
  FaUserCheck,
  FaFileAlt,
  FaClipboardList,
  FaChartBar,
  FaBell,
  FaCog,
  FaSignOutAlt
} from "react-icons/fa";

function AdminSidebar() {
  const { t } = useTranslation();

  return (
    <div className="admin-sidebar">

      <h2 className="admin-title">
        {t('admin')}
      </h2>

      <ul className="admin-menu">

        <li>
          <NavLink to="/admin/dashboard">
            <FaTachometerAlt className="icon" />
            {t('dashboard')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/customers">
            <FaUsers className="icon" />
            {t('customers')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/kyc">
            <FaUserCheck className="icon" />
            {t('kyc_verification')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/policies">
            <FaFileAlt className="icon" />
            {t('policies')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/claims">
            <FaClipboardList className="icon" />
            {t('claims')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/receipts">
            <FaFileAlt className="icon" />
            {t('receipts_management')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/reports">
            <FaChartBar className="icon" />
            {t('reports')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/notifications">
            <FaBell className="icon" />
            {t('notifications')}
          </NavLink>
        </li>

        <li>
          <NavLink to="/admin/settings">
            <FaCog className="icon" />
            {t('settings')}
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

export default AdminSidebar;