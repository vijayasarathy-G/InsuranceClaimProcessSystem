import React, { useEffect, useState } from "react";
import * as ClaimService from "../../services/ClaimService";
import { startSignalRConnection, stopSignalRConnection } from "../../services/SignalRService";
import API from "../../services/api";
import { FaUserSlash, FaUserCheck, FaSearch, FaTimes, FaShieldAlt, FaIdCard, FaHistory } from "react-icons/fa";
import "./Customers.css";

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [claims, setClaims] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState(null);
  
  // Tracking Customer State
  const [trackingCustomer, setTrackingCustomer] = useState(null);

  useEffect(() => {
    loadCustomersData();

    const loggedUser = JSON.parse(localStorage.getItem("user"));
    const email = loggedUser ? loggedUser.email : "";

    let conn = null;
    const initSignalR = async () => {
      conn = await startSignalRConnection(email, () => {
        loadCustomersData();
      }, () => {
        loadCustomersData();
      });

      if (conn) {
        conn.on("UserDeactivated", () => {
          loadCustomersData();
        });
      }
    };

    initSignalR();

    return () => {
      stopSignalRConnection();
    };
  }, []);

  const loadCustomersData = async () => {
    setLoading(true);
    try {
      const customerResponse = await API.get("/Users/customers");
      const claimResponse = await ClaimService.getClaims();
      setCustomers(customerResponse.data || []);
      setClaims(claimResponse.data || []);
      
      // Sync active tracking customer if open
      if (trackingCustomer) {
        const updated = customerResponse.data.find(c => c.userId === trackingCustomer.userId);
        if (updated) {
          setTrackingCustomer(updated);
        }
      }
    } catch (error) {
      console.error("Error fetching customers/claims:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (userId) => {
    if (!window.confirm("Are you sure you want to toggle this user's active status?")) {
      return;
    }
    try {
      await API.put(`/Users/toggle-status/${userId}`);
      alert("Customer status updated successfully!");
      loadCustomersData();
    } catch (error) {
      console.error("Error toggling customer status:", error);
      alert("Failed to toggle status.");
    }
  };

  const handleDeleteClick = (customer, e) => {
    if (e) e.stopPropagation();
    setDeleteConfirmUser(customer);
  };

  const confirmDeleteCustomer = async () => {
    if (!deleteConfirmUser) return;
    try {
      await API.delete(`/Users/deactivate/${deleteConfirmUser.userId}`);
      alert("Customer account deactivated successfully!");
      setDeleteConfirmUser(null);
      loadCustomersData();
    } catch (error) {
      console.error("Error deleting customer:", error);
      alert(error.response?.data?.message || "Failed to delete customer.");
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const matchSearch =
      (customer.fullName || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (customer.email || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const customerStatusString = customer.isActive ? "Active" : "Inactive";
    const matchStatus =
      statusFilter === "All" ? true : customerStatusString === statusFilter;

    return matchSearch && matchStatus;
  });

  const totalCount = customers.length;
  const activeCount = customers.filter(c => c.isActive).length;
  const inactiveCount = customers.filter(c => !c.isActive).length;

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px", fontSize: "18px", color: "#475569" }}>
        👥 Loading Customer Directories...
      </div>
    );
  }

  return (
    <div className="customers-page animate-fade-in">
      <h1>Customer Management Console</h1>
      <p style={{ color: "#64748b", marginBottom: "35px", textAlign: "center" }}>
        Monitor registered system accounts, track claims activities, and manage account statuses.
      </p>

      <div className="customer-top">
        <div style={{ position: "relative", display: "inline-block", width: "300px" }}>
          <FaSearch style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            type="text"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "35px" }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Customer ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Claims Submitted</th>
            <th>Status</th>
            <th>Operations</th>
          </tr>
        </thead>
        <tbody>
          {filteredCustomers.length === 0 ? (
            <tr>
              <td colSpan="7" style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                No Customers Found
              </td>
            </tr>
          ) : (
            filteredCustomers.map((customer) => {
              const customerClaimsCount = claims.filter(c => Number(c.userId) === Number(customer.userId)).length;
              return (
                <tr key={customer.userId}>
                  <td><strong>CUST-{String(customer.userId).padStart(4, '0')}</strong></td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "center" }}>
                      {customer.avatarBase64 ? (
                        <img 
                          src={customer.avatarBase64} 
                          alt="avatar" 
                          style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover", border: "1px solid #cbd5e1" }}
                        />
                      ) : (
                        <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#e2e8f0", color: "#475569", display: "flex", alignItems: "center", justifyContext: "center", justifyContent: "center", fontWeight: "700", fontSize: "13px" }}>
                          {customer.fullName ? customer.fullName[0].toUpperCase() : "C"}
                        </div>
                      )}
                      <span style={{ fontWeight: "600" }}>{customer.fullName}</span>
                    </div>
                  </td>
                  <td>{customer.email}</td>
                  <td>{customer.phone || "-"}</td>
                  <td><strong>{customerClaimsCount}</strong></td>
                  <td>
                    <span className={`status-badge ${customer.isActive ? "approved" : "rejected"}`}>
                      {customer.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", justifyContent: "center" }}>
                      <button
                        onClick={() => setTrackingCustomer(customer)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "6px 12px",
                          background: "#3b82f6",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontWeight: "700"
                        }}
                      >
                        🔍 Track Profile
                      </button>
                      <button
                        className={customer.isActive ? "deactivate-btn" : "activate-btn"}
                        onClick={() => toggleStatus(customer.userId)}
                        style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "6px 12px", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "700" }}
                      >
                        {customer.isActive ? <FaUserSlash /> : <FaUserCheck />}
                      </button>
                      <button
                        onClick={(e) => handleDeleteClick(customer, e)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "6px 12px",
                          background: "#ef4444",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontWeight: "700"
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className="customer-summary" style={{ display: "flex", gap: "20px", marginTop: "35px" }}>
        <div className="summary-card" style={{ flex: 1, padding: "20px", background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", textAlign: "center" }}>
          <h3 style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>Total Customers</h3>
          <h2 style={{ fontSize: "28px", margin: "10px 0 0 0", color: "#0f172a" }}>{totalCount}</h2>
        </div>

        <div className="summary-card" style={{ flex: 1, padding: "20px", background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", textAlign: "center" }}>
          <h3 style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>Active Customers</h3>
          <h2 style={{ fontSize: "28px", margin: "10px 0 0 0", color: "#16a34a" }}>{activeCount}</h2>
        </div>

        <div className="summary-card" style={{ flex: 1, padding: "20px", background: "white", border: "1px solid #e2e8f0", borderRadius: "12px", textAlign: "center" }}>
          <h3 style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>Inactive Customers</h3>
          <h2 style={{ fontSize: "28px", margin: "10px 0 0 0", color: "#dc2626" }}>{inactiveCount}</h2>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmUser && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(15, 23, 42, 0.6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          backdropFilter: "blur(4px)"
        }}>
          <div style={{
            background: "white",
            padding: "30px",
            borderRadius: "16px",
            width: "480px",
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
          }}>
            <h2 style={{ color: "#ef4444", marginTop: 0 }}>⚠️ Deactivate Customer</h2>
            <div style={{ background: "#f8fafc", padding: "15px", borderRadius: "8px", margin: "15px 0", border: "1px solid #e2e8f0", fontSize: "14px" }}>
              <p style={{ margin: "4px 0" }}><strong>Name:</strong> {deleteConfirmUser.fullName}</p>
              <p style={{ margin: "4px 0" }}><strong>ID:</strong> CUST-{String(deleteConfirmUser.userId).padStart(4, '0')}</p>
              <p style={{ margin: "4px 0" }}><strong>Email:</strong> {deleteConfirmUser.email}</p>
            </div>
            <p style={{ color: "#475569", fontSize: "14.5px" }}>Are you sure you want to deactivate this account? Customer access will be revoked.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
              <button onClick={() => setDeleteConfirmUser(null)} style={{ background: "#e2e8f0", color: "#475569", border: "none", borderRadius: "8px", padding: "10px 20px", fontWeight: "700", cursor: "pointer" }}>Cancel</button>
              <button onClick={confirmDeleteCustomer} style={{ background: "#ef4444", color: "white", border: "none", borderRadius: "8px", padding: "10px 20px", fontWeight: "700", cursor: "pointer" }}>Delete Customer</button>
            </div>
          </div>
        </div>
      )}

      {/* Split-Pane Customer Tracking Modal */}
      {trackingCustomer && (() => {
        const customer = trackingCustomer;
        const customerClaims = claims.filter(c => Number(c.userId) === Number(customer.userId));
        const activePolicyIds = JSON.parse(localStorage.getItem(`enrolled_policies_user_${customer.userId}`)) || [];

        return (
          <div className="track-modal-overlay">
            <div className="track-modal-card split-pane">
              
              {/* Left Pane: Customer Bio Card */}
              <div className="track-pane-left">
                {customer.avatarBase64 ? (
                  <img src={customer.avatarBase64} alt="Avatar" className="track-header-avatar" />
                ) : (
                  <div className="track-avatar-placeholder">
                    {customer.fullName ? customer.fullName[0].toUpperCase() : "C"}
                  </div>
                )}
                <h2 style={{ margin: "0 0 5px 0", fontSize: "22px", fontWeight: "800", color: "#0f172a" }}>{customer.fullName}</h2>
                <span className={`status-badge ${customer.isActive ? "approved" : "rejected"}`}>
                  {customer.isActive ? "Active Account" : "Inactive / Blocked"}
                </span>

                <div className="track-info-list">
                  <div className="track-info-row">
                    <span className="track-info-label">Customer ID</span>
                    <span className="track-info-val">CUST-{String(customer.userId).padStart(4, '0')}</span>
                  </div>
                  <div className="track-info-row">
                    <span className="track-info-label">Email Address</span>
                    <span className="track-info-val" style={{ fontSize: "12.5px" }}>{customer.email}</span>
                  </div>
                  <div className="track-info-row">
                    <span className="track-info-label">Phone Contact</span>
                    <span className="track-info-val">{customer.phone || "Not Registered"}</span>
                  </div>
                  <div className="track-info-row">
                    <span className="track-info-label">KYC Verification</span>
                    <span className="track-info-val" style={{ 
                      color: customer.kycStatus === "Approved" ? "#10b981" : "#f59e0b" 
                    }}>{customer.kycStatus}</span>
                  </div>
                  <div className="track-info-row">
                    <span className="track-info-label">Face Biometrics</span>
                    <span className="track-info-val" style={{ 
                      color: customer.faceDescriptor ? "#10b981" : "#ef4444" 
                    }}>{customer.faceDescriptor ? "Registered ✓" : "Not Registered"}</span>
                  </div>
                  <div className="track-info-row">
                    <span className="track-info-label">Enrolled Coverages</span>
                    <span className="track-info-val" style={{ color: "#3b82f6" }}>{activePolicyIds.length} Active Plans</span>
                  </div>
                </div>

                <div style={{ marginTop: "auto", width: "100%", textAlign: "center", background: "#f1f5f9", padding: "12px", borderRadius: "10px", fontSize: "12.5px", color: "#64748b", border: "1px solid #e2e8f0" }}>
                  <FaShieldAlt style={{ marginRight: "5px", color: "#3b82f6" }} /> 
                  Secured Biometric Ledger Access
                </div>
              </div>

              {/* Right Pane: Customer Activity Tracker Timeline */}
              <div className="track-pane-right">
                <div className="track-claims-header">
                  <h2 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <FaHistory /> Claims Activity Tracker ({customerClaims.length})
                  </h2>
                  <button className="close-preview-btn" onClick={() => setTrackingCustomer(null)}>
                    <FaTimes />
                  </button>
                </div>

                <div style={{ flex: 1, overflowY: "auto", paddingRight: "5px" }}>
                  {customerClaims.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "80px 0", color: "#94a3b8" }}>
                      <FaIdCard style={{ fontSize: "50px", color: "#cbd5e1", marginBottom: "10px" }} />
                      <p style={{ margin: 0, fontWeight: "600" }}>No claims registered for this customer.</p>
                      <p style={{ margin: "5px 0 0 0", fontSize: "13px" }}>Approved active coverages will be tracked here once claims are filed.</p>
                    </div>
                  ) : (
                    customerClaims.map(claim => (
                      <div className="track-claim-card" key={claim.claimId}>
                        <div className="track-claim-header-row">
                          <span className="track-claim-id">CLM-{claim.claimId}</span>
                          <span className="track-claim-amount">₹{claim.claimAmount?.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="track-claim-meta">
                          <strong>Policy Plan:</strong> {claim.policy?.policyName || `Policy #${claim.policyId}`}
                        </div>
                        <div className="track-claim-meta">
                          <strong>Reason:</strong> {claim.reason || "None"}
                        </div>
                        <div className="track-claim-meta" style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                          <span className={claim.priority === "High" ? "high" : claim.priority === "Medium" ? "medium" : "low"}>
                            {claim.priority} Priority
                          </span>
                          <span className={claim.verification === "Verified" ? "verified" : "notverified"}>
                            Docs: {claim.verification}
                          </span>
                          <span className={`status-badge ${claim.status.toLowerCase()}`}>
                            {claim.status}
                          </span>
                        </div>
                        {claim.adminRemarks && (
                          <div className="track-claim-remarks">
                            <strong>Admin Remarks:</strong> {claim.adminRemarks}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default Customers;