import { useState } from "react";
import {
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  X
} from "lucide-react";
import { HERO_IMAGE } from "../utils/cuisineImages";
import { loginApi, signupApi } from "../utils/api";

function BrandMarkSmall() {
  return (
    <div className="brand-mark" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 4.2c1.1-1.3-.3-2.1.4-2.9"
          stroke="#D9AE72"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="12" cy="7.2" r="1.4" fill="#F0643B" />
        <path
          d="M4.5 16.2a7.5 7.5 0 0 1 15 0H4.5Z"
          fill="#FFF8F0"
        />
        <rect x="3" y="17.4" width="18" height="2.2" rx="1.1" fill="#F0643B" />
        <path
          d="M8.5 13.8a4.2 4.2 0 0 1 3-3.1"
          stroke="#24243A"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function AuthPage({
  initialMode = "login",
  cities = ["Bengaluru", "Chennai", "Delhi", "Hyderabad", "Mumbai", "Pune"],
  onSuccess,
  onClose
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState(cities[0] || "Bengaluru");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "signup" && name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "signup"
          ? await signupApi({ name, email, phone, city, password })
          : await loginApi({ email, password });

      onSuccess({ user: result.user, token: result.token });
    } catch (err) {
      setError(err.message || "Unable to complete authentication.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-overlay-page" role="dialog" aria-modal="true" aria-label="Customer sign in">
      {/* Editorial Midnight Navy Visual Side */}
      <section className="auth-visual-panel">
        <img
          src={HERO_IMAGE}
          alt="Curated gourmet Indian dining spread"
          referrerPolicy="no-referrer"
        />
        <div className="auth-visual-scrim" aria-hidden="true" />

        <div className="auth-visual-content auth-brand-top">
          <BrandMarkSmall />
          <div>
            <strong>Twiggy Genie</strong>
            <span>Your AI Food Ordering Companion</span>
          </div>
        </div>

        <div className="auth-visual-content auth-headline-block">
          <span className="auth-kicker">
            <Sparkles size={13} />
            <span>Private Dining Concierge · MCP Verified</span>
          </span>
          <h1>Fine flavours, ordered naturally with complete confidence.</h1>
          <p>
            Create your Twiggy Genie account to save personal delivery addresses, keep your own private cart and order history, and check out seamlessly with verified allergen safeguards.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-card">
              <strong className="num">120</strong>
              <span>Restaurants</span>
            </div>
            <div className="auth-highlight-card">
              <strong className="num">3,000</strong>
              <span>Curated Dishes</span>
            </div>
            <div className="auth-highlight-card">
              <strong className="num">8</strong>
              <span>MCP Tools</span>
            </div>
          </div>
        </div>

        <div
          className="auth-visual-content"
          style={{ fontSize: "12px", color: "rgba(255, 248, 240, 0.65)" }}
        >
          Every order requires explicit review and confirmation before placement.
        </div>
      </section>

      {/* Luxury Ivory Auth Form Side */}
      <section className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-card-header">
            <div>
              <h2>{mode === "signup" ? "Create Account" : "Welcome Back"}</h2>
              <p>
                {mode === "signup"
                  ? "Start saving addresses and tracking your orders."
                  : "Sign in to access your addresses, cart, and orders."}
              </p>
            </div>
            {onClose && (
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Close authentication page"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "is-active" : ""}
              onClick={() => switchMode("login")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "is-active" : ""}
              onClick={() => switchMode("signup")}
            >
              Create Account
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {mode === "signup" && (
              <div className="field-group">
                <label htmlFor="auth-name">Full Name</label>
                <div className="field-input-wrap">
                  <User size={16} className="field-icon-left" />
                  <input
                    id="auth-name"
                    type="text"
                    className="field-input has-icon"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    autoComplete="name"
                    required
                  />
                </div>
              </div>
            )}

            <div className="field-group">
              <label htmlFor="auth-email">Email Address</label>
              <div className="field-input-wrap">
                <Mail size={16} className="field-icon-left" />
                <input
                  id="auth-email"
                  type="email"
                  className="field-input has-icon"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {mode === "signup" && (
              <div className="form-grid-2">
                <div className="field-group">
                  <label htmlFor="auth-phone">Phone (Optional)</label>
                  <div className="field-input-wrap">
                    <Phone size={15} className="field-icon-left" />
                    <input
                      id="auth-phone"
                      type="tel"
                      className="field-input has-icon"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      autoComplete="tel"
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="auth-city">Preferred City</label>
                  <select
                    id="auth-city"
                    className="field-select"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="field-group">
              <label htmlFor="auth-password">Password</label>
              <div className="field-input-wrap">
                <Lock size={16} className="field-icon-left" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  className="field-input has-icon has-trailing"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                />
                <button
                  type="button"
                  className="field-icon-right"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <div className="form-error" role="alert">{error}</div>}

            <button type="submit" className="btn-primary full-width" disabled={submitting} style={{ height: 46, marginTop: 4 }}>
              <span>
                {submitting
                  ? mode === "signup"
                    ? "Creating account..."
                    : "Signing in..."
                  : mode === "signup"
                  ? "Create Account"
                  : "Sign In"}
              </span>
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          {onClose && (
            <>
              <div className="auth-divider">or</div>
              <button type="button" className="btn-secondary full-width" onClick={onClose}>
                Continue as Guest Explorer
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default AuthPage;
