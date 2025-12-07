import httpRequest from "~/utils/httpRequest";

const getServicePackageStats = () => {
  return httpRequest.get("api/admin/service-packages/stats");
};

export default getServicePackageStats;

