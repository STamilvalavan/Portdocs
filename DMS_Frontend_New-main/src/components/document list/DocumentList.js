import React, { useState, useEffect, useCallback, useMemo, useRef, useContext } from 'react';
import axios from 'axios';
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
    DialogActions,
    useTheme,
    MenuItem,
    Dialog,
    DialogContent,
    DialogTitle,
    Select,
    OutlinedInput,
    Popover,
    TableSortLabel,
    Checkbox,
    FormControl,
    InputLabel,
    CircularProgress,
    styled,
    Snackbar,
    Alert,
    Backdrop,
    Fade,
    Paper,
    Divider
} from '@mui/material';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import InfoIcon from '@mui/icons-material/Info';
import SearchIcon from '@mui/icons-material/Search';
import { Download } from 'lucide-react';
import apiServices, { API_URL, API_URL1 } from '../../ApiServices/ApiServices';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import authService from "../../ApiServices/ApiServices";
import { NotificationContext } from '../../contexts/NotificationContext';
import 'dayjs/locale/en';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { saveAs } from 'file-saver';
import CloseIcon from '@mui/icons-material/Close';
import { Chip } from "@mui/material";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import Loading from '../Loading';
import CancelIcon from "@mui/icons-material/Cancel";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';

// Define user roles for consistent access control
const ROLES = {
    ADMIN: "ADMIN",
    PRODUCT_ADMIN: "PRODUCT_ADMIN",
    VIEWER: "VIEWER",
    PRODUCT_OWNER: "PRODUCT_OWNER",
    UPLOADER: "UPLOADER",
    REVIEWER: "REVIEWER"
};

// Styled component for status indicators
const StatusIndicator = styled(Box)(({ status }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',

    backgroundColor:
        status === 'APPROVED' ? "#E8F5E9" :     // light green
            status === 'REJECTED' ? "#FFEBEE" :     // red
                status === 'PENDING' ? '#FFE082' :     // yellow
                    '#9E9E9E',      // grey

    color:
        status === 'APPROVED' ? "#2E7D32" :     // dark green font
            status === 'REJECTED' ? "#C62828" :     // white font for red bg
                status === 'PENDING' ? '#000000' :     // black font for yellow bg
                    '#FFFFFF',
    height: '40px',
    minWidth: '100px',
}));

// Component to display status dots with counts for grouped documents
const StatusDotsWithCount = ({ documents }) => {
    const statusCounts = documents.reduce((acc, doc) => {
        const status = doc.status.toUpperCase();
        acc[status] = (acc[status] || 0) + 1;
        return acc;
    }, {
        APPROVED: 0,
        REJECTED: 0,
        PENDING: 0
    });

    const presentStatuses = ['APPROVED', 'REJECTED', 'PENDING'].filter(status =>
        statusCounts[status] > 0
    );

    return (
        <Box display="flex" alignItems="center" gap={1} sx={{ width: '100%', minWidth: '60px', maxWidth: '100%', justifyContent: 'flex-start', overflow: 'hidden' }}>
            {presentStatuses.map((status) => (
                <Box key={status} display="flex" alignItems="center" gap={0.5} sx={{ minWidth: '32px' }}>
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
                    <Typography variant="caption" sx={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {statusCounts[status] || 0}
                    </Typography>
                </Box>
            ))}

            {presentStatuses.length === 0 && (
                <Typography variant="caption" sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                    No docs
                </Typography>
            )}
        </Box>
    );
};

// Table header labels and their properties
const headLabel = [
    { id: 'declarationNumber', label: 'Declaration Number', align: 'left', width: '200' },
    { id: 'declarationDate', label: 'Declaration Date', align: 'left', width: '150' },
    { id: 'documentsCount', label: 'Documents', align: 'left', width: '150' },
    { id: 'assignedUser', label: 'Assigned To', align: 'left', width: '200' },
    { id: 'updatedDate', label: 'Updated Date', align: 'left', width: '200' },
];

const EnhancedTableHead = ({ order, orderBy, onRequestSort, headCells, numSelected, filteredDataLength, onSelectAllClick }) => {
    const theme = useTheme();

    const createSortHandler = (property) => (event) => {
        onRequestSort(event, property);
    };

    return (
        <TableHead sx={{
            background: theme.palette.grey[100],
            borderBottom: `1px solid ${theme.palette.divider}`
        }}>
            <TableRow>
                <TableCell padding="checkbox" sx={{
                    background: theme.palette.grey[100],
                    width: '5%',
                    minWidth: '50px'
                }}>
                    <Checkbox
                        indeterminate={numSelected > 0 && numSelected < filteredDataLength}
                        checked={filteredDataLength > 0 && numSelected === filteredDataLength}
                        onChange={onSelectAllClick}
                        inputProps={{ 'aria-label': 'select all documents' }}
                        sx={{
                            color: theme.palette.grey[600],
                            '&.Mui-checked': {
                                color: theme.palette.primary.main,
                            },
                        }}
                    />
                </TableCell>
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
};

// Main DocumentList component
const DocumentList = (doc) => {
    const [data, setData] = useState([]);
    const [groupedData, setGroupedData] = useState([]);
    const [role, setRole] = useState("VIEWER");
    const isClientAdmin = role === ROLES.ADMIN;
    const [searchTerm, setSearchTerm] = useState('');
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const theme = useTheme(); // Get theme here
    const navigate = useNavigate();
    const url = API_URL1;
    const [order, setOrder] = useState('asc');
    const [orderBy, setOrderBy] = useState('updatedDate');
    const [selected, setSelected] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);
    const [openGroupDialog, setOpenGroupDialog] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [reviewers, setReviewers] = useState([]);
    const [assignedUsers, setAssignedUsers] = useState({});
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [showSelectedAssignModal, setShowSelectedAssignModal] = useState(false);
    const [selectedReviewer, setSelectedReviewer] = useState('');
    const [selectedReviewerForSelected, setSelectedReviewerForSelected] = useState('');
    const [loadingAssignments, setLoadingAssignments] = useState({});
    const [loadingDeclarationAssignments, setLoadingDeclarationAssignments] = useState({});
    const [userNames, setUserNames] = useState({});
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const anchorRef = useRef(null);
    const [anchorEl, setAnchorEl] = useState(null);
    const [extraData, setExtraData] = useState(null);
    const [datePickerOpen, setDatePickerOpen] = React.useState(false);
    const [loading, setLoading] = useState(true);
    const notificationCtx = useContext(NotificationContext);
    const fetchNotifications = notificationCtx?.fetchNotifications;
    const addNotification = notificationCtx?.addNotification;
    const showSnackbar = notificationCtx?.showSnackbar;

    // New state for confirmation modal
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [confirmationData, setConfirmationData] = useState({
        type: '', // 'declaration' or 'document'
        title: '',
        message: '',
        reviewerId: '',
        reviewerName: '',
        declarationNumber: '',
        docId: '',
        callback: null
    });

    // Helper function to get reviewer name by ID
    const getReviewerNameById = (reviewerId) => {
        const reviewer = reviewers.find(r => r.id === reviewerId);
        return reviewer ? reviewer.name : '-';
    };

    const handleCalendarClick = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value.toLowerCase());
        setSelected([]);
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        setSelectedDate(null);
        setSelected([]);
    };

    const handleBackupClick = () => {
        navigate('/backup');
    };

    const open = Boolean(anchorEl);
    const id = open ? 'date-picker-popover' : undefined;

    const fetchDeclarationDocumentList = async () => {
        try {
            setLoading(true);
            const response = await apiServices.getDeclarationDocumentList();

            if (response.data && Array.isArray(response.data.results)) {
                const transformedData = response.data.results.map((item, index) => {
                    const totalDocuments = item.documents.completed + item.documents.pending + item.documents.rejected;
                    const documents = [];

                    for (let i = 0; i < item.documents.completed; i++) {
                        documents.push({
                            id: `${item.declaration_number}-${index}-c${i}`,
                            declarationNumber: item.declaration_number,
                            fileName: `${item.declaration_number}_completed_${i + 1}.pdf`,
                            status: 'APPROVED',
                            assignedTo: item.assigned_to,
                            updatedDate: item.updated_date,
                            documentType: 'Declaration Document',
                            versionId: `${item.declaration_number}-${index}-c${i}`,
                            filePath: '',
                            assignedUserId: null
                        });
                    }

                    for (let i = 0; i < item.documents.pending; i++) {
                        documents.push({
                            id: `${item.declaration_number}-${index}-p${i}`,
                            declarationNumber: item.declaration_number,
                            fileName: `${item.declaration_number}_pending_${i + 1}.pdf`,
                            status: 'PENDING',
                            assignedTo: item.assigned_to,
                            updatedDate: item.updated_date,
                            documentType: 'Declaration Document',
                            versionId: `${item.declaration_number}-${index}-p${i}`,
                            filePath: '',
                            assignedUserId: null
                        });
                    }

                    for (let i = 0; i < item.documents.rejected; i++) {
                        documents.push({
                            id: `${item.declaration_number}-${index}-r${i}`,
                            declarationNumber: item.declaration_number,
                            fileName: `${item.declaration_number}_rejected_${i + 1}.pdf`,
                            status: 'REJECTED',
                            assignedTo: item.assigned_to,
                            updatedDate: item.updated_date,
                            documentType: 'Declaration Document',
                            versionId: `${item.declaration_number}-${index}-r${i}`,
                            filePath: '',
                            assignedUserId: null
                        });
                    }

                    return {
                        declarationNumber: item.declaration_number,
                        declarationDate: item.declaration_date,
                        documents: documents,
                        latestUpdate: item.updated_date,
                        assignedTo: item.assigned_to,
                        assignedUserId: null
                    };
                });

                setLoading(false);
                return transformedData;
            } else {
                console.error('Expected results array but got:', response.data);
                setLoading(false);
                return [];
            }
        } catch (error) {
            console.error('Error fetching declaration document list:', error);
            setLoading(false);
            setSnackbar({
                open: true,
                message: 'Error fetching declaration documents',
                severity: 'error'
            });
            return [];
        }
    };

    // useEffect hook for initial data fetching and role determination
    useEffect(() => {
        const fetchDetails = async () => {
            try {
                const details_data = await authService.details();
                const email = details_data.details[1]?.email || details_data.details[5]?.email;
                const name = details_data.type === "User"
                    ? details_data.details[1]?.first_name
                    : details_data.details[5]?.first_name;
                const company_name = details_data.type === "User"
                    ? details_data.details[7]?.company_name
                    : details_data.details[1]?.company_name;

                if (email) localStorage.setItem("email", email);
                if (name) localStorage.setItem("name", name);
                if (company_name) localStorage.setItem("company_name", company_name);

                let finalRole = ROLES.VIEWER;

                try {
                    const detailsArray = Array.isArray(details_data.details) ? details_data.details : [];
                    const candidateNames = detailsArray.map(d => d && typeof d === 'object' ? d.name : d).filter(Boolean);

                    if (details_data.type === "User") {
                        if (candidateNames.includes("Client Admin") || candidateNames.includes("Organization Admin")) {
                            finalRole = ROLES.ADMIN;
                        } else if (candidateNames.includes("Uploader")) {
                            finalRole = ROLES.UPLOADER;
                        } else {
                            finalRole = ROLES.VIEWER;
                        }
                    } else if (details_data.type === "Organization") {
                        finalRole = candidateNames.includes("Organization Admin") ? ROLES.ADMIN : ROLES.VIEWER;
                    }
                } catch (err) {
                    console.warn('Failed to derive role from details_data, defaulting to VIEWER', err);
                    finalRole = ROLES.VIEWER;
                }

                setRole(finalRole);

                const storedRoleRaw = localStorage.getItem('role');
                if (storedRoleRaw) {
                    let normalized = finalRole;
                    const sr = storedRoleRaw.toString();
                    if (sr === 'Client Admin' || sr === 'Organization Admin' || sr === 'Organization Admin') normalized = ROLES.ADMIN;
                    else if (sr === 'Uploader') normalized = ROLES.UPLOADER;
                    else if (sr === 'ADMIN' || sr === 'PRODUCT_ADMIN' || sr === 'PRODUCT_OWNER' || sr === 'VIEWER' || sr === 'REVIEWER') normalized = sr;
                    if (normalized !== finalRole) {
                        setRole(normalized);
                        console.log('Fetched Role (from localStorage normalized):', normalized);
                    } else {
                        console.log('Fetched Role:', finalRole);
                    }
                } else {
                    console.log('Fetched Role:', finalRole);
                }
            } catch (error) {
                console.error("Error fetching details:", error);
            }
        };

        const fetchDocuments = async () => {
            try {
                setIsLoading(true);
                const declarationData = await fetchDeclarationDocumentList();
                console.log('Fetched data:', declarationData);
                setGroupedData(declarationData);
            } catch (error) {
                console.error('Error in fetchDocuments:', error);
                setSnackbar({
                    open: true,
                    message: 'Error fetching declaration documents',
                    severity: 'error'
                });
            } finally {
                setIsLoading(false);
            }
        };

        const fetchReviewers = async () => {
            try {
                const data = await apiServices.reviewerlist();
                console.log('fetchReviewers response:', data);
                if (data && Array.isArray(data.reviewer_list)) {
                    const mapped = data.reviewer_list.map(reviewer => ({
                        id: reviewer.id,
                        name: reviewer.auth_user?.first_name || 'N/A',
                        username: reviewer.auth_user?.username || 'N/A',
                        email: reviewer.auth_user?.email || 'N/A',
                        mobile: reviewer.mobile || 'N/A',
                        role: reviewer.role?.name || 'N/A',
                    }));
                    setReviewers(mapped);
                    console.log('mapped reviewers count:', mapped.length, mapped);
                    return;
                } else {
                    console.warn('reviewerlist did not return reviewer_list array:', data);
                }
            } catch (error) {
                console.error("Error fetching reviewers:", error);
                setReviewers([]);
            }
        };

        fetchDocuments();
        fetchDetails();
        fetchReviewers();
    }, []);

    useEffect(() => {
        const normalize = (sr) => {
            if (!sr) return ROLES.VIEWER;
            if (sr === 'Client Admin' || sr === 'Organization Admin') return ROLES.ADMIN;
            if (sr === 'Uploader') return ROLES.UPLOADER;
            if ([ROLES.ADMIN, ROLES.PRODUCT_ADMIN, ROLES.PRODUCT_OWNER, ROLES.VIEWER, ROLES.REVIEWER].includes(sr)) return sr;
            return ROLES.VIEWER;
        };

        const check = () => {
            try {
                const sr = localStorage.getItem('role');
                console.log('localStorage.role (check):', sr);
                const normalized = normalize(sr);
                if (normalized && normalized !== role) {
                    setRole(normalized);
                    console.log('Role updated from localStorage:', normalized);
                }
            } catch (err) {
                console.warn('Error reading localStorage.role', err);
            }
        };

        check();
        const onStorage = (e) => {
            if (e.key === 'role') check();
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [role]);

    useEffect(() => {
        console.log('Reviewers state updated:', reviewers);
    }, [reviewers]);

    // Handler for sorting table columns
    const handleRequestSort = (event, property) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    // Function to sort the data based on current order and orderBy state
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

    // Handler for downloading selected documents as a zip file using bulk download API
    const handleDownloadSelected = async () => {
        if (selected.length === 0) {
            setSnackbar({ open: true, message: "Please select at least one document to download.", severity: 'warning' });
            return;
        }

        try {
            setIsLoading(true);
            const declarationNumbers = selected;

            setSnackbar({ open: true, message: `Preparing download for ${declarationNumbers.length} declaration(s)...`, severity: 'info' });

            const response = await apiServices.bulkDownloadDocuments(declarationNumbers);

            if (response.headers['content-type']?.includes('application/json')) {
                const text = await response.data.text();
                setSnackbar({ open: true, message: `Server error: ${text}`, severity: 'error' });
                setIsLoading(false);
                return;
            }

            if (response.data.size === 0) {
                setSnackbar({ open: true, message: 'Received empty file from server. Please try again.', severity: 'error' });
                setIsLoading(false);
                return;
            }

            const fileSizeMB = (response.data.size / (1024 * 1024)).toFixed(2);
            let filename = 'documents.zip';
            const contentDisposition = response.headers['content-disposition'];
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1].replace(/"/g, '');
                }
            }

            const blob = new Blob([response.data], { type: 'application/zip' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            console.log(`✅ Bulk download successful: ${declarationNumbers.length} declaration(s) (${fileSizeMB} MB)`);
            setSnackbar({ open: true, message: `Successfully downloaded ${declarationNumbers.length} declaration(s)!`, severity: 'success' });

            setSelected([]);
        } catch (error) {
            console.error('Bulk download failed:', error.message);
            const errorMessage = error.response?.data?.message || error.message || 'Failed to download documents';
            setSnackbar({ open: true, message: `Download failed: ${errorMessage}`, severity: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenPdf = async (versionId) => {
        try {
            const { url, contentType } = await apiServices.getDecryptedPdfUrl(versionId);

            console.log("Received file URL from API service:", url, "Content-Type:", contentType);

            if (!url || typeof url !== 'string' || !url.startsWith('blob:')) {
                console.error("API did not return a valid Blob URL.", url);
                setSnackbar({ open: true, message: "Failed to get a valid file URL from the server. Please try again.", severity: 'error' });
                return;
            }

            if (contentType.startsWith('image/')) {
                window.open(url, "_blank");
            } else if (contentType === 'application/pdf') {
                window.open(url, "_blank");
            } else {
                const link = document.createElement('a');
                link.href = url;
                link.download = 'file';
                link.click();
            }

            setTimeout(() => URL.revokeObjectURL(url), 10000);

        } catch (error) {
            console.error("❌ Failed to fetch or open decrypted file:", error);
            setSnackbar({
                open: true,
                message: error.response?.status === 401
                    ? "You are not authorized to view this file. Please log in again."
                    : "Failed to open file. Please try again. (Check console for details)",
                severity: 'error'
            });
        }
    };

    const handleDownload = async (versionId, fileName) => {
        try {
            const token = localStorage.getItem("token");
            const url = `${API_URL}documents/${versionId}/download/`;

            const response = await fetch(url, {
                headers: { Authorization: `Token ${token}` }
            });

            if (!response.ok) throw new Error("Failed to fetch file");

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = downloadUrl;
            a.download = fileName || `document_${versionId}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();

            window.URL.revokeObjectURL(downloadUrl);

            setSnackbar({
                open: true,
                message: `"${fileName}" downloaded successfully!`,
                severity: "success"
            });
        } catch (error) {
            console.error("Error downloading file:", error);
            setSnackbar({
                open: true,
                message: "Failed to download file.",
                severity: "error"
            });
        }
    };

    const handleCancelUpload = async (versionId) => {
        if (!window.confirm("Are you sure you want to delete this document?")) return;

        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const url = `${API_URL}documents/${versionId}/delete/`;

            const response = await fetch(url, {
                method: "DELETE",
                headers: { Authorization: `Token ${token}`, "Content-Type": "application/json" },
            });

            if (!response.ok) throw new Error("Failed to delete document");

            setSelectedGroup(prev => ({
                ...prev,
                documents: prev.documents.filter(doc => doc.versionId !== versionId)
            }));

            const updatedDocuments = await fetchDeclarationDocumentList();
            setGroupedData(updatedDocuments);

            setSnackbar({
                open: true,
                message: "Document deleted successfully",
                severity: "success",
            });
        } catch (error) {
            console.error("Error deleting document:", error);
            setSnackbar({
                open: true,
                message: "Failed to delete document. Try again.",
                severity: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    // Handler for navigating to the add new document page
    const handleAddNewDocument = () => {
        navigate('/upload');
    };

    // ✅ Enhanced filtered data with comprehensive search functionality
    const filteredData = useMemo(() => {
        if (!searchTerm && !selectedDate) {
            return groupedData;
        }

        return groupedData.filter((group) => {
            const formattedUpdatedDate = group.latestUpdate
                ? dayjs(group.latestUpdate).format('DD/MM/YYYY').toLowerCase()
                : '';
            const formattedDeclarationDate = group.declarationDate
                ? group.declarationDate.toLowerCase()
                : '';

            let matchesSearch = true;
            if (searchTerm) {
                const searchLower = searchTerm.toLowerCase().trim();

                const declarationMatch = group.declarationNumber?.toLowerCase().includes(searchLower);
                const dateMatch = formattedUpdatedDate.includes(searchLower) ||
                    formattedDeclarationDate.includes(searchLower);
                const assignedMatch = group.assignedTo?.toLowerCase().includes(searchLower);
                const documentMatch = group.documents.some(doc =>
                    doc.fileName?.toLowerCase().includes(searchLower) ||
                    doc.documentType?.toLowerCase().includes(searchLower) ||
                    doc.status?.toLowerCase().includes(searchLower) ||
                    doc.assignedTo?.toLowerCase().includes(searchLower)
                );

                matchesSearch = declarationMatch || dateMatch || assignedMatch || documentMatch;
            }

            let matchesDate = true;
            if (selectedDate) {
                const selectedDateFormatted = dayjs(selectedDate).format('DD/MM/YYYY');
                matchesDate = group.declarationDate === selectedDateFormatted ||
                    formattedUpdatedDate === selectedDateFormatted.toLowerCase();
            }

            return matchesSearch && matchesDate;
        });
    }, [groupedData, searchTerm, selectedDate]);

    // Memoized sorted data
    const sortedData = useMemo(() => {
        return sortData(filteredData, order, orderBy);
    }, [filteredData, order, orderBy]);

    // Handlers for table pagination
    const handleChangePage = (event, newPage) => {
        setCurrentPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setCurrentPage(0);
    };

    const totalDocumentsInFilteredData = useMemo(() => {
        return filteredData.reduce((total, group) => total + group.documents.length, 0);
    }, [filteredData]);

    const handleClick = useCallback((id) => {
        setSelected((prevSelected) => {
            if (prevSelected.includes(id)) {
                return prevSelected.filter((selectedId) => selectedId !== id);
            } else {
                return [...prevSelected, id];
            }
        });
    }, []);

    const handleViewAllDocuments = async (documents, declarationNumber) => {
        if (!documents || documents.length === 0) {
            setSnackbar({ open: true, message: "No documents to view.", severity: 'warning' });
            return;
        }

        try {
            setIsLoading(true);

            const fetchPromises = documents.map(async (doc) => {
                if (!doc.versionId) {
                    console.error(`Missing versionId for document ${doc.fileName}`);
                    return null;
                }

                try {
                    const { url } = await apiServices.getDecryptedPdfUrl(doc.versionId);
                    if (url && url.startsWith('blob:')) {
                        return url;
                    }
                    return null;
                } catch (error) {
                    console.error(`Error fetching document ${doc.fileName}:`, error);
                    return null;
                }
            });

            const blobUrls = await Promise.all(fetchPromises);

            const openResults = await Promise.all(
                blobUrls.map((blobUrl, index) => new Promise((resolve) => {
                    if (!blobUrl) {
                        resolve(null);
                        return;
                    }
                    setTimeout(() => {
                        const popup = window.open(blobUrl, '_blank', 'noopener,noreferrer');
                        resolve(Boolean(popup));
                    }, index * 100);
                }))
            );

            const successCount = openResults.filter(result => result === true).length;
            const blockedCount = openResults.filter(result => result === false).length;

            if (successCount > 0) {
                setSnackbar({
                    open: true,
                    message: `Opening ${successCount} document(s) for ${declarationNumber}`,
                    severity: 'success'
                });
            }

            if (blockedCount > 0) {
                setSnackbar({
                    open: true,
                    message: 'Pop-up blocked by your browser. Please allow pop-ups to view documents.',
                    severity: 'warning'
                });
            }

        } catch (error) {
            console.error("Error in handleViewAllDocuments:", error);
            setSnackbar({
                open: true,
                message: 'Failed to open some documents',
                severity: 'error'
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Callback to check if a document is selected
    const isSelected = useCallback((id) => selected.includes(id), [selected]);

    const allDocumentIds = useMemo(() => {
        return filteredData.map(group => group.declarationNumber);
    }, [filteredData]);

    const numSelected = selected.length;
    const rowCount = allDocumentIds.length;

    const handleSelectAllClick = (event) => {
        if (event.target.checked) {
            setSelected(allDocumentIds);
        } else {
            setSelected([]);
        }
    };

    // In handleOpenGroupDialog - use the version_id from API response
    const handleOpenGroupDialog = async (group) => {
        try {
            setIsLoading(true);

            const response = await apiServices.getDeclarationDocuments(group.declarationNumber);

            console.log("Full API response:", response.data);

            if (response.data && Array.isArray(response.data.documents)) {
                const detailedDocuments = response.data.documents.map((doc, index) => ({
                    id: `${group.declarationNumber}-${index}-${Date.now()}`,
                    declarationNumber: group.declarationNumber,
                    fileName: doc.file_name,
                    status: doc.status?.toUpperCase() || 'PENDING',
                    assignedTo: doc.assigned_to,
                    documentType: doc.document_type,
                    filePath: doc.file_url,
                    versionId: doc.version_id,
                    documentId: doc.document_id,
                    assignedUserId: doc.assigned_to_id || null,
                    approvedBy: (doc.approved_by && doc.approved_by !== 'Unassigned') ? doc.approved_by : '-',
                    description: doc.description || "",
                    comments: doc.comments || "",
                }));

                console.log("Transformed documents with versionIds:", detailedDocuments);

                const enhancedGroup = {
                    ...group,
                    documents: detailedDocuments
                };

                setSelectedGroup(enhancedGroup);
                setOpenGroupDialog(true);
            } else {
                setSelectedGroup(group);
                setOpenGroupDialog(true);
                console.warn('API response format unexpected, using fallback data');
            }
        } catch (error) {
            console.error('Error fetching declaration documents:', error);
            setSelectedGroup(group);
            setOpenGroupDialog(true);
            setSnackbar({
                open: true,
                message: 'Error loading detailed document information',
                severity: 'error'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleCloseGroupDialog = () => {
        setOpenGroupDialog(false);
        setSelectedGroup(null);
    };

    // Show confirmation modal
    const showAssignmentConfirmation = (type, reviewerId, reviewerName, declarationNumber, docId, callback) => {
        const isAssigning = reviewerId && reviewerId !== '';
        const title = isAssigning ? '' : 'Clear Assignment';

        let message = '';
        if (type === 'declaration') {
            message = isAssigning
                ? `Confirm assigning ${reviewerName} to declaration ${declarationNumber}?`
                : `Clear reviewer assignment for declaration ${declarationNumber}?`;
        } else {
            message = isAssigning
                ? `Assign ${reviewerName} to this document?`
                : `Clear reviewer assignment for this document?`;
        }

        setConfirmationData({
            type,
            title,
            message,
            reviewerId,
            reviewerName,
            declarationNumber,
            docId,
            callback
        });
        setShowConfirmation(true);
    };

    // Handle confirmation
    const handleConfirm = async () => {
        setShowConfirmation(false);

        if (confirmationData.callback) {
            await confirmationData.callback();
        }
    };

    // Handle cancel
    const handleCancel = () => {
        setShowConfirmation(false);
        // Reset the select dropdown to previous value if needed
        // This would require tracking previous state
    };

    // Handler for assigning a reviewer to a single document
    const handleSelectChange = async (e, docId) => {
        const selectedUserId = e.target.value;
        const previousValue = assignedUsers[docId];

        setLoadingAssignments(prev => ({ ...prev, [docId]: true }));

        setAssignedUsers(prev => ({
            ...prev,
            [docId]: selectedUserId,
        }));

        const selectedUserName = getReviewerNameById(selectedUserId);

        setUserNames(prev => ({
            ...prev,
            [docId]: selectedUserName,
        }));

        try {
            await apiServices.assignedUser(selectedUserId, docId);
            const updatedDocuments = await fetchDeclarationDocumentList();
            setData(updatedDocuments);

            const prevReviewerId = previousValue;
            const prevReviewerName = prevReviewerId ? getReviewerNameById(prevReviewerId) : null;
            let msg;
            if (prevReviewerId && selectedUserId) {
                if (String(prevReviewerId) !== String(selectedUserId)) {
                    msg = `Reviewer changed from ${prevReviewerName} to ${selectedUserName} for document`;
                } else {
                    msg = `Reviewer ${selectedUserName} remains assigned to document`;
                }
            } else if (!prevReviewerId && selectedUserId) {
                msg = `Reviewer ${selectedUserName} assigned to document?`;
            } else if (prevReviewerId && !selectedUserId) {
                msg = `Reviewer ${prevReviewerName} cleared for document`;
            } else {
                msg = 'Reviewer assignment unchanged';
            }
            addNotification && addNotification(msg, 'Reviewer Assignment', 'info', { suppressToast: true });
        } catch (error) {
            console.error("Error assigning user:", error);

            setAssignedUsers(prev => ({
                ...prev,
                [docId]: previousValue,
            }));
            setUserNames(prev => ({
                ...prev,
                [docId]: getReviewerNameById(previousValue),
            }));

            setSnackbar({ open: true, message: 'Failed to assign user', severity: 'error' });
        } finally {
            setLoadingAssignments(prev => ({ ...prev, [docId]: false }));
        }
    };

    // Handler for assigning a reviewer to all documents in a declaration group
    const handleDeclarationAssign = async (e, declarationNumber, group) => {
        const selectedUserId = e.target.value;
        if (!selectedUserId) return;

        setLoadingDeclarationAssignments(prev => ({ ...prev, [declarationNumber]: true }));

        try {
            const response = await apiServices.getDeclarationDocuments(declarationNumber);

            if (!response || !response.data || !Array.isArray(response.data.documents) || response.data.documents.length === 0) {
                setSnackbar({ open: true, message: 'No documents found to assign', severity: 'warning' });
                setLoadingDeclarationAssignments(prev => ({ ...prev, [declarationNumber]: false }));
                return;
            }

            const documentIds = response.data.documents
                .map(doc => {
                    console.log("Document structure:", { document_id: doc.document_id, id: doc.id, version_id: doc.version_id });
                    return doc.document_id || doc.id;
                })
                .filter(Boolean);

            if (documentIds.length === 0) {
                console.error("No valid document IDs found in response:", response.data.documents);
                setSnackbar({ open: true, message: 'No valid document IDs found', severity: 'warning' });
                setLoadingDeclarationAssignments(prev => ({ ...prev, [declarationNumber]: false }));
                return;
            }

            console.log(`Assigning reviewer ${selectedUserId} to ${documentIds.length} documents:`, documentIds);

            const assignmentResults = await Promise.allSettled(
                documentIds.map(async (docId) => {
                    try {
                        const result = await apiServices.assignedUser(selectedUserId, docId);
                        console.log(`✅ Successfully assigned reviewer to document ${docId}:`, result);
                        return { success: true, docId, result };
                    } catch (err) {
                        console.error(`❌ Failed to assign reviewer to document ${docId}:`, err);
                        let errorMsg = 'Unknown error';
                        if (typeof err === 'string') {
                            errorMsg = err;
                        } else if (err?.message) {
                            errorMsg = err.message;
                        } else if (err?.detail) {
                            errorMsg = err.detail;
                        } else if (typeof err === 'object' && err !== null) {
                            errorMsg = JSON.stringify(err);
                        }
                        return { success: false, docId, error: errorMsg };
                    }
                })
            );

            const failedAssignments = assignmentResults
                .map((result, index) => ({
                    status: result.status,
                    value: result.value,
                    docId: documentIds[index]
                }))
                .filter(result => result.status === 'rejected' || (result.value && !result.value.success));

            if (failedAssignments.length > 0) {
                console.error("Some assignments failed:", failedAssignments);
                const errorDetails = failedAssignments.map(f =>
                    `Document ${f.docId}: ${f.value?.error || f.reason || 'Unknown error'}`
                ).join('; ');
                setSnackbar({
                    open: true,
                    message: `Failed to assign ${failedAssignments.length} of ${documentIds.length} documents: ${errorDetails}`,
                    severity: 'error'
                });
                setLoadingDeclarationAssignments(prev => ({ ...prev, [declarationNumber]: false }));
                return;
            }

            const updatedDocuments = await fetchDeclarationDocumentList();
            setGroupedData(updatedDocuments);

            const selectedUserName = getReviewerNameById(selectedUserId);
            const prevReviewerName = group?.assignedTo || (group?.documents && group.documents[0]?.assignedTo) || null;
            let msg;
            if (prevReviewerName && selectedUserId) {
                if (String(prevReviewerName) !== String(selectedUserName)) {
                    msg = `Reviewer changed from ${prevReviewerName} to ${selectedUserName} for declaration ${declarationNumber}`;
                } else {
                    msg = `Reviewer ${selectedUserName} remains assigned to declaration ${declarationNumber}`;
                }
            } else if (!prevReviewerName && selectedUserId) {
                msg = `Confirm assigning ${selectedUserName} to declaration ${declarationNumber}?`;
            } else if (prevReviewerName && !selectedUserId) {
                msg = `Cleared reviewer ${prevReviewerName} for declaration ${declarationNumber}`;
            } else {
                msg = `Reviewer assignment unchanged for declaration ${declarationNumber}`;
            }
            addNotification && addNotification(msg, 'Declaration Assignment', 'info', { suppressToast: true });
        } catch (error) {
            console.error("Error assigning reviewer to declaration:", error);
            let errorMessage = 'Failed to assign reviewer';
            if (error?.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error?.response?.data?.detail) {
                errorMessage = error.response.data.detail;
            } else if (error?.message) {
                errorMessage = error.message;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }
            setSnackbar({ open: true, message: `Failed to assign reviewer: ${errorMessage}`, severity: 'error' });
        } finally {
            setLoadingDeclarationAssignments(prev => ({ ...prev, [declarationNumber]: false }));
        }
    };

    // Confirmation wrapper for declaration-level assign
    const handleDeclarationAssignConfirm = async (e, declarationNumber, group) => {
        const selectedUserId = e.target.value;
        const reviewerName = reviewers.find(r => String(r.id) === String(selectedUserId))?.name || selectedUserId || '-';

        showAssignmentConfirmation(
            'declaration',
            selectedUserId,
            reviewerName,
            declarationNumber,
            null,
            () => handleDeclarationAssign(e, declarationNumber, group)
        );
    };

    // Confirmation wrapper for per-document assign
    const handleSelectChangeConfirm = async (e, docId) => {
        const selectedUserId = e.target.value;
        const reviewerName = reviewers.find(r => String(r.id) === String(selectedUserId))?.name || selectedUserId || '-';

        showAssignmentConfirmation(
            'document',
            selectedUserId,
            reviewerName,
            null,
            docId,
            () => handleSelectChange(e, docId)
        );
    };

    useEffect(() => {
        console.log("ROLE VALUE:", role);
        console.log("IS CLIENT ADMIN:", isClientAdmin);
    }, [role]);

    useEffect(() => {
        if (doc.id) {
            axios.get(`${API_URL}document-status/${doc.id}/`)
                .then(res => setExtraData(res.data))
                .catch(err => console.error("Failed to fetch status", err));
        }
    }, [doc.id]);

    // Handler for bulk assigning all pending documents
    const handleBulkAssign = async (reviewerId) => {
        try {
            setIsLoading(true);

            const pendingDocs = filteredData
                .flatMap(group => group.documents)
                .filter(doc => doc.status.toUpperCase() === 'PENDING');

            const pendingDocIds = pendingDocs.map(doc => doc.id);

            if (pendingDocIds.length === 0) {
                setSnackbar({ open: true, message: "No pending documents to assign.", severity: 'warning' });
                return;
            }

            await apiServices.SelectedAssign(reviewerId, pendingDocIds);

            const newAssignedUsers = { ...assignedUsers };
            const newUserNames = { ...userNames };

            pendingDocIds.forEach(id => {
                newAssignedUsers[id] = reviewerId;
                newUserNames[id] = getReviewerNameById(reviewerId);
            });

            setAssignedUsers(newAssignedUsers);
            setUserNames(newUserNames);

            const updatedDocuments = await fetchDeclarationDocumentList();
            setData(updatedDocuments);

            setShowBulkAssignModal(false);
            setSelectedReviewer('');

            const reviewerName = getReviewerNameById(reviewerId);
            const previouslyAssignedCount = pendingDocs.filter(d => d.assignedTo).length;
            const bulkMsg = previouslyAssignedCount > 0
                ? `Reassigned ${previouslyAssignedCount} pending document(s) and assigned the rest to ${reviewerName}`
                : `Assigned all pending documents to ${reviewerName}`;
            addNotification && addNotification(bulkMsg, 'Bulk Assignment', 'info', { suppressToast: true });
        } catch (error) {
            console.error("Error during bulk assign:", error);
            setSnackbar({ open: true, message: "Failed to assign documents. Please try again.", severity: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    // Handler for assigning selected documents to a reviewer
    const handleSelectedAssign = async (reviewerId, selectedDocIds) => {
        try {
            setIsLoading(true);

            const newAssignedUsers = { ...assignedUsers };
            const newUserNames = { ...userNames };

            selectedDocIds.forEach(id => {
                newAssignedUsers[id] = reviewerId;
                newUserNames[id] = getReviewerNameById(reviewerId);
            });

            setAssignedUsers(newAssignedUsers);
            setUserNames(newUserNames);

            await apiServices.SelectedAssign(reviewerId, selectedDocIds);

            const updatedDocuments = await fetchDeclarationDocumentList();
            setData(updatedDocuments);

            setShowSelectedAssignModal(false);
            setSelectedReviewerForSelected('');
            setSelected([]);

            const reviewerName = getReviewerNameById(reviewerId);
            const previouslyAssignedCount = selectedDocIds.filter(id => !!assignedUsers[id]).length;
            const selectedMsg = previouslyAssignedCount > 0
                ? `Reassigned ${previouslyAssignedCount} selected document(s) and assigned the rest to ${reviewerName}`
                : `Assigned selected documents to ${reviewerName}`;
            addNotification && addNotification(selectedMsg, 'Selected Assignment', 'info', { suppressToast: true });
        } catch (error) {
            console.error("Error during selected assign:", error);
            setSnackbar({ open: true, message: 'Failed to assign selected documents', severity: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    const toTitleCase = (str) => {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    };

    // Memoized visible rows for current page
    const visibleRows = useMemo(() => {
        return sortedData.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage);
    }, [sortedData, currentPage, rowsPerPage]);

    return (
        <>
            <Backdrop
                sx={{
                    color: '#fff',
                    zIndex: 9998,
                    backdropFilter: showConfirmation ? 'blur(0px)' : 'none',
                    backgroundColor: showConfirmation ? 'rgba(0, 0, 0, 0.5)' : 'transparent',
                }}
                open={showConfirmation}
            >
                <Fade in={showConfirmation}>
                    <Paper
                        elevation={0}
                        sx={{
                            position: 'fixed',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: '400px',
                            maxWidth: '90vw',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            zIndex: 9999,
                            boxShadow: theme.shadows[10],
                            backgroundColor: theme.palette.background.paper,
                        }}
                    >
                        {/* Header */}
                        <Box
                            sx={{
                                fontWeight: 600,
                                fontSize: '1.1rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                py: 2,
                                px: 3,
                                backgroundColor: theme.palette.grey[50],
                                borderBottom: `1px solid ${theme.palette.divider}`,
                            }}
                        >
                            <span>Reviewer Confirmation</span>
                        </Box>

                        {/* Message */}
                        <Box sx={{ p: 3 }}>
                            <Typography
                                sx={{
                                    fontSize: '14px',
                                    whiteSpace: 'pre-wrap',
                                    textAlign: 'left',
                                    mb: 0,
                                }}
                            >
                                {confirmationData.message}
                            </Typography>
                        </Box>

                        {/* ACTION BUTTONS - Moved to right side */}
                        <DialogActions
                            sx={{
                                p: 2,
                                pt: 0,
                                justifyContent: 'flex-end',
                                gap: 2,
                            }}
                        >
                            <Button
                                onClick={handleCancel}
                                sx={{
                                    textTransform: 'none',
                                    px: 3,
                                    fontWeight: 500,
                                    fontSize: '0.875rem',
                                }}
                            >
                                Cancel
                            </Button>

                            <Button
                                onClick={handleConfirm}
                                variant="contained"
                                sx={{
                                    borderRadius: '4px',
                                    textTransform: 'none',
                                    px: 3,
                                    fontWeight: 500,
                                    fontSize: '0.875rem',
                                    boxShadow: 'none',
                                    '&:hover': {
                                        boxShadow: 'none',
                                    },
                                }}
                            >
                                {confirmationData.reviewerId && confirmationData.reviewerId !== ''
                                    ? 'Agree'
                                    : 'Discard'}
                            </Button>
                        </DialogActions>
                    </Paper>
                </Fade>
            </Backdrop>


            <Box sx={{
                padding: "20px",
                position: "relative",
                top: "70px",
                width: '100%',
                fontSize: '12px',
                paddingRight: '50px',
                boxSizing: 'border-box',
                filter: showConfirmation ? 'blur(0px)' : 'none',
                transition: 'filter 0.3s ease'
            }}>
                <Loading
                    loading={loading}
                    onFinish={() => console.log("Loading finished")}
                />

                {isLoading && (
                    <Box sx={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '4px',
                        backgroundColor: theme.palette.primary.main,
                        zIndex: 9999,
                        animation: 'pulse 1.5s infinite'
                    }} />
                )}

                <Box sx={{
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
                        Document List
                    </Typography>
                </Box>

                <Card sx={{
                    backgroundColor: theme.palette.background.paper,
                    boxShadow: theme.shadows[1],
                    p: 2,
                    borderRadius: '8px',
                    border: `1px solid ${theme.palette.divider}`,
                }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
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

                        <Box display="flex" gap={1}>
                            {role === ROLES.ADMIN && (
                                <>
                                    {/* {selected.length > 0 && (
                                        <Button
                                            variant="outlined"
                                            onClick={() => setShowSelectedAssignModal(true)}
                                            disabled={isLoading}
                                            sx={{
                                                minWidth: 60,
                                                fontSize: '10px',
                                                height: '35px',
                                                borderColor: theme.palette.primary.main,
                                                color: theme.palette.primary.main,
                                                '&:hover': {
                                                    borderColor: theme.palette.primary.dark,
                                                    backgroundColor: theme.palette.primary.light,
                                                },
                                            }}
                                        >
                                            Assign Selected
                                        </Button>
                                    )} */}
                                    {/* <Button
                                        variant="outlined"
                                        onClick={handleBackupClick}
                                        disabled={isLoading}
                                        sx={{
                                            minWidth: 60,
                                            fontSize: '10px',
                                            height: '35px',
                                            borderColor: theme.palette.primary.main,
                                            color: theme.palette.primary.main,
                                            '&:hover': {
                                                borderColor: theme.palette.primary.dark,
                                                backgroundColor: theme.palette.primary.light,
                                            },
                                        }}
                                    >
                                        Backup
                                    </Button> */}
                                </>
                            )}

                            {/* {role === ROLES.UPLOADER && (
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={handleAddNewDocument}
                                    sx={{
                                        minWidth: 100,
                                        fontSize: '10px',
                                        height: '35px',
                                        backgroundColor: theme.palette.primary.main,
                                        '&:hover': {
                                            backgroundColor: theme.palette.primary.dark,
                                        },
                                    }}
                                >
                                    Add New
                                </Button>
                            )} */}

                            {selected.length > 0 && (
                                <Button
                                    variant="contained"
                                    startIcon={<Download size={16} />}
                                    onClick={handleDownloadSelected}
                                    sx={{
                                        minWidth: 100,
                                        fontSize: '10px',
                                        height: '35px',
                                        backgroundColor: theme.palette.success.main,
                                        '&:hover': {
                                            backgroundColor: theme.palette.success.dark,
                                        },
                                    }}
                                    disabled={isLoading}
                                >
                                    {isLoading ? <CircularProgress size={16} /> : 'Download'}
                                </Button>
                            )}
                        </Box>
                    </Box>

                    {/* Bulk Assign Modal */}
                    <Dialog open={showBulkAssignModal} onClose={() => setShowBulkAssignModal(false)}>
                        <DialogTitle sx={{ fontSize: '14px', fontWeight: 'bold' }}>Assign All Pending Documents</DialogTitle>
                        <DialogContent>
                            <Typography variant="body1" gutterBottom>
                                Total number of pending documents: {filteredData.filter(group =>
                                    group.documents.some(doc => doc.status.toUpperCase() === 'PENDING')).length}
                            </Typography>
                            <FormControl fullWidth sx={{ mt: 2 }}>
                                <InputLabel>Select Reviewer</InputLabel>
                                <Select
                                    value={selectedReviewer}
                                    onChange={(e) => setSelectedReviewer(e.target.value)}
                                    MenuProps={{ container: typeof document !== 'undefined' ? document.body : undefined }}
                                    label="Select Reviewer"
                                >
                                    {reviewers.map((reviewer) => (
                                        <MenuItem key={reviewer.id} value={reviewer.id}>
                                            {reviewer.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setShowBulkAssignModal(false)} sx={{ fontSize: '12px' }}>Cancel</Button>
                            <Button
                                onClick={() => handleBulkAssign(selectedReviewer)}
                                disabled={!selectedReviewer || isLoading}
                                color="primary"
                                sx={{ fontSize: '12px' }}
                            >
                                {isLoading ? <CircularProgress size={20} /> : 'Assign'}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    {/* Selected Assign Modal */}
                    <Dialog open={showSelectedAssignModal} onClose={() => setShowSelectedAssignModal(false)}>
                        <DialogTitle sx={{ fontSize: '14px', fontWeight: 'bold' }}>Assign Selected Documents</DialogTitle>
                        <DialogContent>
                            <Typography variant="body1" gutterBottom>
                                Number of selected documents: {selected.length}
                            </Typography>
                            <FormControl fullWidth sx={{ mt: 2 }}>
                                <InputLabel>Select Reviewer</InputLabel>
                                <Select
                                    value={selectedReviewerForSelected}
                                    onChange={(e) => setSelectedReviewerForSelected(e.target.value)}
                                    MenuProps={{ container: typeof document !== 'undefined' ? document.body : undefined }}
                                    label="Select Reviewer"
                                >
                                    {reviewers.map((reviewer) => (
                                        <MenuItem key={reviewer.id} value={reviewer.id}>
                                            {reviewer.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setShowSelectedAssignModal(false)} sx={{ fontSize: '12px' }}>Cancel</Button>
                            <Button
                                onClick={() => handleSelectedAssign(selectedReviewerForSelected, selected)}
                                disabled={!selectedReviewerForSelected || isLoading}
                                color="primary"
                                sx={{ fontSize: '12px' }}
                            >
                                {isLoading ? <CircularProgress size={20} /> : 'Assign'}
                            </Button>
                        </DialogActions>
                    </Dialog>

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
                                numSelected={selected.length}
                                filteredDataLength={filteredData.length}
                                onSelectAllClick={handleSelectAllClick}
                            />

                            <TableBody>
                                {visibleRows.map((group) => {
                                    const isItemSelected = group.documents.some(doc => isSelected(doc.id));
                                    const labelId = `enhanced-table-checkbox-${group.declarationNumber}`;

                                    return (
                                        <TableRow
                                            hover
                                            key={group.declarationNumber}
                                            selected={isItemSelected}
                                            sx={{
                                                '&:nth-of-type(odd)': {
                                                    backgroundColor: theme.palette.grey[50]
                                                },
                                                '&:hover': {
                                                    backgroundColor: theme.palette.grey[100]
                                                },
                                                '&.Mui-selected, &.Mui-selected:hover': {
                                                    backgroundColor: '#e3f2fd !important',
                                                },
                                                height: '48px',
                                            }}
                                        >
                                            <TableCell padding="checkbox" sx={{
                                                width: '5%',
                                                minWidth: '50px'
                                            }}>
                                                <Checkbox
                                                    color="primary"
                                                    checked={isSelected(group.declarationNumber)}
                                                    onChange={(event) => {
                                                        const declarationNum = group.declarationNumber;

                                                        if (event.target.checked) {
                                                            if (!selected.includes(declarationNum)) {
                                                                setSelected([...selected, declarationNum]);
                                                            }
                                                        } else {
                                                            setSelected(selected.filter(id => id !== declarationNum));
                                                        }
                                                    }}
                                                    inputProps={{
                                                        'aria-labelledby': labelId,
                                                    }}
                                                />
                                            </TableCell>

                                            <TableCell
                                                align="left"
                                                sx={{
                                                    fontSize: "12px",
                                                    padding: "12px 16px",
                                                    whiteSpace: "normal",
                                                    wordBreak: "break-word",
                                                    width: '20%',
                                                    cursor: 'pointer',
                                                    color: '#1976d2',
                                                    textDecoration: 'underline',
                                                    '&:hover': {
                                                        textDecoration: 'underline',
                                                        color: '#1565c0'
                                                    }
                                                }}
                                                onClick={() => handleOpenGroupDialog(group)}
                                            >
                                                <Typography variant="body2" sx={{ fontSize: "12px" }}>
                                                    {group.declarationNumber}
                                                </Typography>
                                            </TableCell>

                                            <TableCell align="left" sx={{
                                                fontSize: "12px",
                                                padding: "12px 16px",
                                                whiteSpace: "nowrap",
                                                width: '15%'
                                            }}>
                                                <Typography variant="body2" sx={{ fontSize: "12px" }}>
                                                    {group.declarationDate || "N/A"}
                                                </Typography>
                                            </TableCell>

                                            <TableCell align="left" sx={{
                                                fontSize: "12px",
                                                padding: "12px 16px",
                                                whiteSpace: "nowrap",
                                                width: '15%'
                                            }}>
                                                <StatusDotsWithCount documents={group.documents} />
                                            </TableCell>

                                            <TableCell align="left" sx={{
                                                fontSize: "12px",
                                                padding: "15px 16px",
                                                whiteSpace: "nowrap",
                                                width: '20%'
                                            }}>
                                                {role === ROLES.ADMIN ? (
                                                    <FormControl size="small" sx={{ minWidth: 'auto' }}>
                                                        <Select
                                                            value={group.assignedTo?.id || group.assignedTo || ''}
                                                            onChange={(e) => handleDeclarationAssignConfirm(e, group.declarationNumber, group)}
                                                            MenuProps={{ container: typeof document !== 'undefined' ? document.body : undefined }}
                                                            disabled={loadingDeclarationAssignments[group.declarationNumber]}
                                                            variant="outlined"
                                                            renderValue={() => (
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-start'/*added justify content */ }}>
                                                                    {loadingDeclarationAssignments[group.declarationNumber] ? (
                                                                        <>
                                                                            <CircularProgress size={12} sx={{ mr: 1 }} />
                                                                            <Typography sx={{
                                                                                fontSize: '12px',
                                                                                color: theme.palette.primary.main,
                                                                                fontStyle: 'italic'
                                                                            }}>
                                                                                Assigning...
                                                                            </Typography>
                                                                        </>
                                                                    ) : (
                                                                        <Typography sx={{
                                                                            fontSize: '12px',
                                                                            color: theme.palette.text.secondary,/*corrected alignment */
                                                                            textAlign: 'left',
                                                                            width: '100%'
                                                                        }}>
                                                                            {(group.assignedTo?.name && group.assignedTo.name !== 'Unassigned') ? group.assignedTo.name :
                                                                                (group.assignedTo && group.assignedTo !== 'Unassigned') ? group.assignedTo : '-'}
                                                                        </Typography>
                                                                    )}
                                                                </Box>
                                                            )}
                                                            sx={{
                                                                fontSize: '12px',
                                                                '& .MuiOutlinedInput-notchedOutline': {
                                                                    border: 'none',
                                                                },
                                                                '&:hover .MuiOutlinedInput-notchedOutline': {
                                                                    border: 'none',
                                                                },
                                                                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                                                    border: 'none',
                                                                },
                                                                '& .MuiSelect-select': {
                                                                    padding: '2px 24px 2px 0',
                                                                    background: 'transparent',
                                                                    fontSize: '12px',
                                                                    minHeight: 'auto'
                                                                },
                                                                '& .MuiSelect-icon': {
                                                                    right: '0',
                                                                    color: theme.palette.text.secondary
                                                                },
                                                                '&.Mui-disabled': {
                                                                    opacity: 0.8,
                                                                    '& .MuiSelect-icon': {
                                                                        opacity: 0.5
                                                                    }
                                                                }
                                                            }}
                                                            inputProps={{ 'aria-label': 'Assign reviewer' }}
                                                        >
                                                            {reviewers.map((reviewer) => (
                                                                <MenuItem key={reviewer.id} value={reviewer.id} sx={{ fontSize: '12px' }}>
                                                                    {reviewer.name}
                                                                </MenuItem>
                                                            ))}
                                                        </Select>
                                                    </FormControl>
                                                ) : (
                                                    <Typography variant="body2" sx={{ fontSize: "12px", color: 'inherit', textAlign: 'left' /*text alignment changed */ }}>
                                                        {(group.assignedTo && group.assignedTo !== 'Unassigned') ? group.assignedTo : "-"}
                                                    </Typography>
                                                )}
                                            </TableCell>

                                            <TableCell align="left" sx={{
                                                fontSize: "12px",
                                                padding: "12px 16px",
                                                whiteSpace: "nowrap",
                                                width: '20%'
                                            }}>
                                                <Typography variant="body2" sx={{ fontSize: "12px" }}>
                                                    {group.latestUpdate || "N/A"}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                {visibleRows.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                                            <Typography variant="body2" color="textSecondary"></Typography>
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
                            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select": {
                                fontSize: "12px"
                            },
                        }}
                    />
                </Card>

                {/* Dialog for displaying documents within a declaration group */}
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
                    <DialogTitle sx={{
                        fontSize: '14px',
                        fontWeight: 'bold',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '16px 24px 8px 24px',
                        background: '#fafafa',
                        zIndex: 1,
                    }}>
                        <span>Documents for Declaration: {selectedGroup?.declarationNumber}</span>
                        {selectedGroup?.documents && selectedGroup.documents.length > 0 && (
                            <Button
                                variant="contained"
                                size="small"
                                onClick={() => {
                                    handleViewAllDocuments(selectedGroup.documents, selectedGroup.declarationNumber);
                                }}
                                sx={{
                                    fontSize: '12px',
                                    textTransform: 'none',
                                    backgroundColor: theme.palette.primary.main,
                                    '&:hover': {
                                        backgroundColor: theme.palette.primary.dark,
                                    }
                                }}
                            >
                                📂 View All
                            </Button>
                        )}
                    </DialogTitle>

                    <DialogContent>
                        {isLoading ? (
                            <Box display="flex" justifyContent="center" alignItems="center" height="100px">
                                <CircularProgress />
                                <Typography variant="body2" sx={{ ml: 2 }}>
                                    Loading documents...
                                </Typography>
                            </Box>
                        ) : selectedGroup && selectedGroup.documents ? (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Document Type</TableCell>
                                            <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>File Name</TableCell>
                                            <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Status</TableCell>
                                            <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Approved by</TableCell>
                                            <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {selectedGroup.documents.map((doc) => (
                                            <TableRow key={doc.id}>
                                                <TableCell sx={{ fontSize: '12px' }}>
                                                    {toTitleCase(doc.documentType)}
                                                </TableCell>
                                                <TableCell sx={{ fontSize: '12px' }}>{doc.fileName}</TableCell>

                                                <TableCell sx={{ fontSize: '12px' }}>
                                                    <Box display="flex" alignItems="center" gap={1}>
                                                        <StatusIndicator status={doc.status}>
                                                            {doc.status === "PENDING" ? "Pending" :
                                                                doc.status === "APPROVED" ? "Approved" :
                                                                    doc.status === "REJECTED" ? "Rejected" : doc.status}
                                                        </StatusIndicator>

                                                        {doc.status === "REJECTED" && (
                                                            <Tooltip
                                                                title={
                                                                    <Box sx={{ p: 1 }}>
                                                                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                                                            Rejection Details
                                                                        </Typography>
                                                                        <Box sx={{ mb: 1 }}>
                                                                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 500 }}>
                                                                                Reason:
                                                                            </Typography>
                                                                            <Typography variant="body2">
                                                                                {doc.comments || "No comments available"}
                                                                            </Typography>
                                                                        </Box>
                                                                    </Box>
                                                                }
                                                                arrow
                                                                placement="top"
                                                            >
                                                                <ErrorOutlineIcon
                                                                    fontSize="small"
                                                                    sx={{
                                                                        color: theme.palette.error.main,
                                                                        cursor: "pointer",
                                                                        '&:hover': {
                                                                            color: theme.palette.error.dark,
                                                                            transform: 'scale(1.1)'
                                                                        },
                                                                        transition: 'all 0.2s ease'
                                                                    }}
                                                                />
                                                            </Tooltip>
                                                        )}
                                                    </Box>
                                                </TableCell>

                                                <TableCell sx={{ fontSize: '12px', textAlign: 'center' }}>
                                                    <Typography variant="body2" sx={{ fontSize: '12px' }}>
                                                        {(doc.approvedBy && doc.approvedBy !== 'Unassigned') ? doc.approvedBy : '-'}
                                                    </Typography>
                                                </TableCell>

                                                <TableCell>
                                                    <Box display="flex" gap={1}>
                                                        <Tooltip title="View">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => handleOpenPdf(doc.versionId)}
                                                                sx={{
                                                                    color: theme.palette.primary.main,
                                                                    '&:hover': {
                                                                        backgroundColor: theme.palette.primary.light,
                                                                    },
                                                                }}
                                                            >
                                                                <SearchIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>

                                                        <Tooltip title="Download">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => handleDownload(doc.versionId, doc.fileName)}
                                                                sx={{
                                                                    color: theme.palette.success.main,
                                                                    '&:hover': {
                                                                        backgroundColor: theme.palette.success.light,
                                                                    },
                                                                }}
                                                            >
                                                                <Download size={16} />
                                                            </IconButton>
                                                        </Tooltip>

                                                        {role === "uploader" && doc.status === "REJECTED" && (
                                                            <Tooltip title="Replace File">
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => {
                                                                        navigate('/upload', {
                                                                            state: {
                                                                                declarationNumber: selectedGroup.declarationNumber,
                                                                                replaceMode: true
                                                                            }
                                                                        });
                                                                    }}
                                                                    sx={{
                                                                        color: theme.palette.primary.main,
                                                                        "&:hover": { backgroundColor: theme.palette.primary.light },
                                                                    }}
                                                                >
                                                                    <CloudUploadIcon fontSize="small" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}

                                                        {role === "uploader" && (
                                                            <Tooltip title="Delete">
                                                                <IconButton
                                                                    size="small"
                                                                    onClick={() => handleCancelUpload(doc.versionId)}
                                                                    sx={{
                                                                        color: "#d32f2f",
                                                                        "&:hover": { backgroundColor: "#fddede" },
                                                                    }}
                                                                >
                                                                    <DeleteForeverIcon fontSize="small" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
                                                    </Box>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        ) : (
                            <Box display="flex" justifyContent="center" alignItems="center" height="100px">
                                <Typography variant="body2" color="textSecondary">
                                    No documents found
                                </Typography>
                            </Box>
                        )}
                    </DialogContent>

                    <DialogActions>
                        <Button onClick={handleCloseGroupDialog} sx={{ fontSize: '12px' }}>
                            Close
                        </Button>
                    </DialogActions>
                </Dialog>

                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={6000}
                    onClose={() => setSnackbar({ ...snackbar, open: false })}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                >
                    <Alert
                        onClose={() => setSnackbar({ ...snackbar, open: false })}
                        severity={snackbar.severity}
                        sx={{ width: '100%' }}
                    >
                        {snackbar.message}
                    </Alert>
                </Snackbar>
            </Box>
        </>
    );
};

export default DocumentList;
