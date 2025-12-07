import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MdOutlineStar } from "react-icons/md";
import { IoMdCalendar } from "react-icons/io";
import { toast } from "react-toastify";

import Comment from "./components/Comment/Comment";
import totalComment from "~/services/Comment/totalComment";
import averageStar from "~/services/Comment/averageStar";
import getFieldDetail from "~/services/Field/getFieldDetail";
import routeConfig from "~/config/routeConfig";
import "./FieldDetail.scss";

function FieldDetail() {
  const { id } = useParams();
  const [fieldDetail, setFieldDetail] = useState({});
  const [images, setImages] = useState([]);
  const [currentImage, setCurrentImage] = useState("");
  const [totalCommentValue, setTotalCommentValue] = useState(0);
  const [averageStarValue, setAverageStarValue] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    fetchFieldDetail();
    fetchTotalComment();
    fetchAverageStar();
  }, []);

  const fetchFieldDetail = async () => {
    const data = await getFieldDetail(id);
    setFieldDetail(data);
    setImages(data.images || []);
    setCurrentImage(data.images?.[0] || "");
  };

  const mapSrc = useMemo(() => {
    if (!fieldDetail) return "";
    const coordinates = fieldDetail?.geo_location?.coordinates;

    if (
      Array.isArray(coordinates) &&
      coordinates.length === 2 &&
      coordinates.every((value) => typeof value === "number")
    ) {
      const [lng, lat] = coordinates;
      return `https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
    }

    if (fieldDetail.location) {
      const encodedAddress = encodeURIComponent(fieldDetail.location);
      return `https://www.google.com/maps?q=${encodedAddress}&z=16&output=embed`;
    }

    return "";
  }, [fieldDetail]);

  const fetchTotalComment = async () => {
    const data = await totalComment(id);
    if (data.EC === 1) {
      setTotalCommentValue(data.DT.totalComments);
    } else {
      toast.error(data.EM);
    }
  };

  const fetchAverageStar = async () => {
    const data = await averageStar(id);
    if (data.EC === 1) {
      setAverageStarValue(data.DT.averageRating);
    } else {
      toast.error(data.EM);
    }
  };

  return (
    <div className="field-detail-wrapper">
      <div className="heading">
        <h5 className="heading-name">{fieldDetail.name}</h5>

        <ul className="heading-desc">
          <li className="star">
            {averageStarValue}
            <MdOutlineStar color="#f9b90f" />
          </li>
          <li className="item-desc">{totalCommentValue} Reviews</li>
          <li className="item-desc">{fieldDetail?.owner_id?.business_name}</li>
          <li className="item-desc">{fieldDetail.location}</li>
        </ul>
      </div>

      <div className="detail-content">
        <div className="field-image">
          <img src={`data:image/jpeg;base64,${currentImage}`} alt="" />
        </div>

        <div className="owner-info">
          <h3 className="owner-info__heading">Field Owner Information</h3>
          <div className="owner-info__content">
            <div className="owner owner-name">
              <i className="fa-solid fa-user"></i>
              <span>{fieldDetail?.owner_id?.business_name}</span>
            </div>

            <div className="owner owner-sdt">
              <i className="fa-solid fa-phone"></i>
              <span>{fieldDetail?.owner_id?.phone_number}</span>
            </div>

            <div className="owner owner-email">
              <i className="fa-solid fa-envelope"></i>
              <span>{fieldDetail?.owner_id?.email}</span>
            </div>

            <div className="owner owner-address">
              <i className="fa-solid fa-location-dot"></i>
              <span>{fieldDetail.location}</span>
            </div>

            <div className="map">
              {mapSrc ? (
                <iframe
                  src={mapSrc}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Google Map"
                />
              ) : (
                <div className="map-placeholder">
                  No location information available to display map
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="silde-image">
          {images.map((image, index) => {
            return (
              <div
                className="thumbnail"
                key={index}
                onClick={() => setCurrentImage(image)}
              >
                <img src={`data:image/jpeg;base64,${image}`} alt="" />
              </div>
            );
          })}
        </div>
      </div>

      <div className="detail-content-2">
        <div className="row-1">
          <button
            className="booking-btn"
            onClick={() => navigate(routeConfig.booking.replace(":id", id))}
          >
            <IoMdCalendar size={19} />
            <span>Book Now</span>
          </button>
          <h3 className="introduction-title">General Introduction</h3>
          <p className="introduct-desc">{fieldDetail.description}</p>
        </div>

        <div className="row-2">
          <h4>Comments</h4>
          <div className="review-content">
            <Comment fieldId={id} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default FieldDetail;
