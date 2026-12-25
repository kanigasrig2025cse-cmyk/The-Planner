import LoginForm from "../components/LoginForm";
import BrandSection from "../components/BrandSection";

function Login({ onRegister, onLogin }) {
  return (
    <div className="login-page">
      <h1 className="logo">THE PLANNER</h1>

      <div className="login-container">
        <LoginForm
          onRegister={onRegister}
          onLogin={onLogin}
        />

        <BrandSection />
      </div>
    </div>
  );
}

export default Login;