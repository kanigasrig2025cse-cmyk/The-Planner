import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import API from "../services/api";

function LoginForm({ onRegister, onLogin }) {
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  // HANDLE LOGIN
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError(false);

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError(true);
      setMessage("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/api/auth/login", {
        email: trimmedEmail,
        password
      });

      if (
        !response.data.success ||
        !response.data.token ||
        !response.data.user
      ) {
        throw new Error("Invalid login response from server.");
      }

      // STORE JWT TOKEN
      sessionStorage.setItem("token", response.data.token);

      // STORE USER DETAILS
      sessionStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      setMessage("Login successful!");

      // NAVIGATE TO DASHBOARD
      if (onLogin) {
        onLogin(response.data.user);
      }

    } catch (err) {
      setError(true);

      setMessage(
        err.response?.data?.message ||
        err.message ||
        "Unable to connect to the server. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-card">

      <h2>Welcome Back!</h2>

      <p className="login-subtitle">
        Login to continue to ThePlanner
      </p>

      <form onSubmit={handleSubmit}>

        <label htmlFor="login-email">Email</label>

        <input
          id="login-email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <label htmlFor="login-password">Password</label>

        <div className="password-wrapper">

          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
          >
            {showPassword ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>

        </div>

        <div className="form-options">

          <label className="remember-me">
            <input type="checkbox" />
            Remember me
          </label>

          <a
            href="#"
            onClick={(e) => e.preventDefault()}
          >
            Forgot Password?
          </a>

        </div>

        {message && (
          <p
            role="alert"
            style={{
              color: error ? "#d32f2f" : "#218838",
              fontSize: "14px",
              marginTop: "10px"
            }}
          >
            {message}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Signing In..." : "Sign In"}
        </button>

      </form>

      <p className="continue-text">
        Or Continue With
      </p>

      <div className="social-login">

        {/* GOOGLE */}
        <button type="button">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.62 5.91c4.45-4.1 7.15-10.14 7.15-17.56Z"/>
            <path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.77 24c0-1.59.27-3.13.77-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.98-6.19Z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.89l-7.62-5.91c-2.11 1.41-4.81 2.25-8.29 2.25-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
          </svg>
          Google
        </button>

        {/* GITHUB */}
        <button type="button">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2.16c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.95.1-.74.4-1.25.73-1.54-2.57-.29-5.28-1.29-5.28-5.73 0-1.27.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.16 1.19a10.9 10.9 0 0 1 5.76 0c2.2-1.5 3.16-1.19 3.16-1.19.63 1.59.23 2.77.11 3.06.74.81.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.11 0 4.45-2.71 5.43-5.29 5.72.42.36.78 1.06.78 2.14v3.21c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .5Z"/>
          </svg>
          GitHub
        </button>

        {/* FACEBOOK */}
        <button type="button">
          <svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
            <path d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.35c0-3 1.79-4.66 4.52-4.66 1.31 0 2.68.24 2.68.24v2.95h-1.51c-1.49 0-1.96.93-1.96 1.88V12h3.34l-.53 3.47h-2.81v8.38A12 12 0 0 0 24 12Z"/>
          </svg>
          Facebook
        </button>

      </div>

      <p className="register-text">
        Don't have an account yet?

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onRegister?.();
          }}
        >
          {" "}Register for free
        </a>
      </p>

    </div>
  );
}

export default LoginForm;