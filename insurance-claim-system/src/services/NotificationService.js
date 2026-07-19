import API from "./api";

export const getNotifications = async () => {
    return await API.get("/Notifications");
};

export const addNotification = async (notification) => {
    return await API.post("/Notifications", notification);
};

export const deleteNotification = async (id) => {
    return await API.delete(`/Notifications/${id}`);
};

export const getUserNotifications = async (userId) => {
    return await API.get(`/Notifications/user/${userId}`);
};

export const markNotificationAsRead = async (id) => {
    return await API.put(`/Notifications/read/${id}`);
};