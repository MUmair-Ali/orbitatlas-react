import { memo } from 'react';
import './styles/Loader.css';

const Loader = memo(({ label = 'Loading atlas' }) => {
  return (
    <div className="orbital-loader-screen" role="status" aria-live="polite">
      <div className="orbital-loader-rings" aria-hidden="true">
        <span className="orbital-ring ring-outer" />
        <span className="orbital-ring ring-inner" />
        <span className="orbital-core" />
      </div>
      <p className="orbital-loader-label">{label}</p>
    </div>
  );
});

export default Loader;