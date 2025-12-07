import httpRequest from "~/utils/httpRequest";

const getAllServicePackages = () => {
  return httpRequest.get("api/admin/service-packages");
};

export default getAllServicePackages;

