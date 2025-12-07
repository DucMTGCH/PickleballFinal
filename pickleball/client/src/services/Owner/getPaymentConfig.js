import httpRequest from "~/utils/httpRequest";

const getPaymentConfig = () => {
  return httpRequest.get("api/owner/payment-config");
};

export default getPaymentConfig;

