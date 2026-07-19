import React, { useEffect, useState } from "react";
import * as ClaimService from "../../services/ClaimService";
import API from "../../services/api";
import "./Reports.css";

function Reports() {
  const [claims, setClaims] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReportsData();
  }, []);

  const loadReportsData = async () => {
    setLoading(true);
    try {
      const claimsRes = await ClaimService.getClaims();
      const customersRes = await API.get("/Users/customers");
      setClaims(claimsRes.data || []);
      setCustomers(customersRes.data || []);
    } catch (err) {
      console.error("Error loading reports data:", err);
    } finally {
      setLoading(false);
    }
  };

  const totalClaims = claims.length;
  const pending = claims.filter(c => c.status === "Pending").length;
  const approved = claims.filter(c => c.status === "Approved").length;
  const rejected = claims.filter(c => c.status === "Rejected").length;
  const verified = claims.filter(c => c.verification === "Verified").length;
  const fraud = claims.filter(c => c.priority === "High" || c.verification === "Fraud").length;

  const totalAmount = claims.reduce((sum, c) => sum + Number(c.claimAmount || 0), 0);
  const averageAmount = totalClaims === 0 ? 0 : Math.round(totalAmount / totalClaims);
  const highestAmount = totalClaims === 0 ? 0 : Math.max(...claims.map(c => Number(c.claimAmount || 0)));
  const lowestAmount = totalClaims === 0 ? 0 : Math.min(...claims.map(c => Number(c.claimAmount || 0)));

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px", fontSize: "18px", color: "#475569" }}>
        📊 Preparing Insurance Reports...
      </div>
    );
  }

  return (
    <div className="reports-page animate-fade-in">
      <h1>Insurance Reports</h1>
      <p style={{ color: "#64748b", marginBottom: "35px" }}>Live analytical insights from your active SQL database.</p>

      <div className="report-grid">
        <div className="report-box blue">
          <h3>Total Customers</h3>
          <h2>{customers.length}</h2>
        </div>

        <div className="report-box dark">
          <h3>Total Claims</h3>
          <h2>{totalClaims}</h2>
        </div>

        <div className="report-box orange">
          <h3>Pending Claims</h3>
          <h2>{pending}</h2>
        </div>

        <div className="report-box green">
          <h3>Approved Claims</h3>
          <h2>{approved}</h2>
        </div>

        <div className="report-box red">
          <h3>Rejected Claims</h3>
          <h2>{rejected}</h2>
        </div>

        <div className="report-box purple">
          <h3>Fraud Claims</h3>
          <h2>{fraud}</h2>
        </div>

        <div className="report-box cyan">
          <h3>Verified Claims</h3>
          <h2>{verified}</h2>
        </div>

        <div className="report-box teal">
          <h3>Total Amount</h3>
          <h2>₹{totalAmount.toLocaleString()}</h2>
        </div>

        <div className="report-box pink">
          <h3>Average Amount</h3>
          <h2>₹{averageAmount.toLocaleString()}</h2>
        </div>

        <div className="report-box brown">
          <h3>Highest Claim</h3>
          <h2>₹{highestAmount.toLocaleString()}</h2>
        </div>

        <div className="report-box gray">
          <h3>Lowest Claim</h3>
          <h2>₹{lowestAmount.toLocaleString()}</h2>
        </div>
      </div>
    </div>
  );
}

export default Reports;