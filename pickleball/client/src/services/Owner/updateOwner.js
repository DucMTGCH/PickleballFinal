import httpRequest from "~/utils/httpRequest";

const updateOwner = ({
  id,
  businessName,
  address,
  phoneNumber,
  accountStatus,
  image,
}) => {
  if (!id) {
    throw new Error("Missing owner id");
  }

  const data = new FormData();

  if (businessName !== undefined) {
    data.append("business_name", businessName);
  }

  if (address !== undefined) {
    data.append("address", address);
  }

  if (phoneNumber !== undefined) {
    data.append("phone_number", phoneNumber);
  }

  if (accountStatus !== undefined && accountStatus !== null) {
    data.append("account_status", accountStatus);
  }

  if (image instanceof Blob) {
    data.append("profile_picture", image);
  }

  // Debug FormData
  if (import.meta.env.DEV) {
    const debugPayload = [];
    for (const [key, value] of data.entries()) {
      debugPayload.push({
        key,
        value: value instanceof Blob ? `[Blob:${value.type || "binary"}]` : value,
      });
    }
    console.table(debugPayload);
  }

  return httpRequest.put(`api/admin/owners/${id}`, data);
};

export default updateOwner;
