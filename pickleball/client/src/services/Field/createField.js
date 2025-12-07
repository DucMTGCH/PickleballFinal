import httpRequest from "~/utils/httpRequest";

const createField = (
  name,
  location,
  description,
  images,
  type,
  maxSlots,
  coordinates
) => {
  const data = new FormData();
  data.append("name", name);
  data.append("location", location);
  data.append("description", description);
  images.forEach((image) => {
    data.append("images", image);
  });
  data.append("type", type);
  if (maxSlots) {
    data.append("max_slots", maxSlots);
  }
  if (coordinates && coordinates.lat !== undefined && coordinates.lng !== undefined) {
    data.append("latitude", coordinates.lat);
    data.append("longitude", coordinates.lng);
  }

  return httpRequest.post("api/fields", data);
};

export default createField;
