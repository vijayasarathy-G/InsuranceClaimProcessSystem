import React, { useState, useEffect } from "react";
import "./Policies.css";
import { getPolicies, addPolicy, updatePolicy, deletePolicy } from "../../services/PolicyService";

function Policies() {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [policy, setPolicy] = useState({
    policyName: "",
    policyType: "Health",
    coverageAmount: "",
    premium: "",
    description: ""
  });

  const [message, setMessage] = useState({ text: "", isError: false });

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const response = await getPolicies();
      setPolicies(response.data);
    } catch (err) {
      console.error("Failed to load policies", err);
      setMessage({ text: "Failed to fetch policies from the database.", isError: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const handleChange = (e) => {
    setPolicy({
      ...policy,
      [e.target.name]: e.target.value
    });
  };

  const handleClearMessage = () => {
    setMessage({ text: "", isError: false });
  };

  const handleEditClick = (p) => {
    setIsEditing(true);
    setEditingId(p.policyId);
    setPolicy({
      policyName: p.policyName || "",
      policyType: p.policyType || "Health",
      coverageAmount: p.coverageAmount != null ? p.coverageAmount.toString() : "",
      premium: p.premium != null ? p.premium.toString() : "",
      description: p.description || ""
    });
    handleClearMessage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingId(null);
    setPolicy({
      policyName: "",
      policyType: "Health",
      coverageAmount: "",
      premium: "",
      description: ""
    });
    handleClearMessage();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!policy.policyName || !policy.coverageAmount || !policy.premium) {
      setMessage({ text: "Please fill in all required fields (Name, Coverage, and Premium).", isError: true });
      return;
    }

    const payload = {
      policyName: policy.policyName,
      policyType: policy.policyType,
      coverageAmount: parseFloat(policy.coverageAmount) || 0,
      premium: parseFloat(policy.premium) || 0,
      description: policy.description,
      status: "Active"
    };

    try {
      if (isEditing) {
        payload.policyId = editingId;
        await updatePolicy(editingId, payload);
        setMessage({ text: "Policy updated successfully!", isError: false });
      } else {
        await addPolicy(payload);
        setMessage({ text: "Policy added successfully!", isError: false });
      }
      handleCancelEdit();
      fetchPolicies();
    } catch (err) {
      console.error("Failed to save policy", err);
      setMessage({ text: "Failed to save policy details. Please check connection.", isError: true });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this policy?")) return;
    try {
      await deletePolicy(id);
      setMessage({ text: "Policy deleted successfully!", isError: false });
      fetchPolicies();
    } catch (err) {
      console.error("Failed to delete policy", err);
      setMessage({ text: "Failed to delete policy. It might be linked to existing claims.", isError: true });
    }
  };

  return (
    <div className="policy-admin">
      <h1>Policy Management (Live API)</h1>
      
      {message.text && (
        <div className={`status-banner ${message.isError ? "error" : "success"}`}>
          <span>{message.text}</span>
          <button onClick={handleClearMessage} className="close-banner">×</button>
        </div>
      )}

      <form className="policy-form-card" onSubmit={handleSubmit}>
        <h3>{isEditing ? "Edit Policy" : "Create New Policy"}</h3>
        <div className="form-fields">
          <div className="input-group">
            <label>Policy Name *</label>
            <input
              type="text"
              placeholder="e.g. Premium Health Shield"
              name="policyName"
              value={policy.policyName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label>Policy Type</label>
            <select
              name="policyType"
              value={policy.policyType}
              onChange={handleChange}
            >
              <option value="Health">Health</option>
              <option value="Vehicle">Vehicle</option>
              <option value="Life">Life</option>
              <option value="Home">Home</option>
              <option value="Travel">Travel</option>
            </select>
          </div>

          <div className="input-group">
            <label>Coverage Amount (INR) *</label>
            <input
              type="number"
              placeholder="e.g. 500000"
              name="coverageAmount"
              value={policy.coverageAmount}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group">
            <label>Premium Amount (INR) *</label>
            <input
              type="number"
              placeholder="e.g. 1500"
              name="premium"
              value={policy.premium}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="input-group full-width">
            <label>Description</label>
            <input
              type="text"
              placeholder="Enter brief description of policy details..."
              name="description"
              value={policy.description}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="save-btn">
            {isEditing ? "Update Policy" : "Create Policy"}
          </button>
          {isEditing && (
            <button type="button" className="cancel-btn" onClick={handleCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="table-container">
        {loading ? (
          <div className="loader">Loading policies...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Coverage</th>
                <th>Premium</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {policies.length === 0 ? (
                <tr>
                  <td colSpan="8" className="no-data">No policies found. Create one above!</td>
                </tr>
              ) : (
                policies.map((p) => (
                  <tr key={p.policyId}>
                    <td>{p.policyId}</td>
                    <td className="policy-name-cell">{p.policyName}</td>
                    <td><span className={`badge ${p.policyType?.toLowerCase()}`}>{p.policyType}</span></td>
                    <td className="amount-cell">₹{p.coverageAmount?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td className="amount-cell">₹{p.premium?.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                    <td><div className="desc-cell">{p.description || "-"}</div></td>
                    <td><span className="badge active">{p.status || "Active"}</span></td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-btn"
                          onClick={() => handleEditClick(p)}
                        >
                          Edit
                        </button>
                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(p.policyId)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Policies;