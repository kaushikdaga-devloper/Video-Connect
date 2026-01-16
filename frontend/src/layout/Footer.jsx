import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-dark text-light py-5 mt-auto">
      <div className="container">
        <div className="row gy-4">
          
          {/* Column 1: Brand & Social */}
          <div className="col-lg-4 col-md-6">
            <h5 className="fw-bold text-white mb-3">VideoConnect</h5>
            <p className="text-secondary mb-4">
              Connecting the world through secure, high-quality video conferencing. 
              Designed for modern teams.
            </p>
            <div className="d-flex gap-3">
              {/* Social Placeholders */}
              <a href="#" className="text-white"><i className="bi bi-twitter"></i></a>
              <a href="#" className="text-white"><i className="bi bi-linkedin"></i></a>
              <a href="#" className="text-white"><i className="bi bi-facebook"></i></a>
            </div>
          </div>

          {/* Column 2: Product */}
          <div className="col-lg-2 col-md-3 col-6">
            <h6 className="fw-bold text-white mb-3">Product</h6>
            <ul className="list-unstyled text-secondary">
              <li className="mb-2"><Link to="/meetings" className="text-decoration-none text-secondary hover-light">Meetings</Link></li>
              <li className="mb-2"><Link to="/rooms" className="text-decoration-none text-secondary hover-light">Rooms</Link></li>
              <li className="mb-2"><Link to="/phone" className="text-decoration-none text-secondary hover-light">Phone System</Link></li>
              <li className="mb-2"><Link to="/pricing" className="text-decoration-none text-secondary hover-light">Pricing</Link></li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div className="col-lg-2 col-md-3 col-6">
            <h6 className="fw-bold text-white mb-3">Resources</h6>
            <ul className="list-unstyled text-secondary">
              <li className="mb-2"><a href="#" className="text-decoration-none text-secondary hover-light">Blog</a></li>
              <li className="mb-2"><a href="#" className="text-decoration-none text-secondary hover-light">Community</a></li>
              <li className="mb-2"><a href="#" className="text-decoration-none text-secondary hover-light">Help Center</a></li>
              <li className="mb-2"><a href="#" className="text-decoration-none text-secondary hover-light">Developers</a></li>
            </ul>
          </div>

          {/* Column 4: Legal/App */}
          <div className="col-lg-4 col-md-12">
            <h6 className="fw-bold text-white mb-3">Get the App</h6>
            <div className="d-flex flex-column gap-2 w-75">
               <button className="btn btn-outline-light btn-sm text-start">
                 <i className="bi bi-apple me-2"></i> Download for iOS
               </button>
               <button className="btn btn-outline-light btn-sm text-start">
                 <i className="bi bi-google-play me-2"></i> Download for Android
               </button>
            </div>
          </div>
        </div>

        <hr className="border-secondary my-4" />

        <div className="row text-secondary small">
          <div className="col-md-6 text-md-start text-center">
            &copy; {new Date().getFullYear()} VideoConnect Inc. All rights reserved.
          </div>
          <div className="col-md-6 text-md-end text-center">
            <a href="#" className="text-decoration-none text-secondary me-3">Privacy Policy</a>
            <a href="#" className="text-decoration-none text-secondary">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;