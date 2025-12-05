import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

function AuthSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get("token");

    if (token) {
      localStorage.setItem("token", token);
      window.location.href = "/"; // force reload so App.jsx picks up token
    } else {
      navigate("/login?error=missing_token");
    }
  }, [location, navigate]);

  return <div>Signing you in with Google...</div>;
}

export default AuthSuccess;
