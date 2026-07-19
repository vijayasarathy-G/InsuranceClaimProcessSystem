import React, { useEffect, useState, useRef } from "react";
import "./Profile.css";
import * as UserService from "../../services/UserService";
import * as AuthService from "../../services/AuthService";
import API from "../../services/api";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import { useTranslation } from "../../Context/LanguageContext";
import {
  FaUser,
  FaMapMarkerAlt,
  FaShieldAlt,
  FaBell,
  FaLock,
  FaFileAlt,
  FaHistory,
  FaCamera,
  FaDownload,
  FaEye,
  FaSave,
  FaEdit,
  FaFilePdf,
  FaTimes,
  FaCheck
} from "react-icons/fa";

const PRESET_AVATARS = [
  {
    id: "man1",
    label: "Professional Male",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#dbeafe"/><circle cx="60" cy="50" r="24" fill="#1e3a8a"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#1e40af"/><rect x="52" y="70" width="16" height="10" fill="#ffd700" rx="2"/></svg>`)
  },
  {
    id: "woman1",
    label: "Professional Female",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#f3e8ff"/><circle cx="60" cy="50" r="24" fill="#6b21a8"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#7e22ce"/><circle cx="60" cy="42" r="3" fill="#ffb700"/></svg>`)
  },
  {
    id: "doctor",
    label: "Medical Specialist",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#d1fae5"/><circle cx="60" cy="48" r="22" fill="#065f46"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#047857"/><path d="M50 78h20v6H50zm7-4h6v14h-6z" fill="#ffffff"/></svg>`)
  },
  {
    id: "support",
    label: "Care Support",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#fef3c7"/><circle cx="60" cy="50" r="23" fill="#92400e"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#b45309"/><path d="M78 50c4 0 6 4 6 6v10c0 4-2 6-6 6" fill="none" stroke="#222" stroke-width="3"/></svg>`)
  },
  {
    id: "shield",
    label: "Guardian",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#cffafe"/><circle cx="60" cy="50" r="22" fill="#075985"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#0369a1"/><path d="M52 75l8 4 8-4v-8l-8-3-8 3z" fill="#ffd700"/></svg>`)
  },
  {
    id: "heart",
    label: "Life Support",
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#ffedd5"/><circle cx="60" cy="48" r="22" fill="#c2410c"/><path d="M20 105c0-18 25-25 40-25s40 7 40 25z" fill="#ea580c"/><path d="M60 84s-7-5-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4-7 9-7 9z" fill="#ffffff"/></svg>`)
  }
];

function Profile() {
  const { t } = useTranslation();

  const [user, setUser] = useState({
    userId: "",
    fullName: "",
    email: "",
    phone: "",
    address: ""
  });

  const [extraInfo, setExtraInfo] = useState({
    dob: "1995-08-15",
    gender: "Male",
    street: "123 Smart Way",
    city: "Coimbatore",
    state: "Tamil Nadu",
    pinCode: "641001",
    emailAlerts: true,
    smsAlerts: false,
    avatar: ""
  });

  const [editing, setEditing] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Two-Factor Authentication Setup State
  const [setupStep, setSetupStep] = useState(0); // 0 = Idle, 1 = Show QR
  const [secretKey, setSecretKey] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading2fa, setLoading2fa] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const fileInputRef = useRef(null);

  const [kycDetails, setKycDetails] = useState(null);
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);

  useEffect(() => {
    loadProfile();
    return () => {
      stopSignalRConnection();
    };
  }, []);

  const loadProfile = async () => {
    try {
      const response = await UserService.getProfile();
      const userData = response.data;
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
            console.log("[SignalR Profile] Received live KYC status update:", data);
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
          null
        );
      }

      const storedExtra = localStorage.getItem(`profile_extra_${userData.userId}`);
      if (storedExtra) {
        setExtraInfo(JSON.parse(storedExtra));
      } else {
        const addressParts = userData.address ? userData.address.split(",").map((p) => p.trim()) : [];
        setExtraInfo((prev) => ({
          ...prev,
          street: addressParts[0] || "123 Smart Way",
          city: addressParts[1] || "Coimbatore",
          state: addressParts[2] || "Tamil Nadu",
          pinCode: addressParts[3] || "641001"
        }));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleUserChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    });
  };

  const handleExtraChange = (e) => {
    setExtraInfo({
      ...extraInfo,
      [e.target.name]: e.target.value
    });
  };

  const handleToggle = (field) => {
    if (!editing) return;
    setExtraInfo({
      ...extraInfo,
      [field]: !extraInfo[field]
    });
  };

  const handleAvatarClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleAvatarSelect(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarSelect = async (avatarBase64) => {
    setUser((prev) => ({
      ...prev,
      avatarBase64: avatarBase64
    }));
    
    // Automatically save to database
    try {
      const fullAddress = `${extraInfo.street || "123 Smart Way"}, ${extraInfo.city || "Coimbatore"}, ${extraInfo.state || "Tamil Nadu"}, ${extraInfo.pinCode || "641001"}`;
      await UserService.updateProfile({
        fullName: user.fullName,
        phone: user.phone,
        address: fullAddress,
        bankName: user.bankName,
        bankAccountNumber: user.bankAccountNumber,
        bankIfsc: user.bankIfsc,
        avatarBase64: avatarBase64
      });
      alert("Profile photo updated successfully!");
      setShowAvatarSelector(false);
    } catch (err) {
      console.error("Error auto-saving avatar:", err);
      alert("Failed to auto-save profile photo changes.");
    }
  };

  const saveProfile = async () => {
    try {
      const fullAddress = `${extraInfo.street}, ${extraInfo.city}, ${extraInfo.state}, ${extraInfo.pinCode}`;
      await UserService.updateProfile({
        fullName: user.fullName,
        phone: user.phone,
        address: fullAddress,
        bankName: user.bankName,
        bankAccountNumber: user.bankAccountNumber,
        bankIfsc: user.bankIfsc,
        avatarBase64: user.avatarBase64
      });

      // Save extra information to localStorage
      localStorage.setItem(`profile_extra_${user.userId}`, JSON.stringify(extraInfo));

      alert("Profile Saved Successfully!");
      setEditing(false);
      loadProfile();
    } catch (error) {
      alert("Failed to save profile changes.");
    }
  };

  const handlePasswordChangeSubmit = (e) => {
    e.preventDefault();
    if (!passwordForm.oldPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      alert("Please fill in all password fields.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert("New passwords do not match.");
      return;
    }
    alert("Password updated successfully!");
    setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setPasswordModalOpen(false);
  };

  const handleStart2FaSetup = async () => {
    setLoading2fa(true);
    try {
      const response = await AuthService.setup2Fa({ email: user.email });
      setSecretKey(response.data.secret);
      setQrCodeUrl(response.data.qrCodeUrl);
      setSetupStep(1);
    } catch (error) {
      alert("Failed to start 2FA setup.");
    } finally {
      setLoading2fa(false);
    }
  };

  const handleVerifyAndEnable2Fa = async (e) => {
    e.preventDefault();
    if (!totpCode.trim()) {
      alert("Please enter the verification code.");
      return;
    }
    setLoading2fa(true);
    try {
      await AuthService.enable2Fa({
        email: user.email,
        secret: secretKey,
        code: totpCode.trim()
      });
      alert("2-Step Verification enabled successfully!");
      setSetupStep(0);
      setTotpCode("");
      loadProfile();
    } catch (error) {
      alert(error.response?.data?.message || "Verification failed. Please try again.");
    } finally {
      setLoading2fa(false);
    }
  };

  const handleDisable2Fa = async () => {
    if (!window.confirm("Are you sure you want to disable 2-Step Verification?")) {
      return;
    }
    setLoading2fa(true);
    try {
      await AuthService.disable2Fa({ email: user.email });
      alert("2-Step Verification disabled successfully.");
      loadProfile();
    } catch (error) {
      alert("Failed to disable 2FA.");
    } finally {
      setLoading2fa(false);
    }
  };

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    const aadhaarNum = document.getElementById("aadhaarNumber").value;
    const panNum = document.getElementById("panNumber").value;
    const fileEl = document.getElementById("kycFile");

    if (!fileEl.files || !fileEl.files[0]) {
      alert("Please upload your identity document file.");
      return;
    }

    const file = fileEl.files[0];
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result;
      setLoading2fa(true);
      try {
        await API.post("/Kyc/submit", {
          customerId: user.userId,
          aadhaarNumber: aadhaarNum,
          panNumber: panNum,
          documentBase64: base64,
          documentFileName: file.name
        });
        alert("KYC documents submitted successfully!");
        loadProfile();
      } catch (error) {
        console.error("Error submitting KYC:", error);
        alert(error.response?.data?.message || "Failed to submit KYC documents.");
      } finally {
        setLoading2fa(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleViewDoc = (docName) => {
    setPreviewDoc(docName);
  };

  const handleDownloadDoc = (docName) => {
    const element = document.createElement("a");
    const file = new Blob([`Mock PDF Content of ${docName}`], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = docName;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="profile-container">
      {/* Top Banner Header */}
      <div className="profile-banner-header">
        <div className="banner-content">
          <h1>{t('my_profile')}</h1>
          <p>{t('profile_subtitle')}</p>
        </div>
      </div>

      <div className="profile-main-layout">
        {/* Left column: Avatar and Core Details Card */}
        <div className="profile-sidebar-card">
          <div className="avatar-section">
            <div className={`avatar-wrapper ${editing ? "editable" : ""}`} onClick={handleAvatarClick}>
              {user.avatarBase64 || extraInfo.avatar ? (
                <img src={user.avatarBase64 || extraInfo.avatar} alt="Profile Avatar" className="avatar-img" />
              ) : (
                <div className="avatar-initial">
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
              {editing && (
                <div className="avatar-overlay">
                  <FaCamera className="camera-icon" />
                  <span>Edit Picture</span>
                </div>
              )}
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarChange}
              accept="image/*"
              style={{ display: "none" }}
            />
            <h2>{user.fullName || "Loading..."}</h2>
            <p className="role-badge">{t('customer')}</p>

            <button
              onClick={() => setShowAvatarSelector(!showAvatarSelector)}
              style={{
                background: "none",
                border: "none",
                color: "#2563eb",
                fontWeight: "750",
                fontSize: "12.5px",
                cursor: "pointer",
                textDecoration: "underline",
                marginTop: "6px",
                display: "block",
                textAlign: "center",
                width: "100%"
              }}
            >
              Choose Profile Photo
            </button>

            {showAvatarSelector && (
              <div className="preset-avatar-container animate-slide-up" style={{ marginTop: "15px", width: "100%", background: "#f8fafc", padding: "12px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "10.5px", fontWeight: "800", color: "#64748b", textTransform: "uppercase", display: "block", marginBottom: "8px", textAlign: "center", letterSpacing: "0.5px" }}>
                  Select Preset Icon
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", padding: "4px", marginBottom: "10px" }}>
                  {PRESET_AVATARS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleAvatarSelect(preset.url)}
                      style={{
                        background: "none",
                        border: (user.avatarBase64 === preset.url) ? "3px solid #2563eb" : "1.5px solid #cbd5e1",
                        borderRadius: "50%",
                        padding: "1px",
                        cursor: "pointer",
                        transition: "all 0.2s",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "40px",
                        height: "40px",
                        margin: "auto"
                      }}
                      title={preset.label}
                    >
                      <img src={preset.url} alt={preset.label} style={{ width: "100%", height: "100%", borderRadius: "50%" }} />
                    </button>
                  ))}
                </div>
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "8px", textAlign: "center" }}>
                  <button
                    onClick={handleAvatarClick}
                    style={{
                      background: "#2563eb",
                      border: "none",
                      color: "white",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px"
                    }}
                  >
                    <FaCamera /> Upload Custom Photo
                  </button>
                </div>
              </div>
            )}
            <span className="customer-id-badge">ID: CUST-{user.userId ? String(user.userId).padStart(4, '0') : "0000"}</span>
            <p className="email-text">{user.email}</p>
          </div>

          <hr className="divider" />

          {/* Quick Security Section */}
          <div className="sidebar-security-section">
            <h3>{t('account_settings')}</h3>
            <button className="change-pass-btn" onClick={() => setPasswordModalOpen(true)} style={{ marginBottom: "15px" }}>
              <FaLock className="btn-icon" /> {t('change_password')}
            </button>
            <div className="two-factor-control" style={{ borderTop: "1px solid #f1f5f9", paddingTop: "15px", marginTop: "10px" }}>
              <h4 style={{ fontSize: "12px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                <FaShieldAlt style={{ color: "#2563eb" }} /> 2-Step Verification
              </h4>
              {user.isTwoFactorEnabled ? (
                <div>
                  <span className="status-badge enabled" style={{ display: "inline-flex", background: "#dcfce7", color: "#15803d", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "750", marginBottom: "8px" }}>
                    <FaCheck style={{ marginRight: "4px" }} /> ENABLED
                  </span>
                  <button className="change-pass-btn" onClick={handleDisable2Fa} disabled={loading2fa} style={{ background: "#fee2e2", color: "#b91c1c", border: "1px solid #fca5a5" }}>
                    Disable 2FA
                  </button>
                </div>
              ) : (
                <div>
                  <span className="status-badge disabled" style={{ display: "inline-flex", background: "#fee2e2", color: "#b91c1c", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "750", marginBottom: "8px" }}>
                    <FaLock style={{ marginRight: "4px" }} /> DISABLED
                  </span>
                  <button className="change-pass-btn" onClick={handleStart2FaSetup} disabled={loading2fa}>
                    Enable 2FA
                  </button>
                </div>
              )}
            </div>
          </div>

          <hr className="divider" />

          {/* Recent Activity Section */}
          <div className="recent-activity-section">
            <h3>
              <FaHistory className="section-title-icon" /> {t('recent_activity')}
            </h3>
            <div className="timeline">
              <div className="timeline-item">
                <div className="timeline-icon"></div>
                <div className="timeline-content">
                  <p className="activity-title">{t('claim_submitted')}</p>
                  <p className="activity-time">{t('yesterday')}, 14:24</p>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-icon"></div>
                <div className="timeline-content">
                  <p className="activity-title">{t('profile_updated')}</p>
                  <p className="activity-time">{t('days_ago')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Details cards */}
        <div className="profile-details-cards">
          {/* Card 1: Personal Information */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaUser className="section-icon text-blue" /> {t('personal_info')}
            </h2>
            <div className="card-grid">
              <div className="form-group-profile">
                <label>{t('customer_id')}</label>
                <input
                  type="text"
                  value={user.userId ? `CUST-${String(user.userId).padStart(4, '0')}` : "Loading..."}
                  readOnly
                  className="readonly-input disabled-bg font-mono"
                />
              </div>

              <div className="form-group-profile">
                <label>{t('full_name')}</label>
                <input
                  type="text"
                  name="fullName"
                  value={user.fullName}
                  onChange={handleUserChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('email_address')}</label>
                <input type="email" value={user.email} readOnly className="readonly-input disabled-bg" />
              </div>

              <div className="form-group-profile">
                <label>{t('mobile_number')}</label>
                <input
                  type="text"
                  name="phone"
                  value={user.phone}
                  onChange={handleUserChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('dob')}</label>
                <input
                  type="date"
                  name="dob"
                  value={extraInfo.dob}
                  onChange={handleExtraChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('gender')}</label>
                {editing ? (
                  <select
                    name="gender"
                    value={extraInfo.gender}
                    onChange={handleExtraChange}
                    className="editable-input"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <input type="text" value={extraInfo.gender} readOnly className="readonly-input" />
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Address Information */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaMapMarkerAlt className="section-icon text-orange" /> {t('address_details')}
            </h2>
            <div className="card-grid">
              <div className="form-group-profile full-width-field">
                <label>{t('street_address')}</label>
                <input
                  type="text"
                  name="street"
                  value={extraInfo.street}
                  onChange={handleExtraChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('city')}</label>
                <input
                  type="text"
                  name="city"
                  value={extraInfo.city}
                  onChange={handleExtraChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('state')}</label>
                <input
                  type="text"
                  name="state"
                  value={extraInfo.state}
                  onChange={handleExtraChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>{t('pin_code')}</label>
                <input
                  type="text"
                  name="pinCode"
                  value={extraInfo.pinCode}
                  onChange={handleExtraChange}
                  readOnly={!editing}
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>
            </div>
          </div>

          {/* Card 2.5: Bank Details Section */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaShieldAlt className="section-icon text-green" style={{ color: "#2563eb" }} /> Bank Account Information
            </h2>
            <div className="card-grid">
              <div className="form-group-profile">
                <label>Bank Name</label>
                <input
                  type="text"
                  name="bankName"
                  value={user.bankName || ""}
                  onChange={handleUserChange}
                  readOnly={!editing}
                  placeholder="Enter Bank Name"
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>Account Number</label>
                <input
                  type="text"
                  name="bankAccountNumber"
                  value={user.bankAccountNumber || ""}
                  onChange={handleUserChange}
                  readOnly={!editing}
                  placeholder="Enter Account Number"
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>

              <div className="form-group-profile">
                <label>IFSC Code</label>
                <input
                  type="text"
                  name="bankIfsc"
                  value={user.bankIfsc || ""}
                  onChange={handleUserChange}
                  readOnly={!editing}
                  placeholder="Enter IFSC Code"
                  className={editing ? "editable-input" : "readonly-input"}
                />
              </div>
            </div>
          </div>

          {/* Card 2.7: KYC Verification Section */}
          <div className="details-card animate-fade-in" style={{ borderLeft: user.kycStatus === "Approved" ? "5px solid #10b981" : user.kycStatus === "Pending" ? "5px solid #f59e0b" : "5px solid #ef4444" }}>
            <h2 className="card-title">
              <FaUser className="section-icon" style={{ color: "#4f46e5" }} /> KYC Verification
            </h2>
            <div className="kyc-panel" style={{ padding: "10px 0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px" }}>
                <span>KYC Verification Status:</span>
                <span className="status-badge" style={{ 
                  background: user.kycStatus === "Approved" ? "#dcfce7" : user.kycStatus === "Pending" ? "#fef3c7" : "#fee2e2",
                  color: user.kycStatus === "Approved" ? "#15803d" : user.kycStatus === "Pending" ? "#b45309" : "#b91c1c",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontWeight: "750",
                  fontSize: "12.5px"
                }}>
                  {user.kycStatus === "Approved" ? "VERIFIED ✅" : user.kycStatus === "Pending" ? "PENDING REVIEW ⏳" : user.kycStatus === "Rejected" ? "REJECTED ❌" : "INCOMPLETE ⚠️"}
                </span>
              </div>

              {user.kycStatus === "Rejected" && kycDetails && (
                <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", padding: "15px", borderRadius: "8px", color: "#b91c1c", marginBottom: "15px", fontSize: "13.5px" }}>
                  <strong>Rejection Reason:</strong> {kycDetails.remarks || "No remarks provided."}
                </div>
              )}

              {(user.kycStatus === "None" || user.kycStatus === "Rejected" || !user.kycStatus) && (
                <form onSubmit={handleKycSubmit} style={{ background: "#f8fafc", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                  <h3 style={{ fontSize: "14px", fontWeight: "700", marginBottom: "15px", color: "#1e293b" }}>Submit Identity Documents</h3>
                  <div className="card-grid" style={{ gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
                    <div className="form-group-profile">
                      <label>Aadhaar Number</label>
                      <input
                        type="text"
                        id="aadhaarNumber"
                        placeholder="Enter 12-digit Aadhaar"
                        maxLength="12"
                        className="editable-input"
                        style={{ width: "100%" }}
                        required
                      />
                    </div>

                    <div className="form-group-profile">
                      <label>PAN Number</label>
                      <input
                        type="text"
                        id="panNumber"
                        placeholder="Enter 10-character PAN"
                        maxLength="10"
                        className="editable-input"
                        style={{ width: "100%" }}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group-profile" style={{ marginTop: "15px" }}>
                    <label>Upload Document Scan (Aadhaar/PAN Copy)</label>
                    <input type="file" id="kycFile" accept="image/*,application/pdf" className="editable-input" style={{ width: "100%", padding: "8px" }} required />
                  </div>

                  <button type="submit" className="change-pass-btn" style={{ marginTop: "20px", width: "100%", background: "#2563eb", border: "none", color: "white", padding: "12px", borderRadius: "8px", fontWeight: "700", cursor: "pointer" }}>
                    Submit KYC documents
                  </button>
                </form>
              )}

              {user.kycStatus === "Pending" && (
                <div style={{ background: "#fef3c7", border: "1px solid #fde68a", padding: "20px", borderRadius: "8px", fontSize: "14px", color: "#92400e", fontWeight: "600", lineHeight: "1.5" }}>
                  Your KYC has been submitted successfully. Please wait for the administrator to verify your documents.
                </div>
              )}

              {user.kycStatus === "Approved" && (
                <div style={{ background: "#dcfce7", border: "1px solid #bbf7d0", padding: "20px", borderRadius: "8px", fontSize: "14px", color: "#166534", fontWeight: "600" }}>
                  Congratulations! Your identity has been fully verified. You can now submit claims and manage policies without restriction.
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Insurance Details */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaShieldAlt className="section-icon text-green" /> {t('insurance_details')}
            </h2>
            <div className="card-grid">
              <div className="form-group-profile">
                <label>{t('policy_number')}</label>
                <input type="text" value="POL-983742" readOnly className="readonly-input disabled-bg font-mono" />
              </div>

              <div className="form-group-profile">
                <label>{t('policy_type')}</label>
                <input type="text" value="Health Insurance" readOnly className="readonly-input disabled-bg" />
              </div>

              <div className="form-group-profile">
                <label>{t('policy_status')}</label>
                <div className="badge-container">
                  <span className="status-badge active-badge">{t('active')}</span>
                </div>
              </div>

              <div className="form-group-profile">
                <label>{t('coverage_amount')}</label>
                <input type="text" value="$500,000" readOnly className="readonly-input disabled-bg" />
              </div>

              <div className="form-group-profile">
                <label>{t('policy_expiry')}</label>
                <input type="text" value="2028-12-31" readOnly className="readonly-input disabled-bg" />
              </div>
            </div>
          </div>

          {/* Card 4: Documents Section */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaFileAlt className="section-icon text-indigo" /> {t('uploaded_docs')}
            </h2>
            <div className="document-list">
              {[
                { name: "Aadhaar.pdf", size: "1.2 MB" },
                { name: "PAN.pdf", size: "850 KB" },
                { name: "Policy.pdf", size: "2.4 MB" }
              ].map((doc, idx) => (
                <div key={idx} className="document-item">
                  <div className="doc-info-block">
                    <FaFilePdf className="pdf-icon" />
                    <div>
                      <p className="doc-name">{doc.name}</p>
                      <p className="doc-size">{doc.size}</p>
                    </div>
                  </div>
                  <div className="doc-actions">
                    <button className="doc-btn view-btn" onClick={() => handleViewDoc(doc.name)} title="View File">
                      <FaEye /> {t('view')}
                    </button>
                    <button className="doc-btn download-btn" onClick={() => handleDownloadDoc(doc.name)} title="Download File">
                      <FaDownload /> {t('download')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 5: Notification Preferences */}
          <div className="details-card animate-fade-in">
            <h2 className="card-title">
              <FaBell className="section-icon text-purple" /> {t('notif_prefs')}
            </h2>
            <div className="preferences-list">
              <div className="preference-item">
                <div>
                  <p className="pref-title">{t('email_alerts')}</p>
                  <p className="pref-desc">{t('email_alerts_desc')}</p>
                </div>
                <button
                  className={`toggle-switch ${extraInfo.emailAlerts ? "active" : ""} ${!editing ? "disabled" : ""}`}
                  onClick={() => handleToggle("emailAlerts")}
                >
                  <span className="toggle-slider"></span>
                </button>
              </div>

              <div className="preference-item">
                <div>
                  <p className="pref-title">{t('sms_alerts')}</p>
                  <p className="pref-desc">{t('sms_alerts_desc')}</p>
                </div>
                <button
                  className={`toggle-switch ${extraInfo.smsAlerts ? "active" : ""} ${!editing ? "disabled" : ""}`}
                  onClick={() => handleToggle("smsAlerts")}
                >
                  <span className="toggle-slider"></span>
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons Panel */}
          <div className="action-buttons-panel">
            {!editing ? (
              <button className="profile-action-btn edit-profile-btn" onClick={() => setEditing(true)}>
                <FaEdit className="btn-icon" /> {t('edit_profile')}
              </button>
            ) : (
              <>
                <button className="profile-action-btn cancel-btn" onClick={() => { setEditing(false); loadProfile(); }}>
                  {t('cancel')}
                </button>
                <button className="profile-action-btn save-changes-btn" onClick={saveProfile}>
                  <FaSave className="btn-icon" /> {t('save_changes')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {passwordModalOpen && (
        <div className="profile-modal-overlay">
          <div className="profile-modal-card">
            <div className="modal-header">
              <h2>{t('change_password')}</h2>
              <button className="close-modal-btn" onClick={() => setPasswordModalOpen(false)}>
                <FaTimes />
              </button>
            </div>
            <form onSubmit={handlePasswordChangeSubmit}>
              <div className="form-group-profile">
                <label>{t('old_password')}</label>
                <input
                  type="password"
                  placeholder="Enter current password"
                  value={passwordForm.oldPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                  required
                />
              </div>
              <div className="form-group-profile">
                <label>{t('new_password')}</label>
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  required
                />
              </div>
              <div className="form-group-profile">
                <label>{t('confirm_password')}</label>
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="modal-btn-cancel" onClick={() => setPasswordModalOpen(false)}>
                  {t('cancel')}
                </button>
                <button type="submit" className="modal-btn-save">
                  {t('update_password')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2FA Setup Modal */}
      {setupStep === 1 && (
        <div className="profile-modal-overlay">
          <div className="profile-modal-card" style={{ maxWidth: "440px" }}>
            <div className="modal-header">
              <h2>Setup 2-Step Verification</h2>
              <button className="close-modal-btn" onClick={() => setSetupStep(0)}>
                <FaTimes />
              </button>
            </div>
            <div className="setup-wizard-body" style={{ padding: "10px" }}>
              <p style={{ fontSize: "13.5px", color: "#475569", marginBottom: "15px" }}>
                1. Scan this QR code in your Google Authenticator app:
              </p>
              <div style={{ textAlign: "center", marginBottom: "15px", background: "#f8fafc", padding: "15px", borderRadius: "8px" }}>
                <img src={qrCodeUrl} alt="QR Code" style={{ width: "160px", height: "160px" }} />
                <div style={{ marginTop: "10px", fontSize: "12.5px", color: "#64748b" }}>
                  Or enter key manually: <code style={{ display: "block", fontWeight: "700", color: "#0f172a", marginTop: "4px", background: "#e2e8f0", padding: "4px", borderRadius: "4px" }}>{secretKey}</code>
                </div>
              </div>
              <p style={{ fontSize: "13.5px", color: "#475569", marginBottom: "10px" }}>
                2. Enter the 6-digit verification code from the app:
              </p>
              <form onSubmit={handleVerifyAndEnable2Fa}>
                <input
                  type="text"
                  placeholder="000 000"
                  maxLength="6"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                  style={{
                    width: "100%",
                    padding: "12px",
                    fontSize: "22px",
                    textAlign: "center",
                    letterSpacing: "4px",
                    fontWeight: "bold",
                    borderRadius: "8px",
                    border: "2.5px solid #2563eb",
                    marginBottom: "15px",
                    outline: "none"
                  }}
                  required
                />
                <div className="modal-actions">
                  <button type="button" className="modal-btn-cancel" onClick={() => setSetupStep(0)}>
                    Cancel
                  </button>
                  <button type="submit" className="modal-btn-save" disabled={loading2fa}>
                    {loading2fa ? "Activating..." : "Verify & Activate"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Document View Preview Modal */}
      {previewDoc && (
        <div className="profile-modal-overlay">
          <div className="profile-modal-card doc-preview-card">
            <div className="modal-header">
              <h2>{t('doc_viewer')}: {previewDoc}</h2>
              <button className="close-modal-btn" onClick={() => setPreviewDoc(null)}>
                <FaTimes />
              </button>
            </div>
            <div className="doc-preview-body">
              <div className="mock-pdf-file">
                <FaFilePdf className="huge-pdf-icon" />
                <h3>{previewDoc}</h3>
                <span className="file-verified-badge"><FaCheck /> {t('verified_doc')}</span>
                <div className="mock-lines">
                  <div className="line long"></div>
                  <div className="line medium"></div>
                  <div className="line short"></div>
                  <div className="line long"></div>
                  <div className="line medium"></div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="modal-btn-cancel" onClick={() => setPreviewDoc(null)}>
                {t('close')}
              </button>
              <button className="modal-btn-save" onClick={() => handleDownloadDoc(previewDoc)}>
                <FaDownload /> {t('download')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;