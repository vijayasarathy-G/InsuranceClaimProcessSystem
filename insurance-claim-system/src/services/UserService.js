import API from "./api";

export const getProfile = async () => {
    return await API.get("/Users/profile");
};

export const updateProfile = async (data) => {
    return await API.put("/Users/profile", data);
};

export const submitKyc = async (data) => {
    return await API.post("/Users/submit-kyc", data);
};

export const getPendingKyc = async () => {
    return await API.get("/Users/pending-kyc");
};

export const verifyKyc = async (id, statusData) => {
    return await API.post(`/Users/verify-kyc/${id}`, statusData);
};