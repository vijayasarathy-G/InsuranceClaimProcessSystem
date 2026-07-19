import React, { useEffect, useState } from "react";
import "./ClaimHistory.css";
import * as ClaimService from "../../services/ClaimService";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";

function ClaimHistory() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);

  useEffect(() => {
    loadClaims();

    const loggedUser = JSON.parse(localStorage.getItem("user"));
    if (loggedUser && loggedUser.email) {
      startSignalRConnection(
        loggedUser.email,
        null,
        null,
        (claimData) => {
          console.log("[SignalR ClaimHistory] Received live Claim update:", claimData);
          loadClaims();
        }
      );
    }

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
        // Sort claims by id descending so newest shows at the top
        userClaims.sort((a, b) => b.claimId - a.claimId);
        setClaims(userClaims);
      }
    } catch (error) {
      console.error("Error loading user claims:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClaim = async (claimId) => {
    if (!window.confirm(`Are you sure you want to delete claim CLM-${claimId}? This action is permanent and cannot be undone.`)) {
      return;
    }
    try {
      await ClaimService.deleteClaim(claimId);
      alert(`Claim CLM-${claimId} deleted successfully!`);
      loadClaims();
    } catch (err) {
      console.error("Failed to delete claim:", err);
      alert(err.response?.data?.message || "Failed to delete claim");
    }
  };

  // Base64 file downloader helper
  const downloadFile = (fileName, base64Data) => {
    if (!base64Data) return;
    try {
      const link = document.createElement("a");
      link.href = base64Data;
      link.download = fileName || "document.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert("Failed to download file");
    }
  };

  return (
    <div className="history-page animate-fade-in">
      <div className="history-card">
        <div className="history-header">
          <h1>Claim History</h1>
          <p>Track your submitted insurance claims and verification states in real-time.</p>
        </div>

        {/* METRICS HEADER CARDS */}
        <div className="claim-metrics-grid">
          <div className="metric-card shadow-sm">
            <span className="metric-label">Total Submissions</span>
            <span className="metric-val">{claims.length}</span>
          </div>
          <div className="metric-card shadow-sm border-pending">
            <span className="metric-label">Pending Reviews</span>
            <span className="metric-val text-pending">
              {claims.filter((c) => c.status === "Pending").length}
            </span>
          </div>
          <div className="metric-card shadow-sm border-approved">
            <span className="metric-label">Approved Claims</span>
            <span className="metric-val text-approved">
              {claims.filter((c) => c.status === "Approved").length}
            </span>
          </div>
          <div className="metric-card shadow-sm">
            <span className="metric-label">Total Amount claimed</span>
            <span className="metric-val" style={{ color: "#1e3a8a" }}>
              ₹
              {claims
                .reduce((acc, c) => acc + (c.claimAmount || 0), 0)
                .toLocaleString()}
            </span>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", fontSize: "16px" }}>
            Loading claim records...
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Claim ID</th>
                  <th>Policy Title</th>
                  <th>Claimed Amount</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Verification</th>
                  <th>Submission Date</th>
                  <th>Attachments</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="empty">
                      No claims found. Submit your first claim in the Submit Claim tab!
                    </td>
                  </tr>
                ) : (
                  claims.map((claim) => {
                    const doc = claim.claimDocuments?.[0]; // Get first attached document

                    return (
                      <tr key={claim.claimId}>
                        <td>
                          <strong>CLM-{claim.claimId}</strong>
                        </td>
                        <td>
                          <span style={{ fontWeight: "600" }}>
                            {claim.policy?.policyName || `Policy #${claim.policyId}`}
                          </span>
                        </td>
                        <td style={{ fontWeight: "700" }}>
                          ₹{claim.claimAmount?.toLocaleString()}
                        </td>
                        <td className="claim-table-reason" title={claim.reason}>
                          {claim.reason}
                        </td>
                        <td>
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
                        </td>
                        <td>
                          <span
                            className={`priority-badge ${
                              claim.priority === "High"
                                ? "high"
                                : claim.priority === "Medium"
                                ? "medium"
                                : "low"
                            }`}
                          >
                            {claim.priority}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`verification-badge ${
                              claim.verification === "Verified" ? "verified" : "notverified"
                            }`}
                          >
                            {claim.verification}
                          </span>
                        </td>
                        <td>{new Date(claim.submittedOn || claim.claimDate).toLocaleDateString()}</td>
                        <td>
                          {doc ? (
                            <button
                              className="claim-attachment-btn"
                              onClick={() => downloadFile(doc.fileName, doc.filePath)}
                            >
                              📎 {doc.fileName}
                            </button>
                          ) : (
                            <span style={{ color: "#94a3b8", fontSize: "12px" }}>None</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <button
                              className="claim-details-btn"
                              onClick={() => setSelectedClaim(claim)}
                            >
                              View Audit
                            </button>
                            {claim.status === "Pending" && (
                              <button
                                className="claim-delete-btn"
                                onClick={() => handleDeleteClaim(claim.claimId)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CLAIM AUDIT MODAL */}
      {selectedClaim && (
        <div className="modal-overlay" onClick={() => setSelectedClaim(null)}>
          <div
            className="modal-content claim-audit-modal animate-slide-up"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "550px" }}
          >
            <button className="modal-close-btn" onClick={() => setSelectedClaim(null)}>
              &times;
            </button>
            <div className="audit-header">
              <h2>Claim CLM-{selectedClaim.claimId} Audit</h2>
              <span className="audit-subtitle">
                Submitted on {new Date(selectedClaim.submittedOn || selectedClaim.claimDate).toLocaleString()}
              </span>
            </div>

            <div className="audit-body" style={{ padding: "25px" }}>
              <div className="audit-detail-row">
                <span>Coverage Policy</span>
                <strong>{selectedClaim.policy?.policyName || `Policy #${selectedClaim.policyId}`}</strong>
              </div>
              <div className="audit-detail-row">
                <span>Claimed Value</span>
                <strong style={{ fontSize: "18px", color: "#1e3a8a" }}>
                  ₹{selectedClaim.claimAmount?.toLocaleString()}
                </strong>
              </div>
              <div className="audit-detail-row">
                <span>Document Status</span>
                <strong
                  style={{
                    color: selectedClaim.verification === "Verified" ? "#10b981" : "#e11d48"
                  }}
                >
                  {selectedClaim.verification}
                </strong>
              </div>
              <div className="audit-detail-row">
                <span>Verified Auditor</span>
                <strong>{selectedClaim.verifiedBy || "-"}</strong>
              </div>
              <div className="audit-detail-row">
                <span>Claim Decision</span>
                <span
                  className={
                    selectedClaim.status === "Approved"
                      ? "approved"
                      : selectedClaim.status === "Rejected"
                      ? "rejected"
                      : "pending"
                  }
                  style={{ fontSize: "13px" }}
                >
                  {selectedClaim.status}
                </span>
              </div>

              <div className="audit-remarks-box">
                <h4>Auditor Remarks</h4>
                <p>{selectedClaim.adminRemarks || "No auditor feedback has been submitted yet. The claim is currently in queue."}</p>
              </div>

              {/* TIMELINE */}
              <div className="audit-timeline">
                <h4>Process Timeline</h4>
                <div className="timeline-steps">
                  <div className="step active">
                    <span className="dot"></span>
                    <span className="label">Submitted</span>
                    <span className="date">
                      {new Date(selectedClaim.submittedOn || selectedClaim.claimDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className={`step ${selectedClaim.verification === "Verified" ? "active" : ""}`}>
                    <span className="dot"></span>
                    <span className="label">Documents Verified</span>
                    <span className="date">{selectedClaim.verifiedBy ? "Passed" : "Pending"}</span>
                  </div>
                  <div className={`step ${selectedClaim.status !== "Pending" ? "active" : ""}`}>
                    <span className="dot"></span>
                    <span className="label">{selectedClaim.status}</span>
                    <span className="date">
                      {selectedClaim.status !== "Pending" ? "Finalized" : "Queueing"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer" style={{ padding: "15px 25px" }}>
              <button className="btn-secondary" onClick={() => setSelectedClaim(null)} style={{ width: "100%" }}>
                Close Audit View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClaimHistory;