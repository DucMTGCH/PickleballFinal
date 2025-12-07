import httpRequest from "~/utils/httpRequest";

const updatePaymentConfig = (payload) => {
  return httpRequest.put("api/owner/payment-config", payload);
};

export default updatePaymentConfig;

