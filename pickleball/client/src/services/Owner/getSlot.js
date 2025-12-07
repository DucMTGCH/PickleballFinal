import httpRequest from "~/utils/httpRequest";

const getSlot = () => {
  return httpRequest.get("api/owner/service-package/current");
};

export default getSlot;

