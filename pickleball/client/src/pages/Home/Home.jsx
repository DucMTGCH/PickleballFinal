import { useState, useEffect } from "react";
import { useContext } from "react";
import { useNavigate } from "react-router-dom";

import { AppContext } from "~/context/AppContext";
import routeConfig from "~/config/routeConfig";
import getAllField from "~/services/Field/getAllField";
import StarIcon from "~/components/StarIcon/StarIcon";
import featureImage1 from "~/assets/img/feature-1.png";
import featureImage2 from "~/assets/img/feature-2.png";
import "./Home.scss";

function Home() {
  const [loadImg, setLoadImg] = useState(false);
  const [selectedTypeField, setSelectedTypeField] = useState("all");
  const [fieldName, setFieldName] = useState("");
  const [fieldAddress, setFieldAddress] = useState("");
  const [listTypeField, setListTypeField] = useState([]);

  const { setSearchCriteria } = useContext(AppContext);
  const navigate = useNavigate();

  useEffect(() => {
    setLoadImg(true);
    fetchAllTypeField();
    resetSearch();
  }, []);

  const fetchAllTypeField = async () => {
    const data = await getAllField(1, 9);
    setListTypeField(data.totalFieldsByType);
  };

  const resetSearch = () => {
    setSearchCriteria({
      typeField: "all",
      fieldName: "",
      fieldAddress: "",
    });
  };

  const handleSearch = () => {
    setSearchCriteria({
      typeField: selectedTypeField,
      fieldName,
      fieldAddress,
    });

    navigate(routeConfig.sportFields);
  };

  return (
    <div className="home-wrapper">
      <div className={`hero ${loadImg ? "load" : ""}`}>
        <div className="hero-desc">
          <StarIcon />
          <h2 className="title">Fast Pickleball Court Search System</h2>
          <span className="line"></span>
          <p className="desc">
            Pickleball regularly updates data to help users find
            pickleball courts in the fastest way
          </p>

          <div className="search-container">
            <div className="row g-0 form-group">
              <div className="col">
                <select
                  className="form-select"
                  value={selectedTypeField}
                  onChange={(e) => setSelectedTypeField(e.target.value)}
                >
                  <option value="all">All Courts</option>
                  {listTypeField.map((item, index) => {
                    return <option key={index}>{item._id}</option>;
                  })}
                </select>
              </div>

              <div className="col">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter court name"
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                />
              </div>

              <div className="col">
                <input
                  type="type"
                  className="form-control"
                  placeholder="Enter area"
                  value={fieldAddress}
                  onChange={(e) => setFieldAddress(e.target.value)}
                />
              </div>
            </div>
            <div className="btn btn-warning btn-search" onClick={handleSearch}>
              <span>Search</span>
              <i className="fa-solid fa-magnifying-glass"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="feature-group">
        <div className="feature-item">
          <img src={featureImage1} alt="" />
          <h4 className="feature-item__tilte">Search Court Location</h4>
          <p className="feature-item__desc">
            Abundant court data, continuously updated, helps you easily search
            by desired area
          </p>
        </div>

        <span className="separate"></span>

        <div className="feature-item">
          <img src={featureImage2} alt="" style={{ marginBottom: 12 }} />
          <h4 className="feature-item__tilte">Online Booking</h4>
          <p className="feature-item__desc">
            No need to visit directly, no need to call to book, you can
            completely book a court anywhere with internet
          </p>
        </div>
      </div>
    </div>
  );
}

export default Home;
