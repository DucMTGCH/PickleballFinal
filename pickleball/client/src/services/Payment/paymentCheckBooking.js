import httpRequest from "~/utils/httpRequest";

const paymentCheckBooking = (apptransid) => {
  return httpRequest.post("api/payment/check", { apptransid });
};

export default paymentCheckBooking;

