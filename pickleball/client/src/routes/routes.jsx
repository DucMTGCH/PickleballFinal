import routeConfig from "~/config/routeConfig";

import AdminLayout from "~/layouts/AdminLayout/AdminLayout";
import OwnerLayout from "~/layouts/OwnerLayout/OwnerLayout";

import Home from "~/pages/Home/Home";
import SportFields from "~/pages/SportFields/SportFields";
import FieldDetail from "~/pages/FieldDetail/FieldDetail";
import Login from "~/pages/Login/Login";
import Register from "~/pages/Register/Register";
import RegisterUser from "~/pages/RegisterUser/RegisterUser";
import RegisterOwner from "~/pages/ResgiterOwner/RegisterOwner";
import EditProfile from "~/pages/EditProfile/EditProfile";
import Booking from "~/pages/Booking/Booking";
import HistoryBooking from "~/pages/HistoryBooking/HistoryBooking";

// Owner
import Dashboard from "~/pages/Owner/Dashboard/Dashboard";
import ManageField from "~/pages/Owner/ManageField/ManageField";
import EditProfileOwner from "~/pages/Owner/EditProfileOwner/EditProfileOwner";
import ManageCalendar from "~/pages/Owner/ManageCalendar/ManageCalendar";
import ManageBooking from "~/pages/Owner/ManageBooking/ManageBooking";
import HistoryPayment from "~/pages/Owner/HistoryPayment/HistoryPayment";
import ServicePackage from "~/pages/Owner/ServicePackage/ServicePackage";
import ServicePackageSuccess from "~/pages/Owner/ServicePackage/ServicePackageSuccess";
import PaymentConfig from "~/pages/Owner/PaymentConfig/PaymentConfig";

// Admin
import AdminDashboard from "~/pages/Admin/Dashboard/Dashboard";
import ManageCustomer from "~/pages/Admin/ManageCustomer/ManageCustomer";
import ManageOwner from "~/pages/Admin/ManageOwner/ManageOwner";
import ManagePayment from "~/pages/Admin/ManagePayment/ManagePayment";
import ManageServicePackage from "~/pages/Admin/ManageServicePackage/ManageServicePackage";
import NotFound from "~/pages/NotFound/NotFound";

import { AdminRoute, OwnerRoute, UserRoute } from "./ProtectRoute";

const listRoute = [
  // Main layout
  { path: routeConfig.home, component: <Home /> },
  { path: routeConfig.sportFields, component: <SportFields /> },
  { path: routeConfig.fieldDetail, component: <FieldDetail /> },
  {
    path: routeConfig.editProfile,
    component: (
      <UserRoute>
        <EditProfile />
      </UserRoute>
    ),
  },
  {
    path: routeConfig.historyBooking,
    component: (
      <UserRoute>
        <HistoryBooking />
      </UserRoute>
    ),
  },

  // None layout
  { path: routeConfig.login, component: <Login />, layout: null },

  {
    path: routeConfig.register,
    component: <Register />,
    layout: null,
  },
  { path: routeConfig.registerUser, component: <RegisterUser />, layout: null },
  {
    path: routeConfig.registerOwner,
    component: <RegisterOwner />,
    layout: null,
  },
  {
    path: routeConfig.booking,
    component: (
      <UserRoute>
        <Booking />
      </UserRoute>
    ),
    layout: null,
  },

  { path: routeConfig.notFound, component: <NotFound />, layout: null },

  // Admin layout
  {
    path: routeConfig.adminDashboard,
    component: (
      <AdminRoute>
        <AdminDashboard />
      </AdminRoute>
    ),
    layout: AdminLayout,
  },
  {
    path: routeConfig.manageCustomer,
    component: (
      <AdminRoute>
        <ManageCustomer />
      </AdminRoute>
    ),
    layout: AdminLayout,
  },
  {
    path: routeConfig.manageOwner,
    component: (
      <AdminRoute>
        <ManageOwner />
      </AdminRoute>
    ),
    layout: AdminLayout,
  },
  {
    path: routeConfig.managePayment,
    component: (
      <AdminRoute>
        <ManagePayment />
      </AdminRoute>
    ),
    layout: AdminLayout,
  },
  {
    path: routeConfig.manageServicePackage,
    component: (
      <AdminRoute>
        <ManageServicePackage />
      </AdminRoute>
    ),
    layout: AdminLayout,
  },

  // Owner Layout
  {
    path: routeConfig.dashboard,
    component: (
      <OwnerRoute>
        <Dashboard />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.manageField,
    component: (
      <OwnerRoute>
        <ManageField />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },

  {
    path: routeConfig.editProfileOwner,
    component: (
      <OwnerRoute>
        <EditProfileOwner />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.manageCalendar,
    component: (
      <OwnerRoute>
        <ManageCalendar />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.manageBooking,
    component: (
      <OwnerRoute>
        <ManageBooking />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.historyPayment,
    component: (
      <OwnerRoute>
        <HistoryPayment />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.servicePackage,
    component: (
      <OwnerRoute>
        <ServicePackage />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.paymentConfig,
    component: (
      <OwnerRoute>
        <PaymentConfig />
      </OwnerRoute>
    ),
    layout: OwnerLayout,
  },
  {
    path: routeConfig.servicePackageSuccess,
    component: <ServicePackageSuccess />,
    layout: null,
  },
];

export default listRoute;
