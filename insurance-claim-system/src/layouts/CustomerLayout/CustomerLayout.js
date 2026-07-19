import React from "react";
import Navbar from "../../components/Navbar/Navbar";
import Sidebar from "../../components/Sidebar/Sidebar";
import Chatbot from "../../components/Chatbot/Chatbot";
import "./CustomerLayout.css";

function CustomerLayout({ children }) {
  return (
    <>
      <Navbar />

      <div className="customer-layout">

        <Sidebar />

        <div className="customer-content">
          {children}
        </div>

        <Chatbot />

      </div>
    </>
  );
}

export default CustomerLayout;