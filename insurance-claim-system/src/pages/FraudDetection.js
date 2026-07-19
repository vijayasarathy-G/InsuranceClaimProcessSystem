import React, { useEffect, useState } from "react";
import API from "../services/api";
import "./FraudDetection.css";

function FraudDetection() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [remarksState, setRemarksState] = useState({});

  useEffect(() => {
    loadFraudRecords();
  }, []);

  const loadFraudRecords = async () => {
    setLoading(true);
    try {
      const response = await API.get("/FraudDetection");
      // Ensure records list newest first by using submittedOn
      const sorted = response.data.sort((a, b) => b.fraudId - a.fraudId);
      setRecords(sorted);
    } catch (error) {
      console.error("Error loading fraud records:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (fraudId, actionStatus) => {
    const remark = remarksState[fraudId]?.trim() || `Marked as ${actionStatus}`;
    try {
      await API.post(`/FraudDetection/action/${fraudId}`, {
        fraudStatus: actionStatus,
        remarks: remark
      });
      // Clear specific remark
      setRemarksState((prev) => ({
        ...prev,
        [fraudId]: ""
      }));
      // Reload records to reflect updates
      loadFraudRecords();
    } catch (err) {
      console.error("Error applying fraud action:", err);
      alert("Failed to apply fraud action. Please check logs.");
    }
  };

  const handleRemarkChange = (fraudId, value) => {
    setRemarksState((prev) => ({
      ...prev,
      [fraudId]: value
    }));
  };

  // Metric Computations
  const totalEvaluated = records.length;
  const highRiskCount = records.filter((r) => r.riskScore >= 70).length;
  const genuineCount = records.filter((r) => r.fraudStatus === "Genuine").length;
  const blockedCount = records.filter((r) => r.fraudStatus === "Fraudulent").length;

  // Search & Filter lists
  const filteredRecords = records.filter((r) => {
    const matchSearch =
      r.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.claimId.toString().includes(searchTerm);

    // Map risk category from riskScore
    let riskCategory = "Low Risk";
    if (r.riskScore >= 70) riskCategory = "High Risk";
    else if (r.riskScore >= 40) riskCategory = "Medium Risk";

    if (riskFilter === "All") return matchSearch;
    return matchSearch && riskCategory === riskFilter;
  });

  return (
    <div className="fraud-page animate-fade-in">
      {/* Header */}
      <div className="fraud-header">
        <h1>🔍 Claims Fraud Detection & Threat Center</h1>
        <p>Monitor high-volume claims, evaluate automated risk indices, and block suspicious claims in real-time.</p>
      </div>

      {/* Metrics Grid */}
      <div className="fraud-metrics">
        <div className="metric-box">
          <div>
            <h3>Total Evaluated</h3>
            <h2>{totalEvaluated}</h2>
          </div>
          <div className="metric-footer">📊 Automated Audit Pipeline</div>
        </div>

        <div className="metric-box danger-glow" style={{ borderLeft: "5px solid var(--danger)" }}>
          <div>
            <h3>High Risk Warnings</h3>
            <h2 style={{ color: "var(--danger)" }}>{highRiskCount}</h2>
          </div>
          <div className="metric-footer">⚠️ Risk Score &ge; 70%</div>
        </div>

        <div className="metric-box" style={{ borderLeft: "5px solid var(--success)" }}>
          <div>
            <h3>Genuine Cleared</h3>
            <h2 style={{ color: "var(--success)" }}>{genuineCount}</h2>
          </div>
          <div className="metric-footer">🟢 Bypassed successfully</div>
        </div>

        <div className="metric-box" style={{ borderLeft: "5px solid var(--dark)" }}>
          <div>
            <h3>Fraudulent Blocked</h3>
            <h2 style={{ color: "var(--dark)" }}>{blockedCount}</h2>
          </div>
          <div className="metric-footer">🚫 Claims deactivated</div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="threat-panel">
        <div className="panel-header">
          <h2>Threat Evaluation Dashboard</h2>
          
          <div className="panel-controls">
            <input
              type="text"
              placeholder="Search by ID, Name or Policy..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              className="filter-select"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="All">All Risk Levels</option>
              <option value="High Risk">High Risk (&ge;70)</option>
              <option value="Medium Risk">Medium Risk (40-69)</option>
              <option value="Low Risk">Low Risk (&lt;40)</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--slate)", fontWeight: "600" }}>
            Querying threat indices...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--slate-light)" }}>
            No claims matching the evaluation rules.
          </div>
        ) : (
          <div className="threat-table-container">
            <table className="threat-table">
              <thead>
                <tr>
                  <th>Claim ID</th>
                  <th>Customer Name</th>
                  <th>Policy Number</th>
                  <th>Claim Amount</th>
                  <th>Risk Score</th>
                  <th>Risk Category</th>
                  <th>Fraud Status</th>
                  <th>Investigator Comments</th>
                  <th style={{ textAlign: "center" }}>Operations</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r) => {
                  let riskCategory = "Low Risk";
                  let riskClass = "low";
                  let barColor = "var(--success)";

                  if (r.riskScore >= 70) {
                    riskCategory = "High Risk";
                    riskClass = "high";
                    barColor = "var(--danger)";
                  } else if (r.riskScore >= 40) {
                    riskCategory = "Medium Risk";
                    riskClass = "medium";
                    barColor = "var(--warning)";
                  }

                  // Check status style class
                  const statusClass = (r.fraudStatus || "Low Risk")
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                  return (
                    <tr key={r.fraudId}>
                      <td style={{ fontWeight: "750" }}>#{r.claimId}</td>
                      <td style={{ fontWeight: "600" }}>{r.customerName}</td>
                      <td style={{ fontFamily: "Fira Code", fontSize: "12.5px" }}>{r.policyNumber}</td>
                      <td style={{ fontWeight: "700" }}>₹{r.claimAmount.toLocaleString("en-IN")}</td>
                      <td>
                        <div className="risk-container">
                          <div className="risk-bar-outer">
                            <div
                              className="risk-bar-inner"
                              style={{ width: `${r.riskScore}%`, background: barColor }}
                            />
                          </div>
                          <span className="risk-score-lbl" style={{ color: barColor }}>
                            {r.riskScore}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`threat-badge ${riskClass}`}>{riskCategory}</span>
                      </td>
                      <td>
                        <span className={`status-badge ${statusClass}`}>
                          {r.fraudStatus}
                        </span>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="remarks-input"
                          placeholder={r.remarks || "Add comments..."}
                          value={remarksState[r.fraudId] || ""}
                          onChange={(e) => handleRemarkChange(r.fraudId, e.target.value)}
                        />
                      </td>
                      <td>
                        <div className="ops-btn-group">
                          <button
                            className="ops-btn genuine"
                            onClick={() => handleAction(r.fraudId, "Genuine")}
                          >
                            Genuine
                          </button>
                          <button
                            className="ops-btn investigate"
                            onClick={() => handleAction(r.fraudId, "Investigating")}
                          >
                            Investigate
                          </button>
                          <button
                            className="ops-btn docs"
                            onClick={() => handleAction(r.fraudId, "Requested Documents")}
                          >
                            Req Docs
                          </button>
                          <button
                            className="ops-btn fraud"
                            onClick={() => handleAction(r.fraudId, "Fraudulent")}
                          >
                            Fraud
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default FraudDetection;