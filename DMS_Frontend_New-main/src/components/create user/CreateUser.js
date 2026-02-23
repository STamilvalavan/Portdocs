import React, { useState } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import 'react-phone-input-2/lib/style.css';
import PhoneInput from 'react-phone-input-2';
import { useNavigate } from 'react-router-dom';
import {
  TextField,
  MenuItem,
  Button,
  CircularProgress,
  Box,
  Container,
  Paper,
  Grid
} from "@mui/material";
import apiServices from '../../ApiServices/ApiServices';
import Loader from "react-js-loader";
import './CreateUser.css';

// Clean Calendar Icon Component without dots
const CalendarIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    style={{
      fill: 'grey',
      cursor: 'pointer'
    }}
  >
    {/* Simplified calendar icon without dots */}
    <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z" />
  </svg>
);

const CreateUser = () => {
  const [formData, setFormData] = useState({
    username: '',
    companyName: localStorage.getItem("company_name") || "",
    name: '',
    mobile: '',
    email: '',
    created_at: dayjs().format('DD/MM/YYYY'),
    role: '',
    countryCode: '+971'
  });

  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({
    mobile: '',
    email: '',
    name: '',
    username: '',
    role: '',
    created_at: ''
  });

  const [emailError, setEmailError] = useState(false);
  const [emailExistsError, setEmailExistsError] = useState('');
  const [usernameExistsError, setUsernameExistsError] = useState('');
  const [mobileExistsError, setMobileExistsError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const roleOptions = [
    { value: "Uploader", label: "Uploader" },
    { value: "Reviewer", label: "Reviewer" },
    { value: "Viewer", label: "Viewer" },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    if (name === "email") {
      setEmailExistsError('');
      setUsernameExistsError('');
      setEmailError(false);
    }

    if (name === "mobile") {
      setMobileExistsError('');
    }
  };

  const handleEmailBlur = async (e) => {
    const value = e.target.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (value.length > 0 && !emailRegex.test(value)) {
      setEmailError(true);
      setEmailExistsError('');
      return;
    } else {
      setEmailError(false);
    }

    setFormData(prev => ({
      ...prev,
      username: value
    }));

    if (value) {
      try {
        const response = await apiServices.checkEmail(value);
        if (response.exists) {
          setEmailExistsError("Email already exists.");
        } else {
          setEmailExistsError('');
        }
      } catch (err) {
        console.error("Error checking email:", err);
        setEmailExistsError("Error checking email");
      }
    }
  };

  // const handleMobileBlur = async () => {
  //   const value = formData.mobile.trim();

  //   if (value) {
  //     try {
  //       const response = await apiServices.checkMobile(value);
  //       if (response.exists) {
  //         setMobileExistsError("Mobile number already exists.");
  //       } else {
  //         setMobileExistsError('');
  //       }
  //     } catch (err) {
  //       console.error("Error checking mobile:", err);
  //       setMobileExistsError("Error checking mobile");
  //     }
  //   }
  // };

  const validateMobile = (value) => {
    const fullMobileNumber = (value || '').replace(/\D/g, '');

    if (!fullMobileNumber) return 'Mobile number is required';

    const dialCode = formData.countryCode.replace('+', '');
    let localMobileNumber = fullMobileNumber;

    if (fullMobileNumber.startsWith(dialCode)) {
      localMobileNumber = fullMobileNumber.substring(dialCode.length);
    }

    if (formData.countryCode === "+971") {
      if (localMobileNumber.length !== 9) {
        return "Mobile number must be exactly 9 digits for UAE";
      }
      if (!localMobileNumber.startsWith('5')) {
        return "UAE mobile numbers must start with '5'";
      }
    } else {
      if (localMobileNumber.length < 8) return 'Mobile number must be at least 8 digits';
      if (localMobileNumber.length > 15) return 'Mobile number should not exceed 15 digits';
    }
    if (!/^[0-9]+$/.test(fullMobileNumber)) return 'Only numbers are allowed';
    return '';
  };

  const validateDate = (dateString) => {
    if (!dateString) return 'Date is required';
    // Accept DD/MM/YYYY only
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dateRegex.test(dateString)) {
      return 'Invalid date format (DD/MM/YYYY)';
    }
    const [day, month, year] = dateString.split('/').map(Number);
    const date = new Date(year, month - 1, day);
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    if (year < 2000 || year > currentYear + 1) {
      return `Year must be between 2000 and ${currentYear + 1}`;
    }
    if (date > currentDate) {
      return 'Date cannot be in the future';
    }
    return '';
  };

  const handleDateChange = (e) => {
    // Accept manual entry in DD/MM/YYYY format
    const value = e.target.value;
    const error = validateDate(value);
    setFormData(prev => ({ ...prev, created_at: value }));
    setErrors(prev => ({ ...prev, created_at: error }));
  };

  const validateForm = () => {
    const newErrors = {
      username: !formData.username ? 'Username is required' : usernameExistsError,
      name: !formData.name ? 'Name is required' : '',
      email: !formData.email ? 'Email is required' :
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) ? 'Invalid email format' :
          emailExistsError ? emailExistsError : '',
      mobile: validateMobile(formData.mobile) || mobileExistsError,
      role: !formData.role ? 'Role is required' : '',
      created_at: validateDate(formData.created_at)
    };

    setErrors(newErrors);
    return !Object.values(newErrors).some(error => error !== '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();


    setEmailExistsError('');
    setUsernameExistsError('');
    setMobileExistsError('');
    setMessage('');

    if (!validateForm()) {
      setMessage("Please fix the errors before submitting");
      return;
    }

    setIsLoading(true);


    const nameParts = formData.name.trim().split(" ");
    const first_name = nameParts[0] || "";
    const last_name = nameParts.slice(1).join(" ") || "";

    // ✅ Extract mobile number without country code prefix
    const dialCode = formData.countryCode.replace('+', '');
    let mobileWithoutCountryCode = (formData.mobile || "").toString();

    if (mobileWithoutCountryCode.startsWith(dialCode)) {
      mobileWithoutCountryCode =
        mobileWithoutCountryCode.slice(dialCode.length);
    }


    const payload = {
      username: formData.username,
      companyName: formData.companyName,
      first_name: formData.name,
      last_name: last_name,
      email: formData.email,
      mobile: mobileWithoutCountryCode,  // ✅ Mobile without country code
      countryCode: formData.countryCode,  // ✅ Country code separate
      created_at: formData.created_at,
      role: formData.role,
      expired_at: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
    };

    try {
      await apiServices.register(payload);
      setMessage("User registered successfully!");
      setTimeout(() => navigate("/user-list"), 1500);
    } catch (error) {
      console.error("Registration error:", error);
      let errorMessage = "Registration failed. Please try again.";

      if (error.response && error.response.data) {
        const data = error.response.data;
        if (typeof data === 'object' && data !== null) {
          if (data.email) {
            const emailErrorMsg = Array.isArray(data.email) ? data.email.join(', ') : data.email;
            setEmailExistsError(emailErrorMsg);
            setMessage("Validation error: Please check the email field.");
            setIsLoading(false);
            return;
          }

          if (data.username) {
            const usernameErrorMsg = Array.isArray(data.username) ? data.username.join(', ') : data.username;
            setUsernameExistsError(usernameErrorMsg);
            setMessage("Validation error: Please check the form fields.");
            setIsLoading(false);
            return;
          }

          const errorValues = Object.values(data).flat();
          if (errorValues.length > 0) {
            errorMessage = errorValues.join(', ');
          }

        } else if (typeof data === 'string') {
          errorMessage = data;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      setMessage(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/user-list");
  };

  return (
    
      <div className="admin-box">
        <h2 className="admin-title" style={{
          fontSize: "16px",
          whiteSpace: "nowrap",
          marginBottom: "16px"
        }}>Access Management</h2>

        {message && (
          <Box sx={{
            backgroundColor: message === "User registered successfully!" ? 'green' : 'red',
            color: 'white',
            padding: '8px',
            marginBottom: '16px',
            borderRadius: '4px'
          }} role="alert">
            {message}
          </Box>
        )}

        <form onSubmit={handleSubmit} style={{ width: "100%", zIndex: 0 }}>

          <Grid container spacing={1.5}>


            <TextField
              label="User Name *"
              name="username"
              value={formData.username}
              fullWidth
              variant="outlined"
              margin="normal"
              inputProps={{ maxLength: 30 }}
              size="small"
              disabled
              error={!!usernameExistsError}
              helperText={usernameExistsError || "Username will always be same as Email"}
            />



            <TextField
              fullWidth
              label="Orgaization Name *"
              name="companyName"
              value={formData.companyName}
              InputProps={{ readOnly: true }}
              size="small"
              variant="outlined"
              sx={{ mb: 2 }}
            />



            <TextField
              fullWidth
              label="Person Name *"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onKeyPress={(e) => { if (!/[A-Za-z ]/.test(e.key)) e.preventDefault(); }}
              error={!!errors.name}
              helperText={errors.name}
              inputProps={{ maxLength: 30, pattern: "[A-Za-z ]*", inputMode: "text" }}
              size="small"
              variant="outlined"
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
              margin="normal"
              size="small"
              error={emailError || !!emailExistsError}
              helperText={
                emailError
                  ? "Please enter a valid email address"
                  : emailExistsError
              }
              inputProps={{ maxLength: 40, autoComplete: "off" }}
              sx={{ mt: 1 }}
            />


            <Box mb={3} sx={{ width: "100%" }}>
              <PhoneInput
                country={"ae"}
                value={formData.mobile}
                onChange={(value, country) => {
                  setFormData(prev => ({
                    ...prev,
                    mobile: value.replace(/\D/g, ""),
                    countryCode: `+${country.dialCode}`
                  }));
                  setErrors(prev => ({ ...prev, mobile: "" }));
                }}
                inputProps={{
                  name: "mobile",
                  required: true,
                  // onBlur: handleMobileBlur,
                }}
                containerStyle={{ width: "100%" }}
                inputStyle={{
                  width: "100%",
                  height: "40px",
                  fontSize: "14px",
                }}
                specialLabel="Mobile Number *"
              />
              {errors.mobile && (
                <span style={{ color: "red", fontSize: "12px" }}>{errors.mobile}</span>
              )}
            </Box>


            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <DatePicker
                label="Access Creation Date *"
                value={dayjs(formData.created_at, 'DD/MM/YYYY')}
                format="DD/MM/YYYY"
                maxDate={dayjs()}
                onChange={(date) => {
                  const formatted = date ? dayjs(date).format('DD/MM/YYYY') : '';
                  setFormData(prev => ({ ...prev, created_at: formatted }));
                  setErrors(prev => ({ ...prev, created_at: validateDate(formatted) }));
                }}
                slots={{
                  openPickerIcon: CalendarIcon
                }}
                slotProps={{
                  textField: {
                    fullWidth: true,
                    size: 'small',
                    error: !!errors.created_at,
                    helperText: errors.created_at,
                    placeholder: 'DD/MM/YYYY',
                  }
                }}
              />
            </LocalizationProvider>



            <TextField
              select
              label="Role "
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              fullWidth
              variant="outlined"
              margin="normal"
              InputLabelProps={{
                shrink: true,
                style: { textAlign: 'left', fontSize: '13px' }
              }}
              InputProps={{
                style: { textAlign: 'left', fontSize: '14px' },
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
              error={!!errors.role}
              helperText={errors.role}
            >
              <MenuItem
                value=""
                style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
              >
                Select Role
              </MenuItem>

              <MenuItem
                value="Uploader"
                style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
              >
                Uploader
              </MenuItem>

              <MenuItem
                value="Reviewer"
                style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
              >
                Reviewer
              </MenuItem>

              <MenuItem
                value="Viewer"
                style={{ justifyContent: "flex-start", display: 'flex', paddingLeft: '16px' }}
              >
                Viewer
              </MenuItem>
            </TextField>
          </Grid>



          <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button
              variant="outlined"
              color="secondary"
              onClick={handleCancel}

            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="primary"
              type="submit"
              disabled={isLoading}
              sx={{
                minWidth: '100px',
                backgroundColor: 'primary.main',
                color: '#fff',
                '&:hover': { backgroundColor: '#096ab4' },
                fontSize: '0.9rem',
              }}
            >
              {isLoading ? <CircularProgress size={24} /> : "Create"}
            </Button>
          </Box>
        </form>


      </div>
    
  );
};

export default CreateUser;