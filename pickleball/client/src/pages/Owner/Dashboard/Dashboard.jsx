import { useState, useEffect } from "react";
import { useContext } from "react";

import { AppContext } from "~/context/AppContext";
import bookingChart from "~/services/Owner/bookingChart";
import revenueChart from "~/services/Owner/revenueChart";
import Chart from "./components/Chart/Chart";

import "./Dashboard.scss";
import getAllFieldOwner from "~/services/Field/getAllFieldOwner";

function Dashboard() {
  const currentMonth = new Date().getMonth() + 1; // Current month
  const currentYear = new Date().getFullYear(); // Current year

  const { ownerData } = useContext(AppContext);

  const [typeTime, setTypeTime] = useState("month");
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [totalField, setTotalField] = useState(0);
  const [listField, setListField] = useState([]);
  const [fieldId, setFieldId] = useState("all");
  const [topField, setTopField] = useState([]);

  console.log(totalField);

  // State for booking quantity chart
  const [chart1Data, setChart1Data] = useState([]);
  const [totalBooking, setTotalBooking] = useState(0);
  const [comparePercentageBooking, setComparePercentageBooking] = useState(0);
  const [compareBooking, setCompareBooking] = useState(0);

  // State for revenue chart
  const [chart2Data, setChart2Data] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [comparePercentageRevenue, setComparePercentageRevenue] = useState(0);
  const [compareRevenue, setCompareRevenue] = useState(0);

  console.log(topField.length);

  useEffect(() => {
    fetchChart();
  }, [fieldId, typeTime, month, year]);

  useEffect(() => {
    fetchAllFieldOwner();
  }, []);

  const fetchAllFieldOwner = async () => {
    const res = await getAllFieldOwner(1, 100);
    setTotalField(res.totalResults);
    setListField(res.results);
  };

  const fetchChart = async () => {
    const res = await (typeTime === "month"
      ? bookingChart(ownerData.id, fieldId, "month", month, year)
      : bookingChart(ownerData.id, fieldId, "year", null, year));

    if (res.EC == 0) {
      setChart1Data(res.data.breakdown);
      setTotalBooking(res.data.totalBookings);
      setCompareBooking(res.data.bookingDifference);
      setComparePercentageBooking(res.data.bookingPercentage);
    } else {
      setChart1Data([]);
      setTotalBooking(0);
      setCompareBooking(0);
      setComparePercentageBooking(0);
    }

    const res2 = await (typeTime === "month"
      ? revenueChart(ownerData.id, fieldId, "month", month, year)
      : revenueChart(ownerData.id, fieldId, "year", null, year));
    if (res2.EC == 0) {
      setChart2Data(res2.data.breakdown);
      setTotalRevenue(res2.data.totalRevenue);
      setCompareRevenue(res2.data.difference);
      setComparePercentageRevenue(res2.data.revenuePercentage);
      setTopField(res2.data.topFields);
    } else {
      setChart2Data([]);
      setTotalRevenue(0);
      setCompareRevenue(0);
      setComparePercentageRevenue(0);
    }
  };

  const generateYears = () => {
    const years = [];
    for (let year = currentYear - 5; year <= currentYear + 1; year++) {
      years.push(year);
    }
    return years;
  };

  return (
    <div className="dashboard">
      <div className="grid-item sales-summary">
        <div className="total-group">
          <div className="total-item">
            <div className="header-item">
              <p>Total Bookings</p>
            </div>
            <div className="amount">
              <strong>{totalBooking} bookings</strong>
            </div>
            {comparePercentageBooking >= 0 ? (
              <div className="change positive">
                <p>
                  &#9650; +{comparePercentageBooking}% (+{compareBooking} bookings)
                </p>
                <span>
                  {typeTime === "month"
                    ? "compared to last month"
                    : "compared to last year"}
                </span>
              </div>
            ) : (
              <div className="change negative">
                <p>
                  &#9660; {comparePercentageBooking}% ({compareBooking} bookings)
                </p>
                <span>
                  {typeTime === "month"
                    ? "compared to last month"
                    : "compared to last year"}
                </span>
              </div>
            )}
          </div>

          <div className="total-item">
            <div className="header-item">
              <p>Total Revenue</p>
            </div>
            <div className="amount">
              <strong>
                {totalRevenue !== undefined && totalRevenue !== null
                  ? totalRevenue.toLocaleString("vi-VN")
                  : 0}
                VND
              </strong>
            </div>

            {comparePercentageRevenue >= 0 ? (
              <div className="change positive">
                <p>
                  &#9650; +{comparePercentageRevenue}% (+
                  {compareRevenue !== undefined && compareRevenue !== null
                    ? compareRevenue.toLocaleString("vi-VN")
                    : 0}
                  VND)
                </p>
                <span>
                  {typeTime === "month"
                    ? "compared to last month"
                    : "compared to last year"}
                </span>
              </div>
            ) : (
              <div className="change negative">
                <p>
                  &#9660; {comparePercentageRevenue}% (
                  {compareRevenue !== undefined && compareRevenue !== null
                    ? compareRevenue.toLocaleString("vi-VN")
                    : 0}
                  VND)
                </p>
                <span>
                  {typeTime === "month"
                    ? "compared to last month"
                    : "compared to last year"}
                </span>
              </div>
            )}
          </div>

          <div className="total-item">
            <div className="header-item">
              <p>Top 3 Fields with Highest Revenue</p>
            </div>
            <div className="amount">
              {topField.length > 0 ? (
                topField.map((item, index) => {
                  return (
                    <strong key={index}>
                      {index + 1}. {item.fieldName}
                    </strong>
                  );
                })
              ) : (
                <strong style={{ fontSize: "28px" }}>{topField.length}</strong>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-item filter-container">
        <strong style={{ color: "#1f2154" }}>Statistics Time Period: </strong>
        <div className="group-filter">
          <div className="filter">
            <label htmlFor="field-select">Select Field:</label>
            <select
              id="field-select"
              value={fieldId}
              onChange={(e) => setFieldId(e.target.value)}
            >
              <option value="all">All Fields</option>
              {listField.map((field) => (
                <option key={field._id} value={field._id}>
                  {field.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter">
            <label htmlFor="chart-type-select">Select Time Type:</label>
            <select
              id="chart1-type-select"
              value={typeTime}
              onChange={(e) => setTypeTime(e.target.value)}
            >
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
          </div>

          {typeTime === "month" && (
            <div className="filter">
              <label htmlFor="chart-month-select">Select Month:</label>
              <select
                id="chart1-month-select"
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value))}
              >
                {[...Array(12).keys()].map((month) => (
                  <option key={month + 1} value={month + 1}>
                    {month + 1}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="filter">
            <label htmlFor="chart-year-select">Select Year:</label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
            >
              {generateYears().map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Booking quantity chart */}
      <div className="grid-item total-revenue">
        <strong>Booking Statistics</strong>

        <Chart data={chart1Data} name="Number of Bookings" color="#8884d8" />
      </div>

      {/* Revenue chart */}
      <div className="grid-item customer-satisfaction">
        <strong>Revenue Statistics</strong>

        <Chart data={chart2Data} name="Revenue" color="orange" />
      </div>
    </div>
  );
}

export default Dashboard;
