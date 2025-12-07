import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import viLocale from "@fullcalendar/core/locales/vi";
import { toast } from "react-toastify";

import getTimeField from "~/services/Field/getTimeField";
import payment from "~/services/Payment/Payment";
import paymentCheckBooking from "~/services/Payment/paymentCheckBooking";
import "tippy.js/dist/tippy.css";
import "./Booking.css";

function Booking() {
  const { id } = useParams();

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [filteredEvents, setFilteredEvents] = useState([]);

  const [timeId, setTimeId] = useState("");
  const pollingRef = useRef(null);

  console.log(timeId);

  const filterPastEvents = (events) => {
    const currentTime = new Date();
    return events.filter((event) => new Date(event.start) > currentTime);
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  const fetchEvents = async () => {
    try {
      const data = await getTimeField(id);
      if (data.EC === 1) {
        const events = data.DT.map((item) => ({
          start:
            item.availability_date.split("T")[0] +
            "T" +
            item.start_time +
            ":00",
          end:
            item.availability_date.split("T")[0] + "T" + item.end_time + ":00",
          extendedProps: {
            price: item.price.toLocaleString("vi-VN", {
              style: "currency",
              currency: "VND",
            }),
            status: item.is_available,
            timeId: item._id,
          },
        }));
        setFilteredEvents(filterPastEvents(events));
      }
    } catch (error) {
      console.error("Error fetching events:", error);
    }
  };

  const handleBookClick = (event) => {
  
    if (event.extendedProps.status === true) {
      setTimeId(event.extendedProps.timeId);
      setSelectedSlot(event);
    }
  };

  const handlePayment = async () => {
    try {
      const rawResponse = await payment(timeId);
      const res = rawResponse?.data ?? rawResponse;

      if (res?.message && !res?.order_url && !res?.paymentLink) {
        throw new Error(res.message);
      }

      const link =
        res?.paymentLink ||
        res?.checkoutUrl ||
        res?.order_url ||
        res?.orderUrl ||
        res?.payUrl ||
        res?.deeplink;

      if (!link) {
        throw new Error("Payment link not received");
      }

      const appTransId =
        res?.app_trans_id || res?.apptransid || res?.appTransId;
      if (!appTransId) {
        throw new Error("Missing transaction ID. Please try again.");
      }

      const paymentWindow = window.open(link, "_blank");
      if (!paymentWindow) {
        throw new Error("Browser blocked payment window");
      }

      setSelectedSlot(null);

      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }

      pollingRef.current = setInterval(async () => {
        try {
          const statusRaw = await paymentCheckBooking(appTransId);
          const statusRes = statusRaw?.data ?? statusRaw;
          if (statusRes?.status === "complete") {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
            toast.success("Payment successful. Booking confirmed!");
            fetchEvents();
          } else if (statusRes?.status === "failed") {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
            toast.error("Payment failed or was cancelled.");
            fetchEvents();
          }
        } catch (err) {
          console.error("Error checking payment status:", err);
        }
      }, 5000);
    } catch (error) {
      console.error("Payment error:", error);
      alert(
        error?.message ||
          "Unable to open payment page. Please try again or contact support."
      );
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
    <div className="booking-container">
      <FullCalendar
      locales="en"
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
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
        eventClick={(info) => handleBookClick(info.event)}
      />
      {selectedSlot && (
        <div className="booking-summary-overlay">
          <div className="booking-summary">
            <button
              className="close-button"
              onClick={() => setSelectedSlot(null)}
            >
              ×
            </button>
            <h3>Booking Information</h3>
            <p>
              Time: {new Date(selectedSlot.start).toLocaleString()} -{" "}
              {new Date(selectedSlot.end).toLocaleString()}
            </p>
            <p>Price: {selectedSlot.extendedProps.price}</p>
            <button className="btn-book" onClick={handlePayment}>
              Book Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Booking;
