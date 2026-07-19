import React from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";
import Button from "../../components/Button/Button";
import PolicyCard from "../../components/PolicyCard/PolicyCard";
import { useTranslation } from "../../Context/LanguageContext";

function Home() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="home">

      {/* Hero Section */}
      <section className="hero">

        <div className="hero-content">

          <h1>{t('home_title')}</h1>

          <p>
            {t('home_subtitle')}
          </p>

          <Button
            text={t('explore_policies')}
            variant="primary"
            onClick={() => navigate("/policies")}
          />

        </div>

      </section>

      {/* Features */}

      <section className="features">

        <h2>{t('our_features')}</h2>

        <div className="feature-grid">

          <div className="feature-card">

            <h3>⚡ {t('fast_claims')}</h3>

            <p>
              {t('fast_claims_desc')}
            </p>

          </div>

          <div className="feature-card">

            <h3>🔒 {t('secure')}</h3>

            <p>
              {t('secure_desc')}
            </p>

          </div>

          <div className="feature-card">

            <h3>📱 {t('online_access')}</h3>

            <p>
              {t('online_access_desc')}
            </p>

          </div>

        </div>

      </section>

      {/* Policies */}

      <section className="popular">

        <h2>{t('popular_policies')}</h2>

        <div className="policy-list">

          <PolicyCard
            policyName={t('health_insurance')}
            coverage="500000"
            premium="1200"
            duration="1 Year"
          />

          <PolicyCard
            policyName={t('vehicle_insurance')}
            coverage="300000"
            premium="900"
            duration="1 Year"
          />

          <PolicyCard
            policyName={t('life_insurance')}
            coverage="1000000"
            premium="1800"
            duration="10 Years"
          />

        </div>

      </section>

    </div>
  );
}

export default Home;