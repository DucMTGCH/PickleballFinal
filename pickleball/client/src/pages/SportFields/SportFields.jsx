import { useState, useEffect } from "react";
import { IoIosSearch } from "react-icons/io";
import ReactPaginate from "react-paginate";
import { useContext } from "react";
import { toast } from "react-toastify";

import { AppContext } from "~/context/AppContext";
import FieldItem from "./components/FieldItem/FieldItem";
import StarIcon from "~/components/StarIcon/StarIcon";
import getAllField from "~/services/Field/getAllField";
import searchField from "~/services/Field/searchField";
import getFieldsNear from "~/services/Field/getFieldsNear";
import featureImage2 from "~/assets/img/picknavbar1.webp";
import featureImage1 from "~/assets/img/picknavbar2.jpg";

import "./SportFields.scss";

function SportsField() {
  const { searchCriteria, setSearchCriteria } = useContext(AppContext);

  const [listField, setListField] = useState([]);
  const [quantityFieldAll, setQuantityFieldAll] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [listTypeField, setListTypeField] = useState([]);

  const [selectedTypeField, setSelectedTypeField] = useState(
    searchCriteria.typeField
  );

  const [fieldName, setFieldName] = useState(searchCriteria.fieldName);
  const [fieldAddress, setFieldAddress] = useState(searchCriteria.fieldAddress);
  const [loading, setLoading] = useState(false);
  const [nearbyMode, setNearbyMode] = useState(false);
  const [locating, setLocating] = useState(false);

  const itemsPerPage = 9;

  useEffect(() => {
    fetchAllTypeField();

    if (selectedTypeField === "all" && (fieldName || fieldAddress)) {
      
      fetchSearchField(
        selectedTypeField,
        fieldName,
        fieldAddress,
        currentPage,
        itemsPerPage
      );
    } else if (selectedTypeField === "all") {
     
      fetchAllField();
    } else {
      
      fetchSearchField(
        selectedTypeField,
        fieldName,
        fieldAddress,
        currentPage,
        itemsPerPage
      );
    }
  }, [currentPage]);

  
  const fetchAllField = async () => {
    setLoading(true);
    const data = await getAllField(currentPage, itemsPerPage);
    setListField(data.paginatedFields.results);
    setQuantityFieldAll(data.paginatedFields.totalResults);
    setTotalPage(data.paginatedFields.totalPages);
    setLoading(false);
    setNearbyMode(false);
  };

  const fetchAllTypeField = async () => {
    const data = await getAllField(currentPage, itemsPerPage);
    setListTypeField(data.totalFieldsByType);
    setQuantityFieldAll(data.paginatedFields.totalResults);
  };

  
  // const fetchTypeField = async () => {
  //   setLoading(true);
  //   const data = await getAllField(currentPage, itemsPerPage, typeField);
  //   setListField(data.paginatedFields.results);
  //   setTotalPage(data.paginatedFields.totalPages);
  //   setLoading(false);
  // };

 
  const fetchSearchField = async (
    typeField,
    fieldName,
    fieldAddress,
    currentPage,
    itemsPerPage
  ) => {
    setLoading(true);
    const data = await searchField(
      typeField,
      fieldName,
      fieldAddress,
      currentPage,
      itemsPerPage
    );

    setListField(data.data.results);
    setTotalPage(data.data.totalPages);
    setLoading(false);
  };

  const handlePageClick = (event) => {
    setCurrentPage(+event.selected + 1);
    console.log(`User requested page number ${event.selected}`);
  };

  const handleSearch = async () => {
    setCurrentPage(1);
    setSearchCriteria({
      ...searchCriteria,
      typeField: selectedTypeField,
      fieldName,
      fieldAddress,
    });

    fetchSearchField(
      selectedTypeField,
      fieldName,
      fieldAddress,
      1,
      itemsPerPage
    );
  };

  const handleFindNearby = () => {
    if (!navigator.geolocation) {
      toast.error("Browser does not support geolocation.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          setLoading(true);
          const { latitude, longitude } = position.coords;
          const res = await getFieldsNear(latitude, longitude, 20);
          if (res.EC === 1) {
            setListField(res.data);
            setTotalPage(1);
            setCurrentPage(1);
            setNearbyMode(true);
            if (!res.data.length) {
              toast.info("No fields found within 20km radius.");
            }
          } else {
            toast.error(res.EM || "Unable to find fields near you.");
          }
        } catch (error) {
          console.error("Find nearby failed:", error);
          toast.error("An error occurred while finding fields near you.");
        } finally {
          setLoading(false);
          setLocating(false);
        }
      },
      (error) => {
        setLocating(false);
        toast.error("Unable to get your location.");
        console.error(error);
      }
    );
  };

  const handleClearNearby = () => {
    setNearbyMode(false);
    setCurrentPage(1);
    fetchAllField();
  };

  return (
    <div className="field-wrapper">
      <div className="slide-left">
       <img src={featureImage2} alt="" style={{ marginBottom: 12, width :"259px", height:"500px" }} />
        
      </div>
 
      <div className="field-content">
        <StarIcon />
        <h2 className="title">Field List</h2>
        <span className="separator"></span>

        <div className="search-field">
          <div className="search-box">
            <select
              className="field-type-select"
              value={selectedTypeField}
              onChange={(e) => setSelectedTypeField(e.target.value)}
            >
              <option value="all">All Fields</option>
              {listTypeField.map((item, index) => (
                <option key={index} value={item._id}>
                  {item._id}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Enter field name..."
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              className="field-name-input"
            />

            <input
              type="text"
              placeholder="Enter area..."
              value={fieldAddress}
              onChange={(e) => setFieldAddress(e.target.value)}
              className="address-input"
            />

            <button className="search-button" onClick={handleSearch}>
              <IoIosSearch size={20} color="white" />
            </button>
          </div>
          <div className="nearby-actions">
            <button
              className="btn-nearby"
              onClick={handleFindNearby}
              disabled={locating}
            >
              {locating ? "Locating..." : "Find Fields Near Me (20km)"}
            </button>
            {nearbyMode && (
              <button className="btn-clear-nearby" onClick={handleClearNearby}>
                Clear Nearby Filter
              </button>
            )}
          </div>
          {nearbyMode && (
            <p className="nearby-hint">
              Showing fields within 20km radius from your location.
            </p>
          )}
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="field-group">
            {listField.map((item, index) => {
              return <FieldItem data={item} key={index} />;
            })}
            {listField.length === 0 && <p>{"Field list is empty"}</p>}
          </div>
        )}

        {/* Phân trang */}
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
        <div className="slide-left">
       <img src={featureImage1} alt="" style={{ marginBottom: 12, width :"259px", height:"500px", objectFit:"fill" }} />
        
      </div>
    </div>
  );
}

export default SportsField;
