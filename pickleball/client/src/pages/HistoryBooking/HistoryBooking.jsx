import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { jwtDecode } from "jwt-decode";

import getAllHistoryBookingUser from "~/services/User/getHistoryBookingUser";
import "./HistoryBooking.scss";

function HistoryBooking() {
  const [listHitoryBooking, setListHistoryBooking] = useState([]);

  const token = localStorage.getItem("accessToken");

  const id = jwtDecode(token).id;

  useEffect(() => {
    fetchAllHistoryBooking();
  }, []);

  const fetchAllHistoryBooking = async () => {
    const res = await getAllHistoryBookingUser(id);
    if (res.EC === 1) {
      setListHistoryBooking(res.DT);
    } else {
      toast.error(res.EM);
    }
  };

  return (
    <div className="booking-history">
      <div className="booking-history-header">
        <h1>Booking History</h1>
        <p>10 most recent bookings</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Field Name</th>
            <th>Location</th>
            <th>Booking Time</th>
            <th>Date</th>
            <th>Time Slot</th>
            <th>Total Amount</th>
          </tr>
        </thead>
        <tbody>
          {listHitoryBooking.map((booking, index) => (
            <tr key={index}>
              <td>
                <p className="field_name">{booking.ten_san}</p>
              </td>
              <td className="field_address">{booking.dia_diem}</td>
              <td>{booking.gio_dat}</td>
              <td>{booking.ngay_dat}</td>
              <td>{booking.khung_gio}</td>
              <td>{booking.tong_tien.toLocaleString("vi-VN")} <VND></VND></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default HistoryBooking;
