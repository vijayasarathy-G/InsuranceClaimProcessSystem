import React, { useEffect, useState } from "react";
import "./Claims.css";
import * as ClaimService from "../../services/ClaimService";
import API from "../../services/api";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import { 
  FaFileImage, 
  FaTimes, 
  FaUserCheck, 
  FaUserTimes, 
  FaEye, 
  FaTrashAlt, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaExclamationTriangle, 
  FaShieldAlt, 
  FaFileInvoice, 
  FaSearch, 
  FaSpinner 
} from "react-icons/fa";

function Claims() {
  const [claims, setClaims] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(false);
  const [activeReviewClaim, setActiveReviewClaim] = useState(null);
  const [modalRemarks, setModalRemarks] = useState("");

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
      const claimsResponse = await ClaimService.getClaims();
      let fraudResponse;
      try {
        fraudResponse = await API.get("/FraudDetection");
      } catch (fErr) {
        console.warn("Could not load fraud detections:", fErr);
      }

      const claimsData = claimsResponse.data;
      const fraudData = fraudResponse?.data || [];

      // Map risk score & fraud records into claims list
      const enriched = claimsData.map((c) => {
        const fRecord = fraudData.find((f) => Number(f.claimId) === Number(c.claimId));
        return {
          ...c,
          riskScore: fRecord ? fRecord.riskScore : 15,
          fraudStatus: fRecord ? fRecord.fraudStatus : "Low Risk",
          fraudRemarks: fRecord ? fRecord.remarks : ""
        };
      });

      // Sort newest first
      enriched.sort((a, b) => b.claimId - a.claimId);
      setClaims(enriched);

      // If there is an active review claim, sync its state
      if (activeReviewClaim) {
        const updatedActive = enriched.find(c => c.claimId === activeReviewClaim.claimId);
        if (updatedActive) {
          setActiveReviewClaim(updatedActive);
        }
      }
    } catch (err) {
      console.error("Error loading claims from API:", err);
    } finally {
      setLoading(false);
    }
  };

  // ===========================
  // VERIFY CLAIM
  // ===========================
  const handleVerifyClaim = async (claimId) => {
    try {
      const user = JSON.parse(localStorage.getItem("user")) || { fullName: "Admin" };
      await ClaimService.verifyClaim(claimId, "Verified", user.fullName || "Admin");
      alert("✅ Claim Documents Verified Successfully");
      await loadClaims();
    } catch (err) {
      console.error("Verification failed:", err);
      alert(err.response?.data?.message || "Failed to verify claim");
    }
  };

  // ===========================
  // APPROVE / REJECT
  // ===========================
  const handleUpdateStatus = async (claimId, status) => {
    try {
      if (status === "Approved") {
        await ClaimService.approveClaim(claimId, modalRemarks);
      } else {
        await ClaimService.rejectClaim(claimId, modalRemarks);
      }
      alert(`Claim ${status} successfully!`);
      setModalRemarks("");
      // Close modal on action
      setActiveReviewClaim(null);
      await loadClaims();
    } catch (err) {
      console.error(`Status update failed for ${status}:`, err);
      alert(err.response?.data?.message || `Failed to update status to ${status}`);
    }
  };

  // ===========================
  // DELETE CLAIM
  // ===========================
  const handleDeleteClaim = async (claimId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`⚠️ Are you sure you want to delete claim CLM-${claimId}? This action is permanent and will delete all associated documents, receipts, and timelines.`)) {
      return;
    }
    try {
      await ClaimService.deleteClaim(claimId);
      alert(`Claim CLM-${claimId} deleted successfully!`);
      if (activeReviewClaim?.claimId === claimId) {
        setActiveReviewClaim(null);
      }
      await loadClaims();
    } catch (err) {
      console.error("Failed to delete claim:", err);
      alert(err.response?.data?.message || "Failed to delete claim");
    }
  };

  // ===========================
  // FILTER
  // ===========================
  const filteredClaims = claims.filter((claim) => {
    const claimIdStr = String(claim.claimId);
    const policyName = claim.policy?.policyName || "";
    const customerName = claim.user?.fullName || "";

    const matchesSearch =
      claimIdStr.toLowerCase().includes(search.toLowerCase()) ||
      policyName.toLowerCase().includes(search.toLowerCase()) ||
      customerName.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ? true : claim.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="admin-page animate-fade-in" style={{ maxWidth: "1600px", margin: "0 auto", padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "26px", fontWeight: "800", color: "#1e3a8a" }}>🛡️ Claims Management Console</h1>
          <p style={{ margin: "5px 0 0 0", color: "#64748b", fontSize: "14px" }}>Audit claims, evaluate risk matrices, and review supporting document scans inline.</p>
        </div>
      </div>

      <div className="top-bar" style={{ background: "white", padding: "15px", borderRadius: "12px", border: "1px solid #e2e8f0", display: "flex", gap: "15px", alignItems: "center", marginBottom: "25px" }}>
        <div style={{ position: "relative", flex: 1 }}>
          <FaSearch style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            type="text"
            placeholder="Search Claim ID, Customer Name or Policy..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "35px", width: "100%", height: "42px", borderRadius: "8px", border: "1.5px solid #cbd5e1" }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: "200px", height: "42px", borderRadius: "8px", border: "1.5px solid #cbd5e1", background: "white", fontWeight: "600", color: "#334155" }}
        >
          <option value="All">All Claim Statuses</option>
          <option value="Pending">Pending Review</option>
          <option value="Approved">Approved Claims</option>
          <option value="Rejected">Rejected Claims</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "100px 0" }}>
          <FaSpinner className="animate-spin" style={{ fontSize: "40px", color: "#2563eb", marginBottom: "15px" }} />
          <span style={{ fontSize: "16px", color: "#64748b", fontWeight: "600" }}>Syncing claims database...</span>
        </div>
      ) : (
        <div style={{ overflowX: "auto", background: "white", borderRadius: "16px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
          <table style={{ width: "100%", minWidth: "1200px", tableLayout: "auto", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "110px" }}>Claim ID</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px" }}>Customer Name</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px" }}>Policy</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "130px" }}>Claim Amount</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "110px" }}>Priority</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "center", padding: "16px 20px", fontSize: "13px", width: "160px" }}>Automated Risk Index</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "145px" }}>AI Recommendation</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "120px" }}>Verification</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "left", padding: "16px 20px", fontSize: "13px", width: "120px" }}>Status</th>
                <th style={{ color: "#475569", fontWeight: "700", textAlign: "center", padding: "16px 20px", fontSize: "13px", width: "230px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", padding: "40px", color: "#94a3b8", fontStyle: "italic", fontSize: "15px" }}>
                    No claims match search parameters.
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => {
                  const doc = claim.claimDocuments?.[0];
                  let barColor = "#10b981";
                  let riskLevel = "Low";
                  if (claim.riskScore >= 70) {
                    barColor = "#ef4444";
                    riskLevel = "High";
                  } else if (claim.riskScore >= 40) {
                    barColor = "#f59e0b";
                    riskLevel = "Medium";
                  }

                  return (
                    <tr key={claim.claimId} style={{ borderBottom: "1px solid #f1f5f9", transition: "all 0.15s" }} className="claim-row">
                      <td style={{ padding: "16px 20px", fontWeight: "700", color: "#1e293b" }}>CLM-{claim.claimId}</td>
                      <td style={{ padding: "16px 20px" }}>
                        <div style={{ fontWeight: "600", color: "#0f172a" }}>{claim.user?.fullName || "N/A"}</div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>{claim.user?.email}</div>
                      </td>
                      <td style={{ padding: "16px 20px", color: "#334155", fontWeight: "500" }}>{claim.policy?.policyName || `Policy #${claim.policyId}`}</td>
                      <td style={{ padding: "16px 20px", fontWeight: "700", color: "#0f172a" }}>₹{claim.claimAmount?.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "16px 20px" }}>
                        <span className={claim.priority === "High" ? "high" : claim.priority === "Medium" ? "medium" : "low"}>
                          {claim.priority}
                        </span>
                      </td>
                      <td style={{ padding: "16px 20px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <div style={{ flex: 1, height: "8px", background: "#f1f5f9", borderRadius: "4px", overflow: "hidden" }}>
                            <div style={{ width: `${claim.riskScore}%`, background: barColor, height: "100%" }} />
                          </div>
                          <span style={{ fontSize: "12px", fontWeight: "700", color: barColor }}>{claim.riskScore}%</span>
                        </div>
                      </td>
                      <td style={{ padding: "16px 20px" }}>
                        {claim.aiVerificationStatus ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                            <span style={{
                              fontSize: "11.5px",
                              fontWeight: "800",
                              color: claim.aiRecommendedAction === "Approve" ? "#16a34a" : "#dc2626",
                              textTransform: "uppercase"
                            }}>
                              🤖 Rec: {claim.aiRecommendedAction}
                            </span>
                            <span style={{ fontSize: "11px", color: "#64748b" }}>
                              {claim.aiVerificationStatus} ({claim.aiConfidenceScore}%)
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: "12px", color: "#94a3b8", fontStyle: "italic" }}>
                            Not Audited
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "16px 20px" }}>
                        <span className={claim.verification === "Verified" ? "verified" : "notverified"}>
                          {claim.verification === "Verified" ? "Verified" : "Unverified"}
                        </span>
                      </td>
                      <td style={{ padding: "16px 20px" }}>
                        <span className={`status-badge ${claim.status.toLowerCase()}`}>
                          {claim.status}
                        </span>
                      </td>
                      <td style={{ padding: "16px 20px", textAlign: "center" }}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                          <button
                            onClick={() => {
                              setActiveReviewClaim(claim);
                              setModalRemarks(claim.adminRemarks || "");
                            }}
                            style={{ 
                              display: "inline-flex", 
                              alignItems: "center", 
                              gap: "4px", 
                              padding: "6px 12px", 
                              background: "#3b82f6", 
                              color: "white", 
                              border: "none", 
                              borderRadius: "6px", 
                              cursor: "pointer", 
                              fontWeight: "600",
                              fontSize: "12.5px"
                            }}
                          >
                            <FaEye /> Review Claim
                          </button>
                          <button
                            onClick={(e) => handleDeleteClaim(claim.claimId, e)}
                            style={{ 
                              display: "inline-flex", 
                              alignItems: "center", 
                              gap: "4px", 
                              padding: "6px 12px", 
                              background: "#fee2e2", 
                              color: "#dc2626", 
                              border: "1px solid #fca5a5", 
                              borderRadius: "6px", 
                              cursor: "pointer", 
                              fontWeight: "600",
                              fontSize: "12.5px"
                            }}
                          >
                            <FaTrashAlt /> Delete
                          </button>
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

      {/* Metrics Footer Summary */}
      <div className="summary-cards" style={{ marginTop: "30px" }}>
        <div className="summary-card" style={{ borderTop: "4px solid #3b82f6" }}>
          <h3>Total Claims</h3>
          <h2>{claims.length}</h2>
        </div>
        <div className="summary-card" style={{ borderTop: "4px solid #f59e0b" }}>
          <h3>Pending Claims</h3>
          <h2>{claims.filter((c) => c.status === "Pending").length}</h2>
        </div>
        <div className="summary-card" style={{ borderTop: "4px solid #10b981" }}>
          <h3>Approved Claims</h3>
          <h2>{claims.filter((c) => c.status === "Approved").length}</h2>
        </div>
        <div className="summary-card" style={{ borderTop: "4px solid #ef4444" }}>
          <h3>Rejected Claims</h3>
          <h2>{claims.filter((c) => c.status === "Rejected").length}</h2>
        </div>
      </div>

      {/* Unified Split-Pane Review Modal */}
      {activeReviewClaim && (() => {
        const claim = activeReviewClaim;
        const doc = claim.claimDocuments?.[0];

        // Live Integrity Checks
        const isKycApproved = claim.user?.kycStatus === "Approved";
        const isUnderLimit = claim.claimAmount <= (claim.policy?.coverageAmount || 0);
        const hasDoc = !!doc;

        // Fraud Factors Indicators
        const triggerLargeVal = claim.claimAmount > 100000;
        const triggerKeywords = ["lost", "theft", "stolen", "accident", "fire"].some(k => 
          claim.reason?.toLowerCase().includes(k)
        );
        const triggerFrequency = claims.filter(c => c.userId === claim.userId && c.claimId !== claim.claimId).length > 2;

        let riskColor = "#10b981";
        if (claim.riskScore >= 70) riskColor = "#ef4444";
        else if (claim.riskScore >= 40) riskColor = "#f59e0b";

        return (
          <div className="claim-preview-overlay">
            <div className="claim-preview-card split-layout">
              {/* Left pane: scannable document viewer */}
              <div className="preview-pane-left">
                <div className="preview-pane-header">
                  <h3>📄 Supporting Document Scan</h3>
                </div>
                <div className="preview-pane-body">
                  {doc ? (
                    doc.filePath.startsWith("data:application/pdf") ? (
                      <embed src={doc.filePath} type="application/pdf" className="doc-frame" />
                    ) : (
                      <img src={doc.filePath} alt="Claim Scan" className="doc-img" />
                    )
                  ) : (
                    <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>
                      <FaFileImage style={{ fontSize: "60px", color: "#cbd5e1", marginBottom: "15px" }} />
                      <p style={{ margin: 0, fontWeight: "600" }}>No scan file uploaded by customer.</p>
                      <p style={{ margin: "5px 0 0 0", fontSize: "13px" }}>Please request document uploads before auditing.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right pane: metadata, automated checks, fraud indicators, remarks & actions */}
              <div className="preview-pane-right">
                <div className="preview-pane-header" style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <h3>Audit Panel: CLM-{claim.claimId}</h3>
                  <button className="close-preview-btn" onClick={() => { setActiveReviewClaim(null); setModalRemarks(""); }}>
                    <FaTimes />
                  </button>
                </div>

                <div className="review-details-content">
                  {/* Customer / Claim Metadata */}
                  <div className="review-meta-item">
                    <span className="meta-label">Customer</span>
                    <span className="meta-val">{claim.user?.fullName}</span>
                  </div>
                  <div className="review-meta-item">
                    <span className="meta-label">Selected Policy</span>
                    <span className="meta-val">{claim.policy?.policyName}</span>
                  </div>
                  <div className="review-meta-item">
                    <span className="meta-label">Claim Amount</span>
                    <span className="meta-val" style={{ color: "#1e3a8a", fontSize: "16px" }}>₹{claim.claimAmount?.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="review-meta-item">
                    <span className="meta-label">Submission Date</span>
                    <span className="meta-val">{new Date(claim.submittedOn).toLocaleDateString()}</span>
                  </div>
                  <div className="review-meta-item" style={{ flexDirection: "column", alignItems: "flex-start", gap: "6px" }}>
                    <span className="meta-label">Claim Reason / Description</span>
                    <p style={{ margin: 0, fontSize: "13.5px", color: "#334155", background: "#f8fafc", padding: "10px", borderRadius: "8px", width: "100%", border: "1px solid #f1f5f9" }}>
                      {claim.reason || "No description provided."}
                    </p>
                  </div>

                  <hr className="pane-divider" />

                  {/* AI Verification Report Card */}
                  <div className="ai-report-card" style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "20px",
                    marginBottom: "25px",
                    boxShadow: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.02)"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                      <h4 style={{ margin: 0, fontSize: "14.5px", fontWeight: "800", color: "#1e293b", display: "flex", alignItems: "center", gap: "6px" }}>
                        🤖 AI Document Auditor
                      </h4>
                      {/* Status Badge */}
                      {(() => {
                        let bgColor = "#cbd5e1", textColor = "#475569", label = claim.aiVerificationStatus || "Analyzing";
                        if (claim.aiVerificationStatus === "Genuine") { bgColor = "#dcfce7"; textColor = "#15803d"; }
                        else if (claim.aiVerificationStatus === "Suspicious") { bgColor = "#fef3c7"; textColor = "#b45309"; }
                        else if (claim.aiVerificationStatus === "Fake") { bgColor = "#fee2e2"; textColor = "#b91c1c"; }
                        else if (claim.aiVerificationStatus === "Unreadable") { bgColor = "#f1f5f9"; textColor = "#475569"; }
                        
                        return (
                          <span style={{
                            padding: "4px 10px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            fontWeight: "750",
                            background: bgColor,
                            color: textColor
                          }}>
                            {label.toUpperCase()}
                          </span>
                        );
                      })()}
                    </div>

                    {/* Progress Bar for Timeline Running */}
                    {claim.aiTimelineStep && claim.aiTimelineStep !== "AI Recommendation Generated" && !["Approved", "Rejected"].includes(claim.status) && (
                      <div style={{ marginBottom: "15px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b", marginBottom: "5px" }}>
                          <span>AI Cog-Auditing in progress...</span>
                          <span className="animate-pulse" style={{ fontWeight: "700", color: "#3b82f6" }}>{claim.aiTimelineStep}</span>
                        </div>
                        <div style={{ height: "6px", width: "100%", background: "#e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                          <div style={{
                            height: "100%",
                            background: "#3b82f6",
                            transition: "width 0.4s ease",
                            width: claim.aiTimelineStep === "AI Verification Started" ? "25%" : 
                                   claim.aiTimelineStep === "OCR Completed" ? "50%" : 
                                   claim.aiTimelineStep === "Authenticity Analysis Completed" ? "75%" : "10%"
                          }} />
                        </div>
                      </div>
                    )}

                    {/* Timeline Steps Visualization */}
                    <div style={{ marginTop: "15px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        Verification Timeline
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

                        // Determine active step index
                        let activeIdx = 0;
                        if (claim.status === "Approved" || claim.status === "Rejected") activeIdx = 7;
                        else if (claim.aiTimelineStep === "AI Recommendation Generated") activeIdx = 5;
                        else if (claim.aiTimelineStep === "Authenticity Analysis Completed") activeIdx = 4;
                        else if (claim.aiTimelineStep === "OCR Completed") activeIdx = 3;
                        else if (claim.aiTimelineStep === "AI Verification Started") activeIdx = 2;
                        else if (doc) activeIdx = 1;

                        return (
                          <div style={{ position: "relative", paddingLeft: "20px", borderLeft: "2px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "12px", margin: "10px 0" }}>
                            {steps.map((step, idx) => {
                              const isCompleted = idx <= activeIdx;
                              const isCurrent = idx === activeIdx;
                              
                              return (
                                <div key={step.key} style={{ position: "relative", fontSize: "12.5px" }}>
                                  {/* Dot */}
                                  <div style={{
                                    position: "absolute",
                                    left: "-27px",
                                    top: "3.5px",
                                    width: "12px",
                                    height: "12px",
                                    borderRadius: "50%",
                                    background: isCompleted ? (step.key === "Claim Approved/Rejected" && claim.status === "Rejected" ? "#ef4444" : "#10b981") : "#cbd5e1",
                                    border: isCurrent ? "3px solid #bfdbfe" : "none",
                                    transition: "all 0.3s"
                                  }} />
                                  <span style={{
                                    fontWeight: isCurrent ? "800" : isCompleted ? "600" : "400",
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

                    {/* AI Statistics Cards */}
                    {claim.aiVerificationStatus && claim.aiTimelineStep === "AI Recommendation Generated" && (
                      <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
                        {/* Confidence */}
                        <div style={{ flex: 1, background: "white", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                          <div style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>Confidence Score</div>
                          <div style={{ fontSize: "18px", fontWeight: "800", color: claim.aiConfidenceScore >= 90 ? "#16a34a" : "#ea580c", marginTop: "4px" }}>
                            {claim.aiConfidenceScore}%
                          </div>
                        </div>

                        {/* Risk Level */}
                        <div style={{ flex: 1, background: "white", padding: "10px", borderRadius: "8px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                          <div style={{ fontSize: "11px", color: "#64748b", margin: 0 }}>Risk Assessment</div>
                          {(() => {
                            let level = "Low", color = "#16a34a";
                            if (claim.aiVerificationStatus === "Fake") { level = "High"; color = "#dc2626"; }
                            else if (claim.aiVerificationStatus === "Suspicious") { level = "Medium"; color = "#ea580c"; }
                            else if (claim.aiVerificationStatus === "Unreadable") { level = "Medium"; color = "#64748b"; }
                            return (
                              <div style={{ fontSize: "18px", fontWeight: "800", color: color, marginTop: "4px" }}>
                                {level}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* AI Remarks & Recommendation */}
                    {claim.aiVerificationStatus && claim.aiTimelineStep === "AI Recommendation Generated" && (
                      <div style={{ marginTop: "15px", background: "white", padding: "12px", borderRadius: "10px", border: "1.5px solid #edf2f7" }}>
                        <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "650" }}>AI REPORT REMARKS:</div>
                        <p style={{ margin: "5px 0 10px 0", fontSize: "12.5px", color: "#475569", lineHeight: "1.5" }}>
                          {claim.aiRemarks}
                        </p>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #f1f5f9", paddingTop: "8px" }}>
                          <span style={{ fontSize: "12px", fontWeight: "700", color: "#334155" }}>Recommended Action:</span>
                          <span style={{
                            fontSize: "13px",
                            fontWeight: "800",
                            color: claim.aiRecommendedAction === "Approve" ? "#16a34a" : "#dc2626"
                          }}>
                            {claim.aiRecommendedAction?.toUpperCase() || "MANUAL AUDIT"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Live Verification Checks */}
                  <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#334155", fontWeight: "700" }}>Live Verification Checks</h4>
                  <div className="verification-checks">
                    <div className="check-item">
                      {isKycApproved ? (
                        <FaCheckCircle className="check-status pass" />
                      ) : (
                        <FaTimesCircle className="check-status fail" />
                      )}
                      <span>KYC Verification Status: {isKycApproved ? "Verified Customer" : "Identity Not Verified"}</span>
                    </div>

                    <div className="check-item">
                      {isUnderLimit ? (
                        <FaCheckCircle className="check-status pass" />
                      ) : (
                        <FaExclamationTriangle className="check-status fail" />
                      )}
                      <span>Policy Limit Check: {isUnderLimit ? "Under Coverage Limit" : `Exceeds Max Coverage (₹${claim.policy?.coverageAmount?.toLocaleString("en-IN")})`}</span>
                    </div>

                    <div className="check-item">
                      {hasDoc ? (
                        <FaCheckCircle className="check-status pass" />
                      ) : (
                        <FaTimesCircle className="check-status fail" />
                      )}
                      <span>Supporting Scan Status: {hasDoc ? "Document Present" : "Missing File Scan"}</span>
                    </div>
                  </div>

                  {/* Automated Fraud Audit */}
                  <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#334155", fontWeight: "700" }}> Automated Fraud Threat Intelligence</h4>
                  <div className="fraud-score-container">
                    <div className="fraud-score-bar-outer">
                      <div className="fraud-score-bar-inner" style={{ width: `${claim.riskScore}%`, background: riskColor }} />
                    </div>
                    <span className="fraud-score-lbl" style={{ color: riskColor }}>{claim.riskScore}% Risk</span>
                  </div>

                  <div style={{ background: "#fef2f2", border: "1px solid #fee2e2", borderRadius: "10px", padding: "12px", marginBottom: "20px" }}>
                    <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#991b1b", marginBottom: "8px" }}>Threat Assessment Indicators:</div>
                    <ul style={{ margin: 0, paddingLeft: "15px", fontSize: "12px", color: "#7f1d1d", lineHeight: "1.6" }}>
                      <li style={{ fontWeight: triggerLargeVal ? "800" : "400" }}>
                        {triggerLargeVal ? "🚨 High claim volume indicator (> ₹1,00,000)" : "• Standard claim volume"}
                      </li>
                      <li style={{ fontWeight: triggerKeywords ? "800" : "400" }}>
                        {triggerKeywords ? "🚨 High-risk keywords matching in claim reason" : "• Normal text description keywords"}
                      </li>
                      <li style={{ fontWeight: triggerFrequency ? "800" : "400" }}>
                        {triggerFrequency ? "🚨 Multiple claim frequency warning (>2 existing claims)" : "• Standard user claim frequency profile"}
                      </li>
                    </ul>
                  </div>

                  <hr className="pane-divider" />

                  {/* Decision Form Area */}
                  <div className="review-decision-area">
                    <span className="decision-label">Audit Remarks & Feedback</span>
                    <textarea 
                      className="modal-remarks-textarea" 
                      rows="3" 
                      placeholder="Add processing remarks or rejection reason..."
                      value={modalRemarks}
                      onChange={(e) => setModalRemarks(e.target.value)}
                      disabled={claim.status !== "Pending"}
                    />

                    {claim.status === "Pending" ? (
                      <div className="modal-action-buttons" style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
                        {claim.verification !== "Verified" ? (
                          <button className="modal-verify-btn" onClick={() => handleVerifyClaim(claim.claimId)} style={{ width: "100%" }}>
                            <FaShieldAlt /> Verify Document Scan
                          </button>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", background: "#dcfce7", color: "#15803d", padding: "10px", borderRadius: "8px", fontSize: "13px", fontWeight: "700" }}>
                            <FaCheckCircle /> Documents Verified
                          </div>
                        )}
                        <div style={{ display: "flex", gap: "10px", width: "100%" }}>
                          <button className="modal-approve-btn" onClick={() => handleUpdateStatus(claim.claimId, "Approved")} style={{ flex: 1 }}>
                            <FaUserCheck /> Approve Claim
                          </button>
                          <button className="modal-reject-btn" onClick={() => handleUpdateStatus(claim.claimId, "Rejected")} style={{ flex: 1 }}>
                            <FaUserTimes /> Reject Claim
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", background: "#f1f5f9", padding: "12px", borderRadius: "8px", fontWeight: "700", color: "#475569" }}>
                        This claim audit was settled as {claim.status}.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default Claims;