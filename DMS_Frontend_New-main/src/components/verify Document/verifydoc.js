import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Tooltip from '@mui/material/Tooltip';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import {
    Box,
    Button,
    Card,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    Typography,
    InputAdornment,
    IconButton,
    useTheme,
    MenuItem,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Select,
    OutlinedInput,
    Popover,
    TableSortLabel,
    FormControl,
    InputLabel,
    CircularProgress,
    TextField,
    DialogContentText,
    Snackbar,
    Alert
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { Filter as FilterIcon, Download, RotateCcw } from 'lucide-react';
import apiServices, { API_URL1 } from '../../ApiServices/ApiServices';
import { useNavigate } from 'react-router-dom';
import styled from '@emotion/styled';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/en';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import Loading from '../Loading';
import InfoIcon from '@mui/icons-material/Info';

// Extend dayjs with plugins
dayjs.extend(customParseFormat);
dayjs.extend(utc);

// Helper function to safely format dates
// Enhanced formatDate function
const formatDate = (date, format = 'DD/MM/YYYY') => {
    if (!date) return 'N/A';

    // If date is already in DD/MM/YYYY format, return as is
    if (typeof date === 'string') {
        // Check if it's already in DD/MM/YYYY format
        const ddMMYYYYRegex = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
        if (ddMMYYYYRegex.test(date)) {
            // Make sure it's properly formatted (2 digits for day/month)
            const [day, month, year] = date.split('/');
            return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
        }
    }

    const parsedDate = dayjs(date);

    if (!parsedDate.isValid()) {
        // Try parsing with different formats
        const formats = [
            'YYYY-MM-DD',
            'DD-MM-YYYY',
            'MM-DD-YYYY',
            'YYYY/MM/DD',
            'DD/MM/YYYY',
            'MM/DD/YYYY',
            'YYYY-MM-DDTHH:mm:ss',
            'YYYY-MM-DDTHH:mm:ss.SSS',
            'YYYY-MM-DDTHH:mm:ss.SSSZ',
            'YYYY-MM-DD HH:mm:ss'
        ];

        for (const fmt of formats) {
            const attemptedParse = dayjs(date, fmt);
            if (attemptedParse.isValid()) {
                return attemptedParse.format(format);
            }
        }

        // Return original if we can't parse it
        return date || 'N/A';
    }

    return parsedDate.format(format);
};

// Helper to parse date for sorting
const parseDate = (date) => {
    if (!date) return new Date(0);

    const parsedDate = dayjs(date);
    if (parsedDate.isValid()) {
        return parsedDate.toDate();
    }

    // Try different formats
    const formats = [
        'YYYY-MM-DD',
        'DD-MM-YYYY',
        'MM-DD-YYYY',
        'YYYY/MM/DD',
        'DD/MM/YYYY',
        'MM/DD/YYYY',
        'YYYY-MM-DDTHH:mm:ss',
        'YYYY-MM-DDTHH:mm:ss.SSS',
        'YYYY-MM-DDTHH:mm:ss.SSSZ'
    ];

    for (const fmt of formats) {
        const attemptedParse = dayjs(date, fmt);
        if (attemptedParse.isValid()) {
            return attemptedParse.toDate();
        }
    }

    return new Date(0);
};

const StatusText = styled('span')(({ status }) => ({
    fontWeight: 'bold',
    padding: '4px 8px',
    borderRadius: '4px',
    display: 'inline-block',
    textAlign: 'left',
    minWidth: '80px',
    backgroundColor:
        status === 'REJECTED' || status === 'Rejected' ? '#ffebee' :
            status === 'APPROVED' || status === 'Approved' ? '#e8f5e9' :
                '#fff3e0',
    color:
        status === 'REJECTED' || status === 'Rejected' ? '#d32f2f' :
            status === 'APPROVED' || status === 'Approved' ? '#2e7d32' :
                '#ffa726',
}));

const StatusIndicator = styled(Box)(({ status }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
    backgroundColor:
        status === 'Approved' || status === 'APPROVED' ? "#E8F5E9" :
            status === 'Rejected' || status === 'REJECTED' ? "#FFEBEE" :
                status === 'Pending' || status === 'PENDING' ? '#FFE082' :
                    '#9E9E9E',
    color:
        status === 'Approved' || status === 'APPROVED' ? "#2E7D32" :
            status === 'Rejected' || status === 'REJECTED' ? "#C62828" :
                status === 'Pending' || status === 'PENDING' ? '#000000' :
                    '#FFFFFF',
    height: '24px',
    minWidth: '80px',
}));

const headLabel = [
    { id: 'declarationNumber', label: 'Declaration Number', align: 'left', width: '25%' },
    { id: 'declarationDate', label: 'Declaration Date', align: 'left', width: '20%' },
    { id: 'documentsCount', label: 'Documents', align: 'left', width: '20%' },
    { id: 'updatedDate', label: 'Updated Date', align: 'left', width: '20%' },
];

function EnhancedTableHead({ order, orderBy, onRequestSort, headCells }) {
    const theme = useTheme();
    const createSortHandler = (property) => (event) => {
        onRequestSort(event, property);
    };

    return (
        <TableHead sx={{ background: theme.palette.grey[100], borderBottom: `1px solid ${theme.palette.divider}` }}>
            <TableRow>
                {headCells.map((headCell) => (
                    <TableCell
                        key={headCell.id}
                        align={headCell.align}
                        sx={{
                            fontWeight: "600",
                            fontSize: "12px",
                            padding: "12px 16px",
                            whiteSpace: "nowrap",
                            width: headCell.width,
                            minWidth: headCell.width,
                            color: theme.palette.text.primary,
                            background: theme.palette.grey[100],
                            borderBottom: `1px solid ${theme.palette.divider}`,
                            "& .MuiTableSortLabel-root": {
                                color: theme.palette.text.primary,
                                "&:hover": { color: theme.palette.primary.main },
                                "&.Mui-active": { color: theme.palette.primary.main },
                            },
                        }}
                    >
                        {headCell.id !== "actions" ? (
                            <TableSortLabel
                                active={orderBy === headCell.id}
                                direction={orderBy === headCell.id ? order : "asc"}
                                onClick={createSortHandler(headCell.id)}
                            >
                                {headCell.label}
                            </TableSortLabel>
                        ) : (
                            headCell.label
                        )}
                    </TableCell>
                ))}
            </TableRow>
        </TableHead>
    );
}

const DocumentApproval = () => {
    const theme = useTheme();
    const navigate = useNavigate();

    // State Management
    const [data, setData] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [groupedData, setGroupedData] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDoc, setFilterDoc] = useState('');
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [totalCount, setTotalCount] = useState(0);
    const [anchorEl, setAnchorEl] = useState(null);
    const [datePickerOpen, setDatePickerOpen] = useState(false);
    const [order, setOrder] = useState('desc');
    const [orderBy, setOrderBy] = useState('latestUpdate');
    const [selectedDate, setSelectedDate] = useState(null);
    const [openPdfDialog, setOpenPdfDialog] = useState(false);
    const [selectedPdfUrl, setSelectedPdfUrl] = useState('');
    const [openGroupDialog, setOpenGroupDialog] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [currentDocumentId, setCurrentDocumentId] = useState(null);
    const [actionMessage, setActionMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [showSearchInfo, setShowSearchInfo] = useState(false);
    const [lastViewedId, setLastViewedId] = useState(null);
    const [selected, setSelected] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [viewedDocuments, setViewedDocuments] = useState(new Set());

    // Refs
    const anchorRef = useRef(null);
    const searchInfoRef = useRef(null);
    const searchTimeoutRef = useRef(null);

    const url = API_URL1;

    // Status Dots Component
    const StatusDotsWithCount = ({ documents }) => {
        if (!documents || !Array.isArray(documents)) {
            return null;
        }

        const statusCounts = documents.reduce((acc, doc) => {
            const status = doc?.status?.toUpperCase() || 'UNKNOWN';
            acc[status] = (acc[status] || 0) + 1;
            return acc;
        }, {});

        return (
            <Box display="flex" alignItems="center" gap={1}>
                {['APPROVED', 'REJECTED', 'PENDING'].map((status) => (
                    statusCounts[status] ? (
                        <Box key={status} display="flex" alignItems="center" gap={0.5}>
                            <Box
                                sx={{
                                    width: '10px',
                                    height: '10px',
                                    borderRadius: '50%',
                                    backgroundColor: status === 'APPROVED' ? '#A5D6A7' :
                                        status === 'REJECTED' ? '#F44336' :
                                            status === 'PENDING' ? '#FFE082' : '#9E9E9E',
                                    boxShadow: '0 0 4px 1px rgba(0,0,0,0.1)'
                                }}
                            />
                            <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
                                {statusCounts[status] || 0}
                            </Typography>
                        </Box>
                    ) : null
                ))}
            </Box>
        );
    };

    // Memoized Row Component
    // Memoized Row Component - UPDATED
    const DeclarationRow = React.memo(({ group }) => (
        <TableRow
            hover
            sx={{
                '&:nth-of-type(odd)': { backgroundColor: theme.palette.grey[50] },
                '&:hover': { backgroundColor: theme.palette.grey[100] },
                cursor: 'pointer'
            }}
        >
            <TableCell
                align="left"
                sx={{
                    fontSize: "12px",
                    padding: "12px 16px",
                    whiteSpace: "normal",
                    wordBreak: "break-word",
                    cursor: 'pointer',
                    color: '#1976d2',
                    textDecoration: 'underline'
                }}
                onClick={() => handleOpenGroupDialog(group)}
            >
                {group.declarationNumber}
            </TableCell>
            <TableCell
                align="left"
                sx={{
                    fontSize: "12px",
                    padding: "12px 16px",
                    whiteSpace: "normal",
                    wordBreak: "break-word"
                }}
                onClick={() => handleOpenGroupDialog(group)}
            >
                {formatDate(group.declarationDate, 'DD/MM/YYYY')} {/* Explicitly specify format */}
            </TableCell>
            <TableCell
                align="center"
                sx={{
                    fontSize: "12px",
                    padding: "12px 16px",
                    whiteSpace: "normal",
                    wordBreak: "break-word"
                }}
                onClick={() => handleOpenGroupDialog(group)}
            >
                <StatusDotsWithCount documents={group.documents} />
            </TableCell>
            <TableCell
                align="left"
                sx={{
                    fontSize: "12px",
                    padding: "12px 16px",
                    whiteSpace: "normal",
                    wordBreak: "break-word"
                }}
                onClick={() => handleOpenGroupDialog(group)}
            >
                {formatDate(group.latestUpdate, 'DD/MM/YYYY')} {/* Format updated date too */}
            </TableCell>
        </TableRow>
    ));

    // Fetch Declaration Documents - NEW API
    const fetchDeclarationDocumentList = async () => {
        try {
            setLoading(true);

            const res = await apiServices.getDeclarationDocumentList();

            // Handle different possible response structures
            const responseData = res?.data?.results || res?.results || res?.data || [];

            console.log("API Response structure:", res);
            console.log("Extracted data:", responseData);

            if (!Array.isArray(responseData)) {
                console.error("Expected array but got:", responseData);
                setLoading(false);
                return [];
            }

            // Single-pass transform + grouping
            const grouped = {};

            responseData.forEach((item, index) => {
                const key = item.declaration_number || item.id;

                if (!grouped[key]) {
                    grouped[key] = {
                        declarationNumber: key,
                        declarationDate: item.declaration_date,
                        documents: [],
                        latestUpdate: item.updated_date || item.updated_at,
                    };
                }

                // Create synthetic documents from counts with proper status format
                const completed = Number(item.documents?.completed || 0);
                const pending = Number(item.documents?.pending || 0);
                const rejected = Number(item.documents?.rejected || 0);

                // Add completed documents
                for (let i = 0; i < completed; i++) {
                    grouped[key].documents.push({
                        id: `${key}-${index}-completed-${i}`,
                        declarationNumber: key,
                        fileName: `${key}_completed_${i + 1}.pdf`,
                        status: "Approved", // Use the format expected by the UI
                        updatedDate: item.updated_date || item.updated_at,
                        documentType: "Declaration Document",
                        versionId: `${key}-v${i + 1}`,
                        filePath: "",
                    });
                }

                // Add pending documents
                for (let i = 0; i < pending; i++) {
                    grouped[key].documents.push({
                        id: `${key}-${index}-pending-${i}`,
                        declarationNumber: key,
                        fileName: `${key}_pending_${i + 1}.pdf`,
                        status: "Pending", // Use the format expected by the UI
                        updatedDate: item.updated_date || item.updated_at,
                        documentType: "Declaration Document",
                        versionId: `${key}-v${completed + i + 1}`,
                        filePath: "",
                    });
                }

                // Add rejected documents
                for (let i = 0; i < rejected; i++) {
                    grouped[key].documents.push({
                        id: `${key}-${index}-rejected-${i}`,
                        declarationNumber: key,
                        fileName: `${key}_rejected_${i + 1}.pdf`,
                        status: "Rejected", // Use the format expected by the UI
                        updatedDate: item.updated_date || item.updated_at,
                        documentType: "Declaration Document",
                        versionId: `${key}-v${completed + pending + i + 1}`,
                        filePath: "",
                        rejectionReason: item.rejection_reason || "No reason provided",
                    });
                }

                // Update latestUpdate if newer
                const updateDate = item.updated_date || item.updated_at;
                if (updateDate && parseDate(updateDate) > parseDate(grouped[key].latestUpdate)) {
                    grouped[key].latestUpdate = updateDate;
                }
            });

            const groupedArray = Object.values(grouped).sort(
                (a, b) => parseDate(b.latestUpdate) - parseDate(a.latestUpdate)
            );

            setLoading(false);
            return groupedArray;

        } catch (error) {
            console.error("Error fetching declaration document list:", error);
            setErrorMessage("Error fetching declaration documents. Please try again.");
            setTimeout(() => setErrorMessage(""), 5000);
            setLoading(false);
            return [];
        }
    };

    // For backwards compatibility - keep the old fetchDocuments function
    const fetchDocuments = async () => {
        const data = await fetchDeclarationDocumentList();
        setGroupedData(data);
        setFilteredData(data);
    };

    // Initial data load
    useEffect(() => {
        fetchDocuments();
    }, []);

    // Handle opening group dialog
    const handleOpenGroupDialog = async (group) => {
        try {
            setIsLoading(true);

            // Always fetch real documents from the API for approval actions
            const response = await apiServices.getDeclarationDocuments(group.declarationNumber);

            if (response?.data?.documents && Array.isArray(response.data.documents)) {
                const detailedDocuments = response.data.documents.map((doc) => ({
                    id: doc.document_id || doc.id, // Real document ID
                    declarationNumber: group.declarationNumber,
                    fileName: doc.file_name || doc.fileName || `${group.declarationNumber}_${doc.document_type || 'document'}.pdf`,
                    status: doc.status || 'Pending',
                    assignedTo: doc.assigned_to,
                    documentType: doc.document_type || 'Declaration Document',
                    filePath: doc.file_url || doc.file_path,
                    versionId: doc.version_id || doc.current_version?.id || doc.id,
                    documentId: doc.document_id || doc.id,
                    rejectionReason: doc.rejection_reason || doc.comments || "",
                    updatedDate: doc.updated_at || doc.updated_date,
                }));

                const enhancedGroup = {
                    ...group,
                    documents: detailedDocuments
                };

                setSelectedGroup(enhancedGroup);
                setOpenGroupDialog(true);
            } else {
                // If API fails, show error and don't open dialog
                setErrorMessage('Unable to fetch document details. Please try again.');
                setTimeout(() => setErrorMessage(""), 3000);
            }
        } catch (error) {
            console.error('Error fetching declaration documents:', error);
            setErrorMessage('Unable to fetch document details. Please try again.');
            setTimeout(() => setErrorMessage(""), 3000);
        } finally {
            setIsLoading(false);
        }
    };


    const handleCloseGroupDialog = () => {
        setOpenGroupDialog(false);
        setSelectedGroup(null);
    };

    // Sorting with proper date handling
    const handleRequestSort = (event, property) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const sortData = (dataToSort, order, orderBy) => {
        return [...dataToSort].sort((a, b) => {
            // Helper function to parse dates safely
            const parseDate = (dateStr) => {
                if (!dateStr) return new Date(0);
                try {
                    // Handle DD/MM/YYYY format
                    if (dateStr.includes('/')) {
                        const [day, month, year] = dateStr.split('/');
                        return new Date(year, month - 1, day);
                    }
                    // Handle ISO format or other formats
                    return new Date(dateStr);
                } catch {
                    return new Date(0);
                }
            };

            let aValue, bValue;

            switch (orderBy) {
                case 'declarationNumber':
                    aValue = a.declarationNumber || '';
                    bValue = b.declarationNumber || '';
                    return order === 'asc'
                        ? aValue.localeCompare(bValue)
                        : bValue.localeCompare(aValue);

                case 'updatedDate':
                    aValue = parseDate(a.latestUpdate).getTime();
                    bValue = parseDate(b.latestUpdate).getTime();
                    return order === 'desc' ? aValue - bValue : bValue - aValue;

                case 'declarationDate':
                    aValue = parseDate(a.declarationDate).getTime();
                    bValue = parseDate(b.declarationDate).getTime();
                    return order === 'desc' ? aValue - bValue : bValue - aValue;

                case 'assignedUser':
                    aValue = a.assignedTo || '';
                    bValue = b.assignedTo || '';
                    return order === 'asc'
                        ? aValue.localeCompare(bValue)
                        : bValue.localeCompare(aValue);

                case 'documentsCount':
                    aValue = a.documents?.length || 0;
                    bValue = b.documents?.length || 0;
                    return order === 'asc' ? aValue - bValue : bValue - aValue;

                default:
                    return 0;
            }
        });
    };

    // Search handling
    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchTerm(value);
        setSelectedDate(null);
        setCurrentPage(0);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            setSelected([]);
        }, 300);
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        setSelectedDate(null);
        setSelected([]);
        setFilterDoc('');
        setCurrentPage(0);
    };

    const handleDateChange = (date) => {
        // If user clears or the value is invalid, clear the filter
        if (!date || !dayjs(date).isValid()) {
            setSelectedDate(null);
            setSearchTerm('');
            setCurrentPage(0);
            return;
        }

        setSelectedDate(date);
        setSearchTerm('');
        setCurrentPage(0);
    };

    // Enhanced filter data with better date handling
    useEffect(() => {
        if (!searchTerm && !filterDoc && !selectedDate) {
            setFilteredData(groupedData);
            return;
        }

        const filtered = groupedData.filter((item) => {
            // Text search - check multiple fields
            if (searchTerm) {
                const searchLower = searchTerm.toLowerCase();

                const formattedUpdatedDate = item.latestUpdate
                    ? dayjs(item.latestUpdate).format('DD/MM/YYYY').toLowerCase()
                    : '';

                const formattedDeclarationDate = item.declarationDate
                    ? dayjs(item.declarationDate).format('DD/MM/YYYY').toLowerCase()
                    : '';

                const matchesSearch =
                    (item.declarationNumber && item.declarationNumber.toLowerCase().includes(searchLower)) ||
                    formattedUpdatedDate.includes(searchLower) ||
                    formattedDeclarationDate.includes(searchLower) ||
                    (item.documentType && item.documentType.toLowerCase().includes(searchLower));

                if (!matchesSearch) return false;
            }

            // Filter by document type
            if (filterDoc && item.documentType !== filterDoc) return false;

            // Date filter - compare date parts only (ignore time)
            if (selectedDate) {
                // Parse item date - try to handle it as DD/MM/YYYY first since that's the display format
                let itemDate;
                if (item.declarationDate && item.declarationDate.includes('/')) {
                    // If date contains /, assume it's DD/MM/YYYY format
                    itemDate = dayjs(item.declarationDate, 'DD/MM/YYYY');
                } else {
                    // Otherwise use standard parsing
                    itemDate = dayjs(item.declarationDate);
                }

                const filterDate = dayjs(selectedDate);

                // Compare using YYYY-MM-DD format to avoid ambiguity
                const itemDateString = itemDate.isValid() ? itemDate.format('YYYY-MM-DD') : '';
                const filterDateString = filterDate.isValid() ? filterDate.format('YYYY-MM-DD') : '';

                if (!itemDateString || !filterDateString || itemDateString !== filterDateString) return false;
            }

            return true;
        });

        setFilteredData(filtered);
        setCurrentPage(0);
    }, [groupedData, searchTerm, filterDoc, selectedDate]);

    const sortedData = useMemo(() => {
        return sortData(filteredData, order, orderBy);
    }, [filteredData, order, orderBy]);

    // Pagination
    const handleChangePage = (event, newPage) => {
        setCurrentPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setCurrentPage(0);
    };

    const visibleRows = useMemo(() => {
        return sortedData.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage);
    }, [sortedData, currentPage, rowsPerPage]);

    // PDF handling - Updated to track viewed documents
    const handleOpenPdf = async (declarationNumber, versionId, documentId) => {
        if (!declarationNumber || !versionId) {
            setErrorMessage("Invalid document reference.");
            setTimeout(() => setErrorMessage(""), 3000);
            return;
        }

        try {
            const secureUrl = `${url.replace(/\/+$/, '')}/api/declaration-documents/${encodeURIComponent(
                declarationNumber
            )}/view-secure-pdf/${versionId}/`;

            const response = await fetch(secureUrl, {
                method: "GET",
                headers: {
                    Authorization: `Token ${localStorage.getItem("token")}`,
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            if (blob.type === "application/pdf" || blob.type.startsWith("image/")) {
                window.open(blobUrl, '_blank', 'noopener,noreferrer');

                // Mark this document as viewed
                if (documentId) {
                    setViewedDocuments(prev => new Set([...prev, documentId]));
                }
            } else {
                throw new Error(`Unsupported file type: ${blob.type}`);
            }
        } catch (error) {
            console.error("Failed to load document:", error);
            setErrorMessage(`Unable to preview this document: ${error.message}`);
            setTimeout(() => setErrorMessage(""), 5000);
        }
    };

    const handleViewAllDocuments = async (group) => {
        if (!group || !Array.isArray(group.documents) || group.documents.length === 0) {
            setSnackbar({ open: true, message: "No documents to view.", severity: 'warning' });
            return;
        }

        try {
            setIsLoading(true);
            setActionMessage(`Loading documents...`);

            // If documents don't have real IDs, fetch them first
            let documentsToView = group.documents;

            if (group.documents[0]?.id?.includes('-pending-') ||
                group.documents[0]?.id?.includes('-completed-') ||
                group.documents[0]?.id?.includes('-rejected-')) {

                // Fetch real documents
                const response = await apiServices.getDeclarationDocuments(group.declarationNumber);
                if (response?.data?.documents) {
                    documentsToView = response.data.documents.map(doc => ({
                        ...doc,
                        declarationNumber: group.declarationNumber,
                        versionId: doc.version_id || doc.current_version?.id || doc.id,
                        documentId: doc.document_id || doc.id
                    }));
                }
            }

            const fetchPromises = documentsToView.map(async (doc) => {
                if (!doc || !doc.declarationNumber || !doc.versionId) {
                    console.error("Missing declarationNumber or versionId for a document.");
                    return null;
                }

                try {
                    const secureUrl = `${url.replace(/\/+$/, '')}/api/declaration-documents/${encodeURIComponent(
                        doc.declarationNumber
                    )}/view-secure-pdf/${doc.versionId}/`;

                    const response = await fetch(secureUrl, {
                        method: 'GET',
                        headers: { Authorization: `Token ${localStorage.getItem('token')}` },
                    });

                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }

                    const blob = await response.blob();

                    // Mark this document as viewed
                    if (doc.id || doc.documentId) {
                        setViewedDocuments(prev => new Set([...prev, doc.id || doc.documentId]));
                    }

                    return URL.createObjectURL(blob);
                } catch (error) {
                    console.error(`Error opening document:`, error);
                    return null;
                }
            });

            const blobUrls = await Promise.all(fetchPromises);

            blobUrls.forEach((blobUrl, index) => {
                if (blobUrl) {
                    setTimeout(() => window.open(blobUrl, '_blank', 'noopener,noreferrer'), index * 100);
                }
            });

            const successCount = blobUrls.filter(Boolean).length;
            setActionMessage(`Successfully opened ${successCount} document(s)!`);
            setTimeout(() => setActionMessage(''), 3000);
        } catch (error) {
            console.error("Error in handleViewAllDocuments:", error);
            setErrorMessage('Failed to open some documents');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };


    // Approval handling - matching old code format
    const handleApproval = async (documentId, newStatus) => {
        // Check if this is a synthetic ID
        if (documentId.includes('-pending-') || documentId.includes('-completed-') || documentId.includes('-rejected-')) {
            setErrorMessage('Invalid document ID. Please refresh and try again.');
            setTimeout(() => setErrorMessage(''), 3000);
            return;
        }

        setActionMessage('');
        setIsLoading(true);

        try {
            console.log('Approval:', documentId, newStatus);

            // Call API with the format expected by the backend
            await apiServices.verifyDocument(documentId, {
                approval_status: newStatus
            });

            setActionMessage(`Document ${documentId} has been ${newStatus}`);
            setTimeout(() => setActionMessage(''), 3000);

            // Update local state
            setSelectedGroup((prev) => {
                if (!prev) return prev;
                const updatedDocs = prev.documents.map((doc) =>
                    doc.id === documentId
                        ? { ...doc, status: newStatus }
                        : doc
                );
                return { ...prev, documents: updatedDocs };
            });

            // Refresh data
            fetchDocuments();

        } catch (error) {
            console.error('Error during approval/rejection:', error);
            setErrorMessage('There was an error processing your request.');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };
    const handleRejectSubmit = async () => {
        if (!currentDocumentId) return;

        try {
            setIsLoading(true);

            // Call API to reject
            await apiServices.verifyDocument(currentDocumentId, {
                approval_status: "Rejected",
                comments: rejectionReason,
            });

            // Update local state
            setSelectedGroup((prev) => {
                if (!prev) return prev;
                const updatedDocs = prev.documents.map((doc) =>
                    doc.id === currentDocumentId
                        ? { ...doc, status: "Rejected", rejectionReason: rejectionReason }
                        : doc
                );
                return { ...prev, documents: updatedDocs };
            });

            // Update main data state
            setData((prevData) =>
                prevData.map((doc) =>
                    doc.id === currentDocumentId
                        ? { ...doc, status: "Rejected", rejectionReason: rejectionReason }
                        : doc
                )
            );

            // Close dialog & reset
            setIsRejectDialogOpen(false);
            setRejectionReason("");
            setCurrentDocumentId(null);

            setActionMessage("Document rejected successfully");
            setTimeout(() => setActionMessage(""), 3000);

            // Refresh data
            fetchDocuments();

        } catch (error) {
            console.error(error);
            setErrorMessage("Failed to reject the document");
            setTimeout(() => setErrorMessage(""), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const openRejectDialog = (documentId) => {
        setCurrentDocumentId(documentId);
        setRejectionReason('');
        setIsRejectDialogOpen(true);
    };

    const closeRejectDialog = () => {
        setIsRejectDialogOpen(false);
        setRejectionReason('');
        setCurrentDocumentId(null);
    };

    // Download handling
    const handleDownload = async (declarationNumber, versionId, fileName) => {
        try {
            const token = localStorage.getItem("token");
            const secureUrl = `${url.replace(/\/+$/, '')}/api/declaration-documents/${encodeURIComponent(
                declarationNumber
            )}/view-secure-pdf/${versionId}/`;

            const response = await fetch(secureUrl, {
                method: "GET",
                headers: {
                    Authorization: `Token ${token}`,
                },
            });

            if (!response.ok) throw new Error("Failed to fetch file");

            const blob = await response.blob();
            saveAs(blob, fileName || "document.pdf");

            setSnackbar({ open: true, message: `"${fileName}" downloaded successfully!`, severity: "success" });
        } catch (error) {
            console.error("Error downloading file:", error);
            setSnackbar({ open: true, message: "Failed to download file.", severity: "error" });
        }
    };

    // Close snackbar
    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    const uniqueDocumentTypes = useMemo(() => {
        return [...new Set(data.map(doc => doc.documentType))].filter(Boolean);
    }, [data]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchInfoRef.current && !searchInfoRef.current.contains(event.target)) {
                setShowSearchInfo(false);
            }
        };

        if (showSearchInfo) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showSearchInfo]);

    return (
        <Box sx={{
            zIndex: 0,
            padding: "20px",
            position: "relative",
            top: "70px",
            width: '100%',
            fontSize: '12px',
            paddingRight: '50px',
            boxSizing: 'border-box'
        }}>
            <Loading
                loading={loading}
                onFinish={() => console.log("Loading finished")}
            />

            <Box sx={{
                zIndex: 0,
                display: "flex",
                flexDirection: "column",
                gap: 2,
                marginTop: "0px",
                padding: "10px 20px",
                border: "1px solid #ccc",
                borderRadius: "10px",
                backgroundColor: "#fafafa",
                my: 2,
                width: "100%",
                boxSizing: "border-box"
            }}>
                <Typography color="text.primary" sx={{ fontWeight: 550 }}>
                    Documents
                </Typography>
            </Box>

            {actionMessage && (
                <Box sx={{
                    backgroundColor: '#e8f5e9',
                    color: '#2e7d32',
                    px: 2,
                    py: 1,
                    borderRadius: 1,
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center'
                }}>
                    <CheckCircleIcon sx={{ mr: 1 }} />
                    {actionMessage}
                </Box>
            )}

            {errorMessage && (
                <Box sx={{
                    backgroundColor: '#ffebee',
                    color: '#d32f2f',
                    px: 2,
                    py: 1,
                    borderRadius: 1,
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center'
                }}>
                    <CancelIcon sx={{ mr: 1 }} />
                    {errorMessage}
                </Box>
            )}

            <Card sx={{
                width: '100%',
                minWidth: 600,
                p: 2,
                backgroundColor: theme.palette.background.paper,
                boxShadow: '0px 3px 5px rgba(0, 0, 0, 0.1)',
                borderRadius: '8px',
                border: `1px solid ${theme.palette.divider}`,
                background: theme.palette.grey[50],
                mx: 'auto',
                boxSizing: 'border-box'
            }}>
                {isLoading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                        <CircularProgress />
                    </Box>
                )}

                {!isLoading && (
                    <>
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
                                        setCurrentPage(0);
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

                                            <DatePicker
                                                open={datePickerOpen}
                                                onClose={() => setDatePickerOpen(false)}
                                                value={selectedDate}
                                                onChange={(newValue) => {
                                                    setSelectedDate(newValue);
                                                    setSearchTerm("");
                                                    setCurrentPage(0);
                                                    setDatePickerOpen(false);
                                                }}
                                                slotProps={{
                                                    textField: { sx: { display: "none" } },
                                                    popper: {
                                                        placement: "bottom-end",
                                                        modifiers: [
                                                            {
                                                                name: "offset",
                                                                options: {
                                                                    offset: [100, 150],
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

                        <Box sx={{ height: '16px' }} />

                        <TableContainer sx={{
                            width: "100%",
                            maxHeight: "327px",
                            overflowY: "auto",
                            overflowX: "auto",
                        }}>
                            <Table size="small" sx={{ minWidth: "100%", tableLayout: "fixed" }}>
                                <EnhancedTableHead
                                    order={order}
                                    orderBy={orderBy}
                                    onRequestSort={handleRequestSort}
                                    headCells={headLabel}
                                />
                                <TableBody>
                                    {visibleRows.length > 0 ? (
                                        visibleRows.map((group) => (
                                            <DeclarationRow
                                                key={group.declarationNumber}
                                                group={group}
                                            />
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={headLabel.length} align="center" sx={{ fontSize: "12px", py: 4 }}>
                                                <Typography variant="body2" color="text.secondary">
                                                    No documents found
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <TablePagination
                            rowsPerPageOptions={[5, 10, 25]}
                            component="div"
                            count={filteredData.length}
                            rowsPerPage={rowsPerPage}
                            page={currentPage}
                            onPageChange={handleChangePage}
                            onRowsPerPageChange={handleChangeRowsPerPage}
                            sx={{
                                fontSize: "12px",
                                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                                    fontSize: "12px"
                                },
                            }}
                        />
                    </>
                )}
            </Card>

            {/* Group Dialog */}
            <Dialog
                open={openGroupDialog}
                onClose={handleCloseGroupDialog}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        maxHeight: '60vh',
                        minHeight: '300px',
                        display: 'flex',
                        flexDirection: 'column',
                    }
                }}
            >
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold' }}>
                    <span>Documents for Declaration: {selectedGroup?.declarationNumber}</span>
                    <Button
                        variant="contained"
                        size="small"
                        onClick={() => handleViewAllDocuments(selectedGroup)}
                        sx={{ fontSize: "12px", textTransform: "none", mr: 1 }}
                    >
                        📂 View All
                    </Button>
                </DialogTitle>
                <DialogContent>
                    {selectedGroup && (
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>File Name</TableCell>
                                        <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Document Type</TableCell>
                                        <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Status</TableCell>
                                        <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {selectedGroup.documents.map((doc) => (
                                        <TableRow key={doc.id}>
                                            <TableCell sx={{ fontSize: '12px' }}>
                                                {doc.fileName}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '12px' }}>{doc.documentType}</TableCell>
                                            <TableCell sx={{ fontSize: "12px" }}>
                                                <Box display="flex" alignItems="center" gap={1}>
                                                    <StatusIndicator status={doc.status}>
                                                        {doc.status}
                                                    </StatusIndicator>
                                                    {doc.status === "Rejected" && (
                                                        <Tooltip
                                                            title={
                                                                <Box sx={{ p: 1 }}>
                                                                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                                                        Rejection Details
                                                                    </Typography>
                                                                    <Typography variant="caption">Reason:</Typography>
                                                                    <Typography variant="body2">
                                                                        {doc.rejectionReason || "No reason provided"}
                                                                    </Typography>
                                                                </Box>
                                                            }
                                                            arrow
                                                            placement="top"
                                                        >
                                                            <ErrorOutlineIcon
                                                                fontSize="small"
                                                                sx={{
                                                                    color: "#d32f2f",
                                                                    bgcolor: "#fff",
                                                                    borderRadius: "50%",
                                                                    padding: "3px",
                                                                    cursor: "pointer",
                                                                }}
                                                            />
                                                        </Tooltip>
                                                    )}
                                                </Box>
                                            </TableCell>
                                            <TableCell>
                                                <Box display="flex" gap={1}>
                                                    <IconButton
                                                        color="primary"
                                                        onClick={() => handleOpenPdf(doc.declarationNumber, doc.versionId, doc.id)}
                                                        size="small"
                                                        sx={{
                                                            color: theme.palette.primary.main,
                                                            '&:hover': {
                                                                backgroundColor: theme.palette.primary.light,
                                                            },
                                                        }}
                                                    >
                                                        <SearchIcon fontSize="small" />
                                                    </IconButton>
                                                    <Tooltip title="Download">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleDownload(doc.declarationNumber, doc.versionId, doc.fileName)}
                                                            sx={{
                                                                color: theme.palette.success.main,
                                                                '&:hover': { backgroundColor: theme.palette.success.light }
                                                            }}
                                                        >
                                                            <Download size={16} />
                                                        </IconButton>
                                                    </Tooltip>
                                                    {doc.status === 'Pending' && (
                                                        <>
                                                            <Tooltip title={!viewedDocuments.has(doc.id) ? "View document first to enable approval" : "Approve document"}>
                                                                <span>
                                                                    <IconButton
                                                                        color="success"
                                                                        onClick={() => handleApproval(doc.id, 'Approved')}
                                                                        size="small"
                                                                        disabled={isLoading || !viewedDocuments.has(doc.id)}
                                                                        sx={{
                                                                            '&.Mui-disabled': {
                                                                                color: theme.palette.grey[400],
                                                                                backgroundColor: theme.palette.grey[100],
                                                                            },
                                                                            color: viewedDocuments.has(doc.id) ? theme.palette.success.main : theme.palette.grey[400],
                                                                        }}
                                                                    >
                                                                        <CheckCircleIcon fontSize="small" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title={!viewedDocuments.has(doc.id) ? "View document first to enable rejection" : "Reject document"}>
                                                                <span>
                                                                    <IconButton
                                                                        color="error"
                                                                        onClick={() => openRejectDialog(doc.id)}
                                                                        size="small"
                                                                        disabled={isLoading || !viewedDocuments.has(doc.id)}
                                                                        sx={{
                                                                            '&.Mui-disabled': {
                                                                                color: theme.palette.grey[400],
                                                                                backgroundColor: theme.palette.grey[100],
                                                                            },
                                                                            color: viewedDocuments.has(doc.id) ? theme.palette.error.main : theme.palette.grey[400],
                                                                        }}
                                                                    >
                                                                        <CancelIcon fontSize="small" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                        </>
                                                    )}
                                                </Box>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={handleCloseGroupDialog}
                        sx={{ fontSize: '12px' }}
                    >
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Rejection Dialog */}
            <Dialog open={isRejectDialogOpen} onClose={closeRejectDialog} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ fontSize: '14px' }}>Reject Document</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ fontSize: '12px', mb: 2 }}>
                        Please provide a reason for rejecting this document:
                    </DialogContentText>
                    <TextField
                        autoFocus
                        margin="dense"
                        id="rejectionReason"
                        label="Rejection Reason"
                        type="text"
                        fullWidth
                        variant="outlined"
                        multiline
                        rows={4}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        sx={{ fontSize: '12px' }}
                        placeholder="Enter the reason for rejection..."
                    />
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={closeRejectDialog}
                        sx={{ fontSize: '12px' }}
                        disabled={isLoading}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => handleRejectSubmit()}
                        color="error"
                        disabled={!rejectionReason?.trim() || isLoading}
                        sx={{ fontSize: '12px' }}
                    >
                        {isLoading ? 'Processing...' : 'Submit Rejection'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Snackbar for notifications */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            >
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default DocumentApproval;