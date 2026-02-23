import React, { useState, useEffect } from "react";
import MsiPending from "./components/OrganizationMsiPending/OrganizationMsiPending"
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import AsideBar_Header from "./pages/Asidebar_Header";
import NotificationPage from "./components/NotificationDropdown/NotificationDropdown";
import VerifyDoc from "./components/verify Document/verifydoc";
import VerifyDoc1 from "./components/verify Document/verifydoc1";
import CompanyCreation from "./components/company creation/CompanyCreation";
import DocumentList from "./components/document list/DocumentList";
// import signup from './src/login2/components/SignUpCard';
import ReconciliationAudit from "./components/Audit/ReconciliationAudit";
import AuditReconcilation from "./components/AuditCreation/AuditReconcilation";
import AuditEdit from "./components/Audit Edit/auditedit"
import SignUpCard from './login2/SignUpSide';
import AuditStatus from "./components/AuditCreation/Auditstatus";
import AssignManager from "./components/AuditCreation/Assignmanager";
import AssignCompanyToAuditor from './components/AuditCreation/AssignCompany'
import AuditHomePage from "./components/AuditCreation/AuditHomePage";
import AuditList from "./components/AuditLst/AuditList";
import ReconciliationAuditor from "./components/Auditor/reconciliationdetail";
import AuditCreation from './components/AuditCreation/AuditCreation'; // ✅ Correct import
import CompanyContractForm from "./components/ContractForm/contractform";
import Login from "./components/login/Login";
import ChangePassword from "./components/changepassword/ChangePassword";
// import Dashboard from "./components/dashboard/dashboard";
import AuditorStatus from "./components/AuditManager/AuditorDash";
import OpenDeclaration from "./components/AuditManager/opendeclartion";
import DeclarationWise from "./components/AuditManager/declarationwise";
import PageForDetails from "./components/AuditManager/pagefordetails";
import Dashboard1 from "./components/dashboard/dashboard";
import AuditLog from "./components/audit log/audit_log";
import ClientAudit from "./components/Client/audit";
import ReconciliationClient from "./components/Client/reconciliation";
import CreateUser from "./components/create user/CreateUser";
import ResetPassword from "./components/resetpassword/ResetPassword";
import Fileupload from "./components/File Upload/file upload"
import Profile from "./components/Profile/Profile";
import ProfileManagementPage from "./components/ProfileManagementPage/ProfileManagementPage";
import OrganizationList from "./components/OrganizationList/OrganizationList";
import OrganizationDelList from "./components/Organization Delete List/OrganizationDList";
import Login1 from "./components/login1/login1";
import CompanysStatus from "./components/AuditCreation/status";
import Forgot_Pwd1 from "./components/forgot1/forgot_pwd1";
import ChangePassword1 from "./components/changepassword1/changepassword1";
import AdminList from "./components/AdminList/AdminList";
import AuditorCompanyStatus from "./components/Auditor/auditorcompany";
import AuditorDeclaration from "./components/Auditor/auditordeclaration";
import AuditorReconciliation from "./components/Auditor/AuditorReconciliation";
import { ProfileImageProvider } from "./context/ProfileImageContext";
import { NotificationProvider } from "./contexts/NotificationContext";
// import Header from "./components/Header";
import AdminCreation from "./components/AdminCreation/AdminCreation";
import { StyledEngineProvider } from '@mui/material/styles';
import Login2 from "./login2/SignInSide";
// import Register from "./login2/SignUpSide";
import LandingPage from "./landing Page/MarketingPage";
import BackupList from "./components/Backup/BackupList";
// import Dash from './dashboard/routes/sections'
// import { HomePage } from './dashboard/routes/sections';
import UserList from './components/UserList/Userlist';
import AdminCreation1 from "./components/Admin Creation1/AdminCreation";
import OrganizationCreation from './components/Organization creation/CompanyCreation'
import NotFoundView from "./error 404/pages/page-not-found";
import MobileRestricted from "./error 404/sections/error/MobileRestricted";
import DateRangeSearch from "./components/document search/DateRangeSearch";
import ProfileCard from "./components/profile final/Profile";
import ClientPage from "./components/clientpage/clientpage";
import CompanyUpdate from "./components/Organization update/CompanyUpdate1";
import SignatureComponent from "./components/Signature/SignatureComponent";
import DeletedAdminList from "./components/DeletedAdminList/AdminList";
import DeletedUsers from "./components/DeletedUsers/DeletedUsers";
import ContractForm from './components/ContractForm/contractform';
import CompanyDeclarationStatus from "./components/Audit/CompanyDeclarationStatus";
import ConfirmationPage from "./components/SuccessMessage/ConfirmationPage";
import UpdateAdmin from "./components/AdminCreation Update/UpdateAdmin";
import UpdateUser from "./components/UpdateUser/UpdateUser";
import CompanyStatus from "./components/AuditCreation/companystatus";
import AdhocReconciliation from "./components/Audit/AdhocReconciliation";
import AuditFindingsPage from "./components/Audit/AuditDeclarationStatus";
import ReconciliationAdmin from "./components/reconciliationadmin/reconciliation-admin";
import ViewerAudit from "./components/audit-viewer/vieweraudit";
import CompanyDash from "./components/AuditManager/CompanyDash";
import ManagerReconciliation from "./components/AuditManager/managerrecon";
import ReconciliationManager from "./components/AuditManager/managerrecondetail";
import AuditStatusDetails from "./components/AuditManager/AuditorStatusDetails";

// import OrganizationDeletion from "./components/OrganizationDeletion";

// import AdminCreation Update from "./components/AdminCreation Update";
// import OrganizationList from "./components/Organi zationList/OrganizationList";
// import 'bootstrap/dist/css/bootstrap.min.css';
import "./App.css";
import styles from './index.css';
import { IdCard } from "lucide-react";
import EnquiryTable from "./components/OrganizationList/enquirytable";
// import UpdateAdmin from "./components/AdminCreation Update/UpdateAdmin";
// import UpdateUser from "./components/UpdateUser/UpdateUser";


// Function to check authentication status
const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  const accessStatus = localStorage.getItem("access_status") === "true";
  return token && accessStatus;
};

// Function to check token only (for Change Password)
const hasToken = () => {
  return localStorage.getItem("token");
};

const hasMsi = () => {
  console.log(localStorage.getItem("msi"));
  return localStorage.getItem("msi") === 'true';
};

// Private Route Wrapper
const PrivateRoute = ({ children }) => {
  return isAuthenticated() ? children : <Navigate to="/login" />;
};
const isAuditor = () => {
  const role = localStorage.getItem("role");
  return role === "Auditor";
};
const AuditorRoute = ({ children }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }

  if (!isAuditor()) {
    return (
      <div style={{ padding: "10rem", textAlign: "center", color: "black" }}>
        <h2>403 - Unauthorized</h2>
        <p>You do not have permission to access this page.</p>
      </div>
    );
  }

  return children;
};


const MsiRoute = ({ children }) => {
  return hasMsi() ? children : <Navigate to="/contractform" />;
};

localStorage.setItem("mui-mode", "light"); // Initialize light theme in localStorage

function App() {
  return (
    <ProfileImageProvider>
      <NotificationProvider>
        <Router>
          <AppContent />
        </Router>
      </NotificationProvider>
    </ProfileImageProvider>
  );
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Keep the main layout (AsideBar_Header, header, etc.) mounted.
  // Instead of returning early, navigate programmatically when screen size changes.
  const lastNonMobilePathRef = React.useRef(location.pathname);

  useEffect(() => {
    if (windowWidth > 425) {
      lastNonMobilePathRef.current = location.pathname === '/mobile-restricted' ? '/' : location.pathname;
    }
  
    // Pages allowed on mobile
    const mobileAllowedPaths = ['/', '/login', '/sign-up'];
  
    if (windowWidth <= 425) {
      if (!mobileAllowedPaths.includes(location.pathname) && location.pathname !== '/mobile-restricted') {
        navigate('/mobile-restricted', { replace: true });
      }
    } else if (windowWidth > 450 && location.pathname === '/mobile-restricted') {
      navigate(lastNonMobilePathRef.current || '/', { replace: true });
    }
  }, [windowWidth, location.pathname, navigate]);


  const handleLogout = () => {
    localStorage.removeItem("username");
    localStorage.removeItem("token");
    localStorage.removeItem("access_status");
    navigate("/login"); // Redirect to login page after logout
  };

  const shouldDisplayAsideBar = !["/NotFoundView", "/mobile-restricted", "/contractform", "/", "/Comfirm", "/ResetPassword1", "/Login1", "/login", "/sign-up", "/resetPassword", "/Login", "/login/", "/resetpassword", "/ResetPassword", "/ChangePassword", "/changepassword", "/ChangePassword1"].includes(location.pathname) && !/^\/contractform\/.*/.test(location.pathname);

  if (location.pathname === "/Comfirm" && !location.state?.fromContract)
    localStorage.clear()
    localStorage.setItem("mui-mode", 'light');

  return (
    <div className="app">
      {/* Static AsideBar with Logout functionality */}
      {shouldDisplayAsideBar && <AsideBar_Header onLogout={handleLogout} />}
      <StyledEngineProvider injectFirst>
        {/* Main Content */}
        <Routes>
          {/* Route for Login */}
          {/* <Route path="/login" element={<Login />} /> */}
          <Route path="/sign-up" element={<SignUpCard />} />
          <Route path="/login" element={<Login2 />} />
          <Route path="/" element={<LandingPage />} />
          {/* <Route path="/dash" element={<HomePage />} /> */}
          <Route path="/NotFoundView" element={<NotFoundView />} />
          <Route path="/mobile-restricted" element={<MobileRestricted />} />
          <Route path="/backup" element={<PrivateRoute><BackupList /></PrivateRoute>} />
          <Route path="/audithome" element={<PrivateRoute><AuditHomePage /></PrivateRoute>} />
          ``
          {/* <Route path="/login" element={<Login2 />} /> */}
          {/* <Route path="/" element={<Login1 />} /> */}

          {/* <Route path="/resetpassword" element={<ResetPassword />} /> */}
          <Route path="/resetpassword" element={<PrivateRoute><Forgot_Pwd1 /></PrivateRoute>} />
          <Route path="/OrganizationList" element={<PrivateRoute><OrganizationList /></PrivateRoute>} />
          <Route path="/OrganizationList/:id" element={<PrivateRoute><OrganizationList /></PrivateRoute>} />
          <Route path="/AdminList/:id" element={<PrivateRoute><AdminList /></PrivateRoute>} />
          {/* <Route path="/OrganizationList/user-active" element={<OrganizationList />} /> */}
          <Route path="/MsiPending" element={<PrivateRoute><MsiPending /></PrivateRoute>} />
          <Route path="/OrganizationDeleteList" element={<PrivateRoute><OrganizationDelList /></PrivateRoute>} />
          <Route path="/DeletedAdminList" element={<PrivateRoute><DeletedAdminList /></PrivateRoute>} />
          <Route path="/DeletedUsers" element={<PrivateRoute><DeletedUsers /></PrivateRoute>} />
          <Route path="/Comfirm" element={<PrivateRoute><ConfirmationPage /></PrivateRoute>} />
          <Route path="/profile-management" element={<PrivateRoute><ProfileManagementPage /></PrivateRoute>} />
          {/* <Route path="/terms" element={<CompanyContractForm />} /> */}
          <Route path="/create-audit" element={<PrivateRoute><AuditCreation /></PrivateRoute>} />
          <Route path="/assign-company" element={<PrivateRoute><AssignCompanyToAuditor /></PrivateRoute>} />
          <Route path="/assign-auditor" element={<PrivateRoute><AssignManager /></PrivateRoute>} />
          <Route path="/reconciliation-audit" element={<PrivateRoute><ReconciliationAudit /></PrivateRoute>} />
          <Route path="/company-status" element={<PrivateRoute><CompanyStatus /></PrivateRoute>} />
          <Route path="/edit-user/:id" element={<PrivateRoute><AuditEdit /></PrivateRoute>} />
          <Route path="adhocReconcilation" element={<PrivateRoute><AdhocReconciliation /></PrivateRoute>} />
          <Route path="/company-declaration-status" element={<PrivateRoute><CompanyDeclarationStatus /></PrivateRoute>} />
          <Route path="/reconciliation-admin" element={<PrivateRoute><ReconciliationAdmin /></PrivateRoute>} />
          <Route path="/company" element={<PrivateRoute><CompanysStatus /></PrivateRoute>} />
          <Route path="/vieweraudit" element={<PrivateRoute><ViewerAudit /></PrivateRoute>} />
          <Route path="/companydash" element={<PrivateRoute><CompanyDash /></PrivateRoute>} />
          <Route path="/ManagerReconciliation" element={<PrivateRoute><ManagerReconciliation /></PrivateRoute>} />
          <Route path="/ManagerReconciliationdetail" element={<PrivateRoute><ReconciliationManager /></PrivateRoute>} />
          <Route path="/ClientAudit" element={<PrivateRoute><ClientAudit /></PrivateRoute>} />
          <Route path="/AuditStatusDetails" element={<PrivateRoute><AuditStatusDetails /></PrivateRoute>} />
          <Route path="/ReconciliationClient" element={<PrivateRoute><ReconciliationClient /></PrivateRoute>} />
          {/* <Route path="/OrganizationList/:id?" element={<OrganizationList />} /> */}
          <Route path="/enquirytable" element={<PrivateRoute><EnquiryTable /></PrivateRoute>} />
          <Route
            path="/auditor-company"
            element={
            <PrivateRoute>
              
                <AuditorCompanyStatus />
              
            </PrivateRoute>
            }
          />

          <Route
            path="/auditor-declaration"
            element={<PrivateRoute>
              
                <AuditorDeclaration />
              
              </PrivateRoute>
            }
          />


          <Route
            path="/auditor-reconciliation"
            element={<PrivateRoute>
              
                <AuditorReconciliation />
              
              </PrivateRoute>
            }
          />

          <Route
            path="/auditor-recon-detail"
            element={<PrivateRoute>
              
                <ReconciliationAuditor />
              
              </PrivateRoute>
            }
          />

          <Route path="/AuditorDash" element={<PrivateRoute><AuditorStatus /></PrivateRoute>} />
          <Route path="/OpenDeclaration" element={<PrivateRoute><OpenDeclaration /></PrivateRoute>} />
          <Route path="/DeclarationWise" element={<PrivateRoute><DeclarationWise /></PrivateRoute>} />
          <Route path="/PageForDetails/:id/:status" element={<PrivateRoute><PageForDetails /></PrivateRoute>} />
          <Route
            path="/ChangePassword1"
            element={
              <PrivateRoute>
                <ChangePassword1 />
              </PrivateRoute>
            }
          />

          {/* Protected Routes */}
          <Route
            path="/upload"
            element={
              <PrivateRoute>
                <Fileupload />
              </PrivateRoute>
            }
          />


          <Route
            path="/profilemanagement"
            element={
              <PrivateRoute>
                <ProfileManagementPage />
              </PrivateRoute>
              

            }
          />
          {/* <Route
          path="/organizationdeletion"
          element={
            <PrivateRoute>
              <OrganizationDeletion />
              </PrivateRoute> 
            //  </PrivateRoute> 

          }
        /> */}
          <Route
            path="/Clientpage"
            element={
              <PrivateRoute>
              <ClientPage />
              </PrivateRoute> 
            }
          />



          <Route
            path="/profile"
            element={
              // <PrivateRoute>
              //       <Profile name="Rita Correia"
              // age="32"
              // city="London"
              // followers="80K"
              // likes="803K"
              // photos="1.4K" />
              <PrivateRoute>
                <MsiRoute>
                  <ProfileCard />
                </MsiRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/contractform"
            element={
              <PrivateRoute>
                <ContractForm />
              </PrivateRoute>
            }
          />

          <Route path="/AuditReconcilation" element={<PrivateRoute><AuditReconcilation /></PrivateRoute>} />

          <Route
            path="/verifydocument"
            element={
              <PrivateRoute>
                <VerifyDoc />
              </PrivateRoute>
            }
          />
          <Route
            path="/verifydocument1"
            element={
              <PrivateRoute>
                <VerifyDoc1 />
              </PrivateRoute>
            }
          />
          <Route
            path="/companycreation"
            element={
              <PrivateRoute>
              <CompanyCreation />
              </PrivateRoute>
            }
          />

          <Route
            path="/companyupdate/:id"
            element={
              <PrivateRoute>
                <CompanyUpdate />
              </PrivateRoute>
            }
          />

          <Route
            path="/organizationlist"
            element={
              <PrivateRoute>
              <OrganizationList />
              </PrivateRoute>
            }
          />

          <Route
            path="/documentlist"
            element={
              <PrivateRoute>
              <DocumentList />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
              <Dashboard1 />
             </PrivateRoute>
            }
          />
          <Route
            path="/auditlog"
            element={
              <PrivateRoute>
                <AuditLog />
              </PrivateRoute>
            }
          />
          <Route
            path="/createuser"
            element={
              <PrivateRoute>
                <CreateUser />
              </PrivateRoute>
            }
          />

          <Route
            path="/UpdateUser/:id"
            element={
              <PrivateRoute>
                <UpdateUser />
              </PrivateRoute>
            }
          />

          <Route
            path="/user-list"
            element={
              <PrivateRoute>
                <UserList />
              </PrivateRoute>
            }
          />

          <Route
            path="/notificationdropdown"
            element={
              <PrivateRoute>
                <NotificationPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/admincreation"
            element={
              <PrivateRoute>
                <AdminCreation />
              </PrivateRoute>
            }
          />

          <Route
            path="/updateadmin/:id"
            element={
              <PrivateRoute>
                <UpdateAdmin />
              </PrivateRoute>
            }
          />

          <Route
            path="/OrganizationList"
            element={
              <PrivateRoute>
                <OrganizationList />
              </PrivateRoute>
            }
          />

          <Route
            path="/AdminList"
            element={
              <PrivateRoute>
                <AdminList />
              </PrivateRoute>

            }
          />
          {/* New route for AuditList */}
          <Route
            path="/AuditList"
            element={
              <PrivateRoute>
                <AuditList />
              </PrivateRoute>
            }
          />
          {/* Route for AuditList with dynamic ID (for active/inactive/deleted views) */}
          <Route
            path="/AuditList/:id"
            element={
              <PrivateRoute>
                <AuditList />
              </PrivateRoute>
            }
          />
          <Route path="/audit-creation" element={<PrivateRoute><AuditCreation /></PrivateRoute>} />

          <Route path="/audits-status" element={<PrivateRoute><AuditStatus /></PrivateRoute>} />



          <Route
            path="/date-range-search"
            element={
              <PrivateRoute>
              <DateRangeSearch />
              </PrivateRoute>
            }
          />


          <Route
            path="/profile-final"
            element={
              <PrivateRoute>
              <ProfileCard />
              </PrivateRoute>
            }
          />



          <Route
            path="/SignatureComponent"
            element={
              <PrivateRoute>
              <SignatureComponent />
              </PrivateRoute>
            }
          />
          <Route path="/OrganizationList" element={<PrivateRoute><OrganizationList /></PrivateRoute>} />
          <Route path="/OrganizationList/deleted" element={<PrivateRoute><OrganizationList /></PrivateRoute>} />
          <Route path="/audit-declaration-status" element={<PrivateRoute><AuditFindingsPage /></PrivateRoute>} />

          {/* Fallback route for unmatched paths */}
          <Route path="*" element={<NotFoundView />} />
        </Routes>
      </StyledEngineProvider>
    </div>

  );
}

export default App;

