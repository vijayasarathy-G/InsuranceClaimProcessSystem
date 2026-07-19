import API from "./api";

export const register = async (userData) => {
    return await API.post("/Auth/register", userData);
};

export const login = async (loginData) => {
    return await API.post("/Auth/login", loginData);
};

export const verify2Fa = async (verifyData) => {
    return await API.post("/Auth/verify-2fa", verifyData);
};

export const setup2Fa = async (setupData) => {
    return await API.post("/Auth/setup-2fa", setupData);
};

export const enable2Fa = async (enableData) => {
    return await API.post("/Auth/enable-2fa", enableData);
};

export const disable2Fa = async (disableData) => {
    return await API.post("/Auth/disable-2fa", disableData);
};

export const verifyFace = async (faceData) => {
    return await API.post("/Auth/verify-face", faceData);
};