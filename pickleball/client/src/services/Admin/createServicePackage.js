import httpRequest from "~/utils/httpRequest";

const createServicePackage = (data) => {
  return httpRequest.post("api/admin/service-packages", data);
};

export default createServicePackage;

