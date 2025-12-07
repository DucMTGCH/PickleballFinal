import { useState, useEffect } from "react";
import { FcPlus } from "react-icons/fc";

import Table from "~/components/Table/Table";
import ModalCreateOwner from "./components/ModalCreateOwner/ModalCreateOwner";
import ModalUpdateOwner from "./components/ModalUpdateOwner/ModaleUpdateOwner";
import ModalDeleteOwner from "./components/ModalDeleteOwner/ModalDeleteOwner";
import getAllOnwer from "~/services/Owner/getAllOwner";
import "./ManageOwner.scss";

function ManageOwner() {
  const [listOwner, setListOwner] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [personalData, setPersonalData] = useState({});

  const [showModalAdd, setShowModalAdd] = useState(false);
  const [showModalUpdate, setShowModalUpdate] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);

  const itemsPerPage = 10;

  const statusLabels = {
    active: "Active",
    inactive: "Waiting for approval",
    suspended: "Temporarily locked",
  };

  // config titles in table
  const header = [
    { title: "Tên owner yard", key: "business_name" },
    { title: "Email", key: "email" },
    { title: "Phone Number", key: "phone_number" },
    { title: "Address", key: "address" },
    { title: "status", key: "account_status_display" },
    { title: "Thao tác" },
  ];

  useEffect(() => {
    fetchAllOwner();
  }, [currentPage]);

  const fetchAllOwner = async () => {
    const data = await getAllOnwer(currentPage, itemsPerPage);
    setListOwner(data.results);
    setTotalPage(data.totalPages);
  };

  const tableData = listOwner.map((owner) => ({
    ...owner,
    account_status_display:
      statusLabels[owner.account_status] || owner.account_status || "",
  }));

  // handle click update in table
  const handleClickBtnUpdate = (dataUser) => {
    setPersonalData(dataUser);
    setShowModalUpdate(true);
  };

  // handle click delete in table
  const handleClickBtnDelete = (dataUser) => {
    setPersonalData(dataUser);
    setShowModalDelete(true);
  };

  return (
    <div className="manage-user-container">
      <h3>Information owner</h3>

      <button
        className="btn btn-primary btn-add"
        onClick={() => setShowModalAdd(true)}
      >
        <FcPlus />
        Add Owner
      </button>

      <Table
        header={header}
        addPriceBtn={false}
        data={tableData}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        totalPage={totalPage}
        handleClickBtnUpdate={handleClickBtnUpdate}
        handleClickBtnDelete={handleClickBtnDelete}
      />

      {/* Modal add */}
      <ModalCreateOwner
        showModalAdd={showModalAdd}
        setShowModalAdd={setShowModalAdd}
        fetchAllOwner={fetchAllOwner}
      />

      {/* Modal update*/}
      <ModalUpdateOwner
        showModalUpdate={showModalUpdate}
        setShowModalUpdate={setShowModalUpdate}
        personalData={personalData}
        fetchAllOwner={fetchAllOwner}
      />

      {/* Modal delete */}
      <ModalDeleteOwner
        showModalDelete={showModalDelete}
        setShowModalDelete={setShowModalDelete}
        personalData={personalData}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        fetchAllOwner={fetchAllOwner}
        itemsPerPage={itemsPerPage}
      />
    </div>
  );
}

export default ManageOwner;
