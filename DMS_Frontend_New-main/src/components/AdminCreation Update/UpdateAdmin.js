import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  TextField,
  MenuItem,
  Box,
  Button,
  Card,
  CircularProgress,
  Typography,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  FormHelperText,
} from "@mui/material";
import apiServices from "../../ApiServices/ApiServices";
import "./UpdateAdmin.css";
import Loader from "react-js-loader";
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

const ROLE_TYPES = {
  ADMIN: 'Product Admin',
  MANAGER: 'Audit Manager',
  AUDITOR: 'Auditor'
};

const UpdateAdmin = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    mobile: "",
    countryCode: "",
    role: "",
    manager: "",
    organization: "VDart"
  });

  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [managers, setManagers] = useState([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [selectedManager, setSelectedManager] = useState(null);
  const [mobileError, setMobileError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setLoadingManagers(true);

        // Fetch both admin data and managers in parallel
        const [adminResponse, managersResponse] = await Promise.all([
          apiServices.getAdminsbyID(id),
          apiServices.getManager()
        ]);

        console.log("=== DEBUG INFO ===");
        console.log("Admin API Response:", adminResponse);
        console.log("Managers API Response:", managersResponse);

        // Process managers data - the manager API returns a different structure
        const formattedManagers = managersResponse.map(manager => ({
          id: manager.id, // Use the direct id from manager API
          username: manager.username,
          name: manager.name,
          email: manager.email,
          phoneNumber: manager.phoneNumber,
          role: manager.role
        }));

        console.log("Formatted Managers:", formattedManagers);
        setManagers(formattedManagers);

        // Always set loadingManagers to false after managers are fetched
        setLoadingManagers(false);

        if (adminResponse) {
          const { details } = adminResponse;
          const authUser = details?.auth_user;
          const user = details?.user; // Get user object
          const organization = details?.organization;
          const role = details?.role;

          console.log("Admin Details:", details);
          console.log("User Details:", user);
          console.log("Auth User Details:", authUser);
          console.log("Admin Manager Info:", details?.manager);

          // Get mobile from user -> mobile
          let mobileNumber = user?.mobile || authUser?.mobile || "";
          const resolvedCountryCode = user?.country_code || authUser?.country_code || organization?.country_code || "";

// Always force + prefix (E.164 format)
if (mobileNumber && !mobileNumber.startsWith("+")) {
  const dialCode = resolvedCountryCode;
  mobileNumber = `${dialCode}${mobileNumber}`;
}

        const getLocalMobile = (fullNumber, countryCode) => {
  if (!fullNumber) return "";

  const dialCode = countryCode.replace("+", "");
  const normalized = fullNumber.replace("+", "");

  if (normalized.startsWith(dialCode)) {
    return normalized.substring(dialCode.length);
  }

  return normalized;
};
          // Find the matching manager by comparing with manager data
          let matchedManager = null;
          let selectedManagerId = "";

          if (details?.manager?.auth_user) {
            const adminManagerUsername = details.manager.auth_user.username;
            const adminManagerEmail = details.manager.auth_user.email;
            const adminManagerFirstName = details.manager.auth_user.first_name;
            const adminManagerLastName = details.manager.auth_user.last_name;

            console.log("Looking for manager with:");
            console.log("- Username:", adminManagerUsername);
            console.log("- Email:", adminManagerEmail);
            console.log("- Name:", `${adminManagerFirstName} ${adminManagerLastName}`);

            // First try to match by username
            matchedManager = formattedManagers.find(m =>
              m.username === adminManagerUsername
            );
            console.log("Match by username:", matchedManager);

            // If not found, try to match by email
            if (!matchedManager) {
              matchedManager = formattedManagers.find(m =>
                m.email === adminManagerEmail
              );
              console.log("Match by email:", matchedManager);
            }

            // If still not found, try to match by name
            if (!matchedManager) {
              const adminManagerName = `${adminManagerFirstName} ${adminManagerLastName}`.trim();
              matchedManager = formattedManagers.find(m =>
                m.name === adminManagerName
              );
              console.log("Match by name:", matchedManager);
            }

            // If still not found, try case-insensitive matching
            if (!matchedManager) {
              matchedManager = formattedManagers.find(m =>
                m.username?.toLowerCase() === adminManagerUsername?.toLowerCase() ||
                m.email?.toLowerCase() === adminManagerEmail?.toLowerCase()
              );
              console.log("Match by case-insensitive:", matchedManager);
            }

            selectedManagerId = matchedManager?.id || "";
          }

          const dialCode = resolvedCountryCode.replace("+", "");

          let fullMobile = mobileNumber || "";

          // Only add country code if it's NOT already present
          if (fullMobile && !fullMobile.startsWith(dialCode)) {
            fullMobile = dialCode + fullMobile;
          }

          const newFormData = {
            firstName: authUser?.first_name || "",
            lastName: authUser?.last_name || "",
            username: authUser?.username || "",
            email: authUser?.email || "",
            mobile: getLocalMobile(mobileNumber, resolvedCountryCode),
            countryCode: resolvedCountryCode,
            role: role?.name || "",
            manager: selectedManagerId, // Use the matched manager's ID
            organization: organization?.company_name || "VDart"
          };

          console.log("Setting form data:", newFormData);
          console.log("Final Mobile Number:", mobileNumber);
          console.log("Final Matched Manager:", matchedManager);
          console.log("Selected Manager ID:", selectedManagerId);

          setFormData(newFormData);
          setSelectedManager(matchedManager || null);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        setMessage("Error loading user data");
      } finally {
        setIsLoading(false);
        // Ensure loadingManagers is always set to false in finally block
        setLoadingManagers(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log(`Field changed: ${name} = ${value}`);
    setFormData(prev => ({ ...prev, [name]: value }));

    // Update selected manager when dropdown changes
    if (name === 'manager') {
      const newManager = managers.find(m => m.id === value);
      setSelectedManager(newManager || null);
      console.log("Selected manager updated:", newManager);
    }
  };

  const handleManagerChange = (event) => {
    const value = event.target.value;
    console.log("Manager dropdown changed to:", value);
    console.log("Available managers:", managers);
    console.log("Loading state:", loadingManagers);

    setFormData(prev => ({ ...prev, manager: value }));
    const newManager = managers.find(m => m.id === value);
    setSelectedManager(newManager || null);
  };

  const handlePhoneChange = (value, country) => {
  const dialCode = country.dialCode;

  let localNumber = value;

  if (localNumber.startsWith(dialCode)) {
    localNumber = localNumber.substring(dialCode.length);
  }

  setFormData(prev => ({
    ...prev,
    mobile: localNumber,
    countryCode: `+${dialCode}`
  }));

  // UAE validation
  if (dialCode === "971") {
    if (localNumber.length !== 9 || !localNumber.startsWith('5')) {
      setMobileError('UAE mobile number must be exactly 9 digits and start with 5.');
    } else {
      setMobileError('');
    }
  } else {
    setMobileError('');
  }
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const dialCodeWithPlus = formData.countryCode; // e.g., "+971"
    const dialCode = dialCodeWithPlus.replace('+', ''); // e.g., "971"
    let localMobileNumber = formData.mobile;

    // Check if the mobile number starts with the dial code (it usually does from PhoneInput)
    if (localMobileNumber.startsWith(dialCode)) {
      // Remove the country code to get the local number part
      localMobileNumber = localMobileNumber.substring(dialCode.length);
    }

    const payload = {
      first_name: formData.firstName,
      last_name: formData.lastName,
      username: formData.username,
      email: formData.email,
      // Use the separated values for the payload
      mobile: formData.mobile,
      country_code: formData.countryCode,
      role: formData.role,
      manager_uuid: formData.role === ROLE_TYPES.AUDITOR ? formData.manager : null,
      company_name: formData.organization
    };

    console.log("Update Payload:", payload);
    // ... rest of the submission logic
    try {
      await apiServices.updateAdmin(id, payload);
      setMessage("User updated successfully!");
      setTimeout(() => navigate("/AdminList"), 2000);
    } catch (error) {
      console.error("Error creating user:", error);

      const errorResponse = error.response?.data || error.data || error;
      const errorMessage = errorResponse.error || errorResponse.message || error.message || "";

      // Detect which field caused duplication based on backend message
      if (errorMessage.toLowerCase().includes("email")) {
        setMessage("Email already exists.");
      } else if (errorMessage.toLowerCase().includes("mobile") || errorMessage.toLowerCase().includes("phone")) {
        setMessage("Mobile number already in use by another user.");
      } else {
        // Fallback for unknown errors
        setMessage(`Error: ${errorMessage || "Failed to create user"}`);
      }

    } finally {
      setIsLoading(false);
    }
  };
  const handleCancel = () => {
    navigate("/AdminList");
  };

  const getManagerDisplayName = (manager) => {
    if (!manager) return "No manager assigned";
    return manager.name || manager.username || `${manager.first_name} ${manager.last_name}`.trim();
  };

  return (


    <div className="admin-box">
      <h2 className="admin-title" style={{
        fontSize: '16px', whiteSpace: "nowrap",   // ✅ forces the text to stay in one line
        marginBottom: "16px"
      }}>Update User </h2>

      {message && (
        <Typography
          variant="body2"
          sx={{
            mb: 2,
            fontSize: "0.8rem",
            fontWeight: "bold",
            color:
              message.toLowerCase().includes("error") ||
                message.toLowerCase().includes("exists") ||
                message.toLowerCase().includes("already")
                ? "#d32f2f" // 🔴 Bright red for error messages
                : "#2e7d32", // 🟢 Green for success
            textAlign: "center",
            width: "100%",


            padding: "6px 10px",
          }}
        >
          {message}
        </Typography>
      )}


      <form onSubmit={handleSubmit} style={{ width: "100%", zIndex: 0 }}>
        <Box display="flex" gap={2}>
          <TextField
            label="First Name"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required
            fullWidth
            variant="outlined"
            margin="normal"
            size="small"
          />
          <TextField
            label="Last Name"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            required
            fullWidth
            variant="outlined"
            margin="normal"
            size="small"
          />
        </Box>

        <TextField
          label="User Name"
          name="username"
          value={formData.username}
          onChange={handleChange}
          required
          disabled
          fullWidth
          variant="outlined"
          margin="normal"
          size="small"
          InputProps={{ readOnly: true }}
        />

        <TextField
          label="Email"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
          fullWidth
          variant="outlined"
          margin="normal"
          size="small"
        />

        <Box sx={{ mt: 2, mb: 1 }}>
          <PhoneInput
            country={formData.country || undefined}
            value={`${formData.countryCode}${formData.mobile}`}
            onChange={handlePhoneChange}
            inputProps={{ required: true, name: 'mobile' }}
            containerStyle={{ width: '100%' }}
            inputStyle={{
              width: '100%',
              height: '40px',
              fontSize: '14px',
              borderRadius: '4px',
              border: mobileError
                ? '1px solid #d32f2f'
                : '1px solid rgba(0, 0, 0, 0.23)',
              paddingLeft: '48px',
            }}
            buttonStyle={{
              borderTopLeftRadius: '4px',
              borderBottomLeftRadius: '4px',
              border: mobileError
                ? '1px solid #d32f2f'
                : '1px solid rgba(0, 0, 0, 0.23)',
            }}
          />

        </Box>
        {mobileError && (
          <FormHelperText error sx={{ mt: 0.5 }}>
            {mobileError}
          </FormHelperText>
        )}
        <TextField
          label="Organization Name"
          value={formData.organization}
          InputProps={{ readOnly: true }}
          fullWidth
          disabled
          variant="outlined"
          margin="normal"
          size="small"
        />
        <TextField
          select
          label="Role"
          name="role"
          value={formData.role}
          onChange={handleChange}
          required
          fullWidth
          variant="outlined"
          margin="normal"
          InputLabelProps={{
            shrink: true,
            style: { textAlign: 'left' }
          }}
          InputProps={{
            style: { textAlign: 'left' },
          }}
          SelectProps={{
            MenuProps: {
              PaperProps: {
                style: {
                  maxHeight: 300,
                },
              },
            },
          }}
          size="small"
        >
          {/* Auditor */}
          <MenuItem
            value="Auditor"
            style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
          >
            Auditor
          </MenuItem>

          {/* Audit Manager */}
          <MenuItem
            value="Audit Manager"
            style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
          >
            Audit Manager
          </MenuItem>

          {/* Product Admin → only if current user is Product Owner */}
          {localStorage.getItem("role") === "Product Owner" && (
            <MenuItem
              value="Product Admin"
              style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
            >
              Product Admin
            </MenuItem>
          )}
        </TextField>

        {/* Manager Selection for Auditor Role */}
        {formData.role === ROLE_TYPES.AUDITOR && (
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth size="small" error={!formData.manager}>
              <InputLabel id="manager-label">Manager *</InputLabel>
              <Select
                labelId="manager-label"
                label="Manager *"
                value={formData.manager}
                onChange={handleManagerChange}
                disabled={loadingManagers}
                MenuProps={{
                  PaperProps: {
                    style: {
                      maxHeight: 300,
                      zIndex: 1301,
                    },
                  },
                  disablePortal: false,
                }}
                sx={{
                  '& .MuiSelect-select': {
                    minHeight: '20px',
                  },
                }}
              >
                {loadingManagers ? (
                  <MenuItem value="" disabled>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <CircularProgress size={16} sx={{ mr: 1 }} />
                      Loading managers...
                    </Box>
                  </MenuItem>
                ) : managers.length === 0 ? (
                  <MenuItem value="" disabled>
                    No managers available
                  </MenuItem>
                ) : (
                  [
                    <MenuItem key="empty" value="">
                      <em>Select a manager</em>
                    </MenuItem>,
                    ...managers.map((manager) => (
                      <MenuItem
                        key={manager.id}
                        value={manager.id}
                        sx={{
                          '&:hover': {
                            backgroundColor: 'action.hover'
                          }
                        }}
                      >
                        {manager.name || manager.username || `Manager ${manager.id}`}
                      </MenuItem>
                    ))
                  ]
                )}
              </Select>
            </FormControl>
          </Box>
        )}

        {/* Show manager info for non-auditor roles too, but as read-only */}
        {formData.role !== ROLE_TYPES.AUDITOR && selectedManager && (
          <TextField
            label="Manager"
            value={getManagerDisplayName(selectedManager)}
            InputProps={{ readOnly: true }}
            fullWidth
            variant="outlined"
            margin="normal"
            size="small"
          />
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={handleCancel}

          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            sx={{
              backgroundColor: 'primary.main',
              color: '#fff',
              '&:hover': { backgroundColor: '#096ab4' },
              fontSize: '0.9rem',
              px: 3,
            }}
            disabled={isLoading}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : "Update"}
          </Button>
        </Box>
      </form>
      {isLoading && (
        <div className="admincreation-loading-popup">
          <div className="admincreation-loading-popup-content">
            <Loader type="box-up" bgColor={"#000b58"} color={"#000b58"} size={100} />
            <p>Loading...</p>
          </div>
        </div>
      )}
    </div>



  );
};

export default UpdateAdmin;
