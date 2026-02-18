import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const response = await axios.get("/api/auth/user", {
        withCredentials: true,
      });
      if (response.data.user) {
        navigate("/");
      }
    } catch (error) {
      console.error("Error checking user:", error);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = "/auth/google";
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome to MovieStream</h1>
        <p>Sign in to watch and download your favorite movies</p>
        <button onClick={handleGoogleLogin} className="google-btn">
          <img
            src="https://www.google.com/favicon.ico"
            alt="Google"
            className="google-icon"
          />
          Continue with Google
        </button>
      </div>
    </div>
  );
}

export default Login;
