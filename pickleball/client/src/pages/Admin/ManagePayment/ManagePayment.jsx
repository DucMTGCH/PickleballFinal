import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import ReactPaginate from "react-paginate";

import getBill from "~/services/Admin/getBill";
import getServicePackageStats from "~/services/Admin/getServicePackageStats";
import "~/pages/Owner/ManageBooking/ManageBooking.scss";
import "./ManagePayment.scss";

function ManagePayment() {
  const [listBill, setLisBill] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPage, setTotalPage] = useState(0);
  const [packageStats, setPackageStats] = useState([]);

  const itemsPerPage = 10;

  useEffect(() => {
    fetchAllBill();
  }, [currentPage]);

  useEffect(() => {
    fetchPackageStats();
  }, []);

  const fetchAllBill = async () => {
    const res = await getBill(currentPage, itemsPerPage);
    if (res.EC === 1) {
      setTotalPage(res.pagination.totalPages);
      setLisBill(res.DT);
    } else {
      toast.error(res.EM);
    }
  };

  const fetchPackageStats = async () => {
    const res = await getServicePackageStats();
    if (res.EC === 1) {
      setPackageStats(res.DT);
    } else if (res.EM) {
      toast.error(res.EM);
    }
  };

  const handlePageClick = (event) => {
    setCurrentPage(+event.selected + 1);
    console.log(`User requested page number ${event.selected}`);
  };

  const renderStatusLabel = (status = "") => {
    switch (status.toLowerCase()) {
      case "complete":
        return "Paid";
      case "pending":
        return "Pending";
      case "failed":
        return "Cancelled";
      default:
        return status || "N/A";
    }
  };

  return (
    <div className="booking-management">
      <div className="header-booking">
        <h4>Payment List</h4>
      </div>

      <div className="package-stats">
        {packageStats.map((stat) => (
          <div className="stat-card" key={stat.package_id || stat.package_name}>
            <p className="label">
              {stat.package_name === "basic" ? "Basic Package" : "Premium Package"}
            </p>
            <h3 className="value">{stat.active_subscriptions}</h3>
            <p className="sub-text">Active subscriptions</p>
            <div className="divider" />
            <p className="summary">
              Total purchased: <strong>{stat.total_subscriptions}</strong>
            </p>
          </div>
        ))}
      </div>

      <table>
        <thead>
          <tr>
            <th>Field Owner Name</th>
            <th>Payment Date</th>
            <th>Payment Time</th>
            <th>Payment Content</th>
            <th>Total Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {listBill.map((booking, index) => (
            <tr key={index}>
              <td>
                <p className="field_name">{booking.name}</p>
              </td>
              <td>{booking.ngay_dat}</td>
              <td>{booking.gio_dat}</td>
              <td>{booking.description}</td>
              <td>{booking.tong_tien.toLocaleString("vi-VN")} VNĐ</td>
              <td>
                <span className={`status ${booking.trang_thai.toLowerCase()}`}>
                  {renderStatusLabel(booking.trang_thai)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ReactPaginate
        nextLabel="next >"
        onPageChange={handlePageClick}
        pageRangeDisplayed={3}
        marginPagesDisplayed={2}
        pageCount={totalPage}
        previousLabel="< previous"
        pageClassName="page-item"
        pageLinkClassName="page-link"
        previousClassName="page-item"
        previousLinkClassName="page-link"
        nextClassName="page-item"
        nextLinkClassName="page-link"
        breakLabel="..."
        breakClassName="page-item"
        breakLinkClassName="page-link"
        containerClassName="pagination"
        activeClassName="active"
        renderOnZeroPageCount={null}
        forcePage={currentPage - 1}
      />
    </div>
  );
}

export default ManagePayment;
