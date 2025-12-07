import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import routeConfig from "~/config/routeConfig";
import "./ServicePackageSuccess.scss";

function ServicePackageSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const statusParam = (searchParams.get("status") || "").toLowerCase();
    const codeParam = searchParams.get("code");
    const cancelParam = (searchParams.get("cancel") || "").toLowerCase();

    const isCancelled = cancelParam === "true";
    const isSuccess =
      statusParam === "success" ||
      statusParam === "paid" ||
      (codeParam === "00" && !isCancelled);

    if (isSuccess) {
      setStatus("success");
      setMessage("Payment successful! Service package has been activated.");
      toast.success("Payment successful! Service package has been activated.");
      setTimeout(() => {
        navigate(routeConfig.servicePackage);
      }, 3000);
    } else if (isCancelled || statusParam === "cancelled") {
      setStatus("failed");
      setMessage("Payment has been cancelled..");
      toast.error("Payment has been cancelled..");
    } else if (statusParam) {
      setStatus("failed");
      setMessage("Payment failed. Please try again.");
      toast.error("Payment failed. Please try again.");
    } else {
      setStatus(null);
      setMessage("");
    }
  }, [searchParams, navigate]);

  return (
    <div className="payment-success-container">
      <div className="payment-card">
        {status === "success" ? (
          <>
            <div className="success-icon">✅</div>
            <h2>Payment successful!</h2>
            <p>Your service package has been successfully activated..</p>
            <p className="redirect-message">
             Redirecting to service package management page...
            </p>
            <button
              className="btn btn-primary"
              onClick={() => navigate(routeConfig.servicePackage)}
            >
           Come back now
            </button>
          </>
        ) : status === "failed" ? (
          <>
            <div className="error-icon">❌</div>
            <h2>Payment failed</h2>
            <p>{message || "has been appear Error in Payment ."}</p>
            <p>Please try again or contact support if the problem persists..</p>
            <button
              className="btn btn-primary"
              onClick={() => navigate(routeConfig.servicePackage)}
            >
             Back
            </button>
          </>
        ) : (
          <>
            <div className="loading-icon">⏳</div>
            <h2>Processing...</h2>
            <p>Please wait a moment.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default ServicePackageSuccess;

