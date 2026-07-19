import React, { useState } from "react";
import "./Contact.css";
import { useTranslation } from "../../Context/LanguageContext";

function Contact() {
  const { t } = useTranslation();

  const [form, setForm] = useState({
    name: "",
    email: "",
    message: ""
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(t('message_sent_success'));
    setForm({
      name: "",
      email: "",
      message: ""
    });
  };

  return (
    <div className="contact-page">
      <div className="contact-card">
        <h1>{t('contact_us')}</h1>
        <p>{t('contact_desc')}</p>

        <div className="contact-info">
          <div className="info">
            {t('chennai_address')}
          </div>
          <div className="info">
            {t('phone_number_label')}
          </div>
          <div className="info">
            {t('email_label')}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder={t('name_placeholder')}
            value={form.name}
            onChange={handleChange}
            required
          />

          <input
            type="email"
            name="email"
            placeholder={t('email_placeholder')}
            value={form.email}
            onChange={handleChange}
            required
          />

          <textarea
            rows="6"
            name="message"
            placeholder={t('message_placeholder')}
            value={form.message}
            onChange={handleChange}
            required
          />

          <button type="submit">
            {t('send_message_btn')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Contact;