import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import XIcon from '@mui/icons-material/X';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/material.css';
import apiservices from '../../ApiServices/ApiServices';
import Logo from '../../assets/images/Logo.png';
import './footer.css';

import CountryNameSelect from './CountryNameSelect';

// Define types
interface FormData {
  name: string;
  email: string;
  mobile: string;
  country: string;
  company_name: string;
  designation: string;
  team_size: string;
  contact_country: string;
  contact_time: string;
  comments: string;
}


interface Errors {
  [key: string]: string;
}

function Copyright() {
  return (
    
    <Link variant="body2" sx={{ color: 'text.secondary' }}>
      {'Copyright © '}
      <Link color="text.secondary" href="http://vap.vdartinc.com:3000/">
        PortRecs
      </Link>{' '}
      {new Date().getFullYear()}
    </Link>
  );
}

const MAX_CHARS = 300;

export default function Footer() {
  const [formData, setFormData] = React.useState<FormData>({
    name: '',
  email: '',
  mobile: '',
  country: 'UAE',
  company_name: '',
  designation: '',
  team_size: '',
  contact_country: '',
  contact_time: '',
  comments: '',
  });

  const [errors, setErrors] = React.useState<Errors>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (value: string, country: any) => {
    setFormData({ ...formData, mobile: value });

    // Validate UAE mobile numbers must start with 5
    if (country.iso2 === 'ae' && value) {
      const localNumber = value.replace(/^971/, ''); // Remove UAE country code
      if (!localNumber.startsWith('5')) {
        setErrors((prev) => ({ ...prev, mobile: 'UAE mobile numbers must start with 5' }));
      } else {
        setErrors((prev) => ({ ...prev, mobile: '' }));
      }
    } else {
      setErrors((prev) => ({ ...prev, mobile: '' }));
    }
  };

  const handleSubmit = async () => {
    let newErrors: Errors = {};
    const requiredFields: (keyof FormData)[] = [
      'name',
      'email',
      'mobile',
      'country',
      'company_name',
      'designation',
      'team_size',
      'contact_country',
      'contact_time',
      'comments',
    ];
  
    requiredFields.forEach((field) => {
      if (!formData[field]) {
        newErrors[field] = 'This field is required';
      }
    });
  
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
  
    try {
      const response = await apiservices.enquire(formData);  
      alert('Enquiry submitted successfully!');
      setFormData({
        name: '',
        email: '',
        mobile: '',
        country: 'UAE',
        company_name: '',
        designation: '',
        team_size: '',
        contact_country: '',
        contact_time: '',
        comments: '',
      });
      console.log("Enquiry Data:",response)
      setErrors({});
    } catch (error) {
      console.error('Error submitting enquiry:', error);
      alert('Failed to submit enquiry. Try again!');
    }
  };
  

  return (
    <Container
    id="footer"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: { xs: 8, sm: 4},
        py: 2,
        textAlign: { sm: 'center', md: 'left' },
      }}
    >
       <Box
                    sx={{
                      width: '100%',
                      textAlign: 'center' ,
                      display:'flex',
                      flexDirection:'column',
                      alignItems:'center',
                    }}
                  >
                    <Typography
                      component="h2"
                      variant="h4"
                      gutterBottom
                      sx={{ color: 'text.primary' }}
                    >
                      Contact Us
                    </Typography>
                    <Typography sx={{ color: 'text.secondary', width:'60%', fontSize:'1.25rem' }}>
                      Connect with our experts to streamline your logistics document management and compliance workflows.
                    </Typography>
                  </Box>

      <Box sx={{ width: '60%', alignItems:'center' }}>
        <Box
          sx={{
            display: { xs: 'none', sm: 'flex' },
            flexDirection: 'column',
            width: '100%',
            gap: 1,
            padding: '16px',
            borderRadius: '12px',
            background: 'white',
            boxShadow: 'var(--Paper-shadow)',
            border: '1px solid',
            borderColor: 'hsla(220, 20%, 80%, 0.4)',
          }}
        >
          <Stack
        
            sx={{
              textAlign: 'left',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              columnGap: 2,
              rowGap: 1,
            }}
          >
            {/* Name */}
            <Box>
              <FormLabel>Name <span className="mandatory">*</span></FormLabel>
              <TextField
                name="name"
                fullWidth
                size="small"
                value={formData.name}
                onChange={(e) =>
                  handleChange(e as React.ChangeEvent<HTMLTextAreaElement>)
                }
                error={!!errors.name}
                helperText={errors.name}
              />
            </Box>

  {/* Email */}
  <Box>
    <FormLabel>Email <span className="mandatory">*</span></FormLabel>
    <TextField
      type="email"
      name="email"
      fullWidth
      size="small"
      value={formData.email}
      onChange={handleChange}
      error={!!errors.email}
      helperText={errors.email}
    />
  </Box>

  {/* Mobile */}
  <Box>
    <FormLabel>Mobile <span className="mandatory">*</span></FormLabel>
    <PhoneInput
      country="ae"
      value={formData.mobile}
      onChange={handlePhoneChange}
      inputStyle={{ width: '100%', height: '40px' }}
      enableSearch={false}
    />
    {errors.mobile && (
      <Typography color="error">{errors.mobile}</Typography>
    )}
  </Box>

  {/* Company Name */}
  <Box>
    <FormLabel>Company Name <span className="mandatory">*</span></FormLabel>
    <TextField
      name="company_name"
      fullWidth
      size="small"
      value={formData.company_name}
      onChange={handleChange}
      error={!!errors.company_name}
      helperText={errors.company_name}
    />
  </Box>

  {/* Designation */}
  <Box>
    <FormLabel>Designation <span className="mandatory">*</span></FormLabel>
    <TextField
      name="designation"
      fullWidth
      size="small"
      value={formData.designation}
      onChange={handleChange}
      error={!!errors.designation}
      helperText={errors.designation}
    />
  </Box>

  {/* Team Size */}
  <Box>
    <FormLabel>Team Size <span className="mandatory">*</span></FormLabel>
    <TextField
      name="team_size"
      fullWidth
      size="small"
      value={formData.team_size}
      onChange={handleChange}
      error={!!errors.team_size}
      helperText={errors.team_size}
    />
  </Box>

  {/* Contact Timing – full width */}
  <Box>
      <FormLabel>
        Country <span className="mandatory">*</span>
      </FormLabel>

        <Box sx={{ display: 'flex'}}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <CountryNameSelect
              name="contact_country"
              value={formData.contact_country || ''}
              onChange={handleChange}
              size="small"
              fullWidth
            />
            {errors.contact_country && (
              <Typography color="error" variant="caption">
                {errors.contact_country}
              </Typography>
            )}
          </Box>
        </Box>
  </Box >

          <Box>
            <FormLabel>
        Contact Timing <span className="mandatory">*</span>
      </FormLabel>
            <TextField
              label="Preferred Time"
              type="time"
              name="contact_time"
              value={formData.contact_time || ''}
              onChange={handleChange}
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              error={!!errors.contact_time}
              required
            />
              {errors.contact_time && (
            <Typography color="error" variant="caption">
              {errors.contact_time}
            </Typography>
          )}
          </Box>
   



  {/* Comments – full width */}
<Box sx={{ gridColumn: '1 / -1' }}>
  <FormLabel sx={{ mt: 2 }}>Comments <span className="mandatory">*</span></FormLabel>

  <textarea
    name="comments"
    value={formData.comments || ''}
    onChange={(e) => {
      if (e.target.value.length <= MAX_CHARS) {
        handleChange(e);
      }
    }}
    rows={4}
    style={{
      width: '100%',
      padding: '10px',
      borderRadius: '6px',
      border: '1px solid lightgray',
      fontSize: '14px',
      marginTop: '8px',
      fontFamily: 'inherit',
      resize: 'none',
    }}
    placeholder="Enter your comments here..."
  />
  {errors.comments && (
    <Typography color="error" variant="caption">
      {errors.comments}
    </Typography>
  )}

  <Box
    sx={{
      display: 'flex',
      justifyContent: 'flex-end',
      mt: 0.5,
      fontSize: '12px',
      color:
        (formData.comments?.length || 0) >= MAX_CHARS
          ? 'error.main'
          : 'text.secondary',
    }}
  >
    {MAX_CHARS - (formData.comments?.length || 0)} characters remaining
  </Box>
</Box>

  {/* Submit – full width */}
  <Box sx={{ gridColumn: '1 / -1' }}>
    <Button
      variant="contained"
      color="primary"
      size="large"
      onClick={handleSubmit}
    >
      Submit
    </Button>
  </Box>
</Stack>

        </Box>

        {/* <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: { xs: '100%', sm: '50%' }, pl: 5 }}>
          <Box sx={{ width: { xs: '100%', sm: '50%' } }}>
            <img src={Logo} alt="Logo" style={{ height: '40px', marginRight: '20px' }} />
            <Typography variant="body2" gutterBottom sx={{ fontWeight: 600, mt: 2 }}>
              Join the newsletter
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
              Subscribe for weekly updates. No spams ever!
            </Typography>
          </Box>
        </Box> */}
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          pt: { xs: 2, sm: 4 },
          width: '100%',
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <div>
          <Link color="text.secondary" variant="body2" href="#">
            Privacy Policy
          </Link>
          <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>&nbsp;•&nbsp;</Typography>
          <Link color="text.secondary" variant="body2" href="#">
            Terms of Service
          </Link>
          <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>&nbsp;•&nbsp;</Typography>
          <Copyright />
        </div>
        {/* <Stack direction="row" spacing={1} useFlexGap sx={{ color: 'text.secondary' }}>
          <IconButton href="https://github.com/mui" aria-label="GitHub" sx={{ alignSelf: 'center' }}>
            <GitHubIcon />
          </IconButton>
          <IconButton href="https://x.com/MaterialUI" aria-label="X" sx={{ alignSelf: 'center' }}>
            <XIcon />
          </IconButton>
          <IconButton href="https://www.linkedin.com/company/mui/" aria-label="LinkedIn" sx={{ alignSelf: 'center' }}>
            <LinkedInIcon />
          </IconButton>
        </Stack> */}
      </Box>
    </Container>
  );
}
