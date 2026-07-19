import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";
import * as AuthService from "../../services/AuthService";

function Register() {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirmPassword: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const videoRef = React.useRef(null);
  const streamRef = React.useRef(null);
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [faceStatus, setFaceStatus] = useState("Camera Offline");
  const [faceLoading, setFaceLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  React.useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setFaceStatus("Initializing Biometric Camera...");
      setFaceLoading(true);
      setCameraActive(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" }
      });
      
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
      setFaceStatus("Camera Active. Point your face at the camera and click Capture.");
    } catch (err) {
      console.error(err);
      setFaceStatus("Unable to access camera. Please check permissions.");
    } finally {
      setFaceLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleFaceScan = async () => {
    if (!videoRef.current) return;
    
    setFaceLoading(true);
    setFaceStatus("Loading Face Detection Models...");

    try {
      const faceapi = window.faceapi;
      if (!faceapi) {
        throw new Error("Face API library failed to load.");
      }

      const MODEL_URL = process.env.PUBLIC_URL + '/models';
      await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

      setFaceStatus("Detecting face and mapping landmarks...");

      const detection = await faceapi
        .detectSingleFace(videoRef.current)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        setFaceStatus("No face detected. Please position your face clearly in the frame.");
        setFaceLoading(false);
        return;
      }

      const descriptor = Array.from(detection.descriptor);
      setFaceDescriptor(JSON.stringify(descriptor));
      setFaceStatus("Face Biometrics Captured Successfully!");
      stopCamera();
    } catch (err) {
      console.error(err);
      setFaceStatus("Scanning failed: " + err.message);
    } finally {
      setFaceLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const validate = () => {

    let error = {};

    if (!form.fullName.trim())
      error.fullName = "Full Name is required";

    if (!form.email.trim())
      error.email = "Email is required";
    else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(form.email)
    )
      error.email = "Invalid Email";

    if (!form.phone.trim())
      error.phone = "Phone Number is required";

    if (!form.address.trim())
      error.address = "Address is required";

    if (!form.password)
      error.password = "Password is required";

    if (!form.confirmPassword)
      error.confirmPassword = "Confirm Password is required";

    if (
      form.password &&
      form.confirmPassword &&
      form.password !== form.confirmPassword
    ) {
      error.confirmPassword = "Passwords do not match";
    }

    if (!faceDescriptor) {
      error.face = "Biometric Face ID registration is required";
      alert("Biometric Face ID registration is required. Please scan your face first.");
    }

    setErrors(error);

    return Object.keys(error).length === 0;
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (!validate()) return;

    setLoading(true);

    try {

      const data = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        password: form.password,
        faceDescriptor: faceDescriptor
      };

      await AuthService.register(data);

      alert("Registration Successful");

      navigate("/login");

    }
    catch (err) {

      alert(
        err.response?.data?.message ||
        "Registration Failed"
      );

    }

    setLoading(false);

  };

  return (

    <div className="register-page">

      <div className="register-card">

        <h1>Create Account</h1>

        <p>Join Smart Insurance Claim System</p>

        <form onSubmit={handleSubmit}>

          <div className="form-group">

            <label>Full Name</label>

            <input
              type="text"
              name="fullName"
              autoComplete="name"
              placeholder="Enter Full Name"
              value={form.fullName}
              onChange={handleChange}
            />

            {errors.fullName && <small>{errors.fullName}</small>}

          </div>

          <div className="form-group">

            <label>Email</label>

            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter Email"
              value={form.email}
              onChange={handleChange}
            />

            {errors.email && <small>{errors.email}</small>}

          </div>

          <div className="form-group">

            <label>Phone Number</label>

            <input
              type="text"
              name="phone"
              autoComplete="tel"
              placeholder="Enter Phone Number"
              value={form.phone}
              onChange={handleChange}
            />

            {errors.phone && <small>{errors.phone}</small>}

          </div>

          <div className="form-group">

            <label>Address</label>

            <input
              type="text"
              name="address"
              autoComplete="street-address"
              placeholder="Enter Address"
              value={form.address}
              onChange={handleChange}
            />

            {errors.address && <small>{errors.address}</small>}

          </div>

          <div className="form-group">

            <label>Password</label>

            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              placeholder="Enter Password"
              value={form.password}
              onChange={handleChange}
            />

            {errors.password && <small>{errors.password}</small>}

          </div>

          <div className="form-group">

            <label>Confirm Password</label>

            <input
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Confirm Password"
              value={form.confirmPassword}
              onChange={handleChange}
            />

            {errors.confirmPassword && <small>{errors.confirmPassword}</small>}

          </div>

          <div className="form-group biometric-setup-group" style={{ marginTop: '25px', marginBottom: '25px', padding: '15px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '14px', border: '1.5px dashed rgba(255, 255, 255, 0.2)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ffffff' }}>
              Biometric Registration
            </label>
            <p style={{ fontSize: '12.5px', color: 'rgba(255, 255, 255, 0.7)', textAlign: 'left', marginBottom: '12px' }}>
              We require a Face ID biometric scan to secure your account. Raw images are never saved permanently.
            </p>

            {cameraActive ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '180px', height: '180px', borderRadius: '50%', overflow: 'hidden', border: '3px solid #2563eb', background: '#000', position: 'relative' }}>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                  />
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: '2px solid rgba(37, 99, 235, 0.5)', borderRadius: '50%', pointerEvents: 'none', boxSizing: 'border-box' }}></div>
                </div>
                
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={handleFaceScan}
                    disabled={faceLoading}
                    style={{ padding: '8px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
                  >
                    {faceLoading ? "Scanning..." : "Capture Face"}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    style={{ padding: '8px 16px', background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                {faceDescriptor ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontWeight: 'bold', fontSize: '14px', margin: '10px 0' }}>
                    <span style={{ fontSize: '20px' }}>✓</span> Face Registered Successfully
                  </div>
                ) : (
                  <div style={{ fontSize: '13px', color: '#ef4444', fontWeight: 'bold', margin: '10px 0' }}>
                    ⚠ Face Scan Required
                  </div>
                )}
                <button
                  type="button"
                  onClick={startCamera}
                  style={{ padding: '10px 20px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {faceDescriptor ? "Re-scan Face ID" : "Scan Face ID"}
                </button>
              </div>
            )}

            <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px', color: faceDescriptor ? '#10b981' : 'rgba(255, 255, 255, 0.6)', fontWeight: '600' }}>
              {faceStatus}
            </div>
            {errors.face && <small style={{ display: 'block', color: '#ef4444', marginTop: '6px', fontSize: '12px', textAlign: 'center' }}>{errors.face}</small>}
          </div>

          <div className="checkbox">

            <input
              type="checkbox"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
            />

            Show Password

          </div>

          <button
            className="register-btn"
            type="submit"
            disabled={loading}
          >
            {loading ? "Registering..." : "Register"}
          </button>

        </form>

        <div className="login-link">

          Already have an account?

          <Link to="/login">
            Login
          </Link>

        </div>

      </div>

    </div>

  );

}

export default Register;