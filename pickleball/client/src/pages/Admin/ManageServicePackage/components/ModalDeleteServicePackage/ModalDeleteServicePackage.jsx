import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import deleteServicePackage from "~/services/Admin/deleteServicePackage";

function ModalDeleteServicePackage({
  showModalDelete,
  setShowModalDelete,
  personalData,
  fetchAllServicePackages,
}) {
  const handleClose = () => setShowModalDelete(false);

  const handleSubmitDelete = async () => {
    const res = await deleteServicePackage(personalData._id);
    if (res.EC === 1) {
      toast.success(res.EM);
      handleClose();
      fetchAllServicePackages();
    } else {
      toast.error(res.EM);
    }
  };

  const packageNameDisplay = personalData.name === "basic" ? "simple" : "premium";

  return (
    <>
      <Modal show={showModalDelete} onHide={handleClose} backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>Delete service pack?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
        Do you want to delete the service package?: <strong>{packageNameDisplay}</strong>?
          <br />
          <small className="text-danger">
          Note: Service package cannot be deleted if there is an Active subscription.
          </small>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          <Button variant="danger" onClick={handleSubmitDelete}>
            Confirm 
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalDeleteServicePackage;

