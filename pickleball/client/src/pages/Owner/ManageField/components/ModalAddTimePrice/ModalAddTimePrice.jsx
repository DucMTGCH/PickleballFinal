import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { AiOutlineLoading3Quarters } from "react-icons/ai";

import ModalUpdateTimePrice from "./components/ModalUpdateTimePrice/ModalUpdateTimePrice";
import ModalDeleteTimePrice from "./components/ModalDeleteTimePrice/ModalDeleteTimePrice";
import addTimePrice from "~/services/Field/addTimePrice";
import getAllTimePrice from "~/services/Field/getAllTimePrice";
import generateTime from "~/services/Field/generateTime";
import "./ModalAddTimePrice.scss";

function ModalAddTimePrice({
  showModalAddTimePrice,
  setShowModalAddTimePrice,
  personalData,
}) {
  const [fieldId, setFieldId] = useState("");
  const [timePrice, setTimePrice] = useState({});
  const [startHour, setStartHour] = useState("05"); // Giờ bắt đầu (5-22h)
  const [startMinute, setStartMinute] = useState("00"); // Phút bắt đầu (00 or 30)
  const [endHour, setEndHour] = useState("06"); // Giờ kết thúc (6-23h)
  const [endMinute, setEndMinute] = useState("00"); // Phút kết thúc (00 or 30)
  const [price, setPrice] = useState("");
  const [dayType, setDayType] = useState(false);
  const [startDate, setStartDate] = useState(""); // Ngày bắt đầu
  const [endDate, setEndDate] = useState(""); // Ngày kết thúc
  const [rangePreset, setRangePreset] = useState("");

  const [listPrice, setListPrice] = useState([]);

  const [showModalUpdate, setShowModalUpdate] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);

  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setShowModalAddTimePrice(false);
    resetFields();
  };

  useEffect(() => {
    if (personalData) {
      setFieldId(personalData._id);
    }
  }, [personalData]);

  useEffect(() => {
    if (fieldId) {
      fetchListTimePrice();
    }
  }, [fieldId]);

  // Take tất cả các giá và giờ
  const fetchListTimePrice = async () => {
    const res = await getAllTimePrice(fieldId);
    if (res.EC === 1) {
      setListPrice(res.priceSlots);
    } else {
      toast.error(res.EM);
    }
  };

  const resetFields = () => {
    setStartHour("05");
    setStartMinute("00");
    setEndHour("06");
    setEndMinute("00");
    setPrice("");
    setStartDate("");
    setEndDate("");
    setRangePreset("");
  };

  // Add giờ và giá
  const handleAddTimePrice = async () => {
    const trimPrice = price.trim();

    const numericPrice = parseFloat(trimPrice);

    // Tạo giờ bắt đầu và kết thúc dạng hh:mm
    const startTime = `${startHour}:${startMinute}`;
    const endTime = `${endHour}:${endMinute}`;

    if (parseInt(startHour) >= parseInt(endHour) && startMinute >= endMinute) {
      toast.error("End time must be greater than start time!");
      return;
    }

    if (trimPrice === "" || parseFloat(trimPrice) <= 0) {
      toast.error("Price must be greater than 0!");
      return;
    }

    const res = await addTimePrice(
      fieldId,
      startTime,
      endTime,
      numericPrice,
      dayType
    );

    if (res.EC === 1) {
      toast.success(res.EM);
    } else {
      toast.error(res.EM);
    }

    fetchListTimePrice();
  };

  const formatDateInput = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handlePresetChange = (value) => {
  setRangePreset(value);

  if (!value) return;

  const today = new Date(); // Take ngày local, no chỉnh giờ
  let end = new Date(today);

  switch (value) {
    case "3m":
      end.setMonth(end.getMonth() + 3);
      break;
    case "6m":
      end.setMonth(end.getMonth() + 6);
      break;
    case "1y":
      end.setFullYear(end.getFullYear() + 1);
      break;
    default:
      break;
  }

  setStartDate(formatDateInput(today));
  setEndDate(formatDateInput(end));
};


  // Generate time automatically
  const handleGenerateTime = async () => {
    if (!startDate) {
      toast.error("Start date cannot be empty!");
      return;
    }

    if (!endDate) {
      toast.error("End date cannot be empty!");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start < today) {
      toast.error("Start date cannot be less than today!");
      return;
    }

    if (end < today) {
      toast.error("End date cannot be less than today!");
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error("Start date cannot be greater than end date!");
      return;
    }

    setLoading(true);

    const res = await generateTime(fieldId, startDate, endDate);
    if (res.EC === 1) {
      setLoading(false);
      toast.success(res.EM);
    } else {
      toast.error(res.EM);
    }
  };
  return (
    <>
      <Modal
        show={showModalAddTimePrice}
        onHide={handleClose}
        backdrop="static"
        size="xl"
      >
        <Modal.Header closeButton>
          <Modal.Title>Add Time and Price</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <form className="row row-custom">
            {/* Select day type */}
            <div className="col-md-12">
              <label className="form-label">Select Day Type</label>
              <select
                className="form-control"
                value={dayType}
                onChange={(e) => setDayType(e.target.value === "true")}
              >
                <option value={false}>Weekday</option>
                <option value={true}>Weekend</option>
              </select>
            </div>

            {/* Start time */}
            <div className="col-md-2">
              <label className="form-label">Start Time</label>
              <select
                className="form-control"
                value={startHour}
                onChange={(e) => setStartHour(e.target.value)}
              >
                {[...Array(18)].map((_, i) => {
                  const hour = (i + 5).toString().padStart(2, "0");
                  return (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="col-md-2">
              <label className="form-label" style={{ color: "transparent" }}>
                Start Minute
              </label>
              <select
                className="form-control"
                value={startMinute}
                onChange={(e) => setStartMinute(e.target.value)}
              >
                <option value="00">00</option>
                <option value="30">30</option>
              </select>
            </div>

            {/* End time */}
            <div className="col-md-2">
              <label className="form-label">End Time</label>
              <select
                className="form-control"
                value={endHour}
                onChange={(e) => setEndHour(e.target.value)}
              >
                {[...Array(18)].map((_, i) => {
                  const hour = (i + 6).toString().padStart(2, "0");
                  return (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="col-md-2">
              <label className="form-label" style={{ color: "transparent" }}>
                End Minute
              </label>
              <select
                className="form-control"
                value={endMinute}
                onChange={(e) => setEndMinute(e.target.value)}
              >
                <option value="00">00</option>
                <option value="30">30</option>
              </select>
            </div>

            {/* Price */}
            <div className="col-md-12">
              <label className="form-label">Price</label>
              <input
                type="number"
                className="form-control"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min="0"
              />
            </div>

            {/* Add time and price */}
            <div className="col-md-12 ">
              <Button variant="primary" onClick={handleAddTimePrice}>
                Add
              </Button>
            </div>

            <h4 className="col-md-12 mt-2 mb-0">Price Table by Time</h4>
            {/* Price table */}

            <div style={{ maxHeight: "327px", overflowY: "auto" }}>
              <table className="table table-bordered table-striped table-hover table-custom">
                <thead>
                  <tr>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Price</th>
                    <th>Day Type</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listPrice.map((item, index) => (
                    <tr key={index}>
                      <td>{item.startHour}</td>
                      <td>{item.endHour}</td>
                      <td>{item.price}</td>
                      {item.is_weekend ? (
                        <td>Weekend</td>
                      ) : (
                        <td>Weekday</td>
                      )}
                      <td style={{ display: "flex", gap: "0 5px" }}>
                        <Button
                          variant="warning"
                          className="mx-1"
                          onClick={() => {
                            setShowModalUpdate(true);
                            setTimePrice(item);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          className="mx-1"
                          onClick={() => {
                            setShowModalDelete(true);
                            setTimePrice(item);
                          }}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h4 className="col-md-12 m-0">Auto Generate Time Slots</h4>
            <div className="col-md-12 d-flex gap-4 flex-wrap">
              {/* Start date */}
              <div className="col-md-3 mt-1">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={startDate}
                  onChange={(e) => {
                    setRangePreset("");
                    setStartDate(e.target.value);
                  }}
                />
              </div>

              {/* End date */}
              <div className="col-md-3 mt-1">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={endDate}
                  onChange={(e) => {
                    setRangePreset("");
                    setEndDate(e.target.value);
                  }}
                />
              </div>

              {/* Preset range */}
              <div className="col-md-3 mt-1">
                <label className="form-label">Quick Select</label>
                <select
                  className="form-control"
                  value={rangePreset}
                  onChange={(e) => handlePresetChange(e.target.value)}
                >
                  <option value="">Custom</option>
                  <option value="3m">3 months from today</option>
                  <option value="6m">6 months from today</option>
                  <option value="1y">1 year from today</option>
                </select>
              </div>

              {/* Generate time slots button */}
              <div className="col-md-2 align-self-end">
                <Button variant="success" onClick={handleGenerateTime}>
                  Generate Time Slots
                </Button>
              </div>

              {loading && (
                <AiOutlineLoading3Quarters
                  size={20}
                  color="#0d6efd"
                  className="icon-loading"
                />
              )}
            </div>
          </form>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal update */}
      <ModalUpdateTimePrice
        showModalUpdate={showModalUpdate}
        setShowModalUpdate={setShowModalUpdate}
        fieldId={fieldId}
        timePrice={timePrice}
        fetchListTimePrice={fetchListTimePrice}
      />

      {/* Modal delte */}
      <ModalDeleteTimePrice
        showModalDelete={showModalDelete}
        setShowModalDelete={setShowModalDelete}
        fieldId={fieldId}
        timePrice={timePrice}
        fetchListTimePrice={fetchListTimePrice}
      />
    </>
  );
}

export default ModalAddTimePrice;
