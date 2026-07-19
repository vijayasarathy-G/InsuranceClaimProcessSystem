import React, { useEffect, useState } from "react";
import "./ClaimTracker.css";
import * as ClaimService from "../../services/ClaimService";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";

function ClaimTracker() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadClaims();

    const loggedUser = JSON.parse(localStorage.getItem("user"));
    const email = loggedUser ? loggedUser.email : "";

    let conn = null;
    const initSignalR = async () => {
      conn = await startSignalRConnection(email, () => {
        loadClaims();
      }, () => {
        loadClaims();
      });
    };

    initSignalR();

    return () => {
      stopSignalRConnection();
    };
  }, []);

  const loadClaims = async () => {
    setLoading(true);
    try {
      const response = await ClaimService.getClaims();
      const user = JSON.parse(localStorage.getItem("user"));
      if (user && user.userId) {
        const userClaims = response.data.filter(
          (claim) => Number(claim.userId) === Number(user.userId)
        );
        // Sort: newest first
        userClaims.sort((a, b) => b.claimId - a.claimId);
        setClaims(userClaims);
      }
    } catch (err) {
      console.error("Failed to load claims for tracking:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tracker-page animate-fade-in">
      <h1>Claim Tracking</h1>
      <p style={{ textAlign: "center", color: "#64748b", marginBottom: "30px" }}>
        Monitor the real-time processing status of your submitted claims.
      </p>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", fontSize: "16px" }}>
          Fetching tracking timeline...
        </div>
      ) : claims.length === 0 ? (
        <div className="no-claim">No Claims Available for Tracking</div>
      ) : (
        claims.map((claim) => (
          <div className="tracker-card" key={claim.claimId}>
            <div className="tracker-header">
              <h2>CLM-{claim.claimId}</h2>
              <span
                className={
                  claim.status === "Approved"
                    ? "approved"
                    : claim.status === "Rejected"
                    ? "rejected"
                    : "pending"
                }
              >
                {claim.status}
              </span>
            </div>

            <div className="tracker-details-grid">
              <div className="tracker-detail-item">
                <span className="label">Policy Title</span>
                <span className="val">{claim.policy?.policyName || `Policy #${claim.policyId}`}</span>
              </div>
              <div className="tracker-detail-item">
                <span className="label">Claimed Value</span>
                <span className="val">₹{claim.claimAmount?.toLocaleString()}</span>
              </div>
              <div className="tracker-detail-item">
                <span className="label">Submitted Date</span>
                <span className="val">{new Date(claim.submittedOn || claim.claimDate).toLocaleDateString()}</span>
              </div>
            </div>

            {/* AI Document Auditor Report Card */}
            <div className="ai-report-card" style={{
              background: "#f8fafc",
              border: "1.5px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              margin: "20px 0",
              boxShadow: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.01)"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h4 style={{ margin: 0, fontSize: "14px", fontWeight: "800", color: "#1e293b", display: "flex", alignItems: "center", gap: "6px" }}>
                  🤖 AI Document Auditor
                </h4>
                {/* Status Badge */}
                {(() => {
                  let bgColor = "#cbd5e1", textColor = "#475569", label = claim.aiVerificationStatus || "Analyzing Docs";
                  if (claim.aiVerificationStatus === "Genuine") { bgColor = "#dcfce7"; textColor = "#15803d"; }
                  else if (claim.aiVerificationStatus === "Suspicious") { bgColor = "#fef3c7"; textColor = "#b45309"; }
                  else if (claim.aiVerificationStatus === "Fake") { bgColor = "#fee2e2"; textColor = "#b91c1c"; }
                  else if (claim.aiVerificationStatus === "Unreadable") { bgColor = "#f1f5f9"; textColor = "#475569"; }
                  
                  return (
                    <span style={{
                      padding: "4px 10px",
                      borderRadius: "20px",
                      fontSize: "11px",
                      fontWeight: "750",
                      background: bgColor,
                      color: textColor
                    }}>
                      {label.toUpperCase()}
                    </span>
                  );
                })()}
              </div>

              {/* Progress bar for running AI */}
              {claim.aiTimelineStep && claim.aiTimelineStep !== "AI Recommendation Generated" && !["Approved", "Rejected"].includes(claim.status) && (
                <div style={{ marginBottom: "15px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11.5px", color: "#64748b", marginBottom: "5px" }}>
                    <span>Running AI verification checks...</span>
                    <span className="animate-pulse" style={{ fontWeight: "750", color: "#2563eb" }}>{claim.aiTimelineStep}</span>
                  </div>
                  <div style={{ height: "6px", width: "100%", background: "#e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                    <div style={{
                      height: "100%",
                      background: "#2563eb",
                      transition: "width 0.4s ease",
                      width: claim.aiTimelineStep === "AI Verification Started" ? "25%" : 
                             claim.aiTimelineStep === "OCR Completed" ? "50%" : 
                             claim.aiTimelineStep === "Authenticity Analysis Completed" ? "75%" : "10%"
                    }} />
                  </div>
                </div>
              )}

              {/* Detailed 8-step Timeline */}
              <div style={{ marginTop: "15px", display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ fontSize: "11.5px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Verification Steps
                </div>
                {(() => {
                  const steps = [
                    { key: "Claim Submitted", label: "Claim Submitted" },
                    { key: "Documents Uploaded", label: "Documents Uploaded" },
                    { key: "AI Verification Started", label: "AI Verification Started" },
                    { key: "OCR Completed", label: "OCR Completed" },
                    { key: "Authenticity Analysis Completed", label: "Authenticity Analysis Completed" },
                    { key: "AI Recommendation Generated", label: "AI Recommendation Generated" },
                    { key: "Admin Review", label: "Admin Review" },
                    { key: "Claim Approved/Rejected", label: "Claim Settled" }
                  ];

                  let activeIdx = 0;
                  const doc = claim.claimDocuments?.[0] || (claim.filePath ? true : false);
                  if (claim.status === "Approved" || claim.status === "Rejected") activeIdx = 7;
                  else if (claim.aiTimelineStep === "AI Recommendation Generated") activeIdx = 5;
                  else if (claim.aiTimelineStep === "Authenticity Analysis Completed") activeIdx = 4;
                  else if (claim.aiTimelineStep === "OCR Completed") activeIdx = 3;
                  else if (claim.aiTimelineStep === "AI Verification Started") activeIdx = 2;
                  else if (doc) activeIdx = 1;

                  return (
                    <div style={{ position: "relative", paddingLeft: "20px", borderLeft: "2px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "10px", margin: "10px 0" }}>
                      {steps.map((step, idx) => {
                        const isCompleted = idx <= activeIdx;
                        const isCurrent = idx === activeIdx;
                        return (
                          <div key={step.key} style={{ position: "relative", fontSize: "12px" }}>
                            <div style={{
                              position: "absolute",
                              left: "-26px",
                              top: "3.5px",
                              width: "10px",
                              height: "10px",
                              borderRadius: "50%",
                              background: isCompleted ? (step.key === "Claim Approved/Rejected" && claim.status === "Rejected" ? "#ef4444" : "#10b981") : "#cbd5e1",
                              border: isCurrent ? "2.5px solid #bfdbfe" : "none",
                              transition: "all 0.3s"
                            }} />
                            <span style={{
                              fontWeight: isCurrent ? "750" : isCompleted ? "600" : "400",
                              color: isCurrent ? "#1e3a8a" : isCompleted ? "#334155" : "#94a3b8"
                            }}>
                              {step.label} {step.key === "Claim Approved/Rejected" && ["Approved", "Rejected"].includes(claim.status) ? `(${claim.status})` : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Statistics & Remarks */}
              {claim.aiVerificationStatus && claim.aiTimelineStep === "AI Recommendation Generated" && (
                <>
                  <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
                    <div style={{ flex: 1, background: "white", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>Confidence Score</div>
                      <div style={{ fontSize: "16px", fontWeight: "800", color: claim.aiConfidenceScore >= 90 ? "#16a34a" : "#ea580c", marginTop: "2px" }}>
                        {claim.aiConfidenceScore}%
                      </div>
                    </div>
                    <div style={{ flex: 1, background: "white", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>Risk Assessment</div>
                      {(() => {
                        let level = "Low", color = "#16a34a";
                        if (claim.aiVerificationStatus === "Fake") { level = "High"; color = "#dc2626"; }
                        else if (claim.aiVerificationStatus === "Suspicious") { level = "Medium"; color = "#ea580c"; }
                        else if (claim.aiVerificationStatus === "Unreadable") { level = "Medium"; color = "#64748b"; }
                        return (
                          <div style={{ fontSize: "16px", fontWeight: "800", color: color, marginTop: "2px" }}>
                            {level}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div style={{ marginTop: "15px", background: "white", padding: "12px", borderRadius: "8px", border: "1px solid #edf2f7" }}>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "700" }}>AI REPORT AUDIT:</div>
                    <p style={{ margin: "4px 0 8px 0", fontSize: "12px", color: "#475569", lineHeight: "1.4" }}>
                      {claim.aiRemarks}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f1f5f9", paddingTop: "6px", fontSize: "12px" }}>
                      <span style={{ fontWeight: "700", color: "#334155" }}>Recommendation:</span>
                      <span style={{ fontWeight: "800", color: claim.aiRecommendedAction === "Approve" ? "#16a34a" : "#dc2626" }}>
                        {claim.aiRecommendedAction?.toUpperCase() || "MANUAL REVIEW"}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {/* Settlement Remarks from Admin if Settled */}
              {["Approved", "Rejected"].includes(claim.status) && (
                <div style={{ marginTop: "15px", background: "#f8fafc", border: "1px dashed #cbd5e1", padding: "12px", borderRadius: "8px", fontSize: "12px" }}>
                  <strong>Admin Settlement Remarks:</strong>
                  <p style={{ margin: "4px 0 0 0", color: "#475569" }}>{claim.adminRemarks || "No remarks provided."}</p>
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default ClaimTracker;