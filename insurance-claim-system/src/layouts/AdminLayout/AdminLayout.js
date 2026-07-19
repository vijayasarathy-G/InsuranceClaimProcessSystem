import React from "react";
import Navbar from "../../components/Navbar/Navbar";
import AdminSidebar from "../../components/AdminSidebar/AdminSidebar";
import "./AdminLayout.css";

function AdminLayout({ children }) {
  return (
    <>
      <Navbar />

      <div className="admin-layout">

        <AdminSidebar />

        <div className="admin-content">
          {children}
        </div>

      </div>
    </>
  );
}

export default AdminLayout;