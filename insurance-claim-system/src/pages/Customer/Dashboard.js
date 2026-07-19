import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as ClaimService from "../../services/ClaimService";
import * as UserService from "../../services/UserService";
import API from "../../services/api";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import { useTranslation } from "../../Context/LanguageContext";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [claims, setClaims] = useState([]);
  const [user, setUser] = useState({});
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  const [kycDetails, setKycDetails] = useState(null);

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => {
      clearInterval(interval);
      stopSignalRConnection();
    };
  }, []);

  const loadDashboard = async () => {
    try {
      const profileRes = await UserService.getProfile();
      const userData = profileRes.data;
      setUser(userData);

      try {
        const kycRes = await API.get(`/Kyc/status/${userData.userId}`);
        setKycDetails(kycRes.data);
        if (kycRes.data && kycRes.data.status) {
          userData.kycStatus = kycRes.data.status;
          setUser(userData);
        }
      } catch (err) {
        console.error("Error loading KYC details:", err);
      }

      if (userData.email) {
        await startSignalRConnection(
          userData.email,
          (data) => {
            console.log("[SignalR Dashboard] Received live KYC status update:", data);
            setUser((prev) => ({
              ...prev,
              kycStatus: data.status
            }));
            setKycDetails((prev) => ({
              ...prev,
              status: data.status,
              remarks: data.remarks
            }));
          },
          null,
          (data) => {
            console.log("[SignalR Dashboard] Received live Claim status update:", data);
            loadDashboard();
          }
        );
      }

      const response = await ClaimService.getClaims();
      let userClaims = response.data;

      if (userData) {
        userClaims = response.data.filter(
          (x) => Number(x.userId) === Number(userData.userId)
        );
      }
      // Sort newest first
      userClaims.sort((a, b) => b.claimId - a.claimId);
      setClaims(userClaims);
    } catch (error) {
      console.error("Dashboard error:", error);
      const loggedUser = JSON.parse(localStorage.getItem("user"));
      if (loggedUser) {
        setUser(loggedUser);
      }
    }
  };

  const pending = claims.filter((x) => x.status === "Pending").length;
  const approved = claims.filter((x) => x.status === "Approved").length;
  const rejected = claims.filter((x) => x.status === "Rejected").length;

  const totalAmount = claims.reduce((sum, x) => sum + (x.claimAmount || 0), 0);

  const tips = [
    t('tip_bills'),
    t('tip_limits'),
    t('tip_time'),
    t('tip_2fa')
  ];

  return (
    <div className="dashboard animate-fade-in">
      {/* Banner */}
      <div className="dashboard-banner">
        <div className="banner-left">
          <h1>{t('welcome')}, {user.fullName || "Customer"} 👋</h1>
          <p>{t('dashboard_desc')}</p>
          <div style={{ display: "flex", gap: "15px", flexWrap: "wrap", marginTop: "10px" }}>
            <span className="banner-clock">🕒 {t('local_time')}: {time}</span>
            <span className="banner-clock" style={{ 
              background: user.kycStatus === "Approved" ? "#10b981" : user.kycStatus === "Pending" ? "#f59e0b" : "#ef4444" 
            }}>
              🛡️ {t('kyc_status_label')}: <strong>{user.kycStatus === "Approved" ? t('verified') : user.kycStatus === "Pending" ? t('pending_review') : user.kycStatus === "Rejected" ? t('rejected') : t('incomplete')}</strong>
            </span>
          </div>
        </div>
        <button
          className="claim-btn"
          onClick={() => {
            if (user.kycStatus !== "Approved") {
              alert("Your KYC is not approved yet. Please complete document verification in your Profile page first.");
            } else {
              navigate("/submit-claim");
            }
          }}
          disabled={user.kycStatus !== "Approved"}
          style={{
            opacity: user.kycStatus !== "Approved" ? 0.6 : 1,
            cursor: user.kycStatus !== "Approved" ? "not-allowed" : "pointer"
          }}
        >
          {t('submit_new_claim_btn')}
        </button>
      </div>

      {/* KYC Alert Banners */}
      {user.kycStatus === "Pending" && (
        <div style={{
          background: "#fffbeb",
          border: "1.5px solid #fef3c7",
          borderRadius: "16px",
          padding: "20px",
          marginBottom: "30px",
          display: "flex",
          alignItems: "center",
          gap: "15px",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <span style={{ fontSize: "28px" }}>🟡</span>
          <div>
            <h3 style={{ margin: 0, color: "#d97706", fontSize: "16px", fontWeight: "750" }}>{t('kyc_status_label')}: {t('pending_review')}</h3>
            <p style={{ margin: "4px 0 0 0", color: "#b45309", fontSize: "14px" }}>
              Your KYC has been submitted successfully. Please wait for the administrator to verify your documents. Claim submission is currently disabled.
            </p>
          </div>
        </div>
      )}

      {user.kycStatus === "Rejected" && (
        <div style={{
          background: "#fef2f2",
          border: "1.5px solid #fee2e2",
          borderRadius: "16px",
          padding: "20px",
          marginBottom: "30px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <span style={{ fontSize: "28px" }}>🔴</span>
            <div>
              <h3 style={{ margin: 0, color: "#dc2626", fontSize: "16px", fontWeight: "750" }}>{t('kyc_status_label')}: {t('rejected')}</h3>
              <p style={{ margin: "4px 0 0 0", color: "#b91c1c", fontSize: "14px" }}>
                Remarks: <strong>{kycDetails?.remarks || "No remarks provided."}</strong>. Please complete resubmission.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/profile")}
            style={{
              background: "#dc2626",
              color: "white",
              border: "none",
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: "750",
              cursor: "pointer",
              transition: "background 0.2s"
            }}
          >
            Resubmit KYC
          </button>
        </div>
      )}

      {user.kycStatus === "Approved" && (
        <div style={{
          background: "#f0fdf4",
          border: "1.5px solid #dcfce7",
          borderRadius: "16px",
          padding: "20px",
          marginBottom: "30px",
          display: "flex",
          alignItems: "center",
          gap: "15px",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)"
        }}>
          <span style={{ fontSize: "28px" }}>🟢</span>
          <div>
            <h3 style={{ margin: 0, color: "#16a34a", fontSize: "16px", fontWeight: "750" }}>{t('kyc_status_label')}: {t('verified')}</h3>
            <p style={{ margin: "4px 0 0 0", color: "#15803d", fontSize: "14px" }}>
              Your identity has been fully verified. You can now submit claims without restriction.
            </p>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="dashboard-cards">
        <div className="dashboard-card blue-grad">
          <div className="card-header-icon">📊</div>
          <h2>{t('total_claims')}</h2>
          <h1>{claims.length}</h1>
        </div>

        <div className="dashboard-card orange-grad">
          <div className="card-header-icon">⏳</div>
          <h2>{t('pending_review_title')}</h2>
          <h1>{pending}</h1>
        </div>

        <div className="dashboard-card green-grad">
          <div className="card-header-icon">✅</div>
          <h2>{t('approved_title')}</h2>
          <h1>{approved}</h1>
        </div>

        <div className="dashboard-card red-grad">
          <div className="card-header-icon">❌</div>
          <h2>{t('rejected_title')}</h2>
          <h1>{rejected}</h1>
        </div>

        <div className="dashboard-card purple-grad">
          <div className="card-header-icon">💰</div>
          <h2>{t('total_value')}</h2>
          <h1 style={{ fontSize: "38px" }}>₹{totalAmount.toLocaleString()}</h1>
        </div>
      </div>

      <div className="dashboard-two-column">
        {/* Recent Claims Section */}
        <div className="dashboard-section recent-claims-section">
          <div className="section-header">
            <h2>{t('recent_submissions')}</h2>
            <button onClick={() => navigate("/claim-history")}>
              {t('view_all_history')}
            </button>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>{t('claim_id')}</th>
                  <th>{t('policy_title')}</th>
                  <th>{t('amount')}</th>
                  <th>{t('status')}</th>
                  <th>{t('date')}</th>
                </tr>
              </thead>
              <tbody>
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty">{t('empty_claims')}</td>
                  </tr>
                ) : (
                  claims.slice(0, 5).map((claim) => (
                    <tr key={claim.claimId}>
                      <td>
                        <strong>CLM-{claim.claimId}</strong>
                      </td>
                      <td>
                        {claim.policy?.policyName || `Policy #${claim.policyId}`}
                      </td>
                      <td style={{ fontWeight: "700" }}>
                        ₹{claim.claimAmount?.toLocaleString()}
                      </td>
                      <td>
                        <span
                          className={
                            claim.status === "Approved"
                              ? "status-badge approved"
                              : claim.status === "Rejected"
                              ? "status-badge rejected"
                              : "status-badge pending"
                          }
                        >
                          {claim.status === "Approved" ? t('approved_title') : claim.status === "Rejected" ? t('rejected_title') : t('pending_review_title')}
                        </span>
                      </td>
                      <td>
                        {new Date(claim.submittedOn || claim.claimDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Tips & Resources */}
        <div className="dashboard-section tips-section">
          <h2>{t('claim_guidelines')}</h2>
          <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>
            {t('guidelines_desc')}
          </p>
          <ul className="tips-list">
            {tips.map((tip, index) => (
              <li key={index} className="tip-item animate-slide-up">
                {tip}
              </li>
            ))}
          </ul>

          <div className="quick-help-card">
            <h4>{t('need_support')}</h4>
            <p>{t('support_desc')}</p>
            <button className="help-action-btn" onClick={() => window.scrollTo(0, document.body.scrollHeight)}>
              {t('open_chatbot')}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="dashboard-section" style={{ marginTop: "35px" }}>
        <h2>{t('quick_actions')}</h2>
        <div className="quick-actions">
          <div className="action-card" onClick={() => navigate("/submit-claim")}>
            <span className="icon">📝</span>
            <h3>{t('file_a_claim')}</h3>
            <p>{t('file_a_claim_desc')}</p>
          </div>
          <div className="action-card" onClick={() => navigate("/claim-history")}>
            <span className="icon">📊</span>
            <h3>{t('claims_audit')}</h3>
            <p>{t('claims_audit_desc')}</p>
          </div>
          <div className="action-card" onClick={() => navigate("/policies")}>
            <span className="icon">🏥</span>
            <h3>{t('view_policies')}</h3>
            <p>{t('view_policies_desc')}</p>
          </div>
          <div className="action-card" onClick={() => navigate("/profile")}>
            <span className="icon">👤</span>
            <h3>{t('my_profile')}</h3>
            <p>{t('my_profile_desc')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;