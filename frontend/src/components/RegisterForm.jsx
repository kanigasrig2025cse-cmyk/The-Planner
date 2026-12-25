import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import API from "../services/api";

function RegisterForm({ onLogin }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setMessage("");
    setMessageType("");

    const form = e.target;

    const fullName = form.elements.fullName.value.trim();
    const email = form.elements.email.value.trim();

    if (fullName.length < 2) {
      setMessage("Please enter your full name (at least 2 characters).");
      setMessageType("error");
      return;
    }

    if (!form.elements.email.validity.valid || !email) {
      setMessage("Please enter a valid email address.");
      setMessageType("error");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    if (!confirmPassword) {
      setMessage("Please confirm your password.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match. Please try again.");
      setMessageType("error");
      return;
    }

    if (!form.elements.terms.checked) {
      setMessage("Please accept the Terms and Conditions.");
      setMessageType("error");
      return;
    }

    try {
      setIsLoading(true);

      const response = await API.post("/api/auth/register", {
        fullName,
        email,
        password
      });

      setMessage(
        response.data.message || "Account created successfully!"
      );

      setMessageType("success");

      form.reset();
      setPassword("");
      setConfirmPassword("");

    } catch (error) {
      console.error("Registration Error:", error);

      setMessage(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );

      setMessageType("error");

    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-card register-card">

      <h2>Create Account</h2>

      <p className="login-subtitle">
        Join ThePlanner and start organizing your success!
      </p>

      <form onSubmit={handleRegister} noValidate>

        <label htmlFor="register-name">Full Name</label>

        <input
          id="register-name"
          type="text"
          name="fullName"
          placeholder="Enter your full name"
          autoComplete="name"
          required
        />

        <label htmlFor="register-email">Email Address</label>

        <input
          id="register-email"
          type="email"
          name="email"
          placeholder="Enter your email"
          autoComplete="email"
          required
        />

        <label htmlFor="register-password">Password</label>

        <div className="password-wrapper">

          <input
            id="register-password"
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>

        </div>

        <label htmlFor="confirm-password">Confirm Password</label>

        <div className="password-wrapper">

          <input
            id="confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            name="confirmPassword"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
          >
            {showConfirmPassword ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>

        </div>

        <label className="terms-label">
          <input type="checkbox" name="terms" />
          I agree to the Terms and Conditions
        </label>

        <button type="submit" disabled={isLoading}>
          {isLoading ? "Creating Account..." : "Create Account"}
        </button>

      </form>

      {message && (
        <p
          className={`form-message ${messageType}`}
          role="alert"
          style={{
            display: "block",
            width: "100%",
            textAlign: "center",
            fontSize: "14px",
            margin: "12px 0",
            color: messageType === "error" ? "#d93025" : "#188038"
          }}
        >
          {message}
        </p>
      )}

      <p className="continue-text">
        Or Continue With
      </p>

      <div className="social-login">

        {/* GOOGLE */}
        <button type="button" className="social-button google">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" transform="translate(0 4)" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.65 5.94c4.46-4.13 7.12-10.21 7.12-17.59z" />
            <path fill="#FBBC05" d="M10.53 28.59a14.5 14.5 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19z" transform="translate(0 4)" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.65-5.94c-2.13 1.43-4.85 2.27-8.26 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" transform="translate(0 -4)" />
          </svg>
          Google
        </button>

        {/* GITHUB */}
        <button type="button" className="social-button github">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.74.08-.74 1.2.09 1.83 1.23 1.83 1.23 1.07 1.83 2.8 1.3 3.48.99.11-.77.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.38 1.23-3.22-.12-.3-.53-1.52.12-3.17 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.3-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.77.84 1.23 1.91 1.23 3.22 0 4.62-2.8 5.64-5.48 5.94.43.37.81 1.1.81 2.22v3.32c0 .32.22.69.83.57A12 12 0 0 0 12 .5z"
            />
          </svg>
          GitHub
        </button>

        {/* FACEBOOK */}
        <button type="button" className="social-button facebook">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.15 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.03 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.27h3.32l-.53 3.49h-2.79V24C19.61 23.15 24 18.1 24 12.07z"
            />
          </svg>
          Facebook
        </button>

      </div>

      <p className="register-text">
        Already have an account?

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onLogin?.();
          }}
        >
          {" "}Sign In
        </a>
      </p>

    </div>
  );
}

export default RegisterForm;