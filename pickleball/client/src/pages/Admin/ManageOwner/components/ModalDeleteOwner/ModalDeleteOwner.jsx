import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import deleteOwner from "~/services/Owner/deleteOwner";
import getAllOnwer from "~/services/Owner/getAllOwner";

function ModalDeleteOwner({
  showModalDelete,
  setShowModalDelete,
  personalData,
  currentPage,
  setCurrentPage,
  fetchAllOwner,
  itemsPerPage,
}) {
  const handleClose = () => setShowModalDelete(false);

  const handleSubmitDeleteOwner = async () => {
    const res = await deleteOwner(personalData._id);
    if (res.EC === 1) {
      toast.success(res.EM);
      handleClose();
      // Fetch lại list user
      const data = await getAllOnwer(currentPage, itemsPerPage);

      // Checknếu no còn user nào
      if (data.results.length === 0 && currentPage > 1) {
        setCurrentPage(currentPage - 1); // Giảm trang
      } else {
        // Nếu như còn user thì gọi api của trang đó
        fetchAllOwner();
      }
    } else {
      toast.error(res.EM);
    }
  };

  return (
    <>
      <Modal show={showModalDelete} onHide={handleClose} backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>Delete the field owner?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Do you want to delete the owner of the field with email:
          <strong> {personalData.email ? personalData.email : ""} ?</strong>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              handleSubmitDeleteOwner();
            }}
          >
            Confirm
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalDeleteOwner;
