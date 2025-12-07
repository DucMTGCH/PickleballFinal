import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { FcPlus } from "react-icons/fc";
import { AiTwotoneCloseCircle } from "react-icons/ai";
import _ from "lodash";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import updateField from "~/services/Field/updateField";
import LocationPickerMap from "~/components/LocationPickerMap/LocationPickerMap";
import "../ModalCreateField/ModalCreateField.scss";

function ModalUpdateField({
  showModalUpdate,
  setShowModalUpdate,
  personalData,
  fetchAllFieldOwner,
}) {
  const [id, setId] = useState("");
  const [nameField, setNameField] = useState("");
  const [typeField, setTypeField] = useState("Bóng đá");
  const [location, setLocation] = useState("");
  const [description, setDecription] = useState("");
  const [images, setImages] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [imagesToDelete, setImagesToDelete] = useState([]);
  const [maxSlots, setMaxSlots] = useState(8);
  const [coordinates, setCoordinates] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (!_.isEmpty(personalData)) {
      setId(personalData._id);
      setNameField(personalData.name);
      setTypeField(personalData.type);
      setLocation(personalData.location);
      setDecription(personalData.description);
      setMaxSlots(personalData.max_slots || 8);
      if (
        personalData.geo_location &&
        Array.isArray(personalData.geo_location.coordinates) &&
        personalData.geo_location.coordinates.length === 2
      ) {
        const [lng, lat] = personalData.geo_location.coordinates;
        setCoordinates([lat, lng]);
      } else {
        setCoordinates(null);
      }

      if (personalData.images && personalData.images.length > 0) {
        const previews = personalData.images.map((image) => ({
          id: uuidv4(),
          preview: `data:image/jpeg;base64,${image}`,
          file: image,
        }));
        setPreviewImages(previews);
        setImages(personalData.images);
      } else {
        setPreviewImages([]);
        setImages([]);
      }
    }
  }, [personalData]);

  // Handle images
  const handleUploadImage = (e) => {
    const files = Array.from(e.target.files);
    const newPreviews = files.map((file) => ({
      id: uuidv4(),
      preview: URL.createObjectURL(file),
      file: file,
    }));

    setPreviewImages((prev) => [...prev, ...newPreviews]);
    setImages((prev) => [...prev, ...newPreviews]); // Save new images to `images`

    e.target.value = null;
  };

  // Remove image function
  const handleRemoveImage = (id) => {
    const previewToRemove = previewImages.find((img) => img.id === id);
    if (!previewToRemove) return;

    // Remove image from `previewImages`
    setPreviewImages((prev) => prev.filter((img) => img.id !== id));

    if (typeof previewToRemove.file === "string") {
      // Add to `imagesToDelete` if it's an old image
      setImagesToDelete((prev) => [...prev, previewToRemove.file]);
      setImages((prev) => prev.filter((img) => img !== previewToRemove.file));
    } else {
      // Remove new image from `images`
      setImages((prev) => prev.filter((img) => img.id !== id));
    }
  };

  const handleClose = () => {
    setShowModalUpdate(false);
    setNameField(personalData.name);
    setTypeField(personalData.type);
    setLocation(personalData.location);
    setDecription(personalData.description);
    if (
      personalData.geo_location &&
      Array.isArray(personalData.geo_location.coordinates) &&
      personalData.geo_location.coordinates.length === 2
    ) {
      const [lng, lat] = personalData.geo_location.coordinates;
      setCoordinates([lat, lng]);
    } else {
      setCoordinates(null);
    }

    if (personalData.images && personalData.images.length > 0) {
      const previews = personalData.images.map((image) => ({
        id: uuidv4(),
        preview: `data:image/jpeg;base64,${image}`,
        file: image,
      }));
      setPreviewImages(previews);
      setImages(personalData.images);
    } else {
      setPreviewImages([]);
      setImages([]);
    }
  };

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

  const handleSubmitUpdate = async () => {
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

    const res = await updateField(
      id,
      trimNameField,
      trimLocation,
      typeField,
      trimDescription,
      images,
      imagesToDelete,
      maxSlots,
      {
        lat: coordinates[0],
        lng: coordinates[1],
      }
    );

    if (res.EC === 1) {
      toast.success(res.EM);
      handleClose();
      fetchAllFieldOwner();
    } else {
      toast.error(res.EM);
    }
  };

  return (
    <>
      <Modal
        show={showModalUpdate}
        onHide={handleClose}
        backdrop="static"
        size="xl"
      >
        <Modal.Header closeButton>
          <Modal.Title>Update Field</Modal.Title>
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
                <option value="Bóng đá">Bóng đá</option>
                <option value="Bóng chuyền">Bóng chuyền</option>
                <option value="Bóng bàn">Bóng bàn</option>
                <option value="Tenis">Tenis</option>
                <option value="Cầu lông">Cầu lông</option>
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
          <Button variant="primary" onClick={handleSubmitUpdate}>
            Update
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalUpdateField;
