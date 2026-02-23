import * as React from 'react';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import countries from 'i18n-iso-countries';
import enLocale from 'i18n-iso-countries/langs/en.json';

countries.registerLocale(enLocale);

interface CountryNameSelectProps {
  name: string;
  value: string;
  onChange: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
}

const countryOptions = Object.entries(
  countries.getNames('en', { select: 'official' })
)
  .map(([code, label]) => ({ code, label }))
  .sort((a, b) => a.label.localeCompare(b.label)); // ✅ cleaner UX

const CountryNameSelect: React.FC<CountryNameSelectProps> = ({
  name,
  value,
  onChange,
  size = 'small',
  fullWidth = true,
}) => {
  const selectedCountry =
    countryOptions.find((c) => c.code === value) || null;

  return (
 <Autocomplete
  options={countryOptions}
  value={selectedCountry}
  getOptionLabel={(option) => option.label}
  isOptionEqualToValue={(o, v) => o.code === v.code}
  disablePortal
  clearOnEscape
  autoHighlight
  fullWidth={fullWidth}
  onChange={(_, newValue) => {
    const event = {
      target: {
        name,
        value: newValue?.code || '',
      },
    } as React.ChangeEvent<HTMLInputElement>;

    onChange(event);
  }}
sx={{
  '& .MuiAutocomplete-popupIndicator': {
    border: 'none',
    padding: 0,
    marginRight: 0,
    backgroundColor: 'transparent',   // ✅ no hover bg
  },
  '& .MuiAutocomplete-popupIndicator:hover': {
    backgroundColor: 'transparent',   // ✅ disable hover
  },
  '& .MuiAutocomplete-popupIndicator.Mui-focusVisible': {
    backgroundColor: 'transparent',   // ✅ disable focus highlight
  },
  '& .MuiAutocomplete-clearIndicator': {
    display: 'none',
  },
  '& .MuiOutlinedInput-root': {
    paddingRight: '8px',
  },
}}

  renderInput={(params) => (
    <TextField
      {...params}
      label="Country"
      placeholder="Type to search country"
      size={size}
      fullWidth={fullWidth}
      InputProps={{
        ...params.InputProps,
        endAdornment: (
          <>
            {params.InputProps.endAdornment}
          </>
        ),
      }}
    />
  )}
  ListboxProps={{
    style: {
      maxHeight: 240,
    },
  }}
/>

  );
};

export default CountryNameSelect;
