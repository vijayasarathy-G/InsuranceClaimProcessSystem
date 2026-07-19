import API from "./api";

export const getClaims = async () => {
    return await API.get("/Claims");
};

export const getClaim = async (id) => {
    return await API.get(`/Claims/${id}`);
};

export const submitClaim = async (claim) => {
    return await API.post("/Claims", claim);
};

export const updateClaim = async (id, claim) => {
    return await API.put(`/Claims/${id}`, claim);
};

export const deleteClaim = async (id) => {
    return await API.delete(`/Claims/${id}`);
};

export const getPolicies = async () => {
    return await API.get("/Policies");
};

// Upload claim document metadata & Base64 content
export const uploadClaimDocument = async (docData) => {
    return await API.post("/ClaimDocuments", docData);
};

// Verify claim documents status
export const verifyClaim = async (id, verification, verifiedBy) => {
    return await API.put(`/Claims/verify/${id}?verification=${encodeURIComponent(verification)}&verifiedBy=${encodeURIComponent(verifiedBy)}`);
};

// Approve claim
export const approveClaim = async (id, remarks) => {
    return await API.put(`/Claims/approve/${id}?remarks=${encodeURIComponent(remarks)}`);
};

// Reject claim
export const rejectClaim = async (id, remarks) => {
    return await API.put(`/Claims/reject/${id}?remarks=${encodeURIComponent(remarks)}`);
};