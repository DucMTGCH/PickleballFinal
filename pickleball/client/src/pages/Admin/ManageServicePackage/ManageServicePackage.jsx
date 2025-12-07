import { useState, useEffect } from "react";
import { FcPlus } from "react-icons/fc";

import Table from "~/components/Table/Table";
import ModalCreateServicePackage from "./components/ModalCreateServicePackage/ModalCreateServicePackage";
import ModalUpdateServicePackage from "./components/ModalUpdateServicePackage/ModalUpdateServicePackage";
import ModalDeleteServicePackage from "./components/ModalDeleteServicePackage/ModalDeleteServicePackage";
import getAllServicePackages from "~/services/Admin/getAllServicePackages";
import "./ManageServicePackage.scss";

function ManageServicePackage() {
  const [listServicePackages, setListServicePackages] = useState([]);
  const [personalData, setPersonalData] = useState({});

  const [showModalAdd, setShowModalAdd] = useState(false);
  const [showModalUpdate, setShowModalUpdate] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);

  // config titles in table
  const header = [
    { title: "Package Name", key: "name_display" },
    { title: "Price (VND/month)", key: "price_display" },
    { title: "Max Fields", key: "max_fields_display" },
    { title: "Description", key: "description" },
    { title: "Actions" },
  ];

  useEffect(() => {
    fetchAllServicePackages();
  }, []);

  const fetchAllServicePackages = async () => {
    try {
      const res = await getAllServicePackages();
      if (res.EC === 1) {
        setListServicePackages(res.DT);
      }
    } catch (error) {
      console.error("Error fetching service packages:", error);
    }
  };

  const tableData = listServicePackages.map((pkg) => ({
    ...pkg,
    name_display: pkg.name === "basic" ? "Basic" : "Premium",
    price_display: new Intl.NumberFormat("vi-VN").format(pkg.price),
    max_fields_display: pkg.max_fields === 999 ? "Unlimited" : pkg.max_fields,
  }));

  // handle click update in table
  const handleClickBtnUpdate = (data) => {
    setPersonalData(data);
    setShowModalUpdate(true);
  };

  // handle click delete in table
  const handleClickBtnDelete = (data) => {
    setPersonalData(data);
    setShowModalDelete(true);
  };

  return (
    <div className="manage-service-package-container">
      <h3>Service Package Management</h3>

      <button
        className="btn btn-primary btn-add"
        onClick={() => setShowModalAdd(true)}
      >
        <FcPlus />
        Add Service Package
      </button>

      <Table
        header={header}
        addPriceBtn={false}
        data={tableData}
        currentPage={1}
        setCurrentPage={() => {}}
        totalPage={0}
        handleClickBtnUpdate={handleClickBtnUpdate}
        handleClickBtnDelete={handleClickBtnDelete}
      />

      {/* Modal add */}
      <ModalCreateServicePackage
        showModalAdd={showModalAdd}
        setShowModalAdd={setShowModalAdd}
        fetchAllServicePackages={fetchAllServicePackages}
      />

      {/* Modal update*/}
      <ModalUpdateServicePackage
        showModalUpdate={showModalUpdate}
        setShowModalUpdate={setShowModalUpdate}
        personalData={personalData}
        fetchAllServicePackages={fetchAllServicePackages}
      />

      {/* Modal delete */}
      <ModalDeleteServicePackage
        showModalDelete={showModalDelete}
        setShowModalDelete={setShowModalDelete}
        personalData={personalData}
        fetchAllServicePackages={fetchAllServicePackages}
      />
    </div>
  );
}

export default ManageServicePackage;

