import React, { useEffect, useState } from 'react';
import apiServices from '../../ApiServices/ApiServices';
import {
  Box,
  Card,
  Table,
  TableBody,
  useTheme,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  OutlinedInput,
  IconButton,
  Button,
  InputAdornment,
  Typography,
  Tooltip, 
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { styled } from '@mui/system';
import dayjs from 'dayjs';

const headCells = [
  { id: 'name', label: 'Name' },
  { id: 'updated_at', label: 'Date' },
  { id: 'email', label: 'Email' },
  { id: 'mobile', label: 'Contact Number' },
  { id: 'company_name', label: 'Company Name' },
  { id: 'contactTiming', label: 'Contact Timing' },
  { id: 'comments', label: 'Comments' },
];

const TabButton = styled(Button)(({ selected }) => ({
  fontSize: '12px',
  textTransform: 'none',
  color: selected ? '#5C4DFF' : '#888',
  fontWeight: selected ? '600' : '400',
  height: 32,
  width: '70%',
  borderRadius: 0,
  padding: '4px 0',
  minWidth: 'auto',
  borderBottom: selected ? '2px solid #5C4DFF' : '2px solid transparent',
  '&:hover': {
    backgroundColor: 'transparent',
    color: '#5C4DFF',
    borderBottom: '2px solid #5C4DFF',
  },
}));

export default function EnquiryTable() {
  const [enquiryData, setEnquiryData] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const theme = useTheme();
  useEffect(() => {
    fetchEnquiries();
  }, []);

  const fetchEnquiries = async () => {
    try {
      const data = await apiServices.getEnquiries();
      setEnquiryData(data);
    } catch (error) {
      console.error('Failed to fetch enquiries:', error);
    }
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  // helper to format dates as DD/MM/YYYY
  const formatDate = (value) => {
    if (!value) return 'N/A';
    try {
      return new Date(value).toLocaleDateString('en-GB'); // en-GB => DD/MM/YYYY
    } catch (e) {
      return 'N/A';
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSelectedDate(null);
    setPage(0);
  };

  const filteredData = enquiryData.filter((row) => {
  const formattedDate = formatDate(row.updated_at); 

    if (selectedDate) {
    const selectedFormatted = dayjs(selectedDate).format('DD/MM/YYYY');
    return formattedDate === selectedFormatted;
  }
 const search = searchTerm.toLowerCase();
  return (
    row.name?.toLowerCase().includes(search) ||
    row.email?.toLowerCase().includes(search) ||
    row.company_name?.toLowerCase().includes(search) ||
    formattedDate.includes(search)
  );
});


  return (
      <Box sx={{
          padding: "20px",
          position: "absolute",
          top: "75px",
          width: '100%',
          fontSize: '12px',
          paddingRight: '50px',
          boxSizing: 'border-box'
        }}>
       <Box sx={{
               width: '98%',
               display: 'flex',
               flexDirection: { xs: 'column', sm: 'row' },
               justifyContent: 'space-between',
               alignItems: 'center',
               gap: 2,
               padding: '10px 24px',
               border: '1px solid #ccc',
               borderRadius: '10px',
               backgroundColor: '#fafafa',
               my: 2,
             }}>

             <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                     <TabButton selected>
                       Enquiry
                     </TabButton>
                   </Box>
          </Box>
 <Card sx={{
        width: '100%',
        padding: '16px',
        backgroundColor: theme.palette.background.paper,
        boxShadow: theme.shadows[1],
        borderRadius: '8px',
        border: `1px solid ${theme.palette.divider}`,
      }}>

        {/* --- Search Bar --- */}
       <Box display="flex" justifyContent="flex-start" width="100%" mb={2} alignItems="center" gap={1}>
               <Box display="flex" gap={2} alignItems="center" width="100%">
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                   <OutlinedInput
                     value={
                       selectedDate
                         ? new Date(selectedDate).toLocaleDateString("en-GB")
                         : searchTerm
                     }
                     onChange={(e) => {
                       setSearchTerm(e.target.value);
                       setSelectedDate(null);
                     }}
                     placeholder="Search....."
                      sx={{ width: 175, height: "35px", fontSize: "12px" }} 
                     startAdornment={
                       <InputAdornment position="start">
                         <SearchIcon fontSize="small" />
                       </InputAdornment>
                     }
                     endAdornment={
                       <InputAdornment position="end">
                         <IconButton size="small" onClick={() => setDatePickerOpen(true)}>
                           <CalendarTodayIcon fontSize="small" />
                         </IconButton>
             
                         {/* Hidden DatePicker that only controls the popup */}
                         <DatePicker
                           open={datePickerOpen}
                           onClose={() => setDatePickerOpen(false)}
                           value={selectedDate}
                           onChange={(newValue) => {
                             setSelectedDate(newValue);
                             setSearchTerm(""); // clear text search if date chosen
                             setDatePickerOpen(false);
                           }}
                           slotProps={{
                 textField: { sx: { display: "none" } }, // hide input
                 popper: {
                   placement: "bottom-end",  // 👈 change popup position
                   modifiers: [
                     {
                       name: "offset",
                       options: {
                         offset: [100, 150], // 👈 [x, y] distance from input
                       },
                     },
                   ],
                 },
               }}
                         />
                       </InputAdornment>
                     }
                   />
                 </LocalizationProvider>
             <Button
               variant="outlined"
               color="secondary"
               size="small"
               sx={{ height: '36px', fontSize: '12px', borderRadius: '7px' }}
               onClick={handleClearSearch}
         disabled={!searchTerm && !selectedDate}
             >
               Reset
             </Button>
           </Box>
           </Box>

        {/* --- Table --- */}
 <TableContainer sx={{ width: '100%', maxHeight: '350px', overflowY: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ 
                backgroundColor: theme.palette.grey[100],
                height: '56px'
              }}>
                {headCells.map((headCell) => (
                 <TableCell
                                    key={headCells.id}
                                    align={headCell.align}
                                    sx={{
                                      fontWeight: "600",
                                      fontSize: "12px",
                                      padding: "16px 12px",
                                      whiteSpace: "nowrap",
                                      color: theme.palette.text.primary,
                                    }}
                                  >
                    {headCell.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredData
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((row) => (
                   <TableRow
                                     hover
                                     key={row.id}
                                     sx={{
                                       height: '56px',
                                       '&:nth-of-type(odd)': { backgroundColor: theme.palette.grey[50] },
                                       '&:hover': { backgroundColor: theme.palette.grey[100] },
                                       '& td': { 
                                         fontSize: '12px', 
                                         padding: '12px 8px',
                                         whiteSpace: 'nowrap',
                                         verticalAlign: 'middle'
                                       },
                                     }}
                                   >
                    <TableCell sx={{ fontSize: '12px' }}>{row.name}</TableCell>
                    <TableCell sx={{ fontSize: '12px' }}>{formatDate(row.updated_at)}</TableCell>
                    <TableCell sx={{ fontSize: '12px' }}>{row.email}</TableCell>
                    <TableCell sx={{ fontSize: '12px' }}>
                      {row.mobile.startsWith('+') ? row.mobile : `+${row.mobile}`}
                    </TableCell>
                    <TableCell sx={{ fontSize: '12px' }}>{row.company_name}</TableCell>
                    <TableCell sx={{ fontSize: '12px' }}>{row.contactTiming || 'N/A'}</TableCell>
                    <TableCell
  sx={{
    fontSize: '12px',
    maxWidth: 200,           // limit width of comment cell
    whiteSpace: 'nowrap',    // keep text on one line
    overflow: 'hidden',      // hide overflow
    textOverflow: 'ellipsis' // add "..." for overflow
  }}
>
  <Tooltip
    title={row.comments || ''}
    arrow
    placement="top"
  >
    <span>{row.comments}</span>
  </Tooltip>
</TableCell>

                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* --- Pagination --- */}
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredData.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          sx={{ fontSize: '12px' }}
        />
      </Card>
    </Box>
   
  );
}
