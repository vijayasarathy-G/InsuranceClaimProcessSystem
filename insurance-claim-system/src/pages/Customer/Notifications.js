import React, { useEffect, useState } from "react";
import "./Notifications.css";
import { getUserNotifications, markNotificationAsRead } from "../../services/NotificationService";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const user = JSON.parse(localStorage.getItem("user")) || {};
  const userId = user.userId;

  const loadUserNotifications = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const response = await getUserNotifications(userId);
      setNotifications(response.data);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserNotifications();
  }, [userId]);

  const markAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      // Refresh local list state
      setNotifications(notifications.map((note) =>
        note.notificationId === id
          ? { ...note, isRead: true }
          : note
      ));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  return (
    <div className="customer-notification-page">
      <h1>My Notifications</h1>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", fontSize: "16px", color: "#64748b" }}>
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="empty-box">
          <h2>No Notifications Available</h2>
        </div>
      ) : (
        notifications.map((note) => (
          <div
            key={note.notificationId}
            className={
              note.isRead
                ? "notification-card read"
                : "notification-card unread"
            }
          >
            <div className="notification-header">
              <h2>{note.title}</h2>
              {!note.isRead && <span className="badge">New</span>}
            </div>

            <p>{note.message}</p>

            <small>
              {note.createdDate ? new Date(note.createdDate).toLocaleString() : ""}
            </small>

            {!note.isRead && (
              <button
                className="read-btn"
                onClick={() => markAsRead(note.notificationId)}
              >
                Mark as Read
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

export default Notifications;