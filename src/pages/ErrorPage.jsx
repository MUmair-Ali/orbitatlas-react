import { memo } from 'react';
import { NavLink, useRouteError } from 'react-router-dom';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import './styles/ErrorPage.css';

const ErrorPage = memo(() => {
  const error = useRouteError();
  const detail =
    (typeof error?.data === 'string' && error.data) ||
    error?.statusText ||
    error?.message ||
    'The page you are looking for could not be found in this atlas.';

  return (
    <section className="error-page">
      <div className="container error-inner">
        <p className="error-code mono">{error?.status || 404}</p>
        <h1 className="error-title">Off the charted map</h1>
        <p className="error-detail">{detail}</p>
        <NavLink to="/" className="btn-primary">
          <HiOutlineArrowLeft aria-hidden="true" />
          Return Home
        </NavLink>
      </div>
    </section>
  );
});

export default ErrorPage;
