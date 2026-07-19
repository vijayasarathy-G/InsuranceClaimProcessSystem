import React from "react";
import "./Footer.css";

import {
  FaFacebook,
  FaTwitter,
  FaLinkedin,
  FaInstagram
} from "react-icons/fa";

function Footer() {
  return (
    <footer className="footer">

      <div className="footer-container">

        <div className="footer-section">
          <h2>Smart Insurance</h2>
          <p>
            Secure your future with trusted insurance
            policies and fast claim processing.
          </p>
        </div>

        <div className="footer-section">
          <h3>Quick Links</h3>

          <ul>
            <li>Home</li>
            <li>Policies</li>
            <li>Claims</li>
            <li>About</li>
            <li>Contact</li>
          </ul>

        </div>

        <div className="footer-section">

          <h3>Contact</h3>

          <p>Email: support@insurance.com</p>

          <p>Phone: +91 9876543210</p>

          <p>Location: Chennai, India</p>

        </div>

        <div className="footer-section">

          <h3>Follow Us</h3>

          <div className="social-icons">

            <FaFacebook />

            <FaTwitter />

            <FaLinkedin />

            <FaInstagram />

          </div>

        </div>

      </div>

      <hr />

      <p className="copyright">
        © 2026 Smart Insurance Claim Processing System. All Rights Reserved.
      </p>

    </footer>
  );
}

export default Footer;