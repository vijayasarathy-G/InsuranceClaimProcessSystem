import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import * as AuthService from "../../services/AuthService";
import { FaLock, FaShieldAlt, FaEnvelope, FaEye, FaEyeSlash, FaArrowLeft, FaKey } from "react-icons/fa";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  const [requires2Fa, setRequires2Fa] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [lockoutMessage, setLockoutMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30 - (Math.floor(Date.now() / 1000) % 30));
  const [showSetupQr, setShowSetupQr] = useState(false);

  const [requiresFaceVerify, setRequiresFaceVerify] = useState(false);
  const [faceVerifySuccess, setFaceVerifySuccess] = useState(false);
  const [faceVerifyLoading, setFaceVerifyLoading] = useState(false);
  const [faceScanStatus, setFaceScanStatus] = useState("Initializing Biometrics...");

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!requires2Fa) return;
    const timer = setInterval(() => {
      setSecondsLeft(30 - (Math.floor(Date.now() / 1000) % 30));
    }, 1000);
    return () => clearInterval(timer);
  }, [requires2Fa]);

  const faceAttemptsRef = useRef(0);
  const recognitionActiveRef = useRef(false);

  useEffect(() => {
    if (!requiresFaceVerify) {
      recognitionActiveRef.current = false;
      return;
    }
    
    let activeStream = null;
    faceAttemptsRef.current = 0;
    recognitionActiveRef.current = true;
    setFaceVerifyLoading(true);
    setFaceVerifySuccess(false);
    setFaceScanStatus("Initializing Biometric Camera...");
    
    navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: "user" } })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        activeStream = stream;
        streamRef.current = stream;
        setFaceScanStatus("Loading Face ID Models...");
        
        const loadAndStart = async () => {
          try {
            const faceapi = window.faceapi;
            if (!faceapi) throw new Error("Face API library failed to load.");

            const MODEL_URL = process.env.PUBLIC_URL + '/models';
            await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
            await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
            await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

            setFaceScanStatus("Camera active. Looking for face...");
            setFaceVerifyLoading(false);
            
            runDetectionLoop();
          } catch (e) {
            console.error(e);
            setFaceScanStatus("Failed to initialize Face ID models.");
            setFaceVerifyLoading(false);
          }
        };

        loadAndStart();
      })
      .catch(err => {
        console.error("Camera access denied or unavailable", err);
        setFaceScanStatus("Camera blocked or unavailable. Secure Scan Required.");
        setFaceVerifyLoading(false);
      });

    const runDetectionLoop = async () => {
      if (!recognitionActiveRef.current) return;

      const faceapi = window.faceapi;
      if (!faceapi || !videoRef.current || !streamRef.current) {
        setTimeout(runDetectionLoop, 1000);
        return;
      }

      try {
        const detections = await faceapi
          .detectAllFaces(videoRef.current)
          .withFaceLandmarks()
          .withFaceDescriptors();

        if (detections.length === 0) {
          setFaceScanStatus("No face detected. Please look at the camera.");
          setTimeout(runDetectionLoop, 1500);
          return;
        }

        if (detections.length > 1) {
          setFaceScanStatus("Multiple faces detected. Only one person should be in front of the camera.");
          setTimeout(runDetectionLoop, 1500);
          return;
        }

        const detection = detections[0];
        setFaceScanStatus("Matching biometric identity...");

        const liveDescriptor = Array.from(detection.descriptor);

        const response = await AuthService.verifyFace({
          email: email.trim(),
          liveDescriptor: liveDescriptor
        });

        // Match Success!
        setFaceVerifySuccess(true);
        setFaceScanStatus("Identity Verified! Logging in...");
        recognitionActiveRef.current = false;
        
        if (activeStream) {
          activeStream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }

        setTimeout(() => {
          localStorage.setItem("token", response.data.token);
          localStorage.setItem("role", response.data.role);
          localStorage.setItem("user", JSON.stringify(response.data));

          setRequiresFaceVerify(false);
          if (response.data.role === "Admin") {
            navigate("/admin/dashboard");
          } else {
            navigate("/dashboard");
          }
        }, 1500);

      } catch (err) {
        console.error(err);
        const errMsg = err.response?.data?.message || "Face verification failed.";
        
        if (err.response?.status === 400 && errMsg.includes("Face doesn't match")) {
          faceAttemptsRef.current += 1;
          const attemptsLeft = 3 - faceAttemptsRef.current;

          if (attemptsLeft <= 0) {
            setFaceScanStatus("Face doesn't match the registered user. Access Denied.");
            recognitionActiveRef.current = false;
            
            if (activeStream) {
              activeStream.getTracks().forEach(track => track.stop());
              streamRef.current = null;
            }

            setTimeout(() => {
              alert("Maximum face verification attempts exceeded. Access Denied.");
              setRequiresFaceVerify(false);
              setRequires2Fa(false);
            }, 2000);
          } else {
            setFaceScanStatus(`Face doesn't match the registered user. Access Denied. (${attemptsLeft} attempts remaining)`);
            setTimeout(runDetectionLoop, 3000);
          }
        } else {
          setFaceScanStatus(errMsg);
          setTimeout(runDetectionLoop, 2000);
        }
      }
    };

    return () => {
      recognitionActiveRef.current = false;
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [requiresFaceVerify, email, navigate]);

  const handleSimulatedFaceScan = () => {
    alert("Simulated bypass is disabled. True Face Recognition biometrics are enforced for secure authentication.");
  };

  const validate = () => {
    let error = {};

    if (!email.trim()) {
      error.email = "Email is required";
    } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) {
      error.email = "Invalid Email Address";
    }

    if (!password) {
      error.password = "Password is required";
    }

    setErrors(error);
    return Object.keys(error).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setLockoutMessage("");
    try {
      const response = await AuthService.login({ email: email.trim(), password });
      if (response.data.requiresTwoFactor) {
        setRequires2Fa(true);
      } else {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("role", response.data.role);
        localStorage.setItem("user", JSON.stringify(response.data));
        
        if (response.data.role === "Admin") {
          navigate("/admin/dashboard");
        } else {
          navigate("/dashboard");
        }
      }
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.message || "Invalid Email or Password";
      setErrors({ api: errMsg });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2Fa = async (e) => {
    e.preventDefault();
    if (!verificationCode.trim()) return;

    setLoading(true);
    try {
      const response = await AuthService.verify2Fa({
        email: email.trim(),
        code: verificationCode
      });

      if (response.data.otpVerified) {
        setRequires2Fa(false);
        setRequiresFaceVerify(true);
      }
    } catch (err) {
      console.error(err);
      const message = err.response?.data?.message || "Invalid or expired verification code.";
      if (err.response?.status === 423) {
        setLockoutMessage(message);
      } else {
        alert(message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (requiresFaceVerify) {
    return (
      <div className="login-page">
        <div className="background-glow-1"></div>
        <div className="background-glow-2"></div>
        <div className="login-card face-verify-card animate-fade-in">
          <div className="security-icon-container">
            <FaShieldAlt className="2fa-shield-icon" />
          </div>
          <div className="login-header">
            <h1>Biometric Face ID</h1>
            <p>Smart Shield Secure Facial Recognition System</p>
          </div>

          <div className="scanner-container">
            <div className={`scanner-circle ${faceVerifySuccess ? "success" : ""}`}>
              {/* WebRTC Video Stream */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="webcam-stream"
              />
              
              {/* Scan overlays */}
              <div className="scanner-grid"></div>
              <div className="scanner-line"></div>
              
              {/* Landmark Dots Overlay */}
              {!faceVerifySuccess && (
                <div className="landmark-dots">
                  <div className="dot dot-1"></div>
                  <div className="dot dot-2"></div>
                  <div className="dot dot-3"></div>
                  <div className="dot dot-4"></div>
                  <div className="dot dot-5"></div>
                  <div className="dot dot-6"></div>
                  <div className="dot dot-7"></div>
                  <div className="dot dot-8"></div>
                </div>
              )}

              {faceVerifySuccess && (
                <div className="success-overlay">
                  <div className="checkmark-circle">
                    <span className="checkmark-stem"></span>
                    <span className="checkmark-kick"></span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="scan-status-panel">
            <span className={`status-indicator ${faceVerifySuccess ? "success" : "scanning"}`}></span>
            <p className="scan-status-text">{faceScanStatus}</p>
          </div>

          {!faceVerifyLoading && (
            <div className="scan-actions" style={{ marginTop: "24px", textAlign: "center" }}>
              <button
                type="button"
                className="login-btn simulated-scan-btn"
                onClick={handleSimulatedFaceScan}
              >
                Perform Simulated Face ID Scan
              </button>
            </div>
          )}

          <div className="register-link" style={{ marginTop: "20px" }}>
            <button
              onClick={() => {
                setRequiresFaceVerify(false);
                setLockoutMessage("");
                setVerificationCode("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "#2563eb",
                cursor: "pointer",
                fontWeight: "700",
                fontSize: "14px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <FaArrowLeft /> Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (requires2Fa) {
    return (
      <div className="login-page">
        <div className="background-glow-1"></div>
        <div className="background-glow-2"></div>
        <div className="login-card two-fa-card animate-fade-in">
          <div className="security-icon-container">
            <FaShieldAlt className="2fa-shield-icon" />
          </div>
          <div className="login-header">
            <h1>2-Step Verification</h1>
            <p>Enter the 6-digit verification code from your Google Authenticator app.</p>
          </div>

          <form onSubmit={handleVerify2Fa}>
            <div className="form-group" style={{ position: "relative" }}>
              <FaKey style={{ position: "absolute", left: "15px", top: "18px", color: "#94a3b8", fontSize: "18px", zIndex: 10 }} />
              <input
                type="text"
                name="code"
                autoComplete="one-time-code"
                placeholder="000 000"
                maxLength="6"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                disabled={loading || !!lockoutMessage}
                style={{
                  textAlign: "center",
                  fontSize: "24px",
                  letterSpacing: "6px",
                  fontWeight: "bold",
                  padding: "12px 12px 12px 45px",
                  borderRadius: "12px",
                  border: "2px solid #3b82f6",
                  background: lockoutMessage ? "#f1f5f9" : "#fff",
                  outline: "none"
                }}
                required
              />
            </div>

            {lockoutMessage ? (
              <div style={{
                background: "#fef2f2",
                color: "#dc2626",
                padding: "12px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                textAlign: "center",
                marginTop: "15px"
              }}>
                {lockoutMessage}
              </div>
            ) : (
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: "600",
                color: "#64748b",
                marginTop: "15px"
              }}>
                <span className="refresh-dot" style={{
                  display: "inline-block",
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: secondsLeft < 10 ? "#ef4444" : "#10b981",
                  animation: "pulse 1.5s infinite"
                }}></span>
                Code refreshes in <strong style={{ color: "#1e293b" }}>{secondsLeft}s</strong>
              </div>
            )}

            {/* Show Setup QR Code Toggle Link */}
            <div style={{ marginTop: "18px", textAlign: "center" }}>
              <button
                type="button"
                onClick={() => setShowSetupQr(!showSetupQr)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2563eb",
                  cursor: "pointer",
                  fontWeight: "750",
                  fontSize: "13.5px",
                  textDecoration: "underline"
                }}
              >
                {showSetupQr ? "Hide QR Code Setup" : "Get QR Code / Manual Key"}
              </button>
            </div>

            {showSetupQr && (
              <div style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "15px",
                marginTop: "15px",
                textAlign: "center"
              }}>
                <p style={{ fontSize: "12px", color: "#475569", marginBottom: "10px", fontWeight: "600" }}>
                  Scan this QR code in Google Authenticator:
                </p>
                <img
                  src={
                    (email.trim().toLowerCase() === "vijayasarathyvijayasarathy36@gmail.com" || email.trim().toLowerCase() === "admin@insurance.com")
                      ? "https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=otpauth://totp/InsuranceClaimPortal:vijayasarathyvijayasarathy36@gmail.com?secret=7SDFF5YVKGU3YLLA%26issuer=InsuranceClaimPortal"
                      : email.trim().toLowerCase() === "vijayasarathy889@gmail.com"
                      ? "https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=otpauth://totp/InsuranceClaimPortal:vijayasarathy889@gmail.com?secret=3SQH6SXVK3USYLLA%26issuer=InsuranceClaimPortal"
                      : `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=otpauth://totp/InsuranceClaimPortal:${email}?secret=2SDFF5YVKEU3YLLA%26issuer=InsuranceClaimPortal`
                  }
                  alt="2FA QR Code"
                  style={{ width: "130px", height: "130px", margin: "0 auto", display: "block", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                />
                <div style={{ marginTop: "10px", fontSize: "11px", color: "#64748b" }}>
                  Manual key: <code style={{ display: "block", fontWeight: "750", color: "#0f172a", marginTop: "4px", background: "#e2e8f0", padding: "4px", borderRadius: "4px", letterSpacing: "0.5px" }}>
                    {(email.trim().toLowerCase() === "vijayasarathyvijayasarathy36@gmail.com" || email.trim().toLowerCase() === "admin@insurance.com")
                      ? "7SDFF5YVKGU3YLLA"
                      : email.trim().toLowerCase() === "vijayasarathy889@gmail.com"
                      ? "3SQH6SXVK3USYLLA"
                      : "2SDFF5YVKEU3YLLA"}
                  </code>
                </div>
              </div>
            )}

            <button
              className="login-btn"
              type="submit"
              disabled={loading || !!lockoutMessage}
              style={{ marginTop: "25px" }}
            >
              {loading ? "Verifying..." : "Verify & Login"}
            </button>
          </form>

          <div className="register-link" style={{ marginTop: "20px" }}>
            <button
              onClick={() => {
                setRequires2Fa(false);
                setRequiresFaceVerify(false);
                setLockoutMessage("");
                setVerificationCode("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "#2563eb",
                cursor: "pointer",
                fontWeight: "700",
                fontSize: "14px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <FaArrowLeft /> Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="background-glow-1"></div>
      <div className="background-glow-2"></div>
      
      <div className="login-container animate-fade-in">
        {/* Left Pane - Brand Showcase */}
        <div className="brand-pane">
          <div className="brand-overlay"></div>
          <div className="brand-content">
            <div className="brand-logo-glow">
              <FaShieldAlt className="shield-icon-brand" />
            </div>
            <h2>Smart Shield</h2>
            <p className="brand-tagline">Secure, Instant & Smart Insurance Claim System</p>
            
            <div className="brand-features">
              <div className="feature-item">
                <span className="feature-dot"></span>
                <span>AI-Powered Fraud Detection</span>
              </div>
              <div className="feature-item">
                <span className="feature-dot"></span>
                <span>2-Step Verification Security</span>
              </div>
              <div className="feature-item">
                <span className="feature-dot"></span>
                <span>Instant PDF Receipt Generation</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Pane - Form */}
        <div className="form-pane">
          <div className="login-header">
            <h1>Welcome Back</h1>
            <p>Please enter your credentials to log in</p>
          </div>

          {errors.api && (
            <div className="api-error-card">
              {errors.api}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <FaEnvelope className="input-icon" />
                <input
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="username email"
                  placeholder="Enter Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {errors.email && <small>{errors.email}</small>}
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <FaLock className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  id="password"
                  autoComplete="current-password"
                  placeholder="Enter Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {errors.password && <small>{errors.password}</small>}
            </div>

            <div className="login-options">
              <label className="remember-label">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={() => setRemember(!remember)}
                />
                Remember Me
              </label>
              <Link to="/forgot-password" className="forgot-link">Forgot Password?</Link>
            </div>

            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? "Verifying Identity..." : "Log In"}
            </button>
          </form>

          <div className="register-link">
            Don't have an account? <Link to="/register">Register</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;