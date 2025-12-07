import httpRequest from "~/utils/httpRequest";

const updateServicePackage = (id, data) => {
  return httpRequest.put(`api/admin/service-packages/${id}`, data);
};

export default updateServicePackage;

