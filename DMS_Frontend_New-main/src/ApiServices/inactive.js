import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Card, Table, TableBody, Box, Typography, TableContainer,
    TablePagination, TableRow, TableCell, TableHead, OutlinedInput, InputAdornment,
    IconButton, useTheme, Popover
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import apiServices from '../../ApiServices/ApiServices';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import Loader from "react-js-loader";
import { styled } from '@mui/system';

const StatusIndicator = styled(Box)(({ status }) => ({
    display: 'inline-block',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'black',
    backgroundColor: status === 'Active' ? '#A5D6A7' : status === 'Inactive' ? '#F44336' : '#9E9E9E',
}));

const headLabel = [
    { id: 'username', label: 'Username', align: 'left', width: '20%' },
    { id: 'org_name', label: 'Organization', align: 'left', width: '25%' },
    { id: 'msa_doc', label: 'MSA Doc', align: 'left', width: '25%' },
    { id: 'created_date', label: 'Created Date', align: 'left', width: '15%' },
    { id: 'status', label: 'Status', align: 'center', width: '15%' },
];

const InactiveOrganizations = () => {
    const [data, setData] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const theme = useTheme();
    const [anchorEl, setAnchorEl] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const fetchOrganizations = async () => {
        try {
            setIsLoading(true);
            const response = await apiServices.getOrganizations();
            if (response && response.approved_organizations) {
                const inactiveOrgs = response.approved_organizations
                    .filter(org => org.is_frozen)
                    .map(org => ({
                        username: org.auth_user.username,
                        org_name: org.company_name,
                        msa_doc: org.contract_doc,
                        created_date: org.created_at,
                        status: org.is_frozen,
                        id: org.id,
                    }));
                setData(inactiveOrgs);
            }
        } catch (error) {
            console.error("Error fetching inactive organizations:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganizations();
    }, []);

    const handleSearch = (e) => {
        setSearchTerm(e.target.value.toLowerCase());
        setPage(0);
    };

    const filterOrganizations = useCallback((orgs) => {
        return orgs.filter(org => {
            const formattedCreatedDate = dayjs(org.created_date).format('DD-MM-YYYY').toLowerCase();
            return !searchTerm ||
                org.username.toLowerCase().includes(searchTerm) ||
                org.org_name.toLowerCase().includes(searchTerm) ||
                formattedCreatedDate.includes(searchTerm);
        });
    }, [searchTerm]);

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleCalendarClick = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const open = Boolean(anchorEl);
    const id = open ? 'date-picker-popover' : undefined;

    const handleDateChange = (date) => {
        const formattedDate = date ? dayjs(date).format('DD-MM-YYYY') : '';
        setSelectedDate(date);
        setSearchTerm(formattedDate.toLowerCase());
        setPage(0);
        handleClose();
    };

    const filteredData = useMemo(() => filterOrganizations(data), [data, filterOrganizations]);
    const visibleRows = filteredData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    return (
        <Box sx={{
            marginTop: "0px",
            padding: "20px",
            width: {
                xs: '100%',
                sm: '100%',
            },
            transition: 'width 0.3s ease-in-out',
            pr: 3,
            boxSizing: 'border-box'
        }}>
            <Typography
                variant="h4"
                gutterBottom
                sx={{
                    fontWeight: 'bold',
                    paddingRight: '20px',
                    fontSize: '18px',
                    color: '#000b58'
                }}
            >
                Inactive Organizations
            </Typography>
            
            <Card sx={{
                width: '100%',
                minWidth: 600,
                padding: '1%',
                backgroundColor: theme.palette.background.paper,
                boxShadow: '0px 3px 5px rgba(0, 0, 0, 0.1)',
                borderRadius: '8px',
                border: `1px solid ${theme.palette.divider}`,
                background: theme.palette.grey[50],
                mx: 'auto',
                boxSizing: 'border-box'
            }}>
                <Box display="flex" justifyContent="space-between" mb={2}>
                    <OutlinedInput
                        value={searchTerm}
                        onChange={handleSearch}
                        placeholder="Search..."
                        sx={{
                            maxWidth: 260, fontSize: '14px',
                            '&:hover .MuiOutlinedInput-notchedOutline': {
                                borderColor: theme.palette.primary.main,
                            },
                            background: theme.palette.common.white,
                        }}
                        startAdornment={
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        }
                        endAdornment={
                            <InputAdornment position="end">
                                <IconButton onClick={handleCalendarClick}>
                                    <CalendarMonthIcon />
                                </IconButton>
                            </InputAdornment>
                        }
                    />
                </Box>
                <Popover
                    id={id}
                    open={open}
                    anchorEl={anchorEl}
                    onClose={handleClose}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'left',
                    }}
                >
                    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en">
                        <DatePicker
                            value={selectedDate}
                            onChange={handleDateChange}
                            renderInput={() => { }}
                            format="DD-MM-YYYY"
                        />
                    </LocalizationProvider>
                </Popover>
                <TableContainer sx={{ width: '100%', maxHeight: '350px', overflowY: 'auto' }}>
                    <Table size="small" sx={{ width: '100%', minWidth: 650 }}>
                        <TableHead sx={{
                            background: theme.palette.grey[100],
                            borderBottom: `1px solid ${theme.palette.divider}`,
                        }}>
                            <TableRow>
                                {headLabel.map((headCell) => (
                                    <TableCell
                                        key={headCell.id}
                                        align={headCell.align}
                                        sx={{
                                            fontWeight: '600',
                                            padding: '12px 8px',
                                            whiteSpace: 'nowrap',
                                            width: headCell.width,
                                            color: theme.palette.text.primary,
                                            fontSize: '14px',
                                        }}
                                    >
                                        {headCell.label}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {visibleRows.map(row => (
                                <TableRow
                                    key={row.id}
                                    hover
                                    sx={{
                                        '&:nth-of-type(odd)': {
                                            backgroundColor: theme.palette.grey[50],
                                        },
                                        '&:hover': {
                                            backgroundColor: theme.palette.grey[100],
                                        },
                                    }}
                                >
                                    <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        {row.username}
                                    </TableCell>
                                    <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        {row.org_name}
                                    </TableCell>
                                    <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        {row.msa_doc ? row.msa_doc.split('/').pop() : "Null"}
                                    </TableCell>
                                    <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        {new Date(row.created_date).toLocaleDateString("en-GB")}
                                    </TableCell>
                                    <TableCell align="center" sx={{ padding: '8px' }}>
                                        <StatusIndicator status="Inactive">
                                            Inactive
                                        </StatusIndicator>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredData.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ fontSize: '12px' }}>
                                        No inactive organizations found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    count={filteredData.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    labelRowsPerPage="Rows per page:"
                    sx={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        fontSize: '12px',
                        background: theme.palette.common.white,
                        border: 'none',
                    }}
                    labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
                />
            </Card>
            {isLoading && (
                <div className="loading-popup">
                    <div className="loading-popup-content">
                        <Loader type="box-up" bgColor={'#000b58'} color={'#000b58'} size={100} />
                        <p>Loading...</p>
                    </div>
                </div>
            )}
        </Box>
    );
};

export default InactiveOrganizations;
