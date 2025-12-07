import httpRequest from "~/utils/httpRequest";

const deleteServicePackage = (id) => {
  return httpRequest.delete(`api/admin/service-packages/${id}`);
};

export default deleteServicePackage;

