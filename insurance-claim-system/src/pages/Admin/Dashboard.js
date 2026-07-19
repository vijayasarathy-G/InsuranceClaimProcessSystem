import React, { useEffect, useState } from "react";
import * as ClaimService from "../../services/ClaimService";
import * as PolicyService from "../../services/PolicyService";
import * as UserService from "../../services/UserService";
import API from "../../services/api";
import { FaFileImage, FaTimes, FaUserCheck, FaUserTimes, FaEye } from "react-icons/fa";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import { useTranslation } from "../../Context/LanguageContext";
import "./Dashboard.css";

function Dashboard() {
  const { t } = useTranslation();
  const [claims, setClaims] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [pendingKyc, setPendingKyc] = useState([]);

  // Document Preview Modal
  const [previewKycDoc, setPreviewKycDoc] = useState(null);

  useEffect(() => {
    loadDashboard();

    const loggedUser = JSON.parse(localStorage.getItem("user"));
    if (loggedUser && loggedUser.email) {
      startSignalRConnection(
        loggedUser.email,
        null,
        (kycData) => {
          console.log("[SignalR Admin Dashboard] Received live KYC submission:", kycData);
          loadDashboard();
        },
        (claimData) => {
          console.log("[SignalR Admin Dashboard] Received live Claim update:", claimData);
          loadDashboard();
        }
      );
    }

    return () => {
      stopSignalRConnection();
    };
  }, []);

  const loadDashboard = async () => {
    try {
      const claimResponse = await ClaimService.getClaims();
      const policyResponse = await PolicyService.getPolicies();
      const customerResponse = await API.get("/Users/customers");
      const kycResponse = await UserService.getPendingKyc();

      setClaims(claimResponse.data);
      setPolicies(policyResponse.data);
      setCustomers(customerResponse.data);
      setPendingKyc(kycResponse.data);
    } catch (error) {
      console.log(error);
    }
  };

  const handleVerifyKyc = async (userId, status) => {
    if (!window.confirm(`Are you sure you want to ${status.toLowerCase()} this KYC verification request?`)) {
      return;
    }
    try {
      await UserService.verifyKyc(userId, { status });
      alert(`KYC has been successfully ${status.toLowerCase()}ed.`);
      loadDashboard();
    } catch (error) {
      alert("Failed to update KYC status.");
    }
  };

  const totalClaims = claims.length;
  const pending = claims.filter(c => c.status === "Pending").length;
  const approved = claims.filter(c => c.status === "Approved").length;
  const rejected = claims.filter(c => c.status === "Rejected").length;
  const fraudCount = claims.filter(c => c.priority === "High" || c.verification === "Fraud").length;

  return (
    <div className="admin-dashboard">
      <h1>{t('admin_dashboard_title')}</h1>
      <p>{t('claim_management_overview')}</p>

      <div className="admin-cards">
        <div className="card blue">
          <h3>{t('total_customers')}</h3>
          <h1>{customers.length}</h1>
        </div>

        <div className="card purple">
          <h3>{t('total_policies')}</h3>
          <h1>{policies.length}</h1>
        </div>

        <div className="card dark">
          <h3>{t('total_claims')}</h3>
          <h1>{totalClaims}</h1>
        </div>

        <div className="card orange">
          <h3>{t('pending_claims')}</h3>
          <h1>{pending}</h1>
        </div>

        <div className="card green">
          <h3>{t('approved_claims')}</h3>
          <h1>{approved}</h1>
        </div>

        <div className="card red">
          <h3>{t('rejected_claims')}</h3>
          <h1>{rejected}</h1>
        </div>

        <div className="card dark">
          <h3>{t('fraud_alerts')}</h3>
          <h1>{fraudCount}</h1>
        </div>
      </div>

      <div className="dashboard-sections-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "30px", marginTop: "30px" }}>
        
        {/* Pending KYC Section */}
        <div className="recent-table KYC-table">
          <h2>{t('pending_kyc_verifications')}</h2>
          <table>
            <thead>
              <tr>
                <th>{t('customer_id')}</th>
                <th>{t('customer_name')}</th>
                <th>{t('email')}</th>
                <th>{t('document_type')}</th>
                <th>{t('document_number')}</th>
                <th>{t('scan_file')}</th>
                <th>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {pendingKyc.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                    {t('no_pending_kyc_req')}
                  </td>
                </tr>
              ) : (
                pendingKyc.map((kyc) => (
                  <tr key={kyc.userId}>
                    <td><strong>CUST-{String(kyc.userId).padStart(4, '0')}</strong></td>
                    <td>{kyc.fullName}</td>
                    <td>{kyc.email}</td>
                    <td>{kyc.kycDocumentType}</td>
                    <td><code>{kyc.kycDocumentNumber}</code></td>
                    <td>
                      <button 
                        className="btn-action view" 
                        onClick={() => setPreviewKycDoc(kyc)}
                        style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 12px", background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: "600", color: "#334155" }}
                      >
                        <FaEye /> {t('view_scan')}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button 
                          className="btn-action approve" 
                          onClick={() => handleVerifyKyc(kyc.userId, "Approved")}
                          style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 12px", background: "#dcfce7", border: "1px solid #bbf7d0", color: "#15803d", borderRadius: "6px", cursor: "pointer", fontWeight: "700" }}
                        >
                          <FaUserCheck /> {t('approve_btn')}
                        </button>
                        <button 
                          className="btn-action reject" 
                          onClick={() => handleVerifyKyc(kyc.userId, "Rejected")}
                          style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "6px 12px", background: "#fee2e2", border: "1px solid #fca5a5", color: "#b91c1c", borderRadius: "6px", cursor: "pointer", fontWeight: "700" }}
                        >
                          <FaUserTimes /> {t('reject_btn')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Recent Claims Section */}
        <div className="recent-table">
          <h2>{t('recent_claims')}</h2>
          <table>
            <thead>
              <tr>
                <th>{t('claim_id')}</th>
                <th>{t('customer')}</th>
                <th>{t('policies')}</th>
                <th>{t('amount')}</th>
                <th>AI Recommendation</th>
                <th>{t('status')}</th>
              </tr>
            </thead>
            <tbody>
              {claims.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>{t('no_claims_available')}</td>
                </tr>
              ) : (
                claims.map((claim) => (
                  <tr key={claim.claimId}>
                    <td><strong>CLM-{claim.claimId}</strong></td>
                    <td>{claim.user?.fullName}</td>
                    <td>{claim.policy?.policyName}</td>
                    <td style={{ fontWeight: "700" }}>₹{claim.claimAmount?.toLocaleString()}</td>
                    <td>
                      {claim.aiVerificationStatus ? (
                        <span style={{
                          fontSize: "11px",
                          fontWeight: "800",
                          color: claim.aiRecommendedAction === "Approve" ? "#16a34a" : "#dc2626",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          background: claim.aiRecommendedAction === "Approve" ? "#dcfce7" : "#fee2e2"
                        }}>
                          {claim.aiRecommendedAction?.toUpperCase()}
                        </span>
                      ) : (
                        <span style={{ fontSize: "11.5px", color: "#94a3b8", fontStyle: "italic" }}>Pending AI</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${claim.status === "Approved" ? "approved" : claim.status === "Rejected" ? "rejected" : "pending"}`}>
                        {claim.status === "Approved" ? t('approved_title') : claim.status === "Rejected" ? t('rejected_title') : t('pending_review_title')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* KYC Document Scan Preview Modal */}
      {previewKycDoc && (
        <div className="profile-modal-overlay" style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999
        }}>
          <div className="profile-modal-card" style={{
            background: "white",
            borderRadius: "16px",
            padding: "25px",
            maxWidth: "600px",
            width: "90%",
            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)"
          }}>
            <div className="modal-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0", paddingBottom: "12px", marginBottom: "15px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a" }}>KYC Document: {previewKycDoc.kycDocumentType}</h2>
              <button 
                className="close-modal-btn" 
                onClick={() => setPreviewKycDoc(null)}
                style={{ background: "none", border: "none", fontSize: "20px", color: "#64748b", cursor: "pointer" }}
              >
                <FaTimes />
              </button>
            </div>
            <div className="doc-preview-body" style={{ textAlign: "center" }}>
              <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "12px" }}>
                Document Number: <code style={{ fontWeight: "700", color: "#0f172a" }}>{previewKycDoc.kycDocumentNumber}</code>
              </p>
              {previewKycDoc.kycDocumentBase64 ? (
                <div style={{
                  maxHeight: "350px",
                  overflowY: "auto",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "10px",
                  background: "#f8fafc"
                }}>
                  {previewKycDoc.kycDocumentBase64.startsWith("data:application/pdf") ? (
                    <embed src={previewKycDoc.kycDocumentBase64} type="application/pdf" width="100%" height="300px" />
                  ) : (
                    <img src={previewKycDoc.kycDocumentBase64} alt="KYC Scan" style={{ maxWidth: "100%", height: "auto", borderRadius: "4px" }} />
                  )}
                </div>
              ) : (
                <div style={{ padding: "30px", background: "#f8fafc", borderRadius: "8px", border: "1px dashed #cbd5e1" }}>
                  <FaFileImage style={{ fontSize: "48px", color: "#cbd5e1", marginBottom: "10px" }} />
                  <p style={{ color: "#64748b" }}>No scannable file preview available.</p>
                </div>
              )}
            </div>
            <div className="modal-actions" style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px", borderTop: "1px solid #e2e8f0", paddingTop: "15px" }}>
              <button 
                className="modal-btn-cancel" 
                onClick={() => setPreviewKycDoc(null)}
                style={{ padding: "10px 20px", background: "#cbd5e1", color: "#334155", border: "none", borderRadius: "8px", fontWeight: "700", cursor: "pointer" }}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;