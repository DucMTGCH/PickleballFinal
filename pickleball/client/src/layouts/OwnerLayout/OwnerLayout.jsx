import { IoMdFootball } from "react-icons/io";
import { FaUserEdit } from "react-icons/fa";
import { AiOutlineTransaction } from "react-icons/ai";
import { TbBrandBooking } from "react-icons/tb";
import { MdOutlineDashboard } from "react-icons/md";
import { RiServiceLine } from "react-icons/ri";
import { FiKey } from "react-icons/fi";
import { useContext } from "react";

import { AppContext } from "~/context/AppContext";
import AccountOwner from "~/components/AccountOwner/AccountOwner";
import routeConfig from "~/config/routeConfig";
import SideBar from "../components/Sidebar/Sidebar";
import "./OwnerLayout.scss";

function OwnerLayout({ children }) {
  const { ownerData } = useContext(AppContext);
  const heading = "OWNER";
  const menuItems = [
    {
      title: "Dashboard",
      path: routeConfig.dashboard,
      icon: <MdOutlineDashboard size={25} />,
    },
    {
      title: "Field Management",
      path: routeConfig.manageField,
      icon: <IoMdFootball size={25} />,
    },

    {
      title: "Booking Management",
      path: routeConfig.manageBooking,
      icon: <TbBrandBooking size={25} />,
    },

    {
      title: "Payment History",
      path: routeConfig.historyPayment,
      icon: <AiOutlineTransaction size={20} />,
    },
    {
      title: "Service Package",
      path: routeConfig.servicePackage,
      icon: <RiServiceLine size={25} />,
    },
    {
      title: "Payment Configuration",
      path: routeConfig.paymentConfig,
      icon: <FiKey size={22} />,
    },
    {
      title: "Personal Information",
      path: routeConfig.editProfileOwner,
      icon: <FaUserEdit size={25} />,
    },
  ];
  return (
    <div className="owner-container">
      <SideBar heading={heading} menuItems={menuItems} />
      <div className="content">
        <div className="header-content">
          {ownerData && <AccountOwner ownerData={ownerData} />}
        </div>
        <div className="content-page"> {children} </div>
      </div>
    </div>
  );
}

export default OwnerLayout;
