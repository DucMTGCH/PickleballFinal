import { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { FcPlus } from "react-icons/fc";
import { AiTwotoneCloseCircle } from "react-icons/ai";
import { toast } from "react-toastify";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";

import paymentOwner from "~/services/Payment/paymentOwner";
import paymentCheck from "~/services/Payment/paymentCheck";
import createField from "~/services/Field/createField";
import LocationPickerMap from "~/components/LocationPickerMap/LocationPickerMap";
import "./ModalCreateField.scss";
import httpRequest from "~/utils/httpRequest";

function ModalCreateField({
  showModalAdd,
  setShowModalAdd,
  fetchAllFieldOwner,
}) {
  const [nameField, setNameField] = useState("");
  const [typeField, setTypeField] = useState("pickleball");
  const [location, setLocation] = useState("");
  const [description, setDecription] = useState("");
  const [images, setImages] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [maxSlots, setMaxSlots] = useState(8);
  const [coordinates, setCoordinates] = useState(null); // [lat, lng]
  const [isLocating, setIsLocating] = useState(false);
  const [packageInfo, setPackageInfo] = useState(null);
  const [servicePackages, setServicePackages] = useState([]);
  const [isCheckingPackage, setIsCheckingPackage] = useState(false);

  // Handle images
  const handleUploadImage = (e) => {
    const files = Array.from(e.target.files);

    const newPreviews = files.map((file) => ({
      id: uuidv4(), // Use uuid for unique ID
      preview: URL.createObjectURL(file),
      file: file,
    }));

    setPreviewImages((prev) => [...prev, ...newPreviews]);
    setImages((prev) => [...prev, ...files]);

    e.target.value = null;
  };

  // Remove image function
  const handleRemoveImage = (id) => {
    // Find file to remove based on ID in previewImages
    const previewToRemove = previewImages.find((img) => img.id === id);
    if (!previewToRemove) return;

    // Remove image from previewImages and images
    setPreviewImages((prev) => prev.filter((img) => img.id !== id));
    setImages((prev) => prev.filter((img) => img !== previewToRemove.file));
  };

  const reset = () => {
    setNameField("");
    setTypeField("pickleball");
    setLocation("");
    setDecription("");
    setImages([]);
    setPreviewImages([]);
    setMaxSlots(8);
    setCoordinates(null);
    setIsLocating(false);
  };

  useEffect(() => {
    if (showModalAdd) {
      fetchPackageData();
    }
  }, [showModalAdd]);

  const fetchPackageData = async () => {
    setIsCheckingPackage(true);
    try {
      const [currentRes, packagesRes] = await Promise.all([
        httpRequest.get("api/owner/service-package/current"),
        httpRequest.get("api/owner/service-packages"),
      ]);

      if (currentRes?.EC === 1) {
        setPackageInfo(currentRes.DT);
      } else if (currentRes?.EM) {
        toast.error(currentRes.EM);
      }

      if (packagesRes?.EC === 1) {
        setServicePackages(packagesRes.DT);
      } else if (packagesRes?.EM) {
        toast.error(packagesRes.EM);
      }
    } catch (error) {
      console.error("Error fetching service package data:", error);
      toast.error("Unable to fetch service package information. Please try again.");
    } finally {
      setIsCheckingPackage(false);
    }
  };

  const getCurrentPackageLimit = () => {
    if (!packageInfo?.current_package) return 0;
    const currentPackage = servicePackages.find(
      (pkg) => pkg.name === packageInfo.current_package
    );
    return currentPackage?.max_fields || 0;
  };

  const validateServicePackageBeforeCreate = () => {
    if (isCheckingPackage) {
      toast.info("Checking service package, please try again later.");
      return false;
    }

    if (!packageInfo) {
      toast.error("Unable to determine service package. Please try again later.");
      return false;
    }

    if (!packageInfo.current_package) {
      toast.error("You need to register a service package before creating a field.");
      return false;
    }

    if (packageInfo.is_expired) {
      toast.error("Your service package has expired. Please renew to continue.");
      return false;
    }

    const maxFieldsAllowed = getCurrentPackageLimit();
    if (maxFieldsAllowed && packageInfo.field_count >= maxFieldsAllowed) {
      toast.error(
        `The ${packageInfo.current_package} package only allows a maximum of ${maxFieldsAllowed} fields. Please upgrade your package to continue.`
      );
      return false;
    }

    return true;
  };

  const remainingFieldQuota = (() => {
    if (!packageInfo?.current_package) return null;
    const limit = getCurrentPackageLimit();
    if (!limit) return null;
    return Math.max(limit - (packageInfo.field_count || 0), 0);
  })();
  const handleLocateAddress = async () => {
    const query = location.trim();
    if (!query) {
      toast.error("Please enter an address to locate on the map!");
      return;
    }

    setIsLocating(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          query
        )}`
      );
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        const { lat, lon } = data[0];
        setCoordinates([parseFloat(lat), parseFloat(lon)]);
        toast.success("Address located on the map!");
      } else {
        toast.error("Address not found. Please enter a more specific address.");
      }
    } catch (error) {
      console.error("Locate address error:", error);
      toast.error("Unable to locate address at this time. Please try again later.");
    } finally {
      setIsLocating(false);
    }
  };


  const handleClose = () => {
    setShowModalAdd(false);
    reset();
  };

  // Handle add field
  const handleAddField = async () => {



    const trimNameField = nameField.trim();
    const trimLocation = location.trim();
    const trimDescription = description.trim();


    if (!trimNameField) {
      toast.error("Field name cannot be empty!");
      return;
    }

    if (!trimLocation) {
      toast.error("Address cannot be empty!");
      return;
    }

    if (
      !coordinates ||
      !Array.isArray(coordinates) ||
      coordinates.length !== 2
    ) {
      toast.error("Please select an accurate location on the map!");
      return;
    }

    if (!validateServicePackageBeforeCreate()) {
      return;
    }

    try {
      const res = await paymentOwner();

      if (!res || !res.paymentlink || !res.apptransid) {
        const message =
          res?.EM ||
          res?.message ||
          "Unable to create payment link. Please check PayOS configuration.";
        toast.error(message);
        return;
      }

      window.open(res.paymentlink, "_blank");

      const interval = setInterval(async () => {
        try {
          const check = await paymentCheck(res.apptransid);

          if (check?.EC === 1) {
            clearInterval(interval);
            // Call API to add field
            const res2 = await createField(
              trimNameField,
              trimLocation,
              trimDescription,
              images,
              typeField,
              maxSlots,
              {
                lat: coordinates[0],
                lng: coordinates[1],
              }
            );

            if (res2.EC === 1) {
              toast.success(res2.EM);
              fetchAllFieldOwner();
              setPackageInfo((prev) =>
                prev
                  ? {
                      ...prev,
                      field_count: (prev.field_count || 0) + 1,
                    }
                  : prev
              );
              handleClose();
            } else {
              toast.error(res2.EM || "Unable to create field.");
            }
          }
        } catch (error) {
          console.error("Error checking payment status:", error);
        }
      }, 5000); // Check every 5 seconds
    } catch (error) {
      toast.error("Unable to create payment link. Please try again.");
      console.error("Error creating payment link:", error);
    }
  };

  return (
    <>
      <Modal
        show={showModalAdd}
        onHide={handleClose}
        backdrop="static"
        size="xl"
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Field</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <form className="row row-custom">
            <div className="col-md-6">
              <label className="form-label">Field Name</label>
              <input
                type="text"
                className="form-control"
                value={nameField}
                onChange={(e) => setNameField(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Field Type</label>
              <select
                className="form-control"
                value={typeField}
                onChange={(e) => setTypeField(e.target.value)}
              >
                <option value="pickleball">pickleball</option>
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="col-md-12">
              {isCheckingPackage ? (
                <div className="alert alert-info mt-3">
                  Checking field creation permission according to service package...
                </div>
              ) : packageInfo?.current_package ? (
                <div className="alert alert-success mt-3">
                  Current Package:{" "}
                  <strong>
                    {packageInfo.current_package === "basic"
                      ? "Basic"
                      : "Premium"}
                  </strong>{" "}
                  | Current Fields: {packageInfo.field_count || 0}
                  {remainingFieldQuota !== null && (
                    <>
                      {" "}
                      | Can create more: {remainingFieldQuota} fields
                    </>
                  )}
                </div>
              ) : (
                <div className="alert alert-warning mt-3">
                  You have not registered a service package. Please register before creating a field.
                </div>
              )}
            </div>

            <div className="col-md-6 d-flex flex-column">
              <label className="form-label">Coordinates (Lat, Lng)</label>
              <div className="coordinate-pill">
                {coordinates
                  ? `${coordinates[0].toFixed(6)}, ${coordinates[1].toFixed(6)}`
                  : "Not selected"}
              </div>
              <div className="mt-2 d-flex gap-2 flex-wrap">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={handleLocateAddress}
                  disabled={isLocating}
                >
                  {isLocating ? "Locating..." : "Locate by Address"}
                </Button>
                <small className="text-muted align-self-center">
                  Click on the map below to manually select a location.
                </small>
              </div>
            </div>

            <div className="col-md-12">
              <LocationPickerMap
                coordinates={coordinates}
                onChange={setCoordinates}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Description</label>
              <input
                type="text"
                className="form-control"
                value={description}
                onChange={(e) => setDecription(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Max Slots</label>
              <input
                type="number"
                className="form-control"
                min="1"
                value={maxSlots}
                onChange={(e) => setMaxSlots(parseInt(e.target.value) || 8)}
              />
              <small className="form-text text-muted">
                Number of people who can book the same time slot (default: 8)
              </small>
            </div>

            <div className="col-md-12 btn-upload">
              <label className="label-upload" htmlFor="label-upload">
                <FcPlus />
                Upload Images
              </label>
              <input
                type="file"
                accept="image/jpeg"
                id="label-upload"
                hidden
                multiple
                onChange={(e) => handleUploadImage(e)}
              />
            </div>

            <div className="col-md-12 img-preview-field">
              {previewImages.length > 0 ? (
                previewImages.map((image) => (
                  <div key={image.id} className="img-item">
                    <img src={image.preview} alt="preview" />
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => handleRemoveImage(image.id)}
                    >
                      <AiTwotoneCloseCircle />
                    </button>
                  </div>
                ))
              ) : (
                <span>Preview Images</span>
              )}
            </div>
          </form>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          <Button variant="primary" onClick={handleAddField}>
            Add
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalCreateField;
