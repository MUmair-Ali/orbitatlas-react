import { memo } from 'react';
import { NavLink, useRouteError } from 'react-router-dom';
import { IconArrowLeft } from '../components/UI/AtlasIcons';
import './styles/ErrorPage.css';

const ErrorPage = memo(() => {
  const error = useRouteError();
  const detail =
    (typeof error?.data === 'string' && error.data) ||
    error?.statusText ||
    error?.message ||
    'The coordinates you requested lie outside the charted atlas.';

  return (
    <section className="error-page">
      <div className="container error-inner">
        <p className="error-code mono">BEARING {error?.status || 404}</p>
        <h1 className="error-title">
          Off the <em>charted</em> map.
        </h1>
        <p className="error-detail">{detail}</p>
        <div className="error-actions">
          <NavLink to="/" className="btn-orbital-circle error-orbit-btn" aria-label="Return home">
            <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="26" />
            </svg>
            <IconArrowLeft size={18} />
          </NavLink>
          <NavLink to="/" className="btn-text-link">
            <span>Return to Orbit Overview</span>
          </NavLink>
        </div>
      </div>
    </section>
  );
});

export default ErrorPage;
