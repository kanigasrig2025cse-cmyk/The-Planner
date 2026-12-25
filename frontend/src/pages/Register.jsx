import RegisterForm from "../components/RegisterForm";
import BrandSection from "../components/BrandSection";

function Register({ onLogin }) {
  return (
    <div className="login-page">
      <h1 className="logo">THE PLANNER</h1>

      <div className="login-container">
        <RegisterForm onLogin={onLogin} />
        <BrandSection />
      </div>
    </div>
  );
}

export default Register;