import { useState, useEffect } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import _ from "lodash";

import updateServicePackage from "~/services/Admin/updateServicePackage";
import "./ModalUpdateServicePackage.scss";

function ModalUpdateServicePackage({
  showModalUpdate,
  setShowModalUpdate,
  personalData,
  fetchAllServicePackages,
}) {
  const [id, setId] = useState("");
  const [price, setPrice] = useState("");
  const [maxFields, setMaxFields] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState([""]);

  useEffect(() => {
    if (!_.isEmpty(personalData)) {
      setId(personalData._id);
      setPrice(personalData.price?.toString() || "");
      setMaxFields(personalData.max_fields?.toString() || "");
      setDescription(personalData.description || "");
      setFeatures(
        personalData.features && personalData.features.length > 0
          ? personalData.features
          : [""]
      );
    }
  }, [personalData]);

  const handleClose = () => {
    setShowModalUpdate(false);
    if (!_.isEmpty(personalData)) {
      setPrice(personalData.price?.toString() || "");
      setMaxFields(personalData.max_fields?.toString() || "");
      setDescription(personalData.description || "");
      setFeatures(
        personalData.features && personalData.features.length > 0
          ? personalData.features
          : [""]
      );
    }
  };

  const handleAddFeature = () => {
    setFeatures([...features, ""]);
  };

  const handleRemoveFeature = (index) => {
    const newFeatures = features.filter((_, i) => i !== index);
    setFeatures(newFeatures.length > 0 ? newFeatures : [""]);
  };

  const handleFeatureChange = (index, value) => {
    const newFeatures = [...features];
    newFeatures[index] = value;
    setFeatures(newFeatures);
  };

  const handleSubmitUpdate = async () => {
    // Validate
    if (!price || Number(price) <= 0) {
      toast.error("Please enter a valid price!");
      return;
    }

    if (!maxFields || Number(maxFields) <= 0) {
      toast.error("Please enter the maximum valid number of courts!");
      return;
    }

    const filteredFeatures = features.filter((f) => f.trim() !== "");

    // Call API
    const res = await updateServicePackage(id, {
      price: Number(price),
      max_fields: Number(maxFields),
      description: description.trim(),
      features: filteredFeatures,
    });

    if (res.EC === 1) {
      toast.success(res.EM);
      handleClose();
      fetchAllServicePackages();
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
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>
          Update service packs - {personalData.name === "basic" ? "simple" : "premium"}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <form className="row row-custom">
            <div className="col-md-6">
              <label className="form-label">Price (VND/Month)</label>
              <input
                type="number"
                className="form-control"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="500000"
                min="0"
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Maximum number of yards</label>
              <input
                type="number"
                className="form-control"
                value={maxFields}
                onChange={(e) => setMaxFields(e.target.value)}
                placeholder="3 or 999 (no limit)"
                min="1"
              />
            </div>

            <div className="col-md-12">
              <label className="form-label">Describe</label>
              <textarea
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows="3"
                placeholder="Describe service package..."
              />
            </div>

            <div className="col-md-12">
              <label className="form-label">Features</label>
              {features.map((feature, index) => (
                <div key={index} className="feature-input-group">
                  <input
                    type="text"
                    className="form-control"
                    value={feature}
                    onChange={(e) => handleFeatureChange(index, e.target.value)}
                    placeholder={`Features ${index + 1}`}
                  />
                  {features.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemoveFeature(index)}
                    >
            Delete
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm mt-2"
                onClick={handleAddFeature}
              >
                + Add Features
              </button>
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

export default ModalUpdateServicePackage;

