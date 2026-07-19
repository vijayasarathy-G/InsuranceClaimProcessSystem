import React from "react";
import "./DashboardCard.css";

function DashboardCard({ title, value, color }) {
  return (
    <div
      className="dashboard-card"
      style={{
        borderTop: `5px solid ${color}`
      }}
    >
      <h3>{title}</h3>

      <h2>{value}</h2>

      <p>Updated Today</p>
      
    </div>
  );
}

export default DashboardCard;