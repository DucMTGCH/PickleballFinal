import { useState, useEffect } from "react";
import { FcPlus } from "react-icons/fc";
import _ from "lodash";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import updateOwner from "~/services/Owner/updateOwner";
import "../ModalCreateOwner/ModalCreateOwner.scss";

function ModalUpdateOwner({
  showModalUpdate,
  setShowModalUpdate,
  personalData,
  fetchAllOwner,
}) {
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [image, setImage] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [accountStatus, setAccountStatus] = useState("inactive");

  // Load again whenever modal mở + personalData thay đổi
  useEffect(() => {
    if (showModalUpdate && !_.isEmpty(personalData)) {
      setId(personalData._id || personalData.id || "");
      setEmail(personalData.email);
      setPassword(personalData.password);
      setBusinessName(personalData.business_name);
      setPhoneNumber(personalData.phone_number);
      setAddress(personalData.address);
      setAccountStatus(personalData.account_status || "inactive");

      if (personalData.profile_picture) {
        setPreviewImage(
          `data:image/jpeg;base64,${personalData.profile_picture}`
        );
      } else {
        setPreviewImage("");
      }
    }
  }, [personalData, showModalUpdate]);

  const handleUploadImage = (e) => {
    if (e.target.files[0]) {
      setPreviewImage(URL.createObjectURL(e.target.files[0]));
      setImage(e.target.files[0]);
    }
  };

  const handleClose = () => {
    setShowModalUpdate(false);

    // Reset toàn bộ state khi đóng
    setId("");
    setEmail("");
    setPassword("");
    setBusinessName("");
    setPhoneNumber("");
    setAddress("");
    setAccountStatus("inactive");
    setImage("");
    setPreviewImage("");
  };

  const handleSubmitUpdate = async () => {
    const trimBusinessName = businessName.trim();
    const trimPhoneNumber = phoneNumber.trim();
    const trimAddress = address.trim();

    if (!trimBusinessName) {
      toast.error("Invalid business name!");
      return;
    }

    if (
      trimPhoneNumber.length !== 10 ||
      /\s/.test(trimPhoneNumber) ||
      /[a-zA-Z]/.test(trimPhoneNumber)
    ) {
      toast.error("Invalid phone number!");
      return;
    }

    if (!trimAddress) {
      toast.error("Invalid address!");
      return;
    }

    const res = await updateOwner({
      id,
      businessName: trimBusinessName,
      address: trimAddress,
      phoneNumber: trimPhoneNumber,
      accountStatus,
      image,
    });

    if (res.EC === 1) {
      toast.success(res.EM);
      fetchAllOwner();
      handleClose();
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
          <Modal.Title>Update stadium information</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <form className="row row-custom">
            <div className="col-md-6">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                disabled
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Account status</label>
              <select
                className="form-control"
                value={accountStatus}
                onChange={(e) => setAccountStatus(e.target.value)}
              >
                <option value="active">Active</option>
                <option value="inactive">Waiting for approval</option>
                <option value="suspended">Temporarily locked</option>
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                disabled
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">FullName</label>
              <input
                type="text"
                className="form-control"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="form-control"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>

            <div className="col-md-12">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="col-md-12 btn-upload">
              <label className="label-upload" htmlFor="label-upload">
                <FcPlus />
                Upload a photo
              </label>
              <input
                type="file"
                accept="image/jpeg"
                id="label-upload"
                hidden
                onChange={(e) => handleUploadImage(e)}
              />
            </div>

            <div className="col-md-12 img-preview">
              {previewImage ? (
                <img src={previewImage} alt="Error" />
              ) : (
                <span>Preview Image</span>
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

export default ModalUpdateOwner;
