import React, { useEffect, useState } from "react";
import API from "../services/api";
import "./CustomerTracking.css";

function CustomerTracking() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClaims();
  }, []);

  const loadClaims = async () => {
    try {
      const loggedUser = JSON.parse(localStorage.getItem("user"));
      if (!loggedUser || !loggedUser.userId) {
        setLoading(false);
        return;
      }

      // Fetch all claims and filter by active user ID
      const response = await API.get("/Claims");
      const userClaims = response.data.filter(
        (x) => Number(x.userId) === Number(loggedUser.userId)
      );

      // Sort newest first
      userClaims.sort((a, b) => b.claimId - a.claimId);
      setClaims(userClaims);
    } catch (err) {
      console.error("Error loading claims for tracking:", err);
    } finally {
      setLoading(false);
    }
  };

  const getActiveStage = (claim) => {
    if (claim.status === "Approved") return 6;
    if (claim.status === "Rejected") return 5;
    if (claim.verification === "Verified") return 4;
    if (claim.verification === "In Progress" || claim.adminRemarks) return 3;
    return 2; // Default to Document Uploaded
  };

  const stages = [
    { label: "Submitted", icon: "📥" },
    { label: "Document Uploaded", icon: "📄" },
    { label: "Under Audit Review", icon: "🔎" },
    { label: "Fraud Cleared", icon: "🛡️" },
    { label: "Decision Made", icon: "⚖️" },
    { label: "Funds Disbursed", icon: "💰" }
  ];

  return (
    <div className="tracking-page animate-fade-in">
      <h1>📊 Real-Time Claim Lifecycles</h1>
      <p className="tracking-subtitle">
        Track your claims instantly as they undergo automatic security scans and manual verification.
      </p>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--slate)", fontWeight: "600" }}>
          Querying verification pipelines...
        </div>
      ) : claims.length === 0 ? (
        <div style={{
          background: "white",
          borderRadius: "16px",
          padding: "40px",
          textAlign: "center",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-md)",
          color: "var(--slate-light)"
        }}>
          You haven't submitted any insurance claims yet.
        </div>
      ) : (
        <div className="tracking-list">
          {claims.map((claim) => {
            const activeStage = getActiveStage(claim);
            const formattedDate = new Date(claim.submittedOn || claim.claimDate).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric"
            });

            return (
              <div className="tracking-card" key={claim.claimId}>
                <div className="card-header-main">
                  <div>
                    <h3>Claim ID: #{claim.claimId}</h3>
                    <p className="claim-type-lbl">
                      Policy: <strong>{claim.policy?.policyName || "General Coverage"}</strong>
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="claim-amount-lbl">₹{claim.claimAmount?.toLocaleString("en-IN")}</div>
                    <span style={{ fontSize: "12px", color: "var(--slate-light)" }}>Submitted: {formattedDate}</span>
                  </div>
                </div>

                {/* 6-Stage Timeline Widgets */}
                <div className="timeline-stages">
                  {stages.map((stage, idx) => {
                    const stageNum = idx + 1;
                    const isCompleted = stageNum < activeStage;
                    const isActive = stageNum === activeStage;

                    let stepClass = "";
                    if (isCompleted) stepClass = "completed";
                    else if (isActive) stepClass = "active";

                    return (
                      <div className={`stage-step ${stepClass}`} key={idx}>
                        <div className="stage-icon-circle">
                          {isCompleted ? "✓" : stage.icon}
                        </div>
                        <div className="stage-label">{stage.label}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Remarks Display */}
                {claim.adminRemarks && (
                  <div className="tracking-remarks-box">
                    <strong>📋 Administrator Remarks:</strong> {claim.adminRemarks}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CustomerTracking;