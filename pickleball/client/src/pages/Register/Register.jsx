import { useNavigate } from "react-router-dom";
import routeConfig from "~/config/routeConfig";

import "./Register.scss";

function Register() {
  const navigate = useNavigate();

  return (
    <div className="register-wrapper">
      <button
        className="btn-selection"
        onClick={() => navigate(routeConfig.registerUser)}
      >
       User registration
      </button>
      <button
        className="btn-selection"
        onClick={() => navigate(routeConfig.registerOwner)}
      >
      Register for the field owner
      </button>
    </div>
  );
}

export default Register;
