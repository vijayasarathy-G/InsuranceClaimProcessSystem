import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./SubmitClaim.css";
import * as ClaimService from "../../services/ClaimService";
import API from "../../services/api";
import { useTranslation } from "../../Context/LanguageContext";

function SubmitClaim() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [policies, setPolicies] = useState([]);
  const [kycStatus, setKycStatus] = useState("None");
  const [claim, setClaim] = useState({
    policyId: "",
    claimAmount: "",
    claimDate: "",
    reason: ""
  });

  const [file, setFile] = useState(null);
  const [fileData, setFileData] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPolicies();
    fetchKycStatus();
  }, []);

  const fetchKycStatus = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (user && user.userId) {
        const res = await API.get(`/Kyc/status/${user.userId}`);
        setKycStatus(res.data.status || "None");
      }
    } catch (err) {
      console.error("Error fetching KYC status:", err);
    }
  };

  const loadPolicies = async () => {
    try {
      const response = await ClaimService.getPolicies();
      const user = JSON.parse(localStorage.getItem("user")) || {};
      const enrolled = JSON.parse(localStorage.getItem(`enrolled_policies_user_${user.userId}`)) || [];
      
      // Filter policies by enrolled IDs
      const userEnrolledPolicies = response.data.filter(p => enrolled.includes(p.policyId));
      setPolicies(userEnrolledPolicies);
    } catch (err) {
      console.error("Error loading policies:", err);
    }
  };

  const handleChange = (e) => {
    setClaim({
      ...claim,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = () => {
        setFileData(reader.result); // Base64 Data URL
      };
      reader.onerror = (err) => {
        console.error("File reading error:", err);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (!user || !user.userId) {
        alert("Please log in again.");
        return;
      }

      const claimData = {
        userId: user.userId,
        policyId: Number(claim.policyId),
        claimAmount: Number(claim.claimAmount),
        claimDate: claim.claimDate,
        reason: claim.reason,
        status: "Pending",
        priority:
          Number(claim.claimAmount) >= 300000
            ? "High"
            : Number(claim.claimAmount) >= 100000
            ? "Medium"
            : "Low",
        verification: "Pending",
        verifiedBy: "",
        adminRemarks: "",
        submittedOn: new Date().toISOString()
      };

      // Submit claim to get the generated ClaimId
      const response = await ClaimService.submitClaim(claimData);
      const createdClaim = response.data;

      // Upload document if attached
      if (file && fileData) {
        await ClaimService.uploadClaimDocument({
          claimId: createdClaim.claimId,
          fileName: file.name,
          filePath: fileData, // Base64 encoding
          documentType: file.type || "application/pdf",
          documentStatus: "Uploaded",
          uploadTime: new Date().toISOString()
        });
      }

      alert("Claim Submitted Successfully with Supporting Document");

      // Reset form states
      setClaim({
        policyId: "",
        claimAmount: "",
        claimDate: "",
        reason: ""
      });
      setFile(null);
      setFileData("");
      // Reset input element
      const fileInput = document.getElementById("claim-document-file");
      if (fileInput) fileInput.value = "";

    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message ||
        "Failed to Submit Claim. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (policies.length === 0) {
    return (
      <div className="submit-page">
        <div className="submit-card" style={{ textAlign: "center", padding: "40px 30px" }}>
          <h2 style={{ color: "#ef4444", marginTop: 0 }}>⚠️ No Active Enrolled Coverage</h2>
          <p style={{ color: "#64748b", margin: "15px 0 25px 0", fontSize: "14.5px", lineHeight: "1.5" }}>
            You do not have any active insurance policy enrollments. In compliance with policy management rules, you can only submit claims against policies you are currently enrolled in.
          </p>
          <button 
            onClick={() => navigate("/policies")}
            style={{ 
              padding: "12px 24px", 
              background: "#1e3a8a", 
              color: "white", 
              border: "none", 
              borderRadius: "8px", 
              fontWeight: "750", 
              cursor: "pointer",
              transition: "background 0.2s"
            }}
          >
            Explore & Enroll in Policies
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="submit-page">
      <div className="submit-card">
        <h1>{t('submit_insurance_claim')}</h1>

        {kycStatus === "Pending" && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", padding: "15px", borderRadius: "10px", color: "#b45309", marginBottom: "20px", fontSize: "14.5px", fontWeight: "600", lineHeight: "1.5" }}>
            Your KYC has been submitted successfully. Please wait for the administrator to verify your documents.
          </div>
        )}

        {kycStatus !== "Approved" && kycStatus !== "Pending" && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", padding: "15px", borderRadius: "10px", color: "#b91c1c", marginBottom: "20px", fontSize: "14.5px", fontWeight: "600", lineHeight: "1.5" }}>
            KYC Verification is required to submit insurance claims. Please go to your Profile section to complete verification.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('select_policy')}</label>
            <select
              name="policyId"
              value={claim.policyId}
              onChange={handleChange}
              disabled={kycStatus !== "Approved"}
              required
            >
              <option value="">{t('choose_policy_placeholder')}</option>
              {policies.map((p) => (
                <option key={p.policyId} value={p.policyId}>
                  {p.policyName} ({p.policyType})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>{t('claim_amount_label')}</label>
            <input
              type="number"
              name="claimAmount"
              placeholder={t('claim_amount_placeholder')}
              value={claim.claimAmount}
              onChange={handleChange}
              disabled={kycStatus !== "Approved"}
              required
            />
          </div>

          <div className="form-group">
            <label>{t('date')}</label>
            <input
              type="date"
              name="claimDate"
              value={claim.claimDate}
              onChange={handleChange}
              disabled={kycStatus !== "Approved"}
              required
            />
          </div>

          <div className="form-group">
            <label>{t('remarks_placeholder')}</label>
            <textarea
              rows="4"
              name="reason"
              placeholder="Describe the claim reason..."
              value={claim.reason}
              onChange={handleChange}
              disabled={kycStatus !== "Approved"}
              required
            />
          </div>

          <div className="form-group">
            <label>{t('supporting_docs')}</label>
            <input
              id="claim-document-file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              disabled={kycStatus !== "Approved"}
              required
            />
          </div>

          <button type="submit" disabled={loading || kycStatus !== "Approved"} style={{
            background: kycStatus !== "Approved" ? "#94a3b8" : "#2563eb",
            cursor: kycStatus !== "Approved" ? "not-allowed" : "pointer"
          }}>
            {loading ? t('submitting') : t('submit_claim_btn')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default SubmitClaim;