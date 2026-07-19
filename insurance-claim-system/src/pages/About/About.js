import React from "react";
import "./About.css";
import { useTranslation } from "../../Context/LanguageContext";

function About() {
  const { t } = useTranslation();

  return (
    <div className="about">

      <h1>{t('about_title')}</h1>

      <p>
        {t('about_desc')}
      </p>

      <div className="about-box">

        <h2>{t('our_mission')}</h2>

        <p>
          {t('our_mission_desc')}
        </p>

        <div className="extra-features-div">
          {t('extra_features')}
        </div>

      </div>

    </div>
  );
}

export default About;