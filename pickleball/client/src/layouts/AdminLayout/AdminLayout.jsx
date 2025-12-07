import { FaUser, FaUserTie } from "react-icons/fa";
import { AiOutlineTransaction } from "react-icons/ai";
import { RiServiceLine } from "react-icons/ri";
import { MdSpaceDashboard } from "react-icons/md";
import SideBar from "../components/Sidebar/Sidebar";
import "./AdminLayout.scss";
import routeConfig from "~/config/routeConfig";

function AdminLayout({ children }) {
  const heading = "ADMIN";
  const menuItems = [
    {
      title: "Dashboard",
      path: routeConfig.adminDashboard,
      icon: <MdSpaceDashboard size={20} />,
    },
    {
      title: "Customer Management",
      path: routeConfig.manageCustomer,
      icon: <FaUser size={20} />,
    },
    {
      title: "Owner Management",
      path: routeConfig.manageOwner,
      icon: <FaUserTie size={20} />,
    },
    {
      title: "Payment Management",
      path: routeConfig.managePayment,
      icon: <AiOutlineTransaction size={20} />,
    },
    {
      title: "Service Package Management",
      path: routeConfig.manageServicePackage,
      icon: <RiServiceLine size={20} />,
    },
  ];
  return (
    <div className="dashboard-container">
      <SideBar heading={heading} menuItems={menuItems} />
      <div className="content">{children}</div>
    </div>
  );
}

export default AdminLayout;
