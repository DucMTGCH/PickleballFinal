import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import deleteUser from "~/services/User/deleteUser";
import getAllUser from "~/services/User/getAllUser";

function ModalDeleteUser({
  showModalDelete,
  setShowModalDelete,
  personalData,
  currentPage,
  setCurrentPage,
  fetchAllUser,
  itemsPerPage,
}) {
  const handleClose = () => setShowModalDelete(false);

  const handleSubmitDeleteUser = async () => {
    const res = await deleteUser(personalData._id);
    if (res.EC === 1) {
      toast.success(res.EM);
      handleClose();

      // Fetch lại list user
      const data = await getAllUser(currentPage, itemsPerPage);

      // Checknếu no còn user nào
      if (data.results.length === 0 && currentPage > 1) {
        setCurrentPage(currentPage - 1); // Giảm trang
      } else {
        // Nếu như còn user thì gọi api của trang đó
        fetchAllUser();
      }
    } else {
      toast.error(res.EM);
    }
  };

  return (
    <>
      <Modal show={showModalDelete} onHide={handleClose} backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title>Delete Customer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Do you want to delete customers with email:
          <strong> {personalData.email ? personalData.email : ""} ?</strong>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              handleSubmitDeleteUser();
            }}
          >
          Confirm
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default ModalDeleteUser;
