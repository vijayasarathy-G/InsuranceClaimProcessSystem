import API from "./api";

export const getPolicies = async () => {
    return await API.get("/Policies");
};

export const getPolicy = async (id) => {
    return await API.get(`/Policies/${id}`);
};

export const addPolicy = async (policy) => {
    return await API.post("/Policies", policy);
};

export const updatePolicy = async (id, policy) => {
    return await API.put(`/Policies/${id}`, policy);
};

export const deletePolicy = async (id) => {
    return await API.delete(`/Policies/${id}`);
};