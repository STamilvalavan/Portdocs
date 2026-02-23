
import axios from 'axios';


// Get base URL from environment, fallback to production URL
// const RAW_BASE = process.env.REACT_APP_API_URL || "http://122.187.65.116:8000";
const BASE = "/";

// Remove trailing slash for safety (prevents double slashes)
// const BASE = RAW_BASE.replace(/\/+$/, "");

// Now generate all final URLs
export const API_URL = `${BASE}api/`;   // http://xxx/api/
export const API_URL1 = `${BASE}`;             // http://xxx
export const API_URL2 = BASE;             // http://xxx

// export const API_URL = `${BASE}/api/`;   // http://xxx/api/
// export const API_URL1 = `${BASE}/`;             // http://xxx
// export const API_URL2 = BASE;             // http://xxx
// const API_URL = process.env.REACT_APP_API_URL || 'http://vap.vdartinc.com:8000/api/';
// const API_URL1 = process.env.REACT_APP_API_URL || 'http://vap.vdartinc.com:8000';
// const API_URL2 = process.env.REACT_APP_API_URL || 'http://vap.vdartinc.com:8000';


// const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/';
// const API_URL1 = process.env.REACT_APP_API_URL || 'http://localhost:8000/';
// const API_URL2 = process.env.REACT_APP_API_URL || 'http://localhost:8000';
// http://vap.vdartinc.com:8000/api/
// export { API_URL1 };  // Ensure this is exported
// export { API_URL };  // Ensure this is exported
// export { API_URL2 };  // Ensure this is exported
// Create an Axios instance
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000, // Increased to 30 seconds (2 minutes) for slower endpoints
});

// Add a request interceptor to include the token in headers
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors globally
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // If timeout error, retry once after a delay
    if (error.code === 'ECONNABORTED' && error.message.includes('timeout')) {
      console.warn('Request timed out. Retrying...');
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 seconds delay
      return apiClient.request(error.config);
    }
    if (error.response) {
      console.error(`API Error: ${error.response.status} - ${error.response.data.message || error.message}`);
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

const handleResponse = async (request) => {
  try {
    const response = await request;
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'An unexpected error occurred' };
  }
};




const authService = {
  // Authentication APIs
  register: async (userData) => {
    try {
      const response = await apiClient.post('auth/register/', userData);
      return response;
    } catch (error) {
      console.error('Registration API error:', error);
      throw error;
    }
  },
  // Replace the checkEmail function with this:
  checkEmail: async (email) => {
    try {
      const response = await apiClient.get(`auth/check-email/${email}/`);
      return response.data;
    } catch (error) {
      console.error('Check email API error:', error);

      if (error.response?.status === 404) {
        // Email doesn't exist (which is good for registration)
        return { exists: false };
      }

      throw new Error('Error checking email availability');
    }
  },
  login: async (credentials) => {
    if (!credentials.username || !credentials.password) {
      throw new Error('Email and password are required for login.');
    }
    localStorage.removeItem('token');
    localStorage.removeItem('access_status');
    const response = await handleResponse(apiClient.post('auth/login/', credentials));
    if (response.token) {
      localStorage.setItem('token', response.token);
    }
    return response;
  },
  sendOTP: async () => {

    return handleResponse(apiClient.get('auth/otp/'));
  },
  verifyOTP: async (data) => {
    if (!data.otp) {
      throw new Error('Email and OTP are required for verification.');
    }
    return handleResponse(apiClient.post('auth/otp/', data));
  },
  profile: async (formData) => {
    return handleResponse(apiClient.post('profileimage/', formData, {
      headers: {
        Authorization: `Token ${localStorage.getItem("token")}`,
        // DO NOT set 'Content-Type' manually; browser sets it automatically for FormData
      }
    }));
  },

  // In your ApiServices file, add:
  getDeclarationDocumentList: () => {
    return axios.get(`${API_URL}declarations/list/`, {
      headers: {
        Authorization: `Token ${localStorage.getItem('token')}`
      }
    });
  },
  // ApiServices.js - Add this method
  getDeclarationDocuments: (declarationNumber) => {
    return axios.get(`${API_URL}declaration-documents/${declarationNumber}/`, {
      headers: {
        'Authorization': `Token ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      }
    });
  },
  getUnreadMessages: async () => {
    const response = await axios.get(`${API_URL}unread-messages/`, {
      headers: { Authorization: `Token ${localStorage.getItem("token")}` }
    });
    return response.data;
  },
  // Fetch combined data. Pass `minimal=true` to request a reduced payload
  // (server will return only `unread_count` instead of full messages list).
  // This function uses a short in-memory cache to dedupe nearly-simultaneous
  // requests originating from multiple components.
  getCombinedData: async (userUUID = null, minimal = false) => {
    // shared cache on window to persist across modules
    window.__COMBINED_CACHE = window.__COMBINED_CACHE || {};
    const cacheKey = `${userUUID || 'anon'}::${minimal ? 'minimal' : 'full'}`;
    const now = Date.now();

    const cacheEntry = window.__COMBINED_CACHE[cacheKey];
    if (cacheEntry && (now - cacheEntry.ts) < 2000) {
      // return cached promise/result if fresh (<2s)
      return cacheEntry.data;
    }

    const urlBase = userUUID
      ? `${API_URL}combined-data/${userUUID}/`
      : `${API_URL}combined-data/`;
    const url = minimal ? `${urlBase}?minimal=true` : urlBase;

    // store a pending promise so concurrent callers share the same request
    const requestPromise = axios.get(url, {
      headers: { Authorization: `Token ${localStorage.getItem("token")}` }
    }).then(res => res.data).catch(err => { throw err; });

    window.__COMBINED_CACHE[cacheKey] = { ts: now, data: requestPromise };

    return requestPromise;
  },
  markThreadAsRead: async (threadId, threadType = "declaration") => {
    const payload = { thread_id: threadId, thread_type: threadType };
    console.log("📤 Sending markThreadAsRead:", payload);

    const res = await axios.post(
      `${API_URL}mark-messages-read/`,
      payload,
      { headers: { Authorization: `Token ${localStorage.getItem("token")}` } }
    );
    return res.data;
  },

  getprofile: async () => {
    return handleResponse(apiClient.get('profileimage/'));
  },
  delprofile: async (id) => {
    return handleResponse(apiClient.delete(`profileimage/${id}/`));
  },
  resendOTP: async () => {
    return handleResponse(apiClient.put('auth/otp/'));
  },
  details: async () => {
    return handleResponse(apiClient.get('details/'));
  },
  users: async () => {
    return handleResponse(apiClient.get('users/'));
  },

  // formenquiry: async (data) => {
  //   return handleResponse(apiClient.post('enquiry/', data));    
  // },

  getUsersbyId: async (id) => {
    return handleResponse(apiClient.get(`user_details/${id}/`))
  },


  updateDeclarationStatus: async (id, status) => {
    return handleResponse(apiClient.post(`audit/status/${id}/`, {
      status
    })); // Assuming status is a query parameter
  },


  deleteuser: async (id) => {
    return handleResponse(apiClient.delete(`auth/${id}/delete/`))
  },

  resetPassword: async (data) => {

    if (!data) {
      throw new Error('Email, OTP, and new password are required for password reset.');
    }
    localStorage.removeItem('token');
    console.log(data)
    const response = await handleResponse(apiClient.post('auth/reset/', data));
    if (response.token) {
      localStorage.setItem('token', response.token);
    }
    return response;
  },
  changePassword: async (data) => {
    // if (data.confirmPassword == !data.new_password) {
    //   throw new Error('Olpassword and new password are required.');
    // }
    const response = handleResponse(apiClient.post('auth/change-password/', data));
    return response
  },
  logout: async () => {
    try {
      await apiClient.post('auth/logout/');
      // localStorage.removeItem('token');
    } catch (error) {
      console.warn('Error logging out:', error.message);
    }
  },

  saveprofile: async (id, data) => {
    return handleResponse(apiClient.put(`auth/register/${id}/`, data))
  },

  companyCount: async (data) => {
    return handleResponse(apiClient.get('dashboard/', data))
  },

  organizationCount: async () => {
    return handleResponse(apiClient.get('organizations/dashboard/'))
  },

  // organizationIdDetails: async (id) => {
  //   return handleResponse(apiClient.get(`owner/details`,id))
  // },
  organizationIdDetails: async (id) => {
    return handleResponse(apiClient.get(`owner/details`, {
      params: { organizationId: id }
    }))
  },
  organizationIdDetails1: async (id) => {
    return handleResponse(apiClient.get(`owner/${id}/details`))
  },
  reviewerlist: async () => {
    return handleResponse(apiClient.get(`approver_list/`))  // Fixed typo: aprover -> approver
  },
  assignedUser: async (userId, docId) => {
    console.log("📤 Calling API with:", userId, docId);
    if (!userId || !docId) {
      throw new Error('Both userId and docId are required.');
    }
    return handleResponse(
      apiClient.post(`assign-approver-document/${userId}/document/${docId}/`)
    );
  },
  // file size storage
  MonthYearCompany: async () => {
    return handleResponse(apiClient.get('organization/state/'))
  },
  tableIndividual: async (id) => {
    return handleResponse(apiClient.get(`dashboarduser/${id}/`));
  },

  enquire: async (declarationId) => {
    return handleResponse(apiClient.post('enquiries/', { declaration_id: declarationId, }));
  },

  findingClose: async (id) => {
    return handleResponse(apiClient.post('audit-findings/close/', id));
  },
  getEnquirydata: async (data) => {
    return handleResponse(apiClient.get('enquiries/', data))
  },

  getDeclarationStatus: async (params) => {
    console.log("➡️ GET /declaration-status-auditor with params:", params);
    const response = await apiClient.get('declaration-status-auditor/', { params });
    return response.data;
  },

  getDeclarationStatus1: async (params) => {
    console.log("➡️ GET /declaration-status-auditor with params:", params);
    const response = await apiClient.get('declaration-status/', { params });
    return response.data;
  },

  updateDeclaration: async (payload) => {
    try {
      const response = await apiClient.post('declaration-status-auditor/', payload);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to update declaration:", error);
      throw error;
    }
  },
  saveDeclarationRemark: async (payload) => {
    try {
      const response = await apiClient.post('declaration-status/', payload); // Or your actual endpoint
      return response.data;
    } catch (error) {
      console.error("❌ Failed to save remark:", error);
      throw error;
    }
  },
  notificationMarkasRead: async (id) => {
    console.log('id:', id)
    return handleResponse(apiClient.put(`notification_delivery/${id}/true/`))
  },

  notificationMarkasUnRead: async (id) => {
    return handleResponse(apiClient.get(`notification_delivery/${id}/false/`))

  },

  declarationDetailsMonthly: async (params) => {
    return handleResponse(apiClient.get(`declaration_details/month/`, { params }));
  },

  //file size
  organizationCountDas: async () => {
    return handleResponse(apiClient.get('organizations/count/'))
  },


  //product admin...

  DashboardView: async (fromDate, toDate, serviceFilters = {}) => {
    const params = {};
    if (fromDate) {
      params.from_date = fromDate;
    }
    if (toDate) {
      params.to_date = toDate;
    }
    // Add service filters
    if (serviceFilters.is_dms_needed !== undefined) {
      params.is_dms_needed = serviceFilters.is_dms_needed;
    }
    if (serviceFilters.is_auditing_enabled !== undefined) {
      params.is_auditing_enabled = serviceFilters.is_auditing_enabled;
    }
    if (serviceFilters.is_reconciliation_needed !== undefined) {
      params.is_reconciliation_needed = serviceFilters.is_reconciliation_needed;
    }
    return handleResponse(apiClient.get('dashboard/', { params }));
  },
  DashboardViewUploader: async () => {
    return handleResponse(apiClient.get('dashboarduploader/'))
  },
  DeletedOrganizationList: async () => {
    return handleResponse(apiClient.get('organization/pending/'))
  },
  restoreOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to restore an organization.');
    }
    return handleResponse(apiClient.post(`organization/${orgId}/restore/`));
  },
  getFilteredDeclarations: async (status, orgId) => {
    if (!orgId) {
      throw new Error("Organization ID is required.");
    }

    const params = new URLSearchParams();
    if (status && status.toLowerCase() !== "all") {
      params.append("status", status);
    }
    params.append("organization_id", orgId);  // use orgId instead of name

    return handleResponse(apiClient.get(`declarations/filtered/?${params.toString()}`));
  },

  updateClientResponse: async (findingId, data) => {
    if (!findingId) {
      throw new Error('Finding ID is required');
    }
    try {
      const response = await apiClient.patch(`findings/${findingId}/`, data);
      return handleResponse(response);
    } catch (error) {
      console.error('API Error:', error);
      throw error; // Re-throw to handle in the component
    }
  },
  getReconciliationReports: async () => {
    return handleResponse(
      apiClient.get(`/reconciliation/view/`)
    );
  },
  // apiServices.js
  uploadStockOrCustoms: async (reportId, files, fileType) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();

    files.forEach(file => {
      formData.append("files", file);
    });
    formData.append("file_type", fileType);

    const res = await axios.post(
      `${API_URL}reconciliation/upload/${reportId}/`,
      formData,
      {
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "multipart/form-data"
        }
      }
    );

    return res.data; // contains uploaded_files array
  },

  createReconciliationReport: async (data) => {
    return handleResponse(
      apiClient.post(`/reconciliation/create/`, data)
    );
  },

  findingClose: async (data) => {
    return handleResponse(
      apiClient.post(`audit-findings/close/`, data)
    );
  },

  // Replace an existing reconciliation file
  replaceReconciliationFile: async (fileId, newFile) => {
    if (!fileId || !newFile) {
      throw new Error("File ID and new file are required for replacement.");
    }

    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", newFile);

    const res = await axios.post(
      `${API_URL}reconciliation-files/${fileId}/replace/`,
      formData,
      {
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "multipart/form-data"
        }
      }
    );

    return res.data;
  },

  // Delete a reconciliation file
  deleteReconciliationFile: async (fileId) => {
    if (!fileId) {
      throw new Error("File ID is required for deletion.");
    }
    return handleResponse(apiClient.delete(`reconciliation-files/${fileId}/delete/`));
  },

  restoreAdmin: async (adminId) => {
    if (!adminId) {
      throw new Error('Admin ID is required to restore an admin.');
    }
    return handleResponse(apiClient.post(`product-admin/${adminId}/restore/`));
  },
  permanentAdminDelete: async (adminId) => {
    if (!adminId) {
      throw new Error('Admin ID is required to permanently delete an admin.');
    }
    return handleResponse(apiClient.delete(`product-admin/${adminId}/delete/`));
  },


  msi_Enquiry: async () => {
    return handleResponse(apiClient.get(`total_mis_enquriy/`))
  },




  createAdmin: async (data) => {
    return handleResponse(apiClient.post('AdminCreation/', data))
  },

  getAlluser: async (data) => {
    return handleResponse(apiClient.get('po-userlist/', data))
  },

  getAdminsbyID: async (id) => {
    return handleResponse(apiClient.get(`user_details/${id}/`))
  },

  updateAdmin: async (id, data) => {
    return handleResponse(apiClient.put(`auth/register/${id}/`, data))
  },

  deleteAdmin: async (id) => {
    return handleResponse(apiClient.delete(`auth/${id}/delete/`))
  },
  restoreAdmin: async (id) => {
    try {
      const response = await handleResponse(
        apiClient.delete(`auth/${id}/un_delete/`)
      );
      return response; // This will include { message: "User restored successfully." }
    } catch (error) {
      console.error("❌ Failed to restore user:", error);
      throw error; // Forward error to be handled in the component
    }
  },

  AdminList: async (data) => {
    return handleResponse(apiClient.post('AdminList/', data))
  },
  // OrgNotification: async (url) => {
  //   return handleResponse(apiClient.get(`organizations/${url}/`))
  // },
  OrgNotification: async () => {
    return handleResponse(apiClient.get(`notification_delivery/`))
  },
  // Organization APIs
  createOrganization: async (data) => {
    // if (!data.name || !data.owner_email) {
    //   throw new Error('Organization name and owner email are required.');
    // }
    return handleResponse(apiClient.post('organization/', data));
  },
  getOrganizations: async () => handleResponse(apiClient.get('organization/')),

  getRejectedOrganizations: async () => {
    return handleResponse(apiClient.get('rejection-status/'));
  },

  organizationIdDetails: async (id) => {
    const response = await handleResponse(apiClient.get('org/')); // ✅ fetch all organizations
    const org = response.find((item) => item.id === id);          // ✅ filter by ID
    if (!org) throw new Error(`Organization with ID ${id} not found`);
    return org;
  },

  updateOrganizationServices: async (orgId, payload) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}organization/update-services/${orgId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Token ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Failed to update organization services");
    return await response.json();
  },


  getManagerlistAuditor: async () => handleResponse(apiClient.get('manager-auditor-list/')),
  getAuditor: async () => {
    try {
      const res = await handleResponse(apiClient.get('user/Auditor/'));
      console.log("✅ Auditor API Response:", res);
      return res;
    } catch (error) {
      console.error("❌ Failed to fetch Auditor:", error);
      throw error;
    }
  },
  getOrganizationListNew: async () => handleResponse(apiClient.get('org/')),

  getManager: async () => {
    try {
      return await handleResponse(apiClient.get('user/Manager/'));
    } catch (error) {
      console.error("Failed to fetch Auditor:", error);
      throw error; // Re-throw for further handling
    }
  },

  // pendingOrganizations: async () => handleResponse(apiClient.get('organization/pending/')),
  pendingMsiOrganizations: async () => handleResponse(apiClient.get('organization/pending/msi/')),
  approveOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to approve an organization.');
    }
    return handleResponse(apiClient.post(`organization/${orgId}/approve/`));
  },
  RestoreOrganizationdelete: async (orgId) => {
    if (!orgId) {
      throw new Error('Organisation ID is required to delete an organization permanently');
    }
    return handleResponse(apiClient.post(`organization_undelete/${orgId}/`))
  },
  rejectOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to reject an organization.');
    }
    return handleResponse(apiClient.post(`organization/${orgId}/reject/`));
  },

  approvemsiOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to approve an organization.');
    }
    return handleResponse(apiClient.post(`organization/${orgId}/approve/msi/`));
  },
  getAuditorOrganizationStatus: async (auditorId) => {
    if (!auditorId) {
      throw new Error('Auditor ID is required to fetch organization status.');
    }
    return handleResponse(apiClient.get(`auditor/organization-status/${auditorId}/`));
  },
  rejectmsiOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to reject an organization.');
    }
    return handleResponse(apiClient.post(`organization/${orgId}/reject/msi/`));
  },

  OrganizationList: async (data) => {
    // if (!data.name || !data.owner_email) {
    //   throw new Error('Organization name and owner email are required.');
    // }
    return handleResponse(apiClient.post('OrganizationList/', data));
  },

  createuserOrganization: async (data) => {
    return handleResponse(apiClient.post('userorganization/', data));
  },
  getAuditorReconciliationList: async () => {
    return handleResponse(
      apiClient.get('auditor/reconciliation/')
    );
  },
  rangesearch: async ({ start_date, end_date }) => {
    const token = localStorage.getItem('token');
    return axios.get(`${API_URL}documents/download-range/`, {
      params: { start_date, end_date },
      responseType: 'blob',
      headers: { Authorization: `Token ${token}` }
    });
  },
  autobackup: async () => {
    // console.log('data:', data);
    //   const startDate = data.startDate.toISOString().split('T')[0];  // Format to 'yyyy-MM-dd'
    // const endDate = data.endDate.toISOString().split('T')[0];      // Format to 'yyyy-MM-dd'


    return handleResponse(apiClient.get('backup/auto/'));
  },
  backuplist: async () => {
    return handleResponse(apiClient.get('backuplist'))
  },
  backupdownload: async (id) => {
    return handleResponse(apiClient.get(`backup/download/${id}/`))
  },

  getDecryptedPdfUrl: async (versionId) => {
    if (!versionId) throw new Error("Invalid version ID");

    const response = await apiClient.get(`view-decrypted-document/${versionId}/`, {
      headers: {
        Authorization: `Token ${localStorage.getItem('token')}`
      },
      responseType: 'blob'
    });

    // use the real content type from server
    const contentType = response.headers['content-type'] || 'application/octet-stream';

    const blob = new Blob([response.data], { type: contentType });
    const url = URL.createObjectURL(blob);

    // also return the type so your UI can decide how to display it
    return { url, contentType };
  },


  getlinedata: async () => {
    return handleResponse(apiClient.get('organizations/creation_stats/'))
  },

  getOrganizationById: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required.');
    }

    return handleResponse(apiClient.get(`organization_details/${orgId}/`));
  },
  freezeOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to freeze an organization.');
    }
    console.log('orgId:', orgId);
    return handleResponse(apiClient.post(`organizations/${orgId}/freeze/`));
  },
  resumeOrganization: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to resume an organization.');
    }
    return handleResponse(apiClient.post(`organizations/${orgId}/resume/`));
  },
  updateOrganization: async (orgId, Data) => {
    return handleResponse(apiClient.put(`organization_update/${orgId}/`, Data))
  },
  updatesOrganization: async (orgId, data) => {
    console.log('Calling API with orgId:', orgId, 'and data:', data);
    return handleResponse(apiClient.put(`organizationupdate/${orgId}/`, data));
  },
  updateOrganizationmsi: async (orgId, Data) => {
    return handleResponse(apiClient.put(`organization_msi/${orgId}/`, Data))
  },
  deleteOrganization: async (orgId) => {
    return handleResponse(apiClient.delete(`organization_delete1/${orgId}/`));
  },
  restoreAll: async (userId) => {
    if (!userId) {
      throw new Error('User ID is required to restore a user.');
    }
    return handleResponse(
      apiClient.delete(`auth/${userId}/un_delete/`)
    );
  },
  permanentOrganizationdelete: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to delete an organization permanently.');
    }
    return handleResponse(apiClient.delete(`organization_delete/${orgId}/`))
  },

  addSubAdmin: async (orgId, data) => {
    if (!orgId || !data.email) {
      throw new Error('Organization ID and sub-admin email are required.');
    }
    return handleResponse(apiClient.post(`organizations/${orgId}/sub-admin/`, data));
  },
  addEmployee: async (orgId, data) => {
    if (!orgId || !data.name || !data.email) {
      throw new Error('Organization ID, employee name, and email are required.');
    }
    return handleResponse(apiClient.post(`organizations/${orgId}/employees/`, data));
  },

  organizationDocuments: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to fetch documents.');
    }
    return handleResponse(apiClient.post(`organization_details/${orgId}/details`))
  },

  getEmployees: async (orgId) => {
    if (!orgId) {
      throw new Error('Organization ID is required to fetch employees.');
    }
    return handleResponse(apiClient.get(`user_details/${orgId}/`));
  },
  freezeEmployee: async (orgId, employeeId) => {
    if (!orgId || !employeeId) {
      throw new Error('Organization ID and employee ID are required to freeze an employee.');
    }
    return handleResponse(apiClient.patch(`organizations/${orgId}/employees/${employeeId}/freeze/`));
  },
  resumeEmployee: async (orgId, employeeId) => {
    if (!orgId || !employeeId) {
      throw new Error('Organization ID and employee ID are required to resume an employee.');
    }
    return handleResponse(apiClient.patch(`organizations/${orgId}/employees/${employeeId}/resume/`));
  },

  // Document APIs
  uploadDocument: async (data) => {
    // console.log('data:', data); 
    return handleResponse(apiClient.post('documents/upload/', data));
  },
  getDocuments: async (params = {}) => {
    // Support pagination: { page: 1, page_size: 50, status: 'pending' }
    return handleResponse(apiClient.get('documents/', { params }));
  },
  getDocumentsPending: async () => handleResponse(apiClient.get('pending-reviewer-document/')),

  checkdeclarationdoc: async (declaration) => handleResponse(apiClient.get(`documents/${declaration}/`)),

  getSidebarCounts: async (userUUID) => {
    const token = localStorage.getItem("token");
    const res = await axios.get(`${API_URL}sidebar-counts/${userUUID}/`, {
      headers: { Authorization: `Token ${token}` }
    });
    return res.data;
  },
  getReconciliationCount: async (auditor_uuid) => {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}auditor/reconciliation-count/${auditor_uuid}/`,
      {
        method: "GET",
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch reconciliation count");
    }

    return response.json(); // { reconciliation_open_count: 1 }
  },

  getDocumentById: async (docId) => {
    if (!docId) {
      throw new Error('Document ID is required.');
    }
    return handleResponse(apiClient.get(`documents/${docId}/`));
  },
  verifyDocument: async (docId, data) => {
    if (!docId) {
      throw new Error('Document ID is required to verify a document.');
    }
    return handleResponse(apiClient.post(`documents/${docId}/verify/`, data));
  },
  reuploadDocument: async (docId, data) => {
    if (!docId) {
      throw new Error('Document ID is required for re-uploading.');
    }
    // Note: data is FormData, so we can't check data.file directly
    return handleResponse(apiClient.post(`documents/${docId}/reupload/`, data));
  },
  // Document Approval & Rejection APIs
  approveDocument: async (docId) => {
    if (!docId) {
      throw new Error('Document ID is required to approve a document.');
    }
    return handleResponse(apiClient.post(`documents/${docId}/approve/`));
  },

  pendingDocument: async (docId) => {
    if (!docId) {
      throw new Error('Document ID is required.');
    }
    return handleResponse(apiClient.post(`documents/${docId}/pending/`));  // corrected endpoint
  },


  rejectDocument: async (docId, reason) => {
    // if (!docId || !reason) {
    //   throw new Error('Document ID and rejection reason are required.');
    // }
    return handleResponse(apiClient.post(`documents/${docId}/reject/`, { reason }));
  },
  // Notifications APIs
  getAuditManagers: () => apiClient.get('user/Manager/'),
  auditCreate: () => apiClient.get('audit-creation/'),
  getNotifications: async () => handleResponse(apiClient.get('notifications/')),
  markNotificationAsRead: async (notificationId) => {
    if (!notificationId) {
      throw new Error('Notification ID is required to mark it as read.');
    }
    return handleResponse(apiClient.post(`notifications/${notificationId}/read/`));
  },

  // Audit Logs
  getAuditLogs: async () => handleResponse(apiClient.get('audit-logs/')),
  getDocumentAuditLogs: async (docId) => {
    if (!docId) {
      throw new Error('Document ID is required to fetch audit logs.');
    }
    return handleResponse(apiClient.get(`documents/${docId}/audit-logs/`));
  },
  createAudit: async (data) => {
    if (!data) throw new Error('Audit data is required.');
    return handleResponse(apiClient.post('audit-creation/', data));
  },

  // Search API
  search: async (query) => {
    if (!query) {
      throw new Error('Search query is required.');
    }
    return handleResponse(apiClient.get('search/', { params: { q: query } }));
  },
  getManagerAuditorList: async () => {
    return handleResponse(apiClient.get('/manager-auditor-list/'));
  },
  orgStatus: async () => {
    return handleResponse(apiClient.get('org-status/'));
  },
  auditorOrgStatus: async () => {
    return handleResponse(apiClient.get('auditor-org-status/'));
  },
  auditorreconStatus: async () => {
    return handleResponse(apiClient.get('reconciliation-audit-status/'));
  },
  permanentUserDelete: async (userId) => {
    if (!userId) {
      throw new Error('User ID is required to freeze a user.');
    }
    const response = await apiClient.delete(`auditors/delete/${userId}/`);
    return handleResponse(response);
  },
  softDeleteUser: async (userId) => {
    if (!userId) {
      throw new Error('User ID is required to freeze a user.');
    }
    const response = await apiClient.patch(`auditors/softdelete/${userId}/`);
    return handleResponse(response);
  },

  freezeUser: async (userId) => {
    if (!userId) {
      throw new Error('User ID is required to freeze a user.');
    }
    const response = await apiClient.patch(`freeze-user/${userId}/`);
    return handleResponse(response);
  },
  unfreezeUser: async (userId) => {
    if (!userId) {
      throw new Error('User ID is required to unfreeze user');
    }
    const response = await apiClient.patch(`unfreeze-user/${userId}/`);
    return handleResponse(response);
  },

  getAuditorDetails: async () => {
    try {
      const response = await apiClient.get('auditor/');
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch auditor details:", error);
      throw error;
    }
  },
  getAuditorDetails: async () => {
    try {
      const response = await apiClient.get('auditor/');
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch auditor details:", error);
      throw error;
    }
  },
  getEnquiries: async () => {
    try {
      const response = await apiClient.get('enquiries/');
      return response.data;
    } catch (error) {
      console.error('Error fetching enquiries:', error);
      throw error;
    }
  },
  getCombinedData: async (userUUID = null) => {
    try {
      const url = userUUID
        ? `combined-data/${userUUID}/`
        : `combined-data/`;

      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch combined data:", error);
      throw error;
    }
  },


  getAuditStatus: async () => {
    const token = localStorage.getItem('token');

    return handleResponse(
      apiClient.get('audits-status/', {
        headers: {
          Authorization: `Token ${token}`
        }
      })
    );
  },

  bulkDownloadDocuments: async (declarationNumbers) => {
    if (!declarationNumbers || !Array.isArray(declarationNumbers) || declarationNumbers.length === 0) {
      throw new Error('Declaration numbers array is required for bulk download.');
    }

    const token = localStorage.getItem('token');
    const payload = { declaration_numbers: declarationNumbers };

    try {
      const response = await axios.post(
        `${API_URL}documents/bulk-download/`,
        payload,
        {
          headers: {
            Authorization: `Token ${token}`,
            'Content-Type': 'application/json'
          },
          responseType: 'blob'
        }
      );

      return response;
    } catch (error) {
      console.error("Bulk download failed:", error.message);

      // If error response is a blob, try to read it as text
      if (error.response && error.response.data instanceof Blob) {
        const text = await error.response.data.text();
        console.error("Server error:", text);
      }

      throw error;
    }
  },
  organizationFilter: async (params) => {
    return handleResponse(apiClient.get('organization-filter/', { params }));
  },
  SelectedAssign: async (userId, documentIds) => {
    if (!userId || !documentIds || !Array.isArray(documentIds)) {
      throw new Error('User ID and an array of document IDs are required.');
    }
    return handleResponse(
      apiClient.post(`assign-approver-selected-document/${userId}/`, { document_ids: documentIds })
    );
  },
};


export default authService;
