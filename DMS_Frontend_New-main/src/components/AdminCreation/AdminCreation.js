import React, { useState, useEffect } from "react";
import 'react-phone-input-2/lib/style.css';
import PhoneInput from 'react-phone-input-2';
import { useNavigate } from "react-router-dom";
import {
  TextField,
  MenuItem,
  Box,
  Button,
  Card,
  CircularProgress,
} from "@mui/material";
import apiServices from "../../ApiServices/ApiServices";
import "./AdminCreation.css";

const AdminCreation = () => {
  const navigate = useNavigate();

  // Define phone number limits based on country codes
  const phoneNumberLimits = {
    "+1": 10, // USA/Canada
    "+91": 10, // India
    "+44": 10, // UK
    "+86": 11, // China
    "+49": 10, // Germany
    "+971": 9, // UAE
  };

  
  const [emailError, setEmailError] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    UserName: "",
    email: "",
    contactNumber: "",
    countryCode: "+971",
    Country: "ae", 
    role: "",
    manager: "", // Added manager field to formData
    created_at: "",
  });
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [managers, setManagers] = useState([]); // State for storing managers
  const [loadingManagers, setLoadingManagers] = useState(false); // Loading state for managers

  useEffect(() => {
    const fetchManagers = async () => {
      try {
        setLoadingManagers(true);
        const response = await apiServices.getManager();
        console.log("Fetched managers:", response);  // 🔍 ADD THIS LINE
        setManagers(response || []);
      } catch (error) {
        console.error("Error fetching managers:", error);
        setMessage("Failed to load managers");
      } finally {
        setLoadingManagers(false);
      }
    };

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    setFormData((prevData) => ({
      ...prevData,
      created_at: `${year}-${month}-${day}`,
    }));

    fetchManagers();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Allow only alphabets for firstName and lastName
    if ((name === "firstName" || name === "lastName") && !/^[a-zA-Z]*$/.test(value)) {
      return;
    }

    if (name === "contactNumber") {
      const currentLimit = phoneNumberLimits[formData.countryCode] || 15;
      if (value.length <= currentLimit && /^\d*$/.test(value)) {
        setFormData({ ...formData, [name]: value });
      }
    } else {
      setFormData({ ...formData, [name]: value });

      if (name === "email") {
        let noSpaceValue = value.replace(/\s/g, "");

        // Allow only permitted characters in the local-part and domain
        noSpaceValue = noSpaceValue.replace(/[^a-zA-Z0-9._%+-@]/g, "");

        // Prevent consecutive dots
        noSpaceValue = noSpaceValue.replace(/\.{2,}/g, ".");

        // Prevent starting with dot in local-part
        if (noSpaceValue.startsWith(".")) {
          noSpaceValue = noSpaceValue.substring(1);
        }
        setFormData({ ...formData, email: noSpaceValue });
        return;
      }
    }
  }; 

  const handleEmailBlur = () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/;
    setEmailError(formData.email.length > 0 && !emailRegex.test(formData.email));
  }
const handleSubmit = async (e) => {
  e.preventDefault();

  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(formData.email)) {
    setEmailError(true);
    return;
  }


  if (!formData.firstName || !formData.lastName || !formData.email ||
      !formData.contactNumber || !formData.role) {
    setMessage("Please fill all required fields");
    return;
  }

  
  const dialCode = formData.countryCode.replace('+', ''); // e.g., "971"
  let fullMobileNumber = formData.contactNumber;          // e.g., "971XXXXXXXXX"
  let localMobileNumber = fullMobileNumber;
  
  if (fullMobileNumber.startsWith(dialCode)) {
    localMobileNumber = fullMobileNumber.substring(dialCode.length);
  }
  
  
  if (formData.countryCode === "+971") {
    if (localMobileNumber.length !== 9) {
      setMessage("Mobile number must be exactly 9 digits for UAE");
      return;
    }
    if (!localMobileNumber.startsWith('5')) {
      setMessage("Mobile number must start with 5 for UAE");
      return;
    }
  }
  
  setIsLoading(true);
  
  const payload = {
    firstName: formData.firstName,
    lastName: formData.lastName,
    email: formData.email,
    contactNumber: localMobileNumber, 
    countryCode: formData.countryCode,    
    companyname: localStorage.getItem("company_name"),
    role: formData.role,
    username: formData.UserName || formData.email, 
    ...(formData.role === 'Auditor' && formData.manager && { manager_uuid: formData.manager }),
    // Include empty auditTypes array if needed
    ...(formData.role === 'Auditor' && { auditTypes: [] })
  };

  try {
    console.log(payload);
    await apiServices.createAudit(payload);
    setMessage("User created successfully!");
    setTimeout(() => navigate("/AdminList"), 2000);
} catch (error) {
  console.error("Error creating user:", error);

  const errorResponse = error.response?.data || error.data || error;
  const errorMessage = errorResponse.error || errorResponse.message || error.message || "";

  // Detect which field caused duplication based on backend message
  if (errorMessage.toLowerCase().includes("email")) {
    setMessage("Email already exists.");
  } else if (errorMessage.toLowerCase().includes("username")) {
    setMessage("Username already exists.");
  } else if (errorMessage.toLowerCase().includes("mobile") || errorMessage.toLowerCase().includes("phone")) {
    setMessage("Mobile number already exists.");
  } else {
    // Fallback for unknown errors
    setMessage(`Error: ${errorMessage || "Failed to create user"}`);
  }
  
}finally {
  setIsLoading(false);
}


};

  const handleCancel = () => {
    navigate("/AdminList");
  };

  return (
    <div className="admin-container">
      <div className="admin-box">
        <h2
  className="admin-title"
  style={{
    fontSize: "16px",
    whiteSpace: "nowrap",   // ✅ forces the text to stay in one line
    marginBottom: "16px"    // ✅ consistent spacing below
  }}
>
  User Creation
</h2>

       

        {message && (
  <Box sx={{ mt: 2 }}>
    <p
      style={{
        color: message.includes("success") ? "green" : "red",
        textAlign: "center",
        fontSize: "0.85rem",
        // marginTop: "10px",
        marginBottom: "20px",
        fontWeight: 500,
      }}
    >
      {message.includes("success")
        ? "User created successfully"
        : message}
    </p>
  </Box>
)}

        <form onSubmit={handleSubmit} style={{ width: "100%", zIndex: 0 }}>

            <Box display="flex" gap={1} sx={{ mt: 2, mb: 0.5 }} >
              <TextField
                label="First Name"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                required
                fullWidth
                inputProps={{ maxLength:30, pattern: "[A-Za-z]*", inputMode: "text"  }}
                variant="outlined"
                size="small"
              />
              <TextField
                label="Last Name"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                required
                fullWidth
                inputProps={{ maxLength:30, pattern: "[A-Za-z]*", inputMode: "text" }}
                variant="outlined"
                size="small"
              />
            </Box>
            <TextField
              label="User Name"
              name="UserName"
              value={formData.UserName}
              onChange={handleChange}
              required
              fullWidth
              inputProps={{ maxLength: 30 }}
              variant="outlined"
              sx={{ mt: 0.5, mb: 0.5 }}
              size="small"
            />
            <TextField
              label="Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleEmailBlur}
              required
              fullWidth
              variant="outlined"
              sx={{ mt: 0.5, mb: 0.5 }}
              size="small"
              error={emailError}
              helperText={emailError ? "Please enter a valid email address" : ""}
              inputProps={{ pattern: "[^\\s]+", maxLength: 40, autoComplete:"off" }} // no spaces allowed
            />

            <Box sx={{ mt: 0.5, mb: 0.5 }}>
 <PhoneInput
  country={formData.Country?.toLowerCase() || 'ae'} // default flag
  value={formData.contactNumber}
  onChange={(value, data) => {
    const dialCode = data?.dialCode || '971';
    const countryCodeFlag = data?.countryCode?.toLowerCase() || 'ae';

    setFormData(prev => ({
      ...prev,
      // FIX 1: Store the full number ('value') received from the input
      contactNumber: value,               // Full number (e.g., "918888888888")
      countryCode: `+${dialCode}`,        // Country code (e.g., "+91")
      Country: countryCodeFlag
    }));
  }}
                inputProps={{ required: true }}
                containerStyle={{ width: '100%' }}
                inputStyle={{
                  width: '100%',
                  height: '40px',
                  fontSize: '14px',
                  borderRadius: '4px',
                  border: '1px solid rgba(0, 0, 0, 0.23)',
                  paddingLeft: '48px',
                }}
                buttonStyle={{
                  borderTopLeftRadius: '4px',
                  borderBottomLeftRadius: '4px',
                  border: '1px solid rgba(0, 0, 0, 0.23)',
                }}
              />
            </Box>

            <TextField
              label="Organization Name"
              name="CompanyName"
              value={localStorage.getItem("company_name") || "VDart"}
              InputProps={{ readOnly: true }}
              fullWidth
              variant="outlined"
              sx={{ mt: 1.2, mb: 1.2 }}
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
  sx={{ mt: 0.5, mb: 0.5 }}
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


            {formData.role === "Auditor" && (
              <TextField
                select
                label="Select Manager"
                name="manager"
                value={formData.manager}
                onChange={handleChange}
                fullWidth
                variant="outlined"
                sx={{ mt: 0.5, mb: 0.5 }}
                InputLabelProps={{
                  shrink: true,
                  style: { textAlign: 'left' }
                }}
                InputProps={{
                  style: { textAlign: 'left' },
                }}
                size="small"
                disabled={loadingManagers}
              >
                {loadingManagers ? (
                  <MenuItem disabled>
                    Loading managers...
                  </MenuItem>
                ) : (
                  managers.map((manager) => (
                    <MenuItem
                      key={manager.id}
                      value={manager.id}
                      style={{
                        justifyContent: "flex-start",
                        display: 'flex',
                        marginLeft: 0,
                        paddingLeft: '16px',
                      }}
                    >
                      {manager.name || `${manager.firstName} ${manager.lastName}`.trim() || `Manager ${manager.uuid}`}
                    </MenuItem>
                  ))
                )}
              </TextField>
            )}

            <Box display="flex" justifyContent="flex-end" gap={2} sx={{ mt: 1 }}>
              <Button variant="outlined" color="secondary" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                variant="contained"
                color="primary"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? <CircularProgress size={24} /> : "Create"}
              </Button>
            </Box>

        </form>
      </div>
    </div>
  );
};

export default AdminCreation;