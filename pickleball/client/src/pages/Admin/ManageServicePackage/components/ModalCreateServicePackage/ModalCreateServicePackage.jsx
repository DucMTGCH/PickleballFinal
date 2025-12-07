import { useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import createServicePackage from "~/services/Admin/createServicePackage";
import "./ModalCreateServicePackage.scss";

function ModalCreateServicePackage({
  showModalAdd,
  setShowModalAdd,
  fetchAllServicePackages,
}) {
  const [name, setName] = useState("basic");
  const [price, setPrice] = useState("");
  const [maxFields, setMaxFields] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState([""]);

  const reset = () => {
    setName("basic");
    setPrice("");
    setMaxFields("");
    setDescription("");
    setFeatures([""]);
  };

  const handleClose = () => {
    setShowModalAdd(false);
    reset();
  };

  const handleAddFeature = () => {
    setFeatures([...features, ""]);
  };

  const handleRemoveFeature = (index) => {
    const newFeatures = features.filter((_, i) => i !== index);
    setFeatures(newFeatures);
  };

  const handleFeatureChange = (index, value) => {
    const newFeatures = [...features];
    newFeatures[index] = value;
    setFeatures(newFeatures);
  };

  const handleSubmitCreate = async () => {
    // Validate
    if (!price || Number(price) <= 0) {
      toast.error("Please enter a valid price!");
      return;
    }

    if (!maxFields || Number(maxFields) <= 0) {
      toast.error("Please enter a valid maximum number of fields!");
      return;
    }

    const filteredFeatures = features.filter((f) => f.trim() !== "");

    // Call API
    const res = await createServicePackage({
      name,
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
        show={showModalAdd}
        onHide={handleClose}
        backdrop="static"
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Service Package</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <form className="row row-custom">
            <div className="col-md-6">
              <label className="form-label">Package Name</label>
              <select
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
              >
                <option value="basic">Basic</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label">Price (VND/month)</label>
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
              <label className="form-label">Max Fields</label>
              <input
                type="number"
                className="form-control"
                value={maxFields}
                onChange={(e) => setMaxFields(e.target.value)}
                placeholder="3 or 999 (unlimited)"
                min="1"
              />
            </div>

            <div className="col-md-12">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows="3"
                placeholder="Service package description..."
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
                    placeholder={`Feature ${index + 1}`}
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
                + Add Feature
              </button>
            </div>
          </form>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          <Button variant="primary" onClick={handleSubmitCreate}>
            Add
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalCreateServicePackage;

