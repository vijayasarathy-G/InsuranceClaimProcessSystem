import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import { FaFileAlt, FaCheck, FaTimes, FaUserCheck } from "react-icons/fa";
import { useTranslation } from "../../Context/LanguageContext";
import "./KycManagement.css";

function KycManagement() {
  const { t } = useTranslation();
  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState({});
  const [activeReviewItem, setActiveReviewItem] = useState(null);

  const adminUser = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    loadPendingKyc();

    // Setup real-time updates via SignalR
    const setupSignalR = async () => {
      try {
        await startSignalRConnection(
          adminUser.email,
          null, // No need for KycStatusUpdated in Admin page
          (newKyc) => {
            console.log("[SignalR Admin] New KYC submitted live:", newKyc);
            setPendingList((prevList) => {
              if (prevList.some((item) => item.kycId === newKyc.kycId || item.customerId === newKyc.customerId)) {
                return prevList.map((item) => item.customerId === newKyc.customerId ? newKyc : item);
              }
              return [newKyc, ...prevList];
            });
          }
        );
      } catch (err) {
        console.error("Error setting up SignalR in Admin Kyc:", err);
      }
    };

    setupSignalR();

    return () => {
      stopSignalRConnection();
    };
  }, []);

  const loadPendingKyc = async () => {
    setLoading(true);
    try {
      const response = await API.get("/Kyc/pending");
      setPendingList(response.data || []);
    } catch (error) {
      console.error("Error loading pending KYC list:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemarkChange = (customerId, value) => {
    setRemarks((prev) => ({
      ...prev,
      [customerId]: value
    }));
  };

  const handleApprove = async (kycId, customerId) => {
    const remarkText = remarks[customerId] || "Approved by Administrator";
    try {
      await API.post(`/Kyc/approve/${kycId}`, {
        approvedBy: adminUser.fullName || "System Admin",
        remarks: remarkText
      });
      alert("KYC Approved successfully!");
      setPendingList((prev) => prev.filter((item) => item.kycId !== kycId));
      setActiveReviewItem(null);
    } catch (error) {
      console.error("Error approving KYC:", error);
      alert("Failed to approve KYC.");
    }
  };

  const handleReject = async (kycId, customerId) => {
    const remarkText = remarks[customerId];
    if (!remarkText || !remarkText.trim()) {
      alert("Please provide rejection remarks/reason.");
      return;
    }
    try {
      await API.post(`/Kyc/reject/${kycId}`, {
        approvedBy: adminUser.fullName || "System Admin",
        remarks: remarkText
      });
      alert("KYC Rejected successfully!");
      setPendingList((prev) => prev.filter((item) => item.kycId !== kycId));
      setActiveReviewItem(null);
    } catch (error) {
      console.error("Error rejecting KYC:", error);
      alert("Failed to reject KYC.");
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px", fontSize: "18px", color: "#64748b" }}>
        🔍 {t('loading_kyc')}
      </div>
    );
  }

  // Helper to generate full document URL
  const getDocumentUrl = (docPath) => {
    if (!docPath) return "";
    return docPath.startsWith("http") ? docPath : `http://localhost:5165${docPath}`;
  };

  return (
    <div className="kyc-management-page animate-fade-in">
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <FaUserCheck style={{ fontSize: "32px", color: "#3b82f6" }} />
          <h1>{t('kyc_verification_management')}</h1>
        </div>
        <p>{t('kyc_management_desc')}</p>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>{t('customer_id_col')}</th>
              <th>{t('customer_name_col')}</th>
              <th>{t('email_col')}</th>
              <th>{t('phone_col')}</th>
              <th>{t('aadhaar_col')}</th>
              <th>{t('pan_col')}</th>
              <th>{t('submission_date_col')}</th>
              <th>{t('action_panel_col')}</th>
            </tr>
          </thead>
          <tbody>
            {pendingList.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", color: "#94a3b8", padding: "40px" }}>
                  🎉 {t('no_pending_kyc')}
                </td>
              </tr>
            ) : (
              pendingList.map((item) => (
                <tr key={item.kycId}>
                  <td><strong>CUST-{String(item.customerId).padStart(4, "0")}</strong></td>
                  <td><span className="customer-name">{item.customerName}</span></td>
                  <td>{item.email}</td>
                  <td>{item.phone || "-"}</td>
                  <td><code className="doc-number">{item.aadhaarNumber}</code></td>
                  <td><code className="doc-number">{item.panNumber}</code></td>
                  <td>{new Date(item.submittedDate).toLocaleDateString()}</td>
                  <td>
                    {item.documentPath ? (
                      <button
                        className="view-doc-btn"
                        onClick={() => setActiveReviewItem(item)}
                      >
                        <FaFileAlt /> {t('view_document')}
                      </button>
                    ) : (
                      <span style={{ color: "#94a3b8" }}>{t('no_document')}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Split-Pane Document Viewer & Decision Modal */}
      {activeReviewItem && (
        <div className="kyc-preview-overlay" onClick={() => setActiveReviewItem(null)}>
          <div className="kyc-preview-card split-layout" onClick={(e) => e.stopPropagation()}>
            
            {/* Left Column: Visual Document Viewer */}
            <div className="preview-pane-left">
              <div className="preview-pane-header">
                <h3>📜 {t('kyc_doc_verification')}</h3>
              </div>
              <div className="preview-pane-body">
                {activeReviewItem.documentPath.toLowerCase().endsWith(".pdf") ? (
                  <iframe 
                    src={getDocumentUrl(activeReviewItem.documentPath)} 
                    title="PDF Viewer" 
                    className="doc-frame"
                  />
                ) : (
                  <img 
                    src={getDocumentUrl(activeReviewItem.documentPath)} 
                    alt="KYC Scan" 
                    className="doc-img"
                  />
                )}
              </div>
            </div>

            {/* Right Column: Review details and Approve/Reject controls */}
            <div className="preview-pane-right">
              <div className="preview-pane-header">
                <h3>✍️ {t('action_panel_col')}</h3>
                <button className="close-preview-btn" onClick={() => setActiveReviewItem(null)}>
                  <FaTimes />
                </button>
              </div>

              <div className="review-details-content">
                <div className="review-meta-item">
                  <span className="meta-label">{t('customer_id_col')}</span>
                  <span className="meta-val">CUST-{String(activeReviewItem.customerId).padStart(4, "0")}</span>
                </div>
                <div className="review-meta-item">
                  <span className="meta-label">{t('customer_name_col')}</span>
                  <span className="meta-val">{activeReviewItem.customerName}</span>
                </div>
                <div className="review-meta-item">
                  <span className="meta-label">{t('email_col')}</span>
                  <span className="meta-val">{activeReviewItem.email}</span>
                </div>
                <div className="review-meta-item">
                  <span className="meta-label">{t('aadhaar_col')}</span>
                  <span className="meta-val doc-code">{activeReviewItem.aadhaarNumber}</span>
                </div>
                <div className="review-meta-item">
                  <span className="meta-label">{t('pan_col')}</span>
                  <span className="meta-val doc-code">{activeReviewItem.panNumber}</span>
                </div>

                <hr className="pane-divider" />

                <div className="review-decision-area">
                  <label className="decision-label">{t('remarks_placeholder')}</label>
                  <textarea
                    rows="3"
                    placeholder="Enter review notes or rejection reason..."
                    value={remarks[activeReviewItem.customerId] || ""}
                    onChange={(e) => handleRemarkChange(activeReviewItem.customerId, e.target.value)}
                    className="modal-remarks-textarea"
                  />

                  <div className="modal-action-buttons">
                    <button
                      className="modal-approve-btn"
                      onClick={() => handleApprove(activeReviewItem.kycId, activeReviewItem.customerId)}
                    >
                      <FaCheck /> {t('approve_btn')}
                    </button>
                    <button
                      className="modal-reject-btn"
                      onClick={() => handleReject(activeReviewItem.kycId, activeReviewItem.customerId)}
                    >
                      <FaTimes /> {t('reject_btn')}
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default KycManagement;
