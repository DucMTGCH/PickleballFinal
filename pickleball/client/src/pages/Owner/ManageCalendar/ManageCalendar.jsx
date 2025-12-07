import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import viLocale from "@fullcalendar/core/locales/vi";
import { toast } from "react-toastify";

import getTimeField from "~/services/Field/getTimeField";
import updateStatus from "~/services/Field/updateStatus";
import deleteTime from "~/services/Field/deleteTime";
import "tippy.js/dist/tippy.css";
import "./ManageCalendar.css";

function ManageCalendar() {
  const { id } = useParams();

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [status, setStatus] = useState();

  const [timeId, setTimeId] = useState("");

  console.log(selectedSlot?.extendedProps?.status);

  const filterPastEvents = (events) => {
    const currentTime = new Date();
    return events.filter((event) => new Date(event.start) > currentTime);
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  const fetchEvents = async () => {
    try {
      const data = await getTimeField(id);
      if (data.EC === 1) {
        const events = data.DT.map((item) => ({
          start:
            new Date(item.availability_date).toISOString().split("T")[0] +
            "T" +
            item.start_time +
            ":00",
          end:
            new Date(item.availability_date).toISOString().split("T")[0] +
            "T" +
            item.end_time +
            ":00",
          extendedProps: {
            price: item.price.toLocaleString("vi-VN", {
              style: "currency",
              currency: "VND",
            }),
            status: item.is_available,
            timeId: item._id,
            bookedBy: item.bookedBy,
          },
        }));

        setFilteredEvents(filterPastEvents(events));
      }
    } catch (error) {
      console.error("Error fetching events:", error);
    }
  };

  const handleClose = () => {
    setSelectedSlot(null);
  };

  const handleDeleteTime = async () => {
    if (window.confirm("Are you sure you want to delete this time slot?")) {
      const res = await deleteTime(timeId);
      if (res.EC === 1) {
        toast.success(res.EM);
        fetchEvents();
        handleClose();
      } else {
        toast.error(res.EM);
      }
    }
  };

  const handleEventClick = (event) => {
    setTimeId(event.extendedProps.timeId);
    setStatus(event.extendedProps.status);
    //if (event.extendedProps.status === "true") {
    setSelectedSlot(event);

    //}
  };

  const handleStatusChange = (status) => {
    setStatus(status);
  };

  const handleUpdateStatus = async () => {
    const res = await updateStatus(timeId, status);
    if (res.EC === 1) {
      toast.success(res.EM);
      fetchEvents();
      handleClose();
    } else {
      toast.success(res.EM);
    }
  };

  const eventContent = (eventInfo) => {
    const isBooked = eventInfo.event.extendedProps.status;
    return (
      <div className={`event-container ${!isBooked ? "booked" : ""}`}>
        {!isBooked && <div className="event-status">Booked</div>}
        <div className="event-content">
          <p> {eventInfo.timeText}</p>
          <p> {eventInfo.event.extendedProps.price}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="calendar-container">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        locales="en"
        height={"100%"}
        headerToolbar={{
          start: "today prev, next",
          center: "title",
          end: "dayGridMonth, timeGridWeek, timeGridDay",
        }}
        events={filteredEvents}
        // slotDuration="01:00:00"
        slotDuration="00:30:00"
        slotMinTime="00:00:00"
        slotMaxTime="24:00:00"
        allDaySlot={false}
        eventContent={eventContent}
        eventClick={(info) => handleEventClick(info.event)}
      />
      {selectedSlot && (
        <div className="booking-summary-overlay">
          <div className="booking-summary">
            <button className="close-button" onClick={handleClose}>
              ×
            </button>
            <h3>Booking Information</h3>
            <p>
              <strong>Booker Name: </strong>
              {selectedSlot.extendedProps.bookedBy.name}
            </p>

            <p>
              <strong>Phone Number: </strong>
              {selectedSlot.extendedProps.bookedBy.phoneNumber}
            </p>

            <p>
              <strong>Time: </strong>
              {new Date(selectedSlot.start).toLocaleString()} -
              {new Date(selectedSlot.end).toLocaleString()}
            </p>
            <p>
              <strong>Price: </strong> {selectedSlot.extendedProps.price}
            </p>
            <div className="group-status">
              <strong>Status: </strong>
              {selectedSlot.extendedProps.status ? (
                <>
                  <div className="item-status">
                    <input
                      type="radio"
                      name="status"
                      value={selectedSlot.extendedProps.status}
                      checked={status === false}
                      onChange={() => handleStatusChange(false)}
                    />
                    <label>Booked</label>
                  </div>
                  <div className="item-status">
                    <input
                      type="radio"
                      name="status"
                      value={selectedSlot.extendedProps.status}
                      checked={status === true}
                      onChange={() => handleStatusChange(true)}
                    />

                    <label>Available</label>
                  </div>
                </>
              ) : (
                <span style={{ marginLeft: "5px" }}>Booked</span>
              )}
            </div>
            <div className="action-btn">
              {selectedSlot.extendedProps.status && (
                <button
                  className="btn btn-warning"
                  onClick={handleUpdateStatus}
                >
                  Edit
                </button>
              )}
              <button className="btn btn-danger" onClick={handleDeleteTime}>
                Delete
              </button>
              <button className="btn btn-secondary" onClick={handleClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageCalendar;
