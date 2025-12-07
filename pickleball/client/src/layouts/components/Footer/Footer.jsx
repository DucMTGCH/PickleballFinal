import "./Footer.scss";

function Footer() {
  return (
    <>
      <div className="footer" id="footer">
        <div className="footer-content">
          <div className="row">
            <div className="col">
              <h5 className="footer-heading">ABOUT</h5>
              <div className="footer-info">
                <p className="footer-desc">
                  Pickleball Booking provides smart utilities to help you
                  find and book courts most efficiently.
                </p>

                <ul className="policy-group">
                  <li>Security Policy</li>
                  <li>Privacy Policy</li>
                  <li>Payment Policy</li>
                </ul>
              </div>
            </div>

            <div className="col">
              <h5 className="footer-heading">INFORMATION</h5>
              <div className="footer-info">
                <ul className="contact-group">
                  <li>
                    <i className="fa-solid fa-building icon"></i>
                    Pickleball Corporation
                  </li>
                  <li>
                    <i className="fa-solid fa-barcode icon"></i>
                    <p className="m-0">Tax ID:</p>
                    <span>0979413456</span>
                  </li>
                  <li>
                    <i className="fa-regular fa-envelope icon"></i>
                    <p className="m-0">Email:</p>
                    <span>contact@Pickleball.com</span>
                  </li>
                  <li>
                    <i className="fa-solid fa-location-dot icon"></i>
                    <p className="m-0">Address:</p>
                    <span>Ha Noi city</span>
                  </li>
                  <li>
                    <i className="fa-solid fa-phone icon"></i>
                    <p className="m-0">Phone:</p>
                    <span>{"0979413456"}</span>
                  </li>
                </ul>
              </div>
            </div>
            <div className="col">
              <h5 className="footer-heading">CONTACT</h5>
              <div className="care-customer">
                <div className="care-info">
                  <p>Customer Service:</p>
                  <a href="tel:012345678912" className="number-phone">
                 0979413456
                  </a>
                  <a href="tel:012345678912" className="number-phone-button">
                    Call Now
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-2">
        <div className="footer-content-2">
          <div className="row align-items-center ">
            <div className="col">
              <strong>&copy; Pickleball The Word</strong>
            </div>
            <div className="col">
              <ul>
                <li>Terms</li>
                <li>Policy</li>
                <li>About</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Footer;
