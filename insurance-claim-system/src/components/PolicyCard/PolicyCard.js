import React from "react";
import "./PolicyCard.css";

function PolicyCard({
  policyName,
  coverage,
  premium,
  duration,
  onView,
  onBuy,
}) {
  return (
    <div className="policy-card">

      <h2>{policyName}</h2>

      <div className="policy-details">
        <p><span>Coverage:</span> {coverage}</p>
        <p><span>Premium:</span> ₹{premium}/Month</p>
        <p><span>Duration:</span> {duration}</p>
      </div>

      <div className="policy-buttons">
        <button className="view-btn" onClick={onView}>
          View Details
        </button>

        <button className="buy-btn" onClick={onBuy}>
          Buy Policy
        </button>
      </div>

    </div>
  );
}

export default PolicyCard;