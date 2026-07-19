import React, { useEffect, useState } from "react";
import "./Policies.css";
import * as ClaimService from "../../services/ClaimService";

function Policies() {
  const [policies, setPolicies] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [renewPolicy, setRenewPolicy] = useState(null);
  const [renewSuccess, setRenewSuccess] = useState(false);
  
  // Scoped Policy Enrollment
  const loggedUser = JSON.parse(localStorage.getItem("user")) || {};
  const userId = loggedUser.userId;
  const [enrolledIds, setEnrolledIds] = useState([]);

  useEffect(() => {
    loadPolicies();
    if (userId) {
      const saved = JSON.parse(localStorage.getItem(`enrolled_policies_user_${userId}`)) || [];
      setEnrolledIds(saved);
    }
  }, [userId]);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const response = await ClaimService.getPolicies();
      setPolicies(response.data);
    } catch (err) {
      console.error("Failed to load policies:", err);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type) => {
    switch (type?.toLowerCase()) {
      case "health":
        return "🏥";
      case "auto":
      case "vehicle":
        return "🚗";
      case "property":
      case "home":
        return "🏠";
      case "life":
        return "❤️";
      case "travel":
        return "✈️";
      case "cyber":
        return "🛡️";
      case "business":
        return "💼";
      default:
        return "📄";
    }
  };

  const getColorTheme = (type) => {
    switch (type?.toLowerCase()) {
      case "health":
        return "#10b981"; // Emerald
      case "auto":
      case "vehicle":
        return "#3b82f6"; // Blue
      case "property":
      case "home":
        return "#8b5cf6"; // Violet
      case "life":
        return "#ef4444"; // Red
      case "travel":
        return "#f59e0b"; // Amber
      case "cyber":
        return "#06b6d4"; // Cyan
      case "business":
        return "#f97316"; // Orange
      default:
        return "#64748b"; // Slate
    }
  };

  const handleRenewSubmit = (e) => {
    e.preventDefault();
    setRenewSuccess(true);
    setTimeout(() => {
      setRenewSuccess(false);
      const policyId = renewPolicy?.policyId;
      const isAlreadyEnrolled = enrolledIds.includes(policyId);
      
      let updatedEnrolled = [...enrolledIds];
      if (!isAlreadyEnrolled) {
        updatedEnrolled.push(policyId);
        setEnrolledIds(updatedEnrolled);
        localStorage.setItem(`enrolled_policies_user_${userId}`, JSON.stringify(updatedEnrolled));
      }

      setRenewPolicy(null);
      alert(
        isAlreadyEnrolled 
          ? `Policy ${renewPolicy?.policyName} has been successfully renewed!` 
          : `Congratulations! You have enrolled in ${renewPolicy?.policyName} cover.`
      );
    }, 1500);
  };

  const filteredPolicies = policies.filter((policy) => {
    const name = policy.policyName || "";
    const type = policy.policyType || "";
    const isActive = (policy.status || "Active").toLowerCase() === "active";
    return (
      isActive &&
      (name.toLowerCase().includes(search.toLowerCase()) ||
       type.toLowerCase().includes(search.toLowerCase()))
    );
  });

  return (
    <div className="policies-page animate-fade-in">
      <div className="policies-banner-header">
        <h1>Explore Protection Policies</h1>
        <p className="subtitle">
          Secure your future with our curated premium insurance covers
        </p>

        <div className="search-container">
          <input
            className="policies-search-box"
            type="text"
            placeholder="🔍 Search policies by name or category (e.g. Health, Cyber)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "60px", fontSize: "18px", color: "#475569" }}>
          Fetching active policies...
        </div>
      ) : (
        <div className="policy-grid">
          {filteredPolicies.length === 0 ? (
            <div className="no-policies-box">
              <h2>No Policies Found</h2>
              <p>We couldn't find any policy matching "{search}".</p>
            </div>
          ) : (
            filteredPolicies.map((policy) => {
              const themeColor = getColorTheme(policy.policyType);
              const isEnrolled = enrolledIds.includes(policy.policyId);

              return (
                <div
                  className="policy-card"
                  key={policy.policyId}
                  style={{ borderBottom: `6px solid ${themeColor}` }}
                >
                  <div
                    className="policy-icon"
                    style={{
                      background: `linear-gradient(135deg, ${themeColor}, ${themeColor}dd)`,
                      boxShadow: `0 8px 20px ${themeColor}40`
                    }}
                  >
                    {getIcon(policy.policyType)}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="policy-category-badge" style={{ backgroundColor: `${themeColor}15`, color: themeColor }}>
                      {policy.policyType}
                    </span>
                    {isEnrolled && (
                      <span style={{ fontSize: "12px", background: "#dcfce7", color: "#15803d", padding: "4px 8px", borderRadius: "12px", fontWeight: "750" }}>
                        ✓ Active Cover
                      </span>
                    )}
                  </div>

                  <h2>{policy.policyName}</h2>
                  <p className="policy-desc-short">{policy.description}</p>

                  <div className="policy-highlights">
                    <div className="highlight-item">
                      <span className="label">Coverage</span>
                      <strong className="val">₹{policy.coverageAmount?.toLocaleString()}</strong>
                    </div>
                    <div className="highlight-item">
                      <span className="label">Premium</span>
                      <strong className="val">₹{policy.premium?.toLocaleString()}/mo</strong>
                    </div>
                  </div>

                  <div className="policy-buttons">
                    <button
                      onClick={() => setSelectedPolicy(policy)}
                      style={{ background: "#f1f5f9", color: "#1e293b" }}
                    >
                      View Details
                    </button>
                    <button
                      className="renew-btn"
                      onClick={() => setRenewPolicy(policy)}
                      style={{
                        background: isEnrolled 
                          ? `linear-gradient(135deg, ${themeColor}, ${themeColor}dd)`
                          : `linear-gradient(135deg, #1e3a8a, #3b82f6)`,
                        boxShadow: `0 6px 15px ${themeColor}30`
                      }}
                    >
                      {isEnrolled ? "Renew" : "Enroll Now"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* POLICY DETAILS MODAL */}
      {selectedPolicy && (() => {
        const isEnrolled = enrolledIds.includes(selectedPolicy.policyId);
        return (
          <div className="modal-overlay" onClick={() => setSelectedPolicy(null)}>
            <div className="modal-content premium-modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close-btn" onClick={() => setSelectedPolicy(null)}>
                &times;
              </button>
              <div className="modal-header-banner" style={{ background: `linear-gradient(135deg, ${getColorTheme(selectedPolicy.policyType)}, #1e3a8a)` }}>
                <div className="modal-header-icon">{getIcon(selectedPolicy.policyType)}</div>
                <h2>{selectedPolicy.policyName}</h2>
                <span className="category-pill">{selectedPolicy.policyType} Category</span>
              </div>
              <div className="modal-body">
                <p className="full-desc">{selectedPolicy.description}</p>
                
                <div className="modal-grid-stats">
                  <div className="stat-card">
                    <span className="stat-lbl">Maximum Coverage</span>
                    <span className="stat-val" style={{ color: getColorTheme(selectedPolicy.policyType) }}>
                      ₹{selectedPolicy.coverageAmount?.toLocaleString()}
                    </span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-lbl">Monthly Premium</span>
                    <span className="stat-val" style={{ color: "#10b981" }}>
                      ₹{selectedPolicy.premium?.toLocaleString()}
                    </span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-lbl">Term Duration</span>
                    <span className="stat-val">1 Year (Renewable)</span>
                  </div>
                  <div className="stat-card">
                    <span className="stat-lbl">Enrollment Status</span>
                    <span className="stat-val badge-active" style={{ 
                      color: isEnrolled ? "#10b981" : "#ef4444", 
                      background: isEnrolled ? "#10b98115" : "#ef444415" 
                    }}>
                      {isEnrolled ? "Enrolled Cover" : "Not Enrolled"}
                    </span>
                  </div>
                </div>

                <div className="modal-features-section">
                  <h3>Included Coverages</h3>
                  <ul>
                    <li>✅ Immediate Cashless Settlements</li>
                    <li>✅ No Copay Deductibles</li>
                    <li>✅ 24/7 Priority Claims Desk Access</li>
                    <li>✅ Global Coverage Limits</li>
                  </ul>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-secondary" onClick={() => setSelectedPolicy(null)}>
                  Close
                </button>
                <button
                  className="btn-primary"
                  style={{ background: isEnrolled ? getColorTheme(selectedPolicy.policyType) : "#1e3a8a" }}
                  onClick={() => {
                    setRenewPolicy(selectedPolicy);
                    setSelectedPolicy(null);
                  }}
                >
                  {isEnrolled ? "Renew Coverage" : "Enroll Now"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* RENEW / ENROLL PAYMENT MODAL */}
      {renewPolicy && (() => {
        const isEnrolled = enrolledIds.includes(renewPolicy.policyId);
        return (
          <div className="modal-overlay" onClick={() => setRenewPolicy(null)}>
            <div className="modal-content renew-modal-card animate-slide-up" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close-btn" onClick={() => setRenewPolicy(null)}>
                &times;
              </button>
              <h2>{isEnrolled ? `Renew Cover: ${renewPolicy.policyName}` : `Enroll in Cover: ${renewPolicy.policyName}`}</h2>
              <p style={{ color: "#64748b", marginBottom: "20px" }}>
                Complete the security payment authorization to activate your policy coverage term.
              </p>

              <form onSubmit={handleRenewSubmit}>
                <div className="renew-stats-row">
                  <div>
                    <span className="renew-label">{isEnrolled ? "New Expiry" : "Term Period"}</span>
                    <strong>{new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toLocaleDateString()}</strong>
                  </div>
                  <div>
                    <span className="renew-label">Total Premium Due</span>
                    <strong style={{ color: "#10b981" }}>₹{(renewPolicy.premium * 12)?.toLocaleString()}</strong>
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: "20px" }}>
                  <label>Card Number</label>
                  <input type="text" placeholder="XXXX XXXX XXXX XXXX" maxLength="19" required />
                </div>

                <div className="form-row-two" style={{ display: "flex", gap: "15px", marginTop: "15px" }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Expiry Date</label>
                    <input type="text" placeholder="MM/YY" maxLength="5" required />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>CVV</label>
                    <input type="password" placeholder="***" maxLength="3" required />
                  </div>
                </div>

                <button
                  type="submit"
                  className="confirm-renew-btn"
                  style={{
                    background: isEnrolled ? getColorTheme(renewPolicy.policyType) : "#1e3a8a",
                    marginTop: "25px",
                    width: "100%",
                    padding: "14px",
                    borderRadius: "10px",
                    color: "white",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "16px",
                    cursor: "pointer"
                  }}
                  disabled={renewSuccess}
                >
                  {renewSuccess ? "Authorizing Security Node..." : isEnrolled ? "Authorize Renewal Payment" : "Authorize Policy Enrollment"}
                </button>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default Policies;