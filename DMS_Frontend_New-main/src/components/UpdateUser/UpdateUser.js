import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Alert,
  FormHelperText
} from '@mui/material';
import Loader from "react-js-loader";
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import apiServices from '../../ApiServices/ApiServices';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

// Map country codes to ISO country codes for PhoneInput
const countryCodeToIso = {
  '+971': 'ae',
  '+1': 'us',
  '+44': 'gb',
  '+91': 'in',
  '+966': 'sa',
  // Add more mappings as needed
};

const UpdateUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', severity: 'info' });
  const [formData, setFormData] = useState({
    username: '',
    company_name: '',
    first_name: '',
    mobile: '',
    phoneFull: '',
    email: '',
    created_at: '',
    role: '',
    countryCode: '',
    country: ''
  });
  const [roleOptions] = useState([
    { value: "Uploader", label: "Uploader" },
    { value: "Reviewer", label: "Reviewer" },
    { value: "Viewer", label: "Viewer" },
  ]);
  const [errors, setErrors] = useState({});
  const [mobileError, setMobileError] = useState('');

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        setIsLoading(true);
        const response = await apiServices.getUsersbyId(id);
        console.log("API Response:", response);

        if (response) {
          let mobileNumber =
            response.details?.user?.mobile_full ||
            response.details?.user?.mobile ||
            response.details?.auth_user?.mobile_full ||
            response.details?.auth_user?.mobile ||
            response.organization?.mobile ||
            '';

          const parsedPhone = mobileNumber?.startsWith('+')
            ? parsePhoneNumberFromString(mobileNumber)
            : null;

          const resolvedCountryCodeRaw =
            response.details?.user?.country_code ||
            response.details?.user?.countryCode ||
            response.details?.auth_user?.country_code ||
            response.details?.auth_user?.countryCode ||
            (parsedPhone?.countryCallingCode ? `+${parsedPhone.countryCallingCode}` : '') ||
            response.details?.organization?.country_code ||
            '+971';

          const resolvedCountryCode = resolvedCountryCodeRaw.startsWith('+')
            ? resolvedCountryCodeRaw
            : `+${resolvedCountryCodeRaw}`;

          const country =
            countryCodeToIso[resolvedCountryCode] ||
            (parsedPhone?.country ? parsedPhone.country.toLowerCase() : undefined);

          const getLocalMobile = (fullNumber, countryCode) => {
            if (!fullNumber) return "";
            const dialCode = (countryCode || '').replace("+", "");
            const normalized = fullNumber.replace("+", "");
            if (dialCode && normalized.startsWith(dialCode)) {
              return normalized.substring(dialCode.length);
            }
            return normalized;
          };

          if (mobileNumber && !mobileNumber.startsWith("+")) {
            const dialCode = resolvedCountryCode;
            const normalizedLocal = mobileNumber.replace(/^\+/, '');
            mobileNumber = `${dialCode}${normalizedLocal}`;
          }

          const formattedMobile = getLocalMobile(mobileNumber, resolvedCountryCode);
          const phoneFullValue = mobileNumber || (formattedMobile ? `${resolvedCountryCode}${formattedMobile}` : '');

          const userData = {
            username: response.details?.auth_user?.username || '',
            company_name: response.details?.organization?.company_name || '',
            first_name: response.details?.auth_user?.first_name || '',
            mobile: formattedMobile,
            phoneFull: phoneFullValue,
            email: response.details?.auth_user?.email || '',
            created_at: response.details?.user?.created_at ?
              new Date(response.details?.user.created_at).toISOString().split('T')[0] : '',
            role: response.details?.role?.name || '',
            countryCode: resolvedCountryCode,
            country: country
          };

          // Convert role name to match our dropdown options
          if (userData.role === "REVIEWER") userData.role = "Reviewer";
          if (userData.role === "UPLOADER") userData.role = "Uploader";
          if (userData.role === "VIEWER") userData.role = "Viewer";

          setFormData(userData);
          setMessage({ text: '', severity: 'info' });
        } else {
          setMessage({ text: 'User data not found', severity: 'error' });
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        setMessage({ text: 'Failed to load user data', severity: 'error' });
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchUserDetails();
  }, [id]);

  const validateField = (name, value) => {
    let error = '';

    switch (name) {
      case 'first_name':
        if (!value) error = 'Name is required';
        else if (/[^a-zA-Z\s]/.test(value)) error = 'Only letters allowed';
        break;
      case 'email':
        if (!value) error = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Invalid email format';
        break;
      case 'role':
        if (!value) error = 'Role is required';
        break;
      default:
        break;
    }

    return error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  };

  const handlePhoneChange = (value, country) => {
    const dialCode = country.dialCode || '';
    const countryCodeFlag = country.countryCode?.toLowerCase() || undefined;

    let localNumber = value.replace(/^\+/, '');
    if (dialCode && localNumber.startsWith(dialCode)) {
      localNumber = localNumber.substring(dialCode.length);
    }

    setFormData(prev => ({
      ...prev,
      phoneFull: value.startsWith('+') ? value : `+${value}`,
      mobile: localNumber,
      countryCode: `+${dialCode}`,
      country: countryCodeFlag
    }));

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

    const payload = {
      first_name: formData.first_name,
      mobile: formData.mobile,
      email: formData.email,
      role: formData.role,
      // send both variants; some endpoints expect snake_case, others camelCase
      country_code: formData.countryCode,
      countryCode: formData.countryCode,
      // provide full E.164 for services that store combined value
      mobile_full: formData.phoneFull || `${formData.countryCode}${formData.mobile}`
    };

    console.log("Update Payload:", payload);

    try {
      const response = await apiServices.updateAdmin(id, payload);

      if (response.error || response.data?.error) {
        const errorMessage = response.error || response.data?.error;
        let displayMsg = errorMessage;

        if (errorMessage.toLowerCase().includes("email")) {
          displayMsg = "Email already exists.";
        } else if (errorMessage.toLowerCase().includes("mobile") || errorMessage.toLowerCase().includes("phone")) {
          displayMsg = "Mobile number already in use by another user.";
        } else {
          displayMsg = `Error: ${errorMessage || "Failed to update user"}`;
        }

        setMessage({ text: displayMsg, severity: 'error' });
      } else {
        setMessage({ text: 'User updated successfully!', severity: 'success' });
        setTimeout(() => navigate('/user-list'), 1500);
      }
    } catch (error) {
      console.error('Update error:', error);

      const errorResponse = error.response?.data || error.data || error;
      const errorMessage = errorResponse.error || errorResponse.message || error.message || "";

      let displayMsg = errorMessage;
      if (errorMessage.toLowerCase().includes("email")) {
        displayMsg = "Email already exists.";
      } else if (errorMessage.toLowerCase().includes("mobile") || errorMessage.toLowerCase().includes("phone")) {
        displayMsg = "Mobile number already in use by another user.";
      } else {
        displayMsg = `Error: ${errorMessage || "Failed to update user"}`;
      }

      setMessage({ text: displayMsg, severity: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/user-list');
  };

  return (
    <div className="admin-box">
      <h2 className="admin-title" style={{ fontSize: '16px' }}>Update User</h2>

      {message.text && (
        <Alert severity={message.severity} sx={{ width: '100%', mb: 2 }}>
          {message.text}
        </Alert>
      )}

      <form onSubmit={handleSubmit} style={{ width: "100%" }}>
        <TextField
          label="User Name"
          name="username"
          value={formData.username || ''}
          onChange={handleChange}
          fullWidth
          disabled
          size="small"
          margin="dense"
          error={!!errors.username}
          helperText={errors.username}
        />

        <TextField
          label="Organization Name"
          name="company_name"
          value={formData.company_name || ''}
          onChange={handleChange}
          fullWidth
          disabled
          size="small"
          margin="dense"
        />

        <TextField
          label="Person Name"
          name="first_name"
          value={formData.first_name || ''}
          onChange={handleChange}
          fullWidth
          required
          size="small"
          margin="dense"
          error={!!errors.first_name}
          helperText={errors.first_name}
        />

        {/* EXACT REPLACEMENT: PhoneInput from UpdateAdmin */}
        <Box sx={{ mt: 2, mb: 1 }}>
          <PhoneInput
            country={formData.country || undefined}
            value={formData.phoneFull || (formData.countryCode ? `${formData.countryCode}${formData.mobile}` : formData.mobile)}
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
          label="Email"
          name="email"
          type="email"
          value={formData.email || ''}
          onChange={handleChange}
          fullWidth
          required
          size="small"
          margin="dense"
          error={!!errors.email}
          helperText={errors.email}
        />

        <TextField
          label="Access Creation Date"
          name="created_at"
          type="text"
          value={formData.created_at ? (() => {
            const date = new Date(formData.created_at);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
          })() : ''}
          onChange={handleChange}
          fullWidth
          disabled
          size="small"
          margin="dense"
          InputLabelProps={{ shrink: true }}
        />

        <FormControl fullWidth size="small" margin="dense" error={!!errors.role}>
          <InputLabel>Role *</InputLabel>
          <Select
            label="Role *"
            name="role"
            value={formData.role || ''}
            onChange={handleChange}
            required
            sx={{
              '& .MuiSelect-select': {
                textAlign: 'left !important',
              }
            }}
          >
            {roleOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          {errors.role && (
            <Typography variant="caption" color="error">
              {errors.role}
            </Typography>
          )}
        </FormControl>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            type="submit"
            disabled={isLoading}
            sx={{
              backgroundColor: 'primary.main',
              color: '#fff',
              '&:hover': { backgroundColor: '#096ab4' },
              fontSize: '0.9rem'
            }}
          >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : "Update"}
          </Button>
        </Box>
      </form>
      
      {isLoading && (
        <Box sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999
        }}>
          <Box sx={{
            backgroundColor: 'white',
            padding: '32px',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <Loader type="box-up" bgColor={'#000b58'} color={'#000b58'} size={100} />
            <Typography variant="body1" sx={{ mt: 2 }}>Loading...</Typography>
          </Box>
        </Box>
      )}
    </div>
  );
};

export default UpdateUser;
