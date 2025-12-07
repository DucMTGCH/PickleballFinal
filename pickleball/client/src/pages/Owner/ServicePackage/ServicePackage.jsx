import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import httpRequest from "~/utils/httpRequest";
import "./ServicePackage.scss";

function ServicePackage() {
  const [packages, setPackages] = useState([]);
  const [currentPackage, setCurrentPackage] = useState(null);
  const [recommended, setRecommended] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [months, setMonths] = useState(1);

  useEffect(() => {
    fetchPackages();
    fetchCurrentPackage();
    fetchRecommended();
  }, []);

  const fetchPackages = async () => {
    try {
      const res = await httpRequest.get("api/owner/service-packages");
      if (res.EC === 1) {
        setPackages(res.DT);
      }
    } catch (error) {
      console.error("Error fetching packages:", error);
    }
  };

  const fetchCurrentPackage = async () => {
    try {
      const res = await httpRequest.get("api/owner/service-package/current");
      if (res.EC === 1) {
        setCurrentPackage(res.DT);
      }
    } catch (error) {
      console.error("Error fetching current package:", error);
    }
  };

  const fetchRecommended = async () => {
    try {
      const res = await httpRequest.get("api/owner/service-package/recommended");
      if (res.EC === 1) {
        setRecommended(res.DT);
      }
    } catch (error) {
      console.error("Error fetching recommended:", error);
    }
  };

  const handlePurchase = async (packageName) => {
    setLoading(true);
    try {
      const res = await httpRequest.post("api/owner/service-package/payment", {
        package_name: packageName,
        months: months,
      });

      if (res.EC === 1) {
        // Chuyển hướng đến PayOS
        window.location.href = res.DT.payment_url;
      } else {
        toast.error(res.EM);
      }
    } catch (error) {
      toast.error("An error occurred while creating payment");
      console.error("Error creating payment:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("vi-VN").format(price);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="service-package-container">
      <h2 className="page-title">Service Package</h2>

      {/* Current package information */}
      {currentPackage && (
        <div className="current-package-card">
          <h3>Current Service Package</h3>
          {currentPackage.current_package ? (
            <div className="package-info">
              <p>
                <strong>Package:</strong>{" "}
                {currentPackage.current_package === "basic"
                  ? "Basic"
                  : "Premium"}
              </p>
              <p>
                <strong>Expires:</strong> {formatDate(currentPackage.expires_at)}
              </p>
              <p>
                <strong>Current Fields:</strong> {currentPackage.field_count}
              </p>
              {currentPackage.is_expired && (
                <div className="alert alert-warning">
                  ⚠️ Your service package has expired. Please renew.
                </div>
              )}
            </div>
          ) : (
            <div className="alert alert-info">
              You have not registered any service package yet.
            </div>
          )}
        </div>
      )}

      {/* Package recommendation */}
      {recommended && (
        <div className="recommended-badge">
          💡 Recommendation: You have {recommended.field_count} fields, the{" "}
          {recommended.recommended === "basic" ? "Basic" : "Premium"} package is suitable for you
        </div>
      )}

      {/* list service package */}
      <div className="packages-grid">
        {packages.map((pkg) => (
          <div
            key={pkg._id}
            className={`package-card ${
              recommended?.recommended === pkg.name ? "recommended" : ""
            }`}
          >
            <div className="package-header">
              <h3>
                {pkg.name === "basic" ? "Basic Package" : "Premium Package"}
              </h3>
              {recommended?.recommended === pkg.name && (
                <span className="badge">Recommended</span>
              )}
            </div>

            <div className="package-price">
              <span className="price">
                {formatPrice(pkg.price)} VNĐ
              </span>
              <span className="period">/Month</span>
            </div>

            <div className="package-description">
              <p>{pkg.description}</p>
            </div>

            <div className="package-features">
              <h4>Features:</h4>
              <ul>
                {pkg.features.map((feature, index) => (
                  <li key={index}>✓ {feature}</li>
                ))}
              </ul>
            </div>

            <div className="package-limit">
              <strong>Maximum: {pkg.max_fields} fields</strong>
            </div>

            <div className="package-actions">
              <select
                className="form-select"
                value={months}
                onChange={(e) => setMonths(parseInt(e.target.value))}
              >
                <option value={1}>1 month</option>
                <option value={3}>3 months</option>
                <option value={6}>6 months</option>
                <option value={12}>12 months</option>
              </select>
              <button
                className="btn btn-primary"
                onClick={() => handlePurchase(pkg.name)}
                disabled={loading}
              >
                {loading ? "Processing..." : `Subscribe - ${formatPrice(pkg.price * months)} VND`}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ServicePackage;

