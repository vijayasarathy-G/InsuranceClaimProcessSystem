import React from "react";
import "./ClaimCard.css";

function ClaimCard({
  claimId,
  policyName,
  claimAmount,
  claimDate,
  status,
  onView,
}) {
  return (
    <div className="claim-card">

      <div className="claim-header">
        <h2>{claimId}</h2>

        <span className={`status ${status.toLowerCase()}`}>
          {status}
        </span>
      </div>

      <div className="claim-details">
        <p><span>Policy:</span> {policyName}</p>
        <p><span>Amount:</span> {claimAmount}</p>
        <p><span>Date:</span> {claimDate}</p>
      </div>

      <button
        className="claim-btn"
        onClick={onView}
      >
        View Details
      </button>

    </div>
  );
}

export default ClaimCard;