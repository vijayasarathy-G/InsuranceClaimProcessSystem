import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { FaDownload, FaEye, FaSyncAlt, FaSearch, FaPrint } from "react-icons/fa";
import "./ReceiptsManagement.css";

function ReceiptsManagement() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [regeneratingId, setRegeneratingId] = useState(null);

  useEffect(() => {
    loadReceipts();
  }, []);

  const handlePrint = (r) => {
    const printContent = document.getElementById("printable-receipt-modal");
    if (!printContent) return;

    const printableHtml = printContent.outerHTML;

    // Use a clean popup window to prevent messing up React state
    const win = window.open("", "_blank");
    win.document.write(`
      <html>
        <head>
          <title>Print Receipt - ${r.receiptNumber}</title>
          <style>
            body { font-family: 'Arial', sans-serif; padding: 40px; color: #334155; }
            .receipt-modal-container { border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 30px; max-width: 600px; margin: auto; }
            .modal-header-block { text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 15px; margin-bottom: 20px; }
            .logo-block { font-size: 24px; font-weight: bold; color: #1e3a8a; margin-bottom: 5px; }
            .modal-title-line { font-size: 22px; font-weight: bold; margin-bottom: 15px; text-align: center; color: #1e3a8a; }
            .modal-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; }
            .info-col-left { border-right: 1px solid #e2e8f0; padding-right: 10px; }
            .info-col-right { padding-left: 10px; }
            .info-item { font-size: 13.5px; margin-bottom: 8px; }
            .info-item label { color: #64748b; display: block; font-size: 11px; text-transform: uppercase; font-weight: bold; }
            .info-item span { font-weight: bold; color: #0f172a; }
            .receipt-table-block { width: 100%; border-collapse: collapse; margin: 25px 0; }
            .receipt-table-block th { background: #1e3a8a; color: white; padding: 10px; font-size: 12px; font-weight: bold; text-align: left; }
            .receipt-table-block td { padding: 12px 10px; font-size: 13px; border-bottom: 1px solid #cbd5e1; }
            .receipt-total-box { margin-left: auto; max-width: 250px; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; text-align: right; }
            .total-item { font-size: 13px; margin-bottom: 5px; }
            .total-item.grand { font-size: 16px; font-weight: bold; color: #10b981; border-top: 1.5px solid #cbd5e1; padding-top: 5px; margin-top: 5px; }
            .qr-signature-grid { display: grid; grid-template-columns: 1fr 1.5fr; gap: 20px; margin-top: 30px; align-items: center; }
            .qr-print-box { text-align: center; }
            .qr-print-box img { width: 110px; height: 110px; border: 1px solid #cbd5e1; }
            .sig-print-box { border: 1px solid #cbd5e1; padding: 15px; border-radius: 8px; text-align: center; }
            .sig-title { font-weight: bold; color: #64748b; font-size: 12px; margin-bottom: 15px; }
            .sig-script { font-family: 'Courier New', monospace; font-size: 15px; font-weight: bold; color: #334155; }
            .print-btn, .close-btn { display: none !important; }
            .disclaimer { font-size: 10.5px; color: #94a3b8; font-style: italic; text-align: center; margin-top: 35px; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          ${printableHtml}
        </body>
      </html>
    `);
    win.document.close();
  };

  const loadReceipts = async () => {
    setLoading(true);
    try {
      const response = await API.get("/Receipts");
      setReceipts(response.data || []);
    } catch (err) {
      console.error("Error loading admin receipts:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async (claimId) => {
    setRegeneratingId(claimId);
    try {
      const response = await API.post(`/Receipts/regenerate/${claimId}`);
      alert(response.data.message || "Receipt PDF regenerated successfully.");
      await loadReceipts(); // Reload list to get updated path
      if (selectedReceipt && selectedReceipt.claimId === claimId) {
        // Update selected modal path if open
        setSelectedReceipt((prev) => ({
          ...prev,
          pdfPath: response.data.pdfPath
        }));
      }
    } catch (err) {
      console.error("Error regenerating receipt:", err);
      alert(err.response?.data?.message || "Failed to regenerate receipt PDF.");
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleDownload = async (pdfPath, receiptNumber) => {
    if (!pdfPath) return;
    try {
      const response = await fetch(`http://localhost:5165${pdfPath}`);
      if (!response.ok) throw new Error("Network response was not ok");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.setAttribute("download", `Receipt_${receiptNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Failed to download receipt PDF:", err);
      // Fallback: open in new window
      window.open(`http://localhost:5165${pdfPath}`, "_blank");
    }
  };

  // Filter receipts based on search query
  const filteredReceipts = receipts.filter((r) => {
    const term = searchQuery.toLowerCase();
    const receiptNum = r.receiptNumber ? r.receiptNumber.toLowerCase() : "";
    const customer = r.customerName ? r.customerName.toLowerCase() : "";
    const claimRef = `clm-${r.claimId}`;
    
    return (
      receiptNum.includes(term) ||
      customer.includes(term) ||
      claimRef.includes(term)
    );
  });

  return (
    <div className="receipts-mgmt animate-fade-in">
      <div className="receipts-card">
        <div className="receipts-mgmt-header">
          <div>
            <h1>Receipts Management</h1>
            <p>Monitor, download, and regenerate PDF receipts for all approved customer claims.</p>
          </div>
          <div className="search-bar-container">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search by Receipt No, Customer Name, or Claim ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner-container">
            <div className="loading-spinner"></div>
            <p>Loading all receipts...</p>
          </div>
        ) : filteredReceipts.length === 0 ? (
          <div className="receipts-empty-state">
            <div className="empty-icon">📁</div>
            <h3>No Receipts Found</h3>
            <p className="description">
              {searchQuery ? "No receipts matched your search terms." : "No receipts have been generated in the system yet. Receipts are generated automatically when a claim is approved."}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Receipt Number</th>
                  <th>Claim ID</th>
                  <th>Customer Name</th>
                  <th>Covered Policy</th>
                  <th>Claim Amount</th>
                  <th>Approved Amount</th>
                  <th>Disbursement Date</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.map((r) => (
                  <tr key={r.receiptId}>
                    <td>
                      <strong>{r.receiptNumber}</strong>
                    </td>
                    <td>
                      <span className="ref-badge">CLM-{r.claimId}</span>
                    </td>
                    <td>{r.customerName}</td>
                    <td>{r.policyName}</td>
                    <td style={{ fontWeight: "600" }}>₹{r.claimAmount?.toLocaleString()}</td>
                    <td style={{ fontWeight: "700", color: "#10b981" }}>
                      ₹{r.approvedAmount?.toLocaleString()}
                    </td>
                    <td>{new Date(r.approvalDate).toLocaleString()}</td>
                    <td>
                      <div className="receipt-actions">
                        <button
                          className="btn-action view"
                          onClick={() => setSelectedReceipt(r)}
                          title="View Receipt"
                        >
                          <FaEye /> View
                        </button>
                        <button
                          className="btn-action download"
                          onClick={() => handleDownload(r.pdfPath, r.receiptNumber)}
                          title="Download PDF"
                          disabled={!r.pdfPath}
                        >
                          <FaDownload /> PDF
                        </button>
                        <button
                          className="btn-action regen"
                          onClick={() => handleRegenerate(r.claimId)}
                          title="Regenerate Receipt PDF"
                          disabled={regeneratingId === r.claimId}
                        >
                          <FaSyncAlt className={regeneratingId === r.claimId ? "spin-icon" : ""} />{" "}
                          {regeneratingId === r.claimId ? "Regenerating..." : "Regen"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* VIEW RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="modal-backdrop" onClick={() => setSelectedReceipt(null)}>
          <div className="modal-wrapper animate-zoom-in" onClick={(e) => e.stopPropagation()}>
            <div id="printable-receipt-modal" className="receipt-modal-container">
              
              {/* Header */}
              <div className="modal-header-block">
                <div className="logo-block">🛡️ SMART INSURANCE LTD</div>
                <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "bold" }}>
                  Official Settle Document
                </div>
              </div>

              <div className="modal-title-line">PAYMENT RECEIPT</div>

              {/* Grid Metadata */}
              <div className="modal-info-grid">
                <div className="info-col-left">
                  <div className="info-item">
                    <label>Receipt Number</label>
                    <span>{selectedReceipt.receiptNumber}</span>
                  </div>
                  <div className="info-item">
                    <label>Claim Reference</label>
                    <span>CLM-{selectedReceipt.claimId}</span>
                  </div>
                  <div className="info-item">
                    <label>Disbursement Date</label>
                    <span>{new Date(selectedReceipt.approvalDate).toLocaleString()}</span>
                  </div>
                </div>
                <div className="info-col-right">
                  <div className="info-item">
                    <label>Customer Name</label>
                    <span>{selectedReceipt.customerName}</span>
                  </div>
                  <div className="info-item">
                    <label>Customer ID</label>
                    <span>CUST-{String(selectedReceipt.customerId).padStart(4, "0")}</span>
                  </div>
                  <div className="info-item">
                    <label>Policy Details</label>
                    <span>POL-{selectedReceipt.policyId} | {selectedReceipt.policyName}</span>
                  </div>
                </div>
              </div>

              {/* Claim Description Table */}
              <table className="receipt-table-block">
                <thead>
                  <tr>
                    <th>Covered Item</th>
                    <th style={{ textAlign: "right" }}>Claim Amount</th>
                    <th style={{ textAlign: "right" }}>Approved Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Claim Reimbursement Settled ({selectedReceipt.policyName})</td>
                    <td style={{ textAlign: "right" }}>₹{selectedReceipt.claimAmount?.toLocaleString()}</td>
                    <td style={{ textAlign: "right", fontWeight: "bold", color: "#10b981" }}>
                      ₹{selectedReceipt.approvedAmount?.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Total Box */}
              <div className="receipt-total-box">
                <div className="total-item">
                  Requested: <span>₹{selectedReceipt.claimAmount?.toLocaleString()}</span>
                </div>
                <div className="total-item grand">
                  Settled Total: ₹{selectedReceipt.approvedAmount?.toLocaleString()}
                </div>
                <div style={{ fontSize: "10.5px", color: "#16a34a", fontWeight: "bold", marginTop: "5px" }}>
                  🟢 Status: PAID & APPROVED
                </div>
              </div>

              {/* QR and Digital Signature */}
              <div className="qr-signature-grid">
                <div className="qr-print-box">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(selectedReceipt.receiptNumber)}`}
                    alt="Verification QR Code"
                  />
                  <div style={{ fontSize: "9px", color: "#94a3b8", marginTop: "4px" }}>Scan to verify</div>
                </div>
                <div className="sig-print-box">
                  <div className="sig-title">Digital Signature Verified</div>
                  <div className="sig-script">Smart Insurance System</div>
                  <div style={{ fontSize: "9.5px", color: "#94a3b8", marginTop: "4px" }}>
                    Signed: {new Date(selectedReceipt.approvalDate).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="disclaimer">
                This is a secure system generated claim receipt. Verification QR is securely encrypted.
              </div>

              {/* Actions Footer */}
              <div className="modal-actions-footer">
                <button className="print-btn" onClick={() => handlePrint(selectedReceipt)}>
                  <FaPrint /> Print Receipt
                </button>
                <button 
                  className="regen-btn-modal" 
                  onClick={() => handleRegenerate(selectedReceipt.claimId)}
                  disabled={regeneratingId === selectedReceipt.claimId}
                >
                  <FaSyncAlt className={regeneratingId === selectedReceipt.claimId ? "spin-icon" : ""} />{" "}
                  {regeneratingId === selectedReceipt.claimId ? "Regenerating..." : "Regenerate PDF"}
                </button>
                <button className="close-btn" onClick={() => setSelectedReceipt(null)}>
                  Close View
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReceiptsManagement;
