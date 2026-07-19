import React, { useState, useEffect } from "react";
import "./Notifications.css";

function Notifications() {

  const [notifications, setNotifications] = useState([]);

  const [form, setForm] = useState({
    title: "",
    message: ""
  });

  useEffect(() => {

    const saved =
      JSON.parse(localStorage.getItem("notifications")) || [];

    setNotifications(saved);

  }, []);

  const handleChange = (e) => {

    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

  };

  const sendNotification = (e) => {

    e.preventDefault();

    if (!form.title || !form.message) {
      alert("Please fill all fields");
      return;
    }

    const newNotification = {

      id: Date.now(),

      title: form.title,

      message: form.message,

      date: new Date().toLocaleString(),

      read: false

    };

    const updated = [
      newNotification,
      ...notifications
    ];

    localStorage.setItem(
      "notifications",
      JSON.stringify(updated)
    );

    setNotifications(updated);

    setForm({
      title: "",
      message: ""
    });

    alert("Notification Sent Successfully");

  };

  const deleteNotification = (id) => {

    const updated =
      notifications.filter(n => n.id !== id);

    localStorage.setItem(
      "notifications",
      JSON.stringify(updated)
    );

    setNotifications(updated);

  };

  return (

    <div className="notification-page">

      <h1>Notification Center</h1>

      <div className="notification-card">

        <h2>Send Notification</h2>

        <form onSubmit={sendNotification}>

          <input
            type="text"
            name="title"
            placeholder="Notification Title"
            value={form.title}
            onChange={handleChange}
            required
          />

          <textarea
            rows="5"
            name="message"
            placeholder="Notification Message"
            value={form.message}
            onChange={handleChange}
            required
          />

          <button type="submit">

            Send Notification

          </button>

        </form>

      </div>

      <div className="notification-list">

        <h2>Sent Notifications</h2>

        {

        notifications.length===0 ?

        <p>No Notifications</p>

        :

        notifications.map((note)=>(

        <div
        className="notify-box"
        key={note.id}
        >

          <h3>{note.title}</h3>

          <p>{note.message}</p>

          <small>{note.date}</small>

          <button
          className="delete-btn"
          onClick={()=>
          deleteNotification(note.id)
          }
          >

          Delete

          </button>

        </div>

        ))

        }

      </div>

    </div>

  );

}

export default Notifications;