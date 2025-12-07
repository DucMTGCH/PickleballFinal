import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import getPaymentConfig from "~/services/Owner/getPaymentConfig";
import updatePaymentConfig from "~/services/Owner/updatePaymentConfig";

import "./PaymentConfig.scss";

const defaultValues = {
  client_id: "",
  api_key: "",
  checksum_key: "",
};

function PaymentConfig() {
  const [formData, setFormData] = useState(defaultValues);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        const res = await getPaymentConfig();

        if (res?.EC === 1 && res?.DT) {
          setFormData({
            client_id: res.DT.client_id || "",
            api_key: res.DT.api_key || "",
            checksum_key: res.DT.checksum_key || "",
          });
        } else {
          toast.error(res?.EM || "Unable to load payment configuration.");
        }
      } catch (error) {
        console.error("Failed to load payment config:", error);
        toast.error("Unable to load payment configuration. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    try {
      setSaving(true);
      const res = await updatePaymentConfig(formData);

      if (res?.EC === 1) {
        toast.success(res?.EM || "PayOS configuration saved.");
      } else {
        toast.error(res?.EM || "Unable to save PayOS configuration.");
      }
    } catch (error) {
      console.error("Failed to update payment config:", error);
      toast.error("Unable to save PayOS configuration. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="payment-config-page">
      <div className="page-header">
        <h2>PayOS Payment Configuration</h2>
        <p>
          Enter your PayOS keys so customers can pay online.
          You can get this information from{" "}
          <a
            href="https://my.payos.vn"
            target="_blank"
            rel="noreferrer"
          >
            PayOS Dashboard
          </a>
          .
        </p>
      </div>

      {loading ? (
        <div className="card loading-card">Loading configuration...</div>
      ) : (
        <form className="card payment-config-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="client_id">Client ID</label>
            <input
              id="client_id"
              name="client_id"
              type="text"
              value={formData.client_id}
              onChange={handleChange}
              placeholder="PAYOS_CLIENT_ID"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="api_key">API Key</label>
            <textarea
              id="api_key"
              name="api_key"
              value={formData.api_key}
              onChange={handleChange}
              placeholder="PAYOS_API_KEY"
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="checksum_key">Checksum Key</label>
            <textarea
              id="checksum_key"
              name="checksum_key"
              value={formData.checksum_key}
              onChange={handleChange}
              placeholder="PAYOS_CHECKSUM_KEY"
              rows={3}
              required
            />
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      )}

      <div className="helper-card">
        <h3>Tips</h3>
        <ul>
          <li>
            Make sure your PayOS account is activated in test or
            production mode as appropriate.
          </li>
          <li>
            Do not share these keys with others. The system will use them directly
            to create payment links for customers.
          </li>
          <li>
            When changing keys, save the configuration before testing a booking.
          </li>
        </ul>
      </div>
    </div>
  );
}

export default PaymentConfig;

