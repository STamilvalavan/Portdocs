import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import { Snackbar, Alert } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import AddIcon from '@mui/icons-material/Add';
import apiServices, { API_URL1 } from '../../ApiServices/ApiServices';import Checkbox from '@mui/material/Checkbox';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faToggleOff, faToggleOn } from '@fortawesome/free-solid-svg-icons';
import Loader from "react-js-loader";
import { IoIosCheckmarkCircle } from "react-icons/io";
import { MdCancel } from "react-icons/md";
import RestoreIcon from '@mui/icons-material/Restore';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { Dialog, DialogContent,  TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";// Adjust the import path as needed
import {
  Card, Table, Button, TableBody, Box, Breadcrumbs, Link, Typography, TableContainer,
  TablePagination, TableRow, TableCell, TableHead, Select, MenuItem,
  FormControl, InputLabel, TableSortLabel, Tooltip, OutlinedInput, InputAdornment,
  IconButton, Menu, ListItemIcon, ListItemText, useTheme, Popover, Toolbar
} from '@mui/material';
import { styled } from '@mui/system';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import Loading from '../Loading';

const StatusIndicator = styled(Box)(({ status }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '4px 8px',
  borderRadius: '4px',
  fontSize: '12px',
  fontWeight: 'bold',
  
  backgroundColor: status === 'Active' ? "#E8F5E9"  : 
                   status === 'Inactive' ? "#FFEBEE" : 
                   status === 'Deleted' ? '#9E9E9E' :
                   status === 'Rejected' ? '#FFCCBC' :    // light red/orange for rejected
                   status === 'Pending'  ? '#FFE082' :     // yellow
                            '#9E9E9E',      // grey

                   color: status === 'Active' ? "#2E7D32" : 
                    status === 'Inactive' ? "#C62828" :
                    status === 'Deleted' ? '#424242' :
                    status === 'Rejected' ? '#D84315' :    // dark orange/red for rejected
                   status === 'Pending'  ? '#000000' :     // black font for yellow bg
                            '#FFFFFF', 
  height: '24px',
  minWidth: '80px',
}));


 const BulkActions = ({ 
  numSelected, 
  onBulkFreeze, 
  onBulkDelete, 
  onBulkResume,
  onBulkRestore,
  onBulkPermanentDelete, 
  onBulkApprove, 
  onBulkReject,   
  selectedItems, 
  allData, 
  theme, 
  selectedOption 
}) => { 
  const selectedOrgs = useMemo(() => 
    allData.filter(org => selectedItems.includes(org.id)), 
    [allData, selectedItems]
  );
  
  const isDeletedTab = selectedOption === 'deleted';
  const isPendingTab = selectedOption === 'pending'; 
  const isRejectedTab= selectedOption === 'rejected';
  const canApprove = useMemo(() => 
    selectedOrgs.every(org => !org.is_msi && !org.is_delete && org.msa_doc),
    [selectedOrgs]
  );

  const canReject = useMemo(() => 
    selectedOrgs.every(org => !org.is_msi && !org.is_delete),
    [selectedOrgs]
  );
  
  const canFreeze = useMemo(() => 
    selectedOrgs.every(org => !org.is_frozen && !org.is_delete && org.is_msi),
    [selectedOrgs]
  );
  
  const canResume = useMemo(() => 
    selectedOrgs.every(org => org.is_frozen && !org.is_delete),
    [selectedOrgs]
  );
  
  const canDelete = useMemo(() => 
    selectedOrgs.every(org => !org.is_delete),
    [selectedOrgs]
  );

  const canRestore = useMemo(() => 
    selectedOrgs.every(org => org.is_delete),
    [selectedOrgs]
  );

  const canPermanentDelete = useMemo(() => 
    selectedOrgs.every(org => org.is_delete),
    [selectedOrgs]
  );

  if (numSelected === 0) return null;

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1,
        alignItems: 'center',
        ml: selectedOption === 'rejected' ? 0 : 0,
        '& .MuiButton-root': {
          minWidth: '100px',
          width: '100px',
          justifyContent: 'center',
          fontSize: '12px',
          px: 1.5,
          py: 0.5,
        },
      }}
    >
      {/* <Typography variant="subtitle2" sx={{ mr: 1, fontSize: '12px' }}>
        {numSelected} selected
      </Typography> */}

      {/* Bulk Approve (only in Pending tab, and if all selected orgs have MSA doc) */}
      {isPendingTab && canApprove && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkApprove}
          sx={{
            borderColor: theme.palette.success.main,
            color: theme.palette.success.main,
            '&:hover': {
              borderColor: theme.palette.success.dark,
              backgroundColor: theme.palette.success.light,
            },
          }}
          aria-label="Approve selected organizations"
        >
          Approve
        </Button>
      )}

      {/* Bulk Reject (only in Pending tab) */}
      {isPendingTab && canReject && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkReject}
          sx={{
            borderColor: theme.palette.error.main,
            color: theme.palette.error.main,
            '&:hover': {
              borderColor: theme.palette.error.dark,
              backgroundColor: theme.palette.error.light,
            },
          }}
          aria-label="Reject selected organizations"
        >
          Reject
        </Button>
      )}

      {/* Bulk Freeze */}
      {canFreeze && !isDeletedTab && !isPendingTab && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkFreeze}
          sx={{
            borderColor: theme.palette.warning.main,
            color: theme.palette.warning.main,
            '&:hover': {
              borderColor: theme.palette.warning.dark,
              backgroundColor: theme.palette.warning.light,
            },
          }}
          aria-label="Freeze selected organizations"
        >
          Inactive
        </Button>
      )}

      {/* Bulk Resume */}
      {canResume && !isDeletedTab && !isPendingTab && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkResume}
          sx={{
            borderColor: theme.palette.success.main,
            color: theme.palette.success.main,
            '&:hover': {
              borderColor: theme.palette.success.dark,
              backgroundColor: theme.palette.success.light,
            },
          }}
          aria-label="Resume selected organizations"
        >
          activate
        </Button>
      )}

      {/* Bulk Restore (only in Deleted tab) */}
      {isDeletedTab && canRestore && selectedOrgs.every(org => org.is_delete) && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkRestore}
          sx={{
            borderColor: theme.palette.success.main,
            color: theme.palette.success.main,
            '&:hover': {
              borderColor: theme.palette.success.dark,
              backgroundColor: theme.palette.success.light,
            },
          }}
          aria-label="Restore selected organizations"
        >
          Restore
        </Button>
      )}

      {/* Permanent Delete (only in Deleted tab) */}
      {isDeletedTab && canPermanentDelete && selectedOrgs.every(org => org.is_delete) && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkPermanentDelete}
          sx={{
            borderColor: theme.palette.error.main,
            color: theme.palette.error.main,
            '&:hover': {
              borderColor: theme.palette.error.dark,
              backgroundColor: theme.palette.error.light,
            },
          }}
          aria-label="Permanently delete selected organizations"
        >
          Delete
        </Button>
      )}

      {/* Bulk Restore (only in Rejected tab) */}
      {isRejectedTab && canRestore && selectedOrgs.every(org => org.is_rejected) && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkRestore}
          sx={{
            borderColor: theme.palette.success.main,
            color: theme.palette.success.main,
            '&:hover': {
              borderColor: theme.palette.success.dark,
              backgroundColor: theme.palette.success.light,
            },
          }}
          aria-label="Restore selected rejected organizations"
        >
          Restore
        </Button>
      )}
      
      {/* Bulk Delete (only in Active/Inactive tabs) */}
      {canDelete && !isDeletedTab && !isPendingTab && (
        <Button
          variant="outlined"
          size="small"
          onClick={onBulkDelete}
          sx={{
            borderColor: theme.palette.error.main,
            color: theme.palette.error.main,
            '&:hover': {
              borderColor: theme.palette.error.dark,
              backgroundColor: theme.palette.error.light,
            },
          }}
          aria-label="Soft delete selected organizations"
        >
          Delete
        </Button>
      )}
    </Box>
  );
};

const UserTableHead = React.memo(({ order, orderBy, rowCount, onRequestSort, numSelected, filteredDataLength, onSelectAllClick, headLabel }) => {
  

  const theme = useTheme();
  
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

return (
  <TableHead
    sx={{
      background: theme.palette.grey[100],
      borderBottom: `1px solid ${theme.palette.divider}`,
      position: 'sticky',
      top: 0,
      zIndex: 2, // keep header above table body
    }}
  >
    <TableRow>
      <TableCell
        padding="checkbox"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 3, // higher so checkbox stays clickable
          backgroundColor: theme.palette.grey[100],
        }}
      >
        <Checkbox
          indeterminate={numSelected > 0 && numSelected < filteredDataLength}
          checked={filteredDataLength > 0 && numSelected === filteredDataLength}
          onChange={onSelectAllClick}
          inputProps={{ 'aria-label': 'select all organizations' }}
          sx={{
            color: theme.palette.grey[600],
            '&.Mui-checked': {
              color: theme.palette.primary.main,
            },
          }}
        />
      </TableCell>

      {headLabel.map((headCell) =>
        headCell.id === 'actions' ? (
          <TableCell
            key={headCell.id}
            align={headCell.align}
            sx={{
              fontWeight: '600',
              fontSize: '12px',
              padding: '12px 8px',
              whiteSpace: 'nowrap',
              width: headCell.width,
              color: theme.palette.text.primary,
              position: 'sticky',
              top: 0,
              zIndex: 2,
              backgroundColor: theme.palette.grey[100],
            }}
          >
            {headCell.label}
          </TableCell>
        ) : (
          <TableCell
            key={headCell.id}
            align={headCell.align}
            sx={{
              fontWeight: '600',
              fontSize: '12px',
              padding: '12px 8px',
              whiteSpace: 'nowrap',
              width: headCell.width,
              color: theme.palette.text.primary,
              position: 'sticky',
              top: 0,
              zIndex: 2,
              backgroundColor: theme.palette.grey[100],
              '& .MuiTableSortLabel-root': {
                color: theme.palette.text.primary,
                '&:hover': {
                  color: theme.palette.primary.main,
                },
                '&.Mui-active': {
                  color: theme.palette.primary.main,
                },
              },
            }}
          >
            <TableSortLabel
              active={orderBy === headCell.id}
              direction={orderBy === headCell.id ? order : 'asc'}
              onClick={createSortHandler(headCell.id)}
              aria-label={`Sort by ${headCell.label}`}
              tabIndex={0}
              onKeyPress={(e) =>
                e.key === 'Enter' && createSortHandler(headCell.id)(e)
              }
            >
              {headCell.label}
              {orderBy === headCell.id ? (
                <span style={{ display: 'none' }}>
                  {order === 'desc'
                    ? 'sorted descending'
                    : 'sorted ascending'}
                </span>
              ) : null}
            </TableSortLabel>
          </TableCell>
        )
      )}
    </TableRow>
  </TableHead>
);

});

const allHeadLabels = [
  { id: 'username', label: 'Username', align: 'left', width: '12%' },
  { id: 'org_name', label: 'Organization', align: 'left', width: '18%' },
  { id: 'msa_doc', label: 'MSA Doc', align: 'left', width: '15%' },
  { id: 'created_date', label: 'Created Date', align: 'left', width: '10%' },
  { id: 'manager', label: 'Manager', align: 'left', width: '15%' },
  { id: 'auditor', label: 'Auditor', align: 'left', width: '15%' },
  { id: 'status', label: 'Status', align: 'center', width: '8%' },
  { id: 'actions', label: 'Actions', align: 'center', width: '5%' },
];


const UserTableRow = React.memo(({ 
  row, 
  handleEdit, 
  handleDelete, 
  isSelected, 
  handleClick, 
  handleFreeze, 
  PermanentDelete,
  url, 
  handleApprove, 
  handleReject, 
  handleRestore,
  apiServices,
  showManagerAuditor
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [managerName, setManagerName] = useState('...');
  const [auditorName, setAuditorName] = useState('...');
  const theme = useTheme();

  const open = Boolean(anchorEl);

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenMsaDoc = async (docPath) => {
    const cleanedPath = docPath.replace(/^\/+/g, '').replace(/\/+/g, '/');
    const fullUrl = `${url.replace(/\/+$/, '')}/${cleanedPath}`;

  try {
    const response = await fetch(fullUrl);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    // Now open the blob URL
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  } catch (error) {
    console.error('Failed to open blob PDF:', error);
  }
};


  const getStatusText = useMemo(() => {
    if (row.is_rejected && row.is_delete && !row.is_msi) return 'Rejected';
    if (row.is_delete) return 'Deleted';
    if (row.is_msi === false) return 'Pending';
    if (row.is_frozen) return 'Inactive';
    return 'Active';
  }, [row]);

  return (
    <TableRow
      hover
      role="checkbox"
      aria-checked={isSelected}
      selected={isSelected}
      sx={{
        '&:nth-of-type(odd)': {
          backgroundColor: theme.palette.grey[50],
        },
        '&:hover': {
          backgroundColor: theme.palette.grey[100],
        },
        '& td': {
          fontSize: '12px',
          padding: '8px',
          whiteSpace: 'nowrap',
        },
      }}
    >
      <TableCell padding="checkbox">
        <Checkbox
          checked={isSelected}
          onChange={() => handleClick(row.id)}
          aria-label={`Select organization ${row.org_name}`}
        />
      </TableCell>

      <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize:'12px' }}>
        {row.username}
      </TableCell>

      {row.is_rejected && (
        <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize:'12px' }}>
          <Tooltip title={row.full_name || '-'} arrow>
            <span>{row.full_name || '-'}</span>
          </Tooltip>
        </TableCell>
      )}
      
      <TableCell sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize:'12px' }}>
        <Tooltip title={row.org_name} arrow>
          <span>{row.org_name.length > 20 ? `${row.org_name.substring(0, 20)}...` : row.org_name}</span>
        </Tooltip>
      </TableCell>
      
      <TableCell sx={{ 
        padding: '8px', 
        whiteSpace: 'nowrap',
        fontSize: '12px',
        maxWidth: '150px',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }}>
        {row.msa_doc ? (
          <Tooltip title={row.msa_doc} arrow placement="top-start">
            <span>
              <span
                onClick={() => handleOpenMsaDoc(row.msa_doc)}
                style={{ 
                  color: theme.palette.primary.main, 
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                {row.msa_doc.split('/').pop()}
              </span>
            </span>
          </Tooltip>
        ) : "Null"}
      </TableCell>
      
    <TableCell align="left" sx={{ padding: '8px', whiteSpace: 'nowrap', fontSize:'12px' }}>
  {row.created_date ? dayjs(row.created_date).format("DD/MM/YYYY") : "N/A"}
</TableCell>
      
{showManagerAuditor && (
  <TableCell>
    <Tooltip title={row.audit_manager_name || '-'} arrow>
      <span>{row.audit_manager_name || '-'}</span>
    </Tooltip>
  </TableCell>
)}

{showManagerAuditor && (
  <TableCell>
    <Tooltip title={row.auditor_name || '-'} arrow>
      <span>{row.auditor_name || '-'}</span>
    </Tooltip>
  </TableCell>
)}
      
      <TableCell align="center">
        <StatusIndicator status={getStatusText}>
          {getStatusText}
        </StatusIndicator>
      </TableCell>
      
      <TableCell align="center">
        <IconButton
          aria-label={`More actions for ${row.org_name}`}
          aria-controls={open ? 'actions-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          aria-haspopup="true"
          onClick={handleMenuClick}
        >
          <MoreVertIcon />
        </IconButton>

        <Menu
          id={`actions-menu-${row.id}`}
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
           disableScrollLock 
          PaperProps={{
            style: {
              width: 'auto',
              boxShadow: theme.shadows[3],
            },
          }}
          MenuListProps={{
            'aria-labelledby': `actions-button-${row.id}`,
          }}
        >
          {row.is_delete ? (
            <>
              <MenuItem onClick={() => { handleRestore(row.id); handleMenuClose(); }}>
                <ListItemIcon><RestoreIcon /></ListItemIcon>
                <ListItemText>Restore</ListItemText>
              </MenuItem>
              <MenuItem onClick={() => { PermanentDelete(row.id); handleMenuClose(); }}>
                <ListItemIcon><DeleteIcon /></ListItemIcon>
                <ListItemText>Delete</ListItemText>
              </MenuItem>
            </>
          ) : !row.is_msi ? (
            <>
              {row.msa_doc ? (
                <MenuItem onClick={() => { handleApprove(row.id); handleMenuClose(); }}>
                  <ListItemIcon><IoIosCheckmarkCircle /></ListItemIcon>
                  <ListItemText>Approve</ListItemText>
                </MenuItem>
              ) : (
                <MenuItem disabled>
                  <ListItemIcon><IoIosCheckmarkCircle /></ListItemIcon>
                  <ListItemText>Approve</ListItemText>
                </MenuItem>
              )}
              <MenuItem onClick={() => { handleReject(row.id); handleMenuClose(); }}>
                <ListItemIcon><MdCancel /></ListItemIcon>
                <ListItemText>Reject</ListItemText>
              </MenuItem>
            </>
          ) : (
            <>
              <MenuItem onClick={() => { handleEdit(row.id); handleMenuClose(); }}>
                <ListItemIcon><EditIcon /></ListItemIcon>
                <ListItemText>Edit</ListItemText>
              </MenuItem>
              {row.is_frozen ? (
                <MenuItem onClick={() => { handleFreeze(row.id, false); handleMenuClose(); }}>
                  <ListItemIcon><FontAwesomeIcon icon={faToggleOn} /></ListItemIcon>
                  <ListItemText>Active</ListItemText>
                </MenuItem>
              ) : (
                <MenuItem onClick={() => { handleFreeze(row.id, true); handleMenuClose(); }}>
                  <ListItemIcon><FontAwesomeIcon icon={faToggleOff} /></ListItemIcon>
                  <ListItemText>Inactive</ListItemText>
                </MenuItem>
              )}
              <MenuItem onClick={() => { handleDelete(row.id); handleMenuClose(); }}>
                <ListItemIcon><DeleteIcon /></ListItemIcon>
                <ListItemText>Delete</ListItemText>
              </MenuItem>
            </>
          )}
        </Menu>
      </TableCell>
    </TableRow>
  );
});
const OrganizationList = () => {
  const [allData, setAllData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentTab, setCurrentTab] = useState('active');
  const isDeletedTab = currentTab === 'deleted';
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('created_date');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [selected, setSelected] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const theme = useTheme();
  
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  // --- Access dialog state (add near other useState calls) ---
const [accessDialogOpen, setAccessDialogOpen] = useState(false);
const [accessOrgId, setAccessOrgId] = useState(null); // the org we're approving
const [formData, setFormData] = useState({
  services: {
    dms: false,
    audit: false,
    reconciliation: false,
    auditDetails: { auditor: '', manager: '' },
    reconciliationDetails: { auditor: '', manager: '' }
  }
});
const [accessError, setAccessError] = useState('');
const [auditorManagerMapping, setAuditorManagerMapping] = useState([]);

const fetchAuditorManagerMapping = async () => {
  try {
    const mappingData = await apiServices.getManagerlistAuditor();
    setAuditorManagerMapping(mappingData?.auditors || []);
  } catch (error) {
    console.error("❌ Error fetching auditor-manager mapping:", error);
  }
};

const [showAuditDetails, setShowAuditDetails] = useState(false);
const [auditorsList, setAuditorsList] = useState([]); // if you already have this, keep it
const [managersList, setManagersList] = useState([]); // if you already have this, keep it
const handleServiceToggle = (serviceKey) => {
  setFormData((prev) => {
    const newServices = { ...prev.services };
    newServices[serviceKey] = !newServices[serviceKey];

    // Auto-enable DMS if Audit is turned on
    if (serviceKey === "audit" && newServices.audit) {
      newServices.dms = true;
    }

    // Control visibility for each section separately
    if (!newServices.audit) {
      newServices.auditDetails = { auditor: "", manager: "" };
    }
    if (!newServices.reconciliation) {
      newServices.reconciliationDetails = { auditor: "", manager: "" };
    }

    // Show dropdowns if any service needing details is active
    setShowAuditDetails(newServices.audit || newServices.reconciliation);

    return { ...prev, services: newServices };
  });
};
const handleChange = (e) => {
  const { name, value } = e.target;

  if (name.startsWith("services.auditDetails.")) {
    const field = name.split(".").pop();
    setFormData((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        auditDetails: {
          ...prev.services.auditDetails,
          [field]: value,
        },
      },
    }));
  } else if (name.startsWith("services.reconciliationDetails.")) {
    const field = name.split(".").pop();
    setFormData((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        reconciliationDetails: {
          ...(prev.services?.reconciliationDetails || { auditor: "", manager: "" }),
          [field]: value,
        },
      },
    }));
  } else {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }
};

const handleManagerChange = (e) => {
  // specific handler used in your pasted JSX
  const { name, value } = e.target;
  // name expected to be "services.auditDetails.manager"
  handleChange({ target: { name, value } });
};
const handleSaveAccessAndApprove = async () => {
  // simple validation: at least one service must be true
  if (!formData.services.dms && !formData.services.audit && !formData.services.reconciliation) {
    setAccessError('Please select at least one access option before approving.');
    return;
  }
  // if audit enabled, ensure auditor/manager selected
  if (showAuditDetails && formData.services.audit && (!formData.services.auditDetails.auditor || !formData.services.auditDetails.manager)) {
    setAccessError('Please select Auditor and Manager for Audit Service.');
    return;
  }

  setIsLoading(true);
  try {
    // 1) update services on backend
    // expected API signature: apiServices.updateOrganizationServices(id, { dms: true, audit: false, ... })
    // If you don't have such an endpoint, you can add it or update the org with existing update API.
    const payload = {
      services: {
        dms: !!formData.services.dms,
        audit: !!formData.services.audit,
        reconciliation: !!formData.services.reconciliation,
        auditDetails: { ...formData.services.auditDetails },
        reconciliationDetails: { ...formData.services.reconciliationDetails }
      }
    };

    if (!accessOrgId) {
      throw new Error('No organization selected for approval.');
    }

    // update services on server - implement updateOrganizationServices in ApiServices if not present
    if (apiServices.updateOrganizationServices) {
      await apiServices.updateOrganizationServices(accessOrgId, payload);
    } else if (apiServices.updateOrganization) {
      // fallback if you have a generic update endpoint
      await apiServices.updateOrganization(accessOrgId, payload);
    } else {
      // last fallback: log a warning - you must add an API on backend to persist services
      console.warn('No API to persist services found. Skipping backend update.');
    }

    // 2) call approve API (existing)
    await apiServices.approvemsiOrganization(accessOrgId);

    // 3) close dialog, refresh and show success
    setAccessDialogOpen(false);
    setAccessOrgId(null);
    setSnackbar({ open: true, message: 'Organization approved with access', severity: 'success' });
    fetchAllOrganizations();

  } catch (err) {
    console.error(err);
    setSnackbar({ open: true, message: 'Error saving access / approving organization', severity: 'error' });
  } finally {
    setIsLoading(false);
  }
};
useEffect(() => {
  const loadAll = async () => {
    await fetchAuditorsAndManagers();
    await fetchAuditorManagerMapping();
  };
  loadAll();
}, []);
const handleAuditorChange = (e) => {
  const selectedAuditorId = e.target.value;

  // Find auditor → manager mapping
  const mapping = auditorManagerMapping.find(a => a.auditor_id === selectedAuditorId);

  let matchedManagerId = '';
  if (mapping && mapping.managers?.length > 0) {
    const matchedManager = managersList.find((m) =>
      mapping.managers[0] &&
      (
        m.name?.toLowerCase().includes(mapping.managers[0].toLowerCase()) ||
        m.email?.toLowerCase() === mapping.managers[0].toLowerCase()
      )
    );
    matchedManagerId = matchedManager ? matchedManager.id : '';
  }

  // Update both auditor and manager in state
  setFormData(prev => ({
    ...prev,
    services: {
      ...prev.services,
      auditDetails: {
        ...prev.services.auditDetails,
        auditor: selectedAuditorId,
        manager: matchedManagerId
      }
    }
  }));
};

  const anchorRef = useRef(null);
  const tableContainerRef = useRef(null); 
  const [anchorEl, setAnchorEl] = useState(null);
  const url = API_URL1;
const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [loading, setLoading] = useState(true);
  const selectedOption = useMemo(() => {
    if (id === 'user-active') return 'active';
    if (id === 'user-inactive') return 'inactive';
    if (id === 'user-deleted') return 'deleted';
    if (id === 'user-pending') return 'pending';
    if (id === 'user-rejected') return 'rejected';
    return 'all';
  }, [id]);

  const headLabel = useMemo(() => {
    if (selectedOption === 'rejected') {
      // Redistribute widths when Manager and Auditor columns are hidden
      return [
        { id: 'username', label: 'Username', align: 'left', width: '12%' },
        { id: 'full_name', label: 'Name', align: 'left', width: '15%' },
        { id: 'org_name', label: 'Organization', align: 'left', width: '20%' },
        { id: 'msa_doc', label: 'MSA Doc', align: 'left', width: '18%' },
        { id: 'created_date', label: 'Created Date', align: 'left', width: '12%' },
        { id: 'status', label: 'Status', align: 'center', width: '10%' },
        { id: 'actions', label: 'Actions', align: 'center', width: '8%' },
      ];
    }
    return allHeadLabels;
  }, [selectedOption]);

  const showManagerAuditor = selectedOption !== 'rejected';

 useEffect(() => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  }, [page, rowsPerPage]);

const fetchAllOrganizations = useCallback(async () => {
  try {
    setLoading(true);
    const [orgsResponse, pendingResponse, rejectedResponse] = await Promise.all([
      apiServices.getOrganizations(),
      apiServices.pendingMsiOrganizations(),
      apiServices.getRejectedOrganizations()
    ]);
    
    const orgMap = new Map();
    console.log("Fetched organizations:", orgsResponse, pendingResponse, rejectedResponse);

    // Process approved organizations
    orgsResponse.approved_organizations.forEach(org => {
      orgMap.set(org.id, {
        id: org.id,
        username: org.auth_user.username,
        org_name: org.company_name,
        msa_doc: org.contract_doc,
        created_date: org.created_at,
        is_frozen: org.is_frozen,
        is_delete: org.is_delete,
        is_msi: org.is_msi === true,
        is_rejected: org.is_rejected || false,
        auditor_name: org.auditor_name || '',
        audit_manager_name: org.audit_manager_name || ''
      });
    });

    // Process pending organizations
    pendingResponse.pending_organizations.forEach(org => {
      if (!orgMap.has(org.id)) {
        orgMap.set(org.id, {
          id: org.id,
          username: org.auth_user.username,
          org_name: org.company_name,
          msa_doc: org.contract_doc,
          created_date: org.created_at,
          is_frozen: false,
          is_delete: false,
          is_msi: false,
          is_rejected: org.is_rejected || false,
          auditor_name: org.auditor_name || '', 
          audit_manager_name: org.audit_manager_name || '' 
        });
      }
    });

    // Process rejected organizations
    if (rejectedResponse) {
      const rejectedOrgs = rejectedResponse.rejected_organizations || rejectedResponse;
      if (Array.isArray(rejectedOrgs)) {
        rejectedOrgs.forEach(org => {
          if (!orgMap.has(org.id)) {
            orgMap.set(org.id, {
              id: org.id,
              username: org.username || 'Unknown',
              full_name: org.full_name || '-',
              org_name: org.company_name,
              msa_doc: org.msa_doc || null,
              created_date: org.created_date || null,
              is_frozen: false,
              is_delete: org.is_delete !== undefined ? org.is_delete : true,
              is_msi: false,
              is_rejected: true,
              auditor_name: '',
              audit_manager_name: ''
            });
          }
        });
      }
    }

    setAllData(Array.from(orgMap.values()));
  } catch (error) {
    console.error("Error fetching organizations:", error);
    setSnackbar({ open: true, message: 'Error fetching organizations', severity: 'error' });
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  setPage(0);
  setSelected([]);
  fetchAllOrganizations();

  // Auto-refresh every 10 seconds (adjust as needed)
  // const interval = setInterval(() => {
  //   fetchAllOrganizations();
  // }, 10000);

  // return () => clearInterval(interval); // cleanup on unmount
}, [id, fetchAllOrganizations]);

const filterOrganizations = useCallback((orgs) => {
  const searchTermLower = searchTerm.toLowerCase();

  return orgs.filter(org => {
    // --- Status text (for search matching) ---
    let statusText = 'active';

    if (org.is_rejected) {
      statusText = 'rejected';
    } else if (org.is_delete) {
      statusText = 'deleted';
    } else if (!org.is_msi) {
      statusText = 'pending';
    } else if (org.is_frozen) {
      statusText = 'inactive';
    }

    // --- Search matching ---
    const matchesSearch =
      !searchTerm ||
      org.username?.toLowerCase().includes(searchTermLower) ||
      org.org_name?.toLowerCase().includes(searchTermLower) ||
      org.auditor_name?.toLowerCase().includes(searchTermLower) ||
      org.audit_manager_name?.toLowerCase().includes(searchTermLower) ||
      statusText.includes(searchTermLower) ||
      (org.created_date &&
        dayjs(org.created_date)
          .format('DD/MM/YYYY')
          .includes(searchTermLower));

    // --- Tab filtering (fixed logic) ---
    const statusMatch = {
      all: true,

      active:
        org.is_msi &&
        !org.is_delete &&
        !org.is_frozen &&
        !org.is_rejected,

      inactive:
        org.is_msi &&
        !org.is_delete &&
        org.is_frozen &&
        !org.is_rejected,

      deleted:
        org.is_delete &&
        !org.is_rejected,

      pending:
        !org.is_msi &&
        !org.is_delete &&
        !org.is_rejected,

      rejected:
        org.is_rejected,
    };

    // --- Date filter ---
    const matchesDate =
      !selectedDate ||
      (org.created_date &&
        dayjs(org.created_date).isSame(selectedDate, 'day'));

    return matchesSearch && statusMatch[selectedOption] && matchesDate;
  });
}, [searchTerm, selectedOption, selectedDate]);




  const sortData = useCallback((dataToSort, order, orderBy) => {
    return [...dataToSort].sort((a, b) => {
      let comparison = 0;
      if (orderBy === 'username') {
        comparison = a.username.localeCompare(b.username);
      } else if (orderBy === 'full_name') {
        comparison = (a.full_name || '').localeCompare(b.full_name || '');
      } else if (orderBy === 'org_name') {
        comparison = a.org_name.localeCompare(b.org_name);
            } else if (orderBy === 'msa_doc') {
      // Add MSA Doc sorting logic here
      const msaA = a.msa_doc || '';
      const msaB = b.msa_doc || '';
      comparison = msaA.localeCompare(msaB);
      } else if (orderBy === 'created_date') {
        comparison = new Date(a.created_date).getTime() - new Date(b.created_date).getTime();
      } else if (orderBy === 'status') {
        comparison = (a.is_frozen === b.is_frozen) ? 0 : (a.is_frozen ? -1 : 1);
      } else if (orderBy === 'manager') {
        comparison = (a.audit_manager_name || '').localeCompare(b.audit_manager_name || '');
      } else if (orderBy === 'auditor') {
        comparison = (a.auditor_name || '').localeCompare(b.auditor_name || '');
      }
      
      return order === 'asc' ? comparison : -comparison;
    });
  }, []);

  const tableState = useMemo(() => {
    const filtered = filterOrganizations(allData);
    const sorted = sortData(filtered, order, orderBy);
    const visible = sorted.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
    
    return {
      filteredData: filtered,
      sortedData: sorted,
      visibleRows: visible,
      totalCount: filtered.length
    };
  }, [allData, filterOrganizations, sortData, order, orderBy, page, rowsPerPage]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toLowerCase());
    setPage(0);
    setSelected([]);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSelectedDate(null);
    setPage(0);
    setSelected([]);
  };

  const handleSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleClick = useCallback((id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }, []);

  const isSelected = useCallback((id) => selected.includes(id), [selected]);

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = tableState.filteredData.map((row) => row.id);
      setSelected(newSelected);
      return;
    }
    setSelected([]);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0); 
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    if (date) {
      const formattedDate = dayjs(date).format('DD/MM/YYYY');
      setSearchTerm(formattedDate);
    } else {
      setSearchTerm('');
    }
    setPage(0);
    setSelected([]);
    setAnchorEl(null);
  };

  const handleEdit = (id) => navigate(`/CompanyUpdate/${id}`);
  const handleAddOrganization = () => navigate('/companycreation');

  const handleAction = async (action, id, confirmMsg, apiCall) => {
    if (!window.confirm(confirmMsg)) return;
    try {
      setIsLoading(true);
      await apiCall(id);
      fetchAllOrganizations();
      setSelected([]);
      setSnackbar({ open: true, message: `Organization ${action} successfully`, severity: 'success' });
    } catch (error) {
      console.error(`Error performing ${action}:`, error);
      setSnackbar({ open: true, message: `Error performing ${action}`, severity: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const PermanentDelete = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this organization?")) return;
    try {
      setIsLoading(true);
      await apiServices.permanentOrganizationdelete(id);
      fetchAllOrganizations();
      setSelected([]);
      setSnackbar({ open: true, message: 'Organization permanently deleted', severity: 'success' });
    } catch (error) {
      console.error("Error deleting organization:", error);
      setSnackbar({ open: true, message: 'Error deleting organization', severity: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAuditorsAndManagers = async () => {
  try {
    const [auditors, managers] = await Promise.all([
      apiServices.getAuditor(),
      apiServices.getManager()
    ]);

    console.log("✅ Auditors:", auditors);
    console.log("✅ Managers:", managers);

    setAuditorsList(auditors || []);
    setManagersList(managers || []);
  } catch (error) {
    console.error("❌ Failed to fetch auditors/managers:", error);
    setSnackbar({
      open: true,
      message: "Failed to load Auditor and Manager lists",
      severity: "error",
    });
  }
};

  const handleDelete = (id) => handleAction('delete', id, "Are you sure you want to delete this organization?", apiServices.deleteOrganization);
  const handleRestore = (id) => handleAction('restore', id, "Are you sure you want to restore this organization?", apiServices.RestoreOrganizationdelete);
  const handleFreeze = (id, freeze) => handleAction(freeze ? 'freeze' : 'resume', id, `Are you sure you want to ${freeze ? 'freeze' : 'resume'} this organization?`, freeze ? apiServices.freezeOrganization : apiServices.resumeOrganization);
// wrapper approve that fetches org details and opens dialog when needed
const handleApprove = async (id) => {
  try {
    setIsLoading(true);

    // Get organization details from allData
    const orgFromList = allData.find(o => o.id === id);
    
    // ✅ Check if org has MSA doc AND manager/auditor assigned
    const hasMsaDoc = !!orgFromList?.msa_doc;
    const hasManagerAuditor = !!(orgFromList?.audit_manager_name && orgFromList?.auditor_name);
    
    // ✅ If MSA doc present AND manager/auditor assigned, approve directly without dialog
    if (hasMsaDoc && hasManagerAuditor) {
      console.log('✅ MSA doc and manager/auditor present - approving directly');
      await handleAction(
        'approve',
        id,
        "Are you sure you want to approve this organization?",
        apiServices.approvemsiOrganization
      );
      setIsLoading(false);
      return;
    }

    // ✅ Otherwise, fetch full org details to check services
    let orgDetails;
    try {
      orgDetails = await apiServices.getOrganizationById(id);
      orgDetails = orgDetails?.data || orgDetails;
    } catch (e) {
      orgDetails = orgFromList || {};
    }

    const servicesFromApi = orgDetails.services || {
      dms: orgDetails.dms || false,
      audit: orgDetails.audit || false,
      reconciliation: orgDetails.reconciliation || false,
      auditDetails: orgDetails.auditDetails || { auditor: '', manager: '' },
      reconciliationDetails: orgDetails.reconciliationDetails || { auditor: '', manager: '' }
    };

    const anySelected = !!(
      servicesFromApi.dms ||
      servicesFromApi.audit ||
      servicesFromApi.reconciliation
    );

    // ✅ If no services selected, show dialog to configure
    if (!anySelected) {
      setFormData({
        services: {
          dms: !!servicesFromApi.dms,
          audit: !!servicesFromApi.audit,
          reconciliation: !!servicesFromApi.reconciliation,
          auditDetails: {
            auditor: servicesFromApi.auditDetails?.auditor || '',
            manager: servicesFromApi.auditDetails?.manager || ''
          },
          reconciliationDetails: {
            auditor: servicesFromApi.reconciliationDetails?.auditor || '',
            manager: servicesFromApi.reconciliationDetails?.manager || ''
          }
        }
      });

      setShowAuditDetails(!!servicesFromApi.audit || !!servicesFromApi.reconciliation);
      setAccessOrgId(id);
      setAccessError('');
      await fetchAuditorsAndManagers();
      setAccessDialogOpen(true);
      setIsLoading(false);
      return;
    }

    // ✅ Services already configured, approve directly
    await handleAction(
      'approve',
      id,
      "Are you sure you want to approve this organization?",
      apiServices.approvemsiOrganization
    );

  } catch (error) {
    console.error('Error in handleApprove wrapper', error);
    setSnackbar({ open: true, message: 'Error while approving', severity: 'error' });
  } finally {
    setIsLoading(false);
  }
};


  const handleReject = (id) => handleAction('reject', id, "Are you sure you want to reject this organization?", apiServices.rejectmsiOrganization);

  const handleBulkAction = async (action, confirmMsg, apiCall) => {
    if (selected.length === 0) return;
    
    const selectedOrgs = allData.filter(org => selected.includes(org.id));
    const eligibleOrgs = selectedOrgs.filter(org => {
      const isDeletedView = selectedOption === 'deleted';
      const isPendingView = selectedOption === 'pending';
      const isRejectedView = selectedOption === 'rejected';
      
      switch (action) {
        case 'freeze':
          return !isDeletedView && !isPendingView && !isRejectedView && !org.is_frozen && !org.is_delete && org.is_msi;
        case 'resume':
          return !isDeletedView && !isPendingView && !isRejectedView && org.is_frozen && !org.is_delete;
        case 'delete':
          return !isDeletedView && !isPendingView && !isRejectedView && !org.is_delete;
        case 'restore':
          return (isDeletedView || isRejectedView) && org.is_delete;
        case 'permanent_delete':
          return (isDeletedView || isRejectedView) && org.is_delete;
        case 'approve':
          return isPendingView && !org.is_msi && !org.is_delete && org.msa_doc;
        case 'reject':
          return isPendingView && !org.is_msi && !org.is_delete;
        default:
          return true;
      }
    });

    if (eligibleOrgs.length === 0) {
      setSnackbar({ 
        open: true, 
        message: `No organizations are eligible for ${action}`, 
        severity: 'warning' 
      });
      return;
    }

    if (eligibleOrgs.length > 5) {
      const proceed = window.confirm(
        `You are about to ${action} ${eligibleOrgs.length} organizations.\n\n` +
        `First 5 organizations:\n${eligibleOrgs.slice(0, 5).map(o => o.org_name).join('\n')}\n\n` +
        `Are you sure you want to proceed?`
      );
      if (!proceed) return;
    } else {
      if (!window.confirm(`${confirmMsg} ${eligibleOrgs.length} organization(s)?`)) return;
    }

    try {
      setIsLoading(true);
      
      const apiCallToUse = (action === 'permanent_delete') ? apiServices.permanentOrganizationdelete : apiCall;
      
      const promises = eligibleOrgs.map(org => apiCallToUse(org.id));
      await Promise.all(promises);
      
      fetchAllOrganizations();
      setSelected([]);
      setSnackbar({ 
        open: true, 
        message: `Successfully ${action}d ${eligibleOrgs.length} organization(s)`, 
        severity: 'success' 
      });
    } catch (error) {
      console.error(`Error performing bulk ${action}:`, error);
      setSnackbar({ 
        open: true, 
        message: `Error performing bulk ${action}`, 
        severity: 'error' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkFreeze = () => handleBulkAction('freeze', 'Are you sure you want to freeze', apiServices.freezeOrganization);
  const handleBulkResume = () => handleBulkAction('resume', 'Are you sure you want to resume', apiServices.resumeOrganization);
  const handleBulkDelete = () => handleBulkAction('delete', 'Are you sure you want to delete', apiServices.deleteOrganization);
  const handleBulkRestore = () => handleBulkAction('restore','Are you sure you want to restore',apiServices.RestoreOrganizationdelete);
  const handleBulkPermanentDelete = () => handleBulkAction('permanent_delete','Are you sure you want to permanently delete',apiServices.permanentOrganizationdelete);
  const handleBulkApprove = () => handleBulkAction('approve', 'Are you sure you want to approve', apiServices.approvemsiOrganization);
  const handleBulkReject = () => handleBulkAction('reject', 'Are you sure you want to reject', apiServices.rejectmsiOrganization);

  const optionLabelMap = {
    all: 'All Organizations',
    active: 'Active',
    inactive: 'Inactive',
    deleted: 'Deleted',
    pending: 'Pending Approval',
    rejected: 'Rejected'
  };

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
           {/* Add Loading Component */}
              <Loading 
                loading={loading} 
                onFinish={() => console.log("Loading finished")} 
              /> 
          
      {/* Loading indicator */}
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
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        marginTop:'0px',
        padding: '10px 24px',
        border: '1px solid #ccc',
        borderRadius: '10px',
        backgroundColor: '#fafafa',
        my: 2,
      }}>
        <Box sx={{
          width: '100%',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {Object.entries(optionLabelMap).map(([value, label]) => (
              <Button
                key={value}
                onClick={() => navigate(`/OrganizationList/${value === 'all' ? '' : `user-${value}`}`)}
                disableRipple
                sx={{
                  fontSize: '12px',
                  textTransform: 'none',
                  color: selectedOption === value ? '#5C4DFF' : '#888',
                  fontWeight: selectedOption === value ? '600' : '400',
                  borderRadius: 0,
                  padding: '4px 0',
                  minWidth: 'auto',
                  borderBottom: selectedOption === value ? '2px solid #5C4DFF' : '2px solid transparent',
                  '&:hover': {
                    backgroundColor: 'transparent',
                    color: '#5C4DFF',
                    borderBottom: '2px solid #5C4DFF',
                  },
                }}
                aria-label={`View ${label}`}
              >
                {label}
              </Button>
            ))}
          </Box>

          <Button
            variant="contained"
            onClick={handleAddOrganization}
            startIcon={<AddIcon />}
            sx={{
              backgroundColor: 'black',
              color: 'white',
              fontSize: '12px',
              borderRadius: '7px',
              height: '36px',
              minWidth: '150px',
              '&:hover': { backgroundColor: '#424242' },
            }}
            aria-label="Add new organization"
          >
            New Organization
          </Button>
        </Box>
      </Box>

      <Card sx={{
        backgroundColor: theme.palette.background.paper,
        boxShadow: theme.shadows[1],
        padding:'10px',
        borderRadius: '8px',
        border: `1px solid ${theme.palette.divider}`,
      }}>
        <Box 
          display="flex" 
          justifyContent="space-between" 
          alignItems="center" 
          mb={0.5}
          minHeight="40px"
        >
           <Box display="flex" gap={1.5} alignItems="center">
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
            <Popover
              open={Boolean(anchorEl)}
              anchorEl={anchorEl}
              onClose={() => setAnchorEl(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            >
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  value={selectedDate}
                  onChange={handleDateChange}
                  format="DD/MM/YYYY"
                  aria-label="Select date for filtering"
                  openTo="day"
                  disableOpenPicker
                  slotProps={{ textField: { sx: { display: 'none' } } }}
                  open={true}
                  onClose={() => setAnchorEl(null)}
                />
              </LocalizationProvider>
            </Popover>
          </Box>

          <BulkActions
            numSelected={selected.length}
            onBulkFreeze={handleBulkFreeze}
            onBulkDelete={handleBulkDelete}
            onBulkResume={handleBulkResume}
            onBulkRestore={handleBulkRestore}
            onBulkPermanentDelete={handleBulkPermanentDelete}
            onBulkApprove={handleBulkApprove}
            onBulkReject={handleBulkReject}
            selectedItems={selected}
            allData={allData}
            theme={theme}
            selectedOption={selectedOption}
          />
        </Box>

        <TableContainer 
          sx={{ 
            width: '100%', 
            maxHeight: '350px', 
            overflowY: 'auto',
            ...(selectedOption === 'rejected' && {
              '& .MuiTable-root': {
                tableLayout: 'fixed',
              }
            })
          }}
          ref={tableContainerRef}
        >
          <Table size="small" aria-label="Organizations table" stickyHeader>
            <UserTableHead 
              order={order}
              orderBy={orderBy}
              onRequestSort={handleSort}
              onSelectAllClick={handleSelectAllClick}
              numSelected={selected.length}
              filteredDataLength={tableState.filteredData.length}
              headLabel={headLabel}
            />
            <TableBody>
              {tableState.visibleRows.map(row => (
                <UserTableRow
                  key={row.id}
                  row={row}
                  handleEdit={handleEdit}
                  handleDelete={handleDelete}
                  PermanentDelete={PermanentDelete}
                  isSelected={isSelected(row.id)}
                  handleClick={handleClick}
                  handleFreeze={handleFreeze}
                  handleApprove={handleApprove}
                  handleReject={handleReject}
                  handleRestore={handleRestore}
                  url={url}
                  apiServices={apiServices}
                  showManagerAuditor={showManagerAuditor}
                />
              ))}
              {tableState.filteredData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={headLabel.length + 1} align="center">
                    
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
{/* --- Access Dialog (opened when approver must choose access) --- */}
<Dialog
  open={accessDialogOpen}
  onClose={() => setAccessDialogOpen(false)}
  maxWidth="sm"
  fullWidth
  aria-labelledby="access-dialog-title"
>
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 }}>
    <Typography id="access-dialog-title" variant="h6">Set Access Before Approve</Typography>
    <IconButton onClick={() => setAccessDialogOpen(false)} aria-label="close dialog">
      <CloseIcon />
    </IconButton>
  </Box>

 <DialogContent
  sx={{
    overflow: 'visible', // ✅ Removes internal scroll
  }}
>
    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
      Access
    </Typography>
    {accessError && <Typography color="error" sx={{ mb: 2 }}>{accessError}</Typography>}

    {/* Document Management Toggle */}
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      p: 1.5,
      borderRadius: 1,
      bgcolor: formData.services.dms ? '#f0faf5' : 'transparent',
      width: '98%'
    }}>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        Document Management
      </Typography>
      <Box
        onClick={() => handleServiceToggle('dms')}
        role="button"
        tabIndex={0}
        sx={{
          width: 44,
          height: 24,
          borderRadius: 12,
          bgcolor: formData.services.dms ? '#00b359' : '#e0e0e0',
          position: 'relative',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        <Box sx={{
          position: 'absolute',
          top: 2,
          left: formData.services.dms ? 22 : 2,
          width: 20,
          height: 20,
          borderRadius: '50%',
          bgcolor: 'white',
          transition: 'all 0.2s ease',
          boxShadow: 1
        }} />
      </Box>
    </Box>

    {/* Audit Service Toggle */}
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      p: 1.5,
      borderRadius: 1,
      bgcolor: formData.services.audit ? '#f0faf5' : 'transparent',
      width: '98%'
    }}>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        Audit Service
      </Typography>
      <Box
        onClick={() => {
          if (formData.services.dms || !formData.services.audit) {
            handleServiceToggle('audit');
          } else {
            // if DMS not enabled, don't allow enabling audit (behavior from your snippet)
            setAccessError('Enable Document Management first to allow Audit Service');
            setTimeout(() => setAccessError(''), 2500);
          }
        }}
        sx={{
          width: 44,
          height: 24,
          borderRadius: 12,
          bgcolor: formData.services.audit ? '#00b359' : '#e0e0e0',
          position: 'relative',
          cursor: formData.services.dms || formData.services.audit ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s ease',
          opacity: formData.services.dms || formData.services.audit ? 1 : 0.5
        }}
      >
        <Box sx={{
          position: 'absolute',
          top: 2,
          left: formData.services.audit ? 22 : 2,
          width: 20,
          height: 20,
          borderRadius: '50%',
          bgcolor: 'white',
          transition: 'all 0.2s ease',
          boxShadow: 1
        }} />
      </Box>
    </Box>

    {/* Reconciliation Toggle */}
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      p: 1.5,
      borderRadius: 1,
      bgcolor: formData.services.reconciliation ? '#f0faf5' : 'transparent',
      width: '98%'
    }}>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        Reconciliation
      </Typography>
      <Box
        onClick={() => handleServiceToggle('reconciliation')}
        sx={{
          width: 44,
          height: 24,
          borderRadius: 12,
          bgcolor: formData.services.reconciliation ? '#00b359' : '#e0e0e0',
          position: 'relative',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        <Box sx={{
          position: 'absolute',
          top: 2,
          left: formData.services.reconciliation ? 22 : 2,
          width: 20,
          height: 20,
          borderRadius: '50%',
          bgcolor: 'white',
          transition: 'all 0.2s ease',
          boxShadow: 1
        }} />
      </Box>
    </Box>
{/* Audit Details */}
{/* Audit Section */}
{/* ✅ If only Audit is enabled */}
{formData.services.audit && !formData.services.reconciliation && (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
      gap: 2,
      mt: 2,
      p: 2,
      backgroundColor: "#f9f9f9",
      borderRadius: 1,
      border: "1px solid #eee",
      width: "97%",
    }}
  >
    <Typography
      variant="subtitle2"
      sx={{ fontWeight: "bold", gridColumn: "1 / -1" }}
    >
      Audit Service
    </Typography>

    {/* Auditor Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="audit-auditor-label">Auditor</InputLabel>
      <Select
        labelId="audit-auditor-label"
        name="services.auditDetails.auditor"
        value={formData.services.auditDetails.auditor}
        onChange={handleAuditorChange} // ✅ automatically assigns manager
        label="Auditor"
      >
        {auditorsList.map((auditor) => (
          <MenuItem key={auditor.id} value={auditor.id}>
            {auditor.name || auditor.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>

    {/* Manager Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="audit-manager-label">Manager</InputLabel>
      <Select
        labelId="audit-manager-label"
        name="services.auditDetails.manager"
        value={formData.services.auditDetails.manager}
        onChange={handleChange}
        label="Manager"
      >
        {managersList.map((manager) => (
          <MenuItem key={manager.id} value={manager.id}>
            {manager.name || manager.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  </Box>
)}

{/* ✅ If only Reconciliation is enabled */}
{!formData.services.audit && formData.services.reconciliation && (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
      gap: 2,
      mt: 2,
      p: 2,
      backgroundColor: "#f9f9f9",
      borderRadius: 1,
      border: "1px solid #eee",
      width: "97%",
    }}
  >
    <Typography
      variant="subtitle2"
      sx={{ fontWeight: "bold", gridColumn: "1 / -1" }}
    >
      Reconciliation Service
    </Typography>

    {/* Auditor Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="recon-auditor-label">Auditor</InputLabel>
      <Select
        labelId="recon-auditor-label"
        name="services.reconciliationDetails.auditor"
        value={formData.services.reconciliationDetails.auditor}
        onChange={(e) => {
          const selectedAuditorId = e.target.value;

          // Find auditor → manager mapping for Reconciliation
          const mapping = auditorManagerMapping.find(a => a.auditor_id === selectedAuditorId);

          let matchedManagerId = '';
          if (mapping && mapping.managers?.length > 0) {
            const matchedManager = managersList.find((m) =>
              mapping.managers[0] &&
              (
                m.name?.toLowerCase().includes(mapping.managers[0].toLowerCase()) ||
                m.email?.toLowerCase() === mapping.managers[0].toLowerCase()
              )
            );
            matchedManagerId = matchedManager ? matchedManager.id : '';
          }

          // Update both auditor and manager in state for reconciliationDetails
          setFormData(prev => ({
            ...prev,
            services: {
              ...prev.services,
              reconciliationDetails: {
                ...prev.services.reconciliationDetails,
                auditor: selectedAuditorId,
                manager: matchedManagerId
              }
            }
          }));
        }}
        label="Auditor"
      >
        {auditorsList.map((auditor) => (
          <MenuItem key={auditor.id} value={auditor.id}>
            {auditor.name || auditor.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>

    {/* Manager Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="recon-manager-label">Manager</InputLabel>
      <Select
        labelId="recon-manager-label"
        name="services.reconciliationDetails.manager"
        value={formData.services.reconciliationDetails.manager}
        onChange={handleChange}
        label="Manager"
      >
        {managersList.map((manager) => (
          <MenuItem key={manager.id} value={manager.id}>
            {manager.name || manager.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  </Box>
)}

{/* ✅ If BOTH Audit and Reconciliation are enabled */}
{formData.services.audit && formData.services.reconciliation && (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
      gap: 2,
      mt: 2,
      p: 2,
      backgroundColor: "#f1f9ff",
      borderRadius: 1,
      width: "97%",
    }}
  >
    <Typography
      variant="subtitle2"
      sx={{
        fontWeight: "bold",
        gridColumn: "1 / -1",
      }}
    >
      Audit & Reconciliation Service
    </Typography>

    {/* Auditor Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="combined-auditor-label">Auditor</InputLabel>
      <Select
        labelId="combined-auditor-label"
        name="services.auditDetails.auditor"
        value={formData.services.auditDetails.auditor}
        onChange={(e) => {
          handleAuditorChange(e); // ✅ auto manager mapping
          setFormData((prev) => ({
            ...prev,
            services: {
              ...prev.services,
              reconciliationDetails: {
                ...prev.services.reconciliationDetails,
                auditor: e.target.value,
                manager: prev.services.auditDetails.manager, // sync manager too
              },
            },
          }));
        }}
        label="Auditor"
      >
        {auditorsList.map((auditor) => (
          <MenuItem key={auditor.id} value={auditor.id}>
            {auditor.name || auditor.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>

    {/* Manager Dropdown */}
    <FormControl fullWidth size="small">
      <InputLabel id="combined-manager-label">Manager</InputLabel>
      <Select
        labelId="combined-manager-label"
        name="services.auditDetails.manager"
        value={formData.services.auditDetails.manager}
        onChange={(e) => {
          handleChange(e);
          setFormData((prev) => ({
            ...prev,
            services: {
              ...prev.services,
              reconciliationDetails: {
                ...prev.services.reconciliationDetails,
                manager: e.target.value,
              },
            },
          }));
        }}
        label="Manager"
      >
        {managersList.map((manager) => (
          <MenuItem key={manager.id} value={manager.id}>
            {manager.name || manager.email}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  </Box>
)}


  </DialogContent>

  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, p: 2 }}>
    <Button onClick={() => setAccessDialogOpen(false)} variant="outlined">Cancel</Button>
    <Button onClick={() => handleSaveAccessAndApprove()} variant="contained">Save & Approve</Button>
  </Box>
</Dialog>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={tableState.filteredData.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Rows per page:"
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            background: theme.palette.common.white,
          }}
          aria-label="Table pagination"
        />
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
          aria-live="polite"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default OrganizationList;