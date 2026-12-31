import { memo, useCallback, useState } from 'react';
import {
  IconArrowRight,
  IconCheckCircle,
  IconLocation,
  IconMail,
  IconPhone,
} from '../components/UI/AtlasIcons';
import footerContent from '../api/footer.json';
import './styles/Contact.css';

const iconMap = {
  IoCallSharp: <IconPhone size={16} />,
  MdPlace: <IconLocation size={16} />,
  TbMailPlus: <IconMail size={16} />,
};

const Contact = memo(() => {
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }, []);

  const handleFormSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const nextErrors = {};
      if (formState.name.trim().length < 2) {
        nextErrors.name = 'Please enter your name.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
        nextErrors.email = 'Please enter a valid email address.';
      }
      if (formState.message.trim().length < 8) {
        nextErrors.message = 'Please include a short message (at least 8 characters).';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      setErrors({});
      setSubmitted({
        name: formState.name.trim(),
        email: formState.email.trim(),
        message: formState.message.trim(),
      });
      setFormState({ name: '', email: '', message: '' });
    },
    [formState],
  );

  return (
    <section className="contact-page">
      <div className="container contact-layout">
        <div className="contact-info-col">
          <p className="chapter-kicker">Direct Correspondence</p>
          <h1 className="contact-title">
            Write to the <em>atlas</em>.
          </h1>
          <p className="contact-lead">
            Have a question about OrbitAtlas, spotted a geographic record worth
            refining, or want to collaborate? Send a dispatch below.
          </p>

          <div className="contact-channels">
            {footerContent.map(({ title, value, icon }) => (
              <div className="contact-channel-row" key={title}>
                <span className="contact-channel-icon">{iconMap[icon]}</span>
                <div>
                  <p className="contact-channel-label condensed">{title}</p>
                  <p className="contact-channel-value mono">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="contact-form-col">
          {submitted ? (
            <div className="contact-receipt" role="status" aria-live="polite">
              <IconCheckCircle size={32} className="receipt-icon" />
              <h2 className="receipt-title">Dispatch received</h2>
              <p className="receipt-copy">
                Thank you, {submitted.name}. Your note has been logged for{' '}
                <span className="mono">{submitted.email}</span>.
              </p>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSubmitted(null)}
              >
                Send Another Dispatch
              </button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={handleFormSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="contact-name" className="form-label condensed">
                  Name
                </label>
                <input
                  id="contact-name"
                  className={`form-input ${errors.name ? 'has-error' : ''}`}
                  type="text"
                  name="name"
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'err-name' : undefined}
                  placeholder="Enter your name"
                  value={formState.name}
                  onChange={handleChange}
                />
                {errors.name && (
                  <p id="err-name" className="form-error" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="contact-email" className="form-label condensed">
                  Email
                </label>
                <input
                  id="contact-email"
                  className={`form-input ${errors.email ? 'has-error' : ''}`}
                  type="email"
                  name="email"
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'err-email' : undefined}
                  placeholder="Enter your email"
                  value={formState.email}
                  onChange={handleChange}
                />
                {errors.email && (
                  <p id="err-email" className="form-error" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="contact-message" className="form-label condensed">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  className={`form-textarea ${errors.message ? 'has-error' : ''}`}
                  name="message"
                  rows={5}
                  required
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'err-message' : undefined}
                  placeholder="Write your note..."
                  value={formState.message}
                  onChange={handleChange}
                />
                {errors.message && (
                  <p id="err-message" className="form-error" role="alert">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="contact-submit-row">
                <button type="submit" className="btn-primary">
                  <span>Send Dispatch</span>
                  <IconArrowRight size={16} />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
});

export default Contact;