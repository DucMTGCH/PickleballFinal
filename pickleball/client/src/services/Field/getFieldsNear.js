import httpRequest from "~/utils/httpRequest";

const getFieldsNear = (lat, lng, radiusKm = 20) => {
  return httpRequest.get("api/fields/nearby", {
    params: {
      lat,
      lng,
      radiusKm,
    },
  });
};

export default getFieldsNear;

