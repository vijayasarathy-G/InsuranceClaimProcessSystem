import API from "./api";

export const getFraudCases = async () => {
    return await API.get("/FraudDetection");
};

export const addFraudCase = async (fraud) => {
    return await API.post("/FraudDetection", fraud);
};

export const updateFraudCase = async (id, fraud) => {
    return await API.put(`/FraudDetection/${id}`, fraud);
};

export const deleteFraudCase = async (id) => {
    return await API.delete(`/FraudDetection/${id}`);
};