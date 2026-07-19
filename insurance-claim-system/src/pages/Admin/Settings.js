import React, { useState, useEffect } from "react";
import * as AuthService from "../../services/AuthService";
import * as UserService from "../../services/UserService";
import { FaShieldAlt, FaQrcode, FaCheckCircle, FaLock, FaTimes } from "react-icons/fa";
import "./Settings.css";

function Settings() {
  const [email, setEmail] = useState("");
  const [is2FaEnabled, setIs2FaEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  // Setup Wizard State
  const [setupStep, setSetupStep] = useState(0); // 0 = Idle, 1 = Scan QR & Verify
  const [secretKey, setSecretKey] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await UserService.getProfile();
      setEmail(response.data.email);
      setIs2FaEnabled(response.data.isTwoFactorEnabled);
    } catch (error) {
      console.error("Failed to load user settings:", error);
    }
  };

  const handleStartSetup = async () => {
    setLoading(true);
    try {
      const response = await AuthService.setup2Fa({ email });
      setSecretKey(response.data.secret);
      setQrCodeUrl(response.data.qrCodeUrl);
      setSetupStep(1);
    } catch (error) {
      alert("Failed to start 2FA setup.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndEnable = async (e) => {
    e.preventDefault();
    if (!code.trim()) {
      alert("Please enter the verification code.");
      return;
    }
    setLoading(true);
    try {
      await AuthService.enable2Fa({
        email,
        secret: secretKey,
        code: code.trim()
      });
      alert("2-Step Verification enabled successfully!");
      setIs2FaEnabled(true);
      setSetupStep(0);
      setCode("");
      loadSettings();
    } catch (error) {
      alert(error.response?.data?.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2Fa = async () => {
    if (!window.confirm("Are you sure you want to disable 2-Step Verification? This will lower your account security.")) {
      return;
    }
    setLoading(true);
    try {
      await AuthService.disable2Fa({ email });
      alert("2-Step Verification disabled successfully.");
      setIs2FaEnabled(false);
      loadSettings();
    } catch (error) {
      alert("Failed to disable 2FA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-container animate-slide-in">
      <div className="settings-header">
        <h1>Account Settings</h1>
        <p>Manage your account security options and notifications.</p>
      </div>

      <div className="settings-grid">
        {/* Security & 2FA Card */}
        <div className="settings-card security-card">
          <div className="card-header">
            <div className="card-icon security-icon">
              <FaShieldAlt />
            </div>
            <div>
              <h2>Two-Step Verification (2FA)</h2>
              <p>Add an extra layer of security to your admin account using Google Authenticator.</p>
            </div>
          </div>

          <div className="security-status-bar">
            <span>Status:</span>
            {is2FaEnabled ? (
              <span className="status-badge enabled">
                <FaCheckCircle /> ACTIVE
              </span>
            ) : (
              <span className="status-badge disabled">
                <FaLock /> INACTIVE
              </span>
            )}
          </div>

          {setupStep === 0 && (
            <div className="action-section">
              {is2FaEnabled ? (
                <button className="btn-disable" onClick={handleDisable2Fa} disabled={loading}>
                  {loading ? "Processing..." : "Disable 2-Step Verification"}
                </button>
              ) : (
                <button className="btn-enable" onClick={handleStartSetup} disabled={loading}>
                  {loading ? "Loading..." : "Set Up 2-Step Verification"}
                </button>
              )}
            </div>
          )}

          {setupStep === 1 && (
            <div className="setup-wizard">
              <div className="setup-wizard-header">
                <h3>Two-Step Verification Setup</h3>
                <button className="btn-close" onClick={() => setSetupStep(0)}>
                  <FaTimes />
                </button>
              </div>

              <div className="setup-steps">
                <div className="step-item">
                  <div className="step-number">1</div>
                  <p>Scan this QR code using the Google Authenticator app on your phone:</p>
                </div>

                <div className="qr-container">
                  <img src={qrCodeUrl} alt="Google Authenticator QR Code" />
                  <div className="secret-display">
                    <span>Or enter key manually:</span>
                    <code>{secretKey}</code>
                  </div>
                </div>

                <div className="step-item" style={{ marginTop: "20px" }}>
                  <div className="step-number">2</div>
                  <p>Enter the 6-digit code generated by the app to activate:</p>
                </div>

                <form onSubmit={handleVerifyAndEnable} className="verify-setup-form">
                  <input
                    type="text"
                    placeholder="000 000"
                    maxLength="6"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    required
                  />
                  <div className="form-actions">
                    <button type="button" className="btn-cancel" onClick={() => setSetupStep(0)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn-submit" disabled={loading}>
                      {loading ? "Activating..." : "Verify & Activate"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Other settings mock */}
        <div className="settings-card general-card">
          <div className="card-header">
            <h2>Preference Settings</h2>
          </div>
          <div className="form-group-checkbox">
            <label className="checkbox-container">
              <input type="checkbox" defaultChecked />
              <span className="checkmark"></span>
              Enable Security Alerts Email
            </label>
          </div>
          <div className="form-group-checkbox">
            <label className="checkbox-container">
              <input type="checkbox" />
              <span className="checkmark"></span>
              Request password change every 90 days
            </label>
          </div>
          <button className="btn-save-pref">Save Preferences</button>
        </div>
      </div>
    </div>
  );
}

export default Settings;