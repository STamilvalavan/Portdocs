import React, { useState, useEffect, useRef, useCallback } from "react";
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useNavigate } from "react-router-dom";
import DoubleChatIcon from "../audit-viewer/DoubleChatIcon";
import { Breadcrumbs, Link } from "@mui/material";
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import apiServices from '../../ApiServices/ApiServices';
import { API_URL } from '../../ApiServices/ApiServices';
import ListIcon from '@mui/icons-material/List';
import axios from "axios";
import { Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Search as SearchIcon, Close as CloseIcon, Send as SendIcon, Edit as EditIcon } from "@mui/icons-material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import { Download } from 'lucide-react';
import Loading from '../Loading';
import {
  Box,
  Typography,
  Table,
  Card,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  TableHead,
  Paper,
  TextField,
  MenuItem,
  IconButton,
  Tooltip,
  Stack,
  Button,
  TableSortLabel,
  useTheme,
  TablePagination,
  InputAdornment,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Badge, OutlinedInput
} from "@mui/material";
import ChatBox from "../ChatBox";

const initialData = [].map(item => {
  let status;

  const hasAuditorFinding = item.auditorFinding && item.auditorFinding !== "-";
  const clientResponseFilled = item.clientResponse !== null && item.clientResponse !== "";
  const clientRemarksFilled = item.clientRemarks !== null && item.clientRemarks !== "";

  if (clientResponseFilled && clientRemarksFilled) {
    status = "Closed";
  }
  else if (hasAuditorFinding && (!clientResponseFilled || !clientRemarksFilled)) {
    status = "Pending with Client";
  }
  else {
    status = "-";
  }

  return {
    ...item,
    status,
    hasUnread: false
  };
});

const statusOptions = ["All", "Closed", "Pending with Client", "Pending with Auditor", "Open"];

const headCells = [
  { id: "declarationNum", label: "Declaration Number", align: "left", width: "17%" },
  { id: "declarationDate", label: "Declaration Date", align: "left", width: "15%" },
  { id: "issueCount", label: "Issue Count", align: "left", width: "8%" },
  { id: "auditorFinding", label: "Auditor Findings", align: "left", width: "13%" },
  { id: "auditorRemark", label: "Auditor Remarks", align: "left", width: "13%" },
  { id: "clientResponse", label: "Client Response", align: "left", width: "11%" },
  { id: "clientRemarks", label: "Client Remarks", align: "left", width: "12%" },
  { id: "status", label: "Status", align: "right", width: "8%" },
  { id: "actions", label: "Chat", align: "center", width: "10%" },
];

function EnhancedTableHead({ order, orderBy, onRequestSort, headCells }) {
  const theme = useTheme();
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

  return (
    <TableHead sx={{ background: theme.palette.grey[100], borderBottom: `1px solid ${theme.palette.divider}` }}>
      <TableRow >
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.align}
            sx={{
              fontWeight: "600",
              fontSize: "12px",
              padding: headCell.id === "auditType" ? "12px 16px" : "12px 24px",
              whiteSpace: "nowrap",
              width: headCell.width,
              color: theme.palette.text.primary,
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

const StatusChip = ({ status }) => {
  const getStatusColor = () => {
    switch (status) {
      case "Closed": return { bg: "#E8F5E9", text: "#2E7D32" };
      case "Approved": return { bg: "#E8F5E9", text: "#2E7D32" };
      case "Pending": return { bg: "#FFE082", text: "#000000" };
      case "Pending with Client": return { bg: "#FFF8E1", text: "#FF8F00" };
      case "Pending with Auditor": return { bg: "#F3E5F5", text: "#7B1FA2" };
      case "Open": return { bg: "#FFEBEE", text: "#C62828" };
      case "-": return { bg: "#F5F5F5", text: "#757575" };
      default: return { bg: "#F5F5F5", text: "#757575" };
    }
  };

  const colors = getStatusColor();

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "4px 8px",
        borderRadius: "4px",
        fontSize: "12px",
        fontWeight: "bold",
        color: colors.text,
        backgroundColor: colors.bg,
        height: "40px",
        minWidth: "110px",
      }}
    >
      {status}
    </Box>
  );
};

function ClientAudit() {
  const theme = useTheme();
  const [organization] = useState("Dummy Org");
  const [username, setUsername] = useState("");
  const [auditorName] = useState("Dummy Auditor");
  const [findingsModalOpen, setFindingsModalOpen] = useState(false);
  const [selectedAuditorFindings, setSelectedAuditorFindings] = useState([]);
  const [year, setYear] = React.useState(2025);
  const [monthFilter, setMonthFilter] = React.useState("All");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [selectedDate, setSelectedDate] = React.useState(null);
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("declarationNum");
  const [page, setPage] = React.useState(0);
  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [clientResponseModalOpen, setClientResponseModalOpen] = useState(false);
  const [selectedClientResponse, setSelectedClientResponse] = useState("");
  const [clientRemarksModalOpen, setClientRemarksModalOpen] = useState(false);
  const [selectedClientRemarks, setSelectedClientRemarks] = useState("");
  
  const isFetchingUnreadRef = useRef(false);
  const debounceTimerRef = useRef(null);
  const lastFetchTimeRef = useRef(0);
  const MINIMUM_FETCH_INTERVAL = 1000;
  
  const [rowsPerPage, setRowsPerPage] = React.useState(5);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [chatOpen, setChatOpen] = React.useState(false);
  const [currentDocument, setCurrentDocument] = React.useState(null);
  const [activeChatRow, setActiveChatRow] = useState(null);
  const [auditorRemarkModalOpen, setAuditorRemarkModalOpen] = useState(false);
  const [selectedAuditorRemark, setSelectedAuditorRemark] = useState("");
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [messages, setMessages] = React.useState({
    1: [
      { id: 1, sender: "Auditor", message: "Please check the currency code.", time: "10:00 AM", isUser: false, senderType: "auditor" },
      { id: 2, sender: "You", message: "Acknowledged, checking now.", time: "10:05 AM", isUser: true, senderType: "user" },
    ],
    3: [
      { id: 1, sender: "Auditor", message: "Why did you disagree with the finding?", time: "11:00 AM", isUser: false, senderType: "auditor" },
      { id: 2, sender: "You", message: "We believe our original entry is correct. Providing supporting documents soon.", time: "11:10 AM", isUser: true, senderType: "user" },
    ],
    8: [
      { id: 1, sender: "Auditor", message: "Missing HS Code for item X.", time: "09:00 AM", isUser: false, senderType: "auditor" },
      { id: 2, sender: "You", message: "We will provide it shortly.", time: "09:05 AM", isUser: true, senderType: "user" },
    ]
  });
  const [tableData, setTableData] = useState(initialData);
  
  const [remarkModalOpen, setRemarkModalOpen] = useState(false);
  const [editingRemarkRowId, setEditingRemarkRowId] = useState(null);
  const [currentRemarkText, setCurrentRemarkText] = useState("");
  const [orgId, setOrgId] = useState(null);
  const [localStatus, setLocalStatus] = useState(currentDocument?.status || '');
  const [viewRemarkModalOpen, setViewRemarkModalOpen] = useState(false);
  const [viewRemarkText, setViewRemarkText] = useState("");

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1400) {
        setIsInspectOpen(true);
      } else {
        setIsInspectOpen(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        setLoading(true);
        const res = await apiServices.details();

        const org = res.details?.find((item) => item.organization)?.organization;
        console.log("Fetched organization details:", res);
        if (org?.company_name) {
          setUsername(org.company_name);
        }
        if(res.details[5].firstName){
          setUsername(res.details[5].firstName);
        }
        if (org?.id) {
          setOrgId(org.id);
        }
        
        setTimeout(() => {
          setLoading(false);
        }, 1000);
      } catch (err) {
        console.error("Error fetching user details:", err);
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, []);

  useEffect(() => {
    const handleStatusChange = (event) => {
      const { declarationId, newStatus, declarationNum } = event.detail;

      setTableData((prevData) =>
        prevData.map((item) =>
          item.id === declarationId ? { ...item, status: newStatus } : item
        )
      );
    };

    window.addEventListener("statusChanged", handleStatusChange);

    return () => {
      window.removeEventListener("statusChanged", handleStatusChange);
    };
  }, []);

  useEffect(() => {
    if (!orgId) return;

    const pollStatusUpdates = async () => {
      try {
        const response = await apiServices.getDeclarationStatus({
          organization: orgId,
          status: "All",
        });

        setTableData((prevData) =>
          prevData.map((item) => {
            const freshItem = response.find((r) => 
              r.id === item.id || 
              r.declaration_number === item.declarationNum
            );
            
            if (freshItem) {
              let newStatus = "Open";
              const backendStatus = freshItem.workflow_status;
              
              if (backendStatus === "Pending With Client" || backendStatus === "Pending with Client") {
                newStatus = "Pending with Client";
              } else if (backendStatus === "Pending With Auditor" || backendStatus === "Pending with Auditor") {
                newStatus = "Pending with Auditor";
              } else if (backendStatus === "Closed") {
                newStatus = "Closed";
              } else if (backendStatus === "Open") {
                newStatus = "Open";
              }

              if (newStatus !== item.status) {
                return { ...item, status: newStatus };
              }
            }
            return item;
          })
        );
      } catch (error) {
        console.error("Error polling status updates:", error);
      }
    };

    const intervalId = setInterval(pollStatusUpdates, 30000);
    pollStatusUpdates();

    return () => clearInterval(intervalId);
  }, [orgId]);

  useEffect(() => {
    if (!tableData.length) return;

    const fetchUnread = async () => {
      try {
        const res = await apiServices.getUnreadMessages();
        const unreadThreads = res.unread_messages || [];

        setTableData(prev =>
          prev.map(row => {
            const hasUnread = unreadThreads.some(t =>
              t.thread_id === row.chat_thread_id ||
              t.declaration_number === row.declarationNum ||
              t.declaration_id === row.id
            );
            return { ...row, hasUnread };
          })
        );
      } catch (err) {
        console.error("Failed to fetch unread messages", err);
      }
    };

    fetchUnread();
  }, [tableData.length]);

  const fetchUnreadMessages = useCallback(async () => {
    if (isFetchingUnreadRef.current) return;

    const now = Date.now();
    const timeSinceLastFetch = now - lastFetchTimeRef.current;
    
    if (timeSinceLastFetch < MINIMUM_FETCH_INTERVAL) return;

    isFetchingUnreadRef.current = true;
    lastFetchTimeRef.current = now;

    try {
      const res = await apiServices.getUnreadMessages();
      const unreadThreads = res.unread_messages || [];

      setTableData(prev =>
        prev.map(row => {
          const hasUnread = unreadThreads.some(t =>
            t.thread_id === row.chat_thread_id ||
            t.declaration_number === row.declarationNum ||
            t.declaration_id === row.id
          );
          return { ...row, hasUnread };
        })
      );
    } catch (err) {
      console.error("Failed to fetch unread messages:", err);
    } finally {
      isFetchingUnreadRef.current = false;
    }
  }, []);

  useEffect(() => {
    const handleChatMessagesRead = () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        fetchUnreadMessages();
      }, 300);
    };

    window.addEventListener("chatMessagesRead", handleChatMessagesRead);

    return () => {
      window.removeEventListener("chatMessagesRead", handleChatMessagesRead);
      
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [fetchUnreadMessages]);

  useEffect(() => {
    // const fetchDeclarations = async () => {
    //   setLoading(true);
    //   try {
    //     const data = await apiServices.getFilteredDeclarations(statusFilter, organization);
        
    //     const formatted = data.map((item) => {
    //       const allFindings = [];

    //       if (item.findings && Array.isArray(item.findings)) {
    //         item.findings.forEach(findingGroup => {
    //           if (findingGroup.findings && Array.isArray(findingGroup.findings)) {
    //             findingGroup.findings.forEach(finding => {
    //               if (finding.finding) {
    //                 allFindings.push(finding.finding);
    //               }
    //             });
    //           }
    //         });
    //       }

    //       const firstFindingGroup = item.findings?.[0] || {};
          
    //       const status = item.status || "-";

    //       let status1 = "-";
    //       if (status === "Pending With Client" || status === "Pending with Client") {
    //         status1 = "Pending with Client";
    //       } else if (status === "Pending With Auditor" || status === "Pending with Auditor") {
    //         status1 = "Pending with Auditor";
    //       } else if (status === "Closed") {
    //         status1 = "Closed";
    //       } else if (status === "Open") {
    //         status1 = "Open";
    //       } else {
    //         status1 = "Open";
    //       }

    //       const firstFinding = firstFindingGroup.findings?.[0] || {};

    //       return {
    //         id: item.id,
    //         findingId: firstFindingGroup.id || null,
    //         declarationNum: item.declaration_number,
    //         declarationDate: formatDate(item.date),
    //         issueCount: item.issue_count,
    //         auditorFinding: firstFinding.finding || "-",
    //         allFindings: allFindings,
    //         auditorRemark: firstFinding.auditor_remark || "-",
    //         clientResponse: firstFindingGroup.client_response || "-",
    //         clientRemarks: firstFindingGroup.client_remark || "",
    //         updatedBy: "System",
    //         action: "Pending",
    //         status: status1,
    //         hasUnread: false,
    //         chat_thread_id: firstFindingGroup.chat_thread_id || null
    //       };
    //     });

    //     setTableData(prevData => {
    //       const merged = formatted.map(row => {
    //         const prevRow = prevData.find(p => p.declarationNum === row.declarationNum);
    //         return {
    //           ...row,
    //           hasUnread: prevRow ? prevRow.hasUnread : row.hasUnread,
    //         };
    //       });
    //       return merged;
    //     });

    //     setPage(0);
    //   } catch (error) {
    //     console.error("Failed to fetch declarations:", error);
    //   } finally {
    //     setLoading(false);
    //   }
    // };


    const fetchDeclarations = async () => {
      setLoading(true);
      try {
        const data = await apiServices.getFilteredDeclarations(statusFilter, organization);
        console.log("Raw API data:", data); // Debug log
        
        const formatted = data.map((item) => {
          // Collect ALL findings from the findings array
          const allFindings = [];
    
          // The API returns findings as a flat array of finding objects
          if (item.findings && Array.isArray(item.findings)) {
            item.findings.forEach(findingObj => {
              // Each item in findings array is already a finding object with 'finding' property
              if (findingObj.finding && findingObj.finding !== "-") {
                allFindings.push(findingObj.finding);
              }
            });
          }
    
          // Get the FIRST finding object for display (if exists)
          const firstFinding = item.findings?.[0] || {};
          
          // Status mapping
          const status = item.status || "Open";
          let status1 = "Open";
          if (status === "Pending With Client" || status === "Pending with Client") {
            status1 = "Pending with Client";
          } else if (status === "Pending With Auditor" || status === "Pending with Auditor") {
            status1 = "Pending with Auditor";
          } else if (status === "Closed") {
            status1 = "Closed";
          } else {
            status1 = "Open";
          }
    
          return {
            id: item.id,
            findingId: firstFinding.id || null, // Use the first finding's ID directly
            declarationNum: item.declaration_number,
            declarationDate: formatDate(item.date),
            issueCount: item.issue_count,
            auditorFinding: firstFinding.finding || "-", // Direct access to finding property
            allFindings: allFindings, // All findings from the findings array
            auditorRemark: firstFinding.auditor_remark || "-", // Direct access to auditor_remark
            clientResponse: firstFinding.client_response || "-", // Direct access to client_response
            clientRemarks: firstFinding.client_remark || "", // Direct access to client_remark
            updatedBy: "System",
            action: "Pending",
            status: status1,
            hasUnread: false,
            chat_thread_id: item.chat_thread_id || null
          };
        });
    
        console.log("Formatted data:", formatted); // Debug log
    
        setTableData(prevData => {
          const merged = formatted.map(row => {
            const prevRow = prevData.find(p => p.declarationNum === row.declarationNum);
            return {
              ...row,
              hasUnread: prevRow ? prevRow.hasUnread : row.hasUnread,
            };
          });
          return merged;
        });
    
        setPage(0);
      } catch (error) {
        console.error("Failed to fetch declarations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDeclarations();
  }, [statusFilter, organization]);

  const filteredData = tableData.filter(row => {
    const matchesStatus = statusFilter === "All" || row.status === statusFilter;
    const searchLower = searchTerm.toLowerCase();

    const matchesSearch =
      (row.declarationNum?.toLowerCase() || '').includes(searchLower) ||
      (row.declarationDate?.toLowerCase() || '').includes(searchLower) ||
      (row.issueCount?.toString() || '').includes(searchLower) ||
      (row.auditorFinding?.toLowerCase() || '').includes(searchLower) ||
      (row.auditorRemark?.toLowerCase() || '').includes(searchLower) ||
      (row.clientResponse?.toLowerCase() || '').includes(searchLower) ||
      (row.clientRemarks?.toLowerCase() || '').includes(searchLower) ||
      (row.status?.toLowerCase() || '').includes(searchLower) ||
      (row.updatedBy?.toLowerCase() || '').includes(searchLower);

    const matchesDate = !selectedDate || new Date(row.declarationDate).toDateString() === new Date(selectedDate).toDateString();

    return matchesStatus && matchesSearch && matchesDate;
  });

  const sortedData = filteredData.sort((a, b) => {
    const valA = a[orderBy]?.toLowerCase?.() || "";
    const valB = b[orderBy]?.toLowerCase?.() || "";
    return order === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const visibleRows = sortedData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const backendBaseUrl = API_URL;

  const handleDeclarationClick = async (declarationNumber) => {
    try {
      const token = localStorage.getItem("token");

      const currentDoc = tableData.find(doc => doc.declarationNum === declarationNumber);
      setCurrentDocument(currentDoc);

      const response = await axios.get(
        `${backendBaseUrl}declaration-documents/${declarationNumber}/`,
        {
          headers: {
            Authorization: `Token ${token}`
          }
        }
      );

      if (response.data && Array.isArray(response.data.documents)) {
        setSelectedDocuments(response.data.documents.map(doc => ({
          file_name: doc.file_name,
          file_url: doc.file_url,
          declaration_number: response.data.declaration_number,
          version_id: doc.version_id,
          updated_date: currentDoc?.declarationDate || '-',
          status: doc.status || '-',
          workflow_status: doc.workflow_status
        })));
        setDocumentModalOpen(true);
      } else {
        console.warn("API response for documents is not in expected format:", response.data);
        setSelectedDocuments([]);
        setDocumentModalOpen(true);
      }
    } catch (error) {
      console.error("Error fetching document list:", error);
      alert("Failed to load document list.");
    }
  };

  const handleViewAllDocuments = () => {
    if (!Array.isArray(selectedDocuments) || selectedDocuments.length === 0) {
      alert("No documents to view.");
      return;
    }

    const token = localStorage.getItem("token");

    selectedDocuments.forEach(async (doc) => {
      if (!doc || !doc.declaration_number || !doc.version_id) return;

      const url = `${API_URL}declaration-documents/${doc.declaration_number}/view-secure-pdf/${doc.version_id}/`;

      try {
        const response = await axios.get(url, {
          headers: {
            Authorization: `Token ${token}`
          },
          responseType: 'blob'
        });

        const fileBlob = new Blob([response.data], { type: 'application/pdf' });
        const fileURL = URL.createObjectURL(fileBlob);

        const newWindow = window.open("", "_blank");
        if (newWindow) {
          newWindow.location.href = fileURL;
        } else {
          alert("Pop-up blocked. Please allow pop-ups for this site.");
        }

      } catch (error) {
        console.error("Error opening secure PDF:", error);
      }
    });
  };

  const handleOpenSpecificDocument = async (doc) => {
    if (!doc || !doc.declaration_number || !doc.version_id) {
      alert("Missing document details.");
      return;
    }

    const token = localStorage.getItem("token");

    const url = `${API_URL}declaration-documents/${doc.declaration_number}/view-secure-pdf/${doc.version_id}/`;

    try {
      const response = await axios.get(url, {
        headers: {
          Authorization: `Token ${token}`
        },
        responseType: 'blob'
      });

      const fileBlob = new Blob([response.data], { type: 'application/pdf' });
      const fileURL = URL.createObjectURL(fileBlob);

      const newWindow = window.open("", "_blank");
      if (newWindow) {
        newWindow.location.href = fileURL;
      } else {
        alert("Pop-up blocked. Please allow pop-ups for this site.");
      }

    } catch (error) {
      console.error("Error opening PDF:", error);
      alert("Failed to open the document.");
    }
  };

  const updateClientResponseBackend = async (findingId, response, remark) => {
    try {
      const trimmedResponse = response?.trim();
      const trimmedRemark = remark?.trim();

      if (!trimmedResponse || !trimmedRemark) {
        return;
      }

      await apiServices.updateClientResponse(findingId, {
        client_response: trimmedResponse,
        client_remark: trimmedRemark
      });

      console.log("Submitting:", trimmedResponse, trimmedRemark);
      console.log("Client response updated successfully");
      return true;
    } catch (error) {
      console.error("Failed to update client response:", error);
      return false;
    }
  };

  const handleOpenClientResponseModal = (response) => {
    setSelectedClientResponse(response);
    setClientResponseModalOpen(true);
  };

  const handleOpenClientRemarksModal = (remarks) => {
    setSelectedClientRemarks(remarks);
    setClientRemarksModalOpen(true);
  };

  const handleCloseDocumentModal = () => {
    setDocumentModalOpen(false);
    setSelectedDocuments([]);
    setCurrentDocument(null);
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
  };

  const handleDownload = async (doc) => {
    try {
      const token = localStorage.getItem("token");

      if (!doc?.declaration_number || !doc?.version_id) {
        alert("Missing declaration_number or version_id.");
        return;
      }

      const url = `${API_URL}declaration-documents/${doc.declaration_number}/view-secure-pdf/${doc.version_id}/`;

      const response = await axios.get(url, {
        headers: { Authorization: `Token ${token}` },
        responseType: "blob",
      });

      const fileName = doc.file_name || `document_${doc.version_id}.${response.headers["content-type"]?.includes("pdf") ? "pdf" : "bin"}`;

      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading file:", error);
      alert("Failed to download document.");
    }
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSelectedDate(null);
  };

  const handleOpenChat = async (doc) => {
    setCurrentDocument(doc);
    setActiveChatRow(doc.id);

    if (!messages[doc.id]) {
      setMessages(prev => ({
        ...prev,
        [doc.id]: []
      }));
    }

    setChatOpen(true);

    setTimeout(() => {
      const rowElement = window.document.getElementById(`row-${doc.id}`);
      if (rowElement) {
        rowElement.scrollIntoView({ behavior: "smooth", block: "center", inline: "end" });
      }
    }, 100);

    try {
      const threadIdToMark = doc.id;
      
      await apiServices.markThreadAsRead(threadIdToMark, "declaration");
      
      setTableData(prev =>
        prev.map(row =>
          row.id === doc.id ? { ...row, hasUnread: false } : row
        )
      );
      
    } catch (err) {
      console.error("Failed to mark as read", err);
    }
  };

  const handleCloseChat = () => {
    setChatOpen(false);
    setCurrentDocument(null);
    setActiveChatRow(null);
  };

  const handleSendMessage = async (docId, message, mode) => {
    const currentMessages = messages[docId] || [];
    const newMessage = {
      id: currentMessages.length + 1,
      sender: "You",
      message: message.message || message,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isUser: true,
      senderType: mode === 'auditor' ? 'auditor' : 'user'
    };

    setMessages(prev => ({
      ...prev,
      [docId]: [...currentMessages, newMessage]
    }));

    if (currentDocument && currentDocument.status === "Closed") {
      try {
        const token = localStorage.getItem("token");
        const newStatus = "Pending with Auditor";
        
        setLocalStatus(newStatus);
        
        await axios.patch(
          `${API_URL}documents/${currentDocument.id}/update-status/`,
          { status: newStatus },
          { headers: { Authorization: `Token ${token}` } }
        );
        
        window.dispatchEvent(new CustomEvent('statusChanged', {
          detail: {
            declarationId: currentDocument.id,
            newStatus: newStatus,
            declarationNum: currentDocument.declarationNum
          }
        }));

        setTableData(prevData =>
          prevData.map(row =>
            row.id === currentDocument.id ? { ...row, status: newStatus } : row
          )
        );
      } catch (error) {
        console.error("Failed to update status:", error);
      }
    }
  };

  useEffect(() => {
    if (currentDocument?.status) {
      setLocalStatus(currentDocument.status);
    }
  }, [currentDocument?.status]);

  const handleClientResponseChange = async (event, rowId) => {
    const newValue = event.target.value;
    const currentRow = tableData.find((row) => row.id === rowId);
    const currentRemark = currentRow?.clientRemarks || "";
    const findingId = currentRow?.findingId;

    if (!findingId) {
      console.error("No findingId found for row:", rowId);
      return;
    }

    setTableData((prevData) =>
      prevData.map((row) => {
        if (row.id === rowId) {
          const updatedRow = { ...row, clientResponse: newValue };
          if (newValue === "Agree") {
            updatedRow.status = "Pending with Client";
          } else if (newValue === "Disagree") {
            updatedRow.status = "Pending with Auditor";
          }
          return updatedRow;
        }
        return row;
      })
    );

    if (newValue === "Agree") {
      handleOpenRemarkModal(rowId, currentRemark);
      const success = await updateClientResponseBackend(
        findingId,
        newValue,
        currentRemark
      );
      if (!success) {
        setTableData((prevData) =>
          prevData.map((row) => {
            if (row.id === rowId) {
              return { ...row, clientResponse: row.clientResponse };
            }
            return row;
          })
        );
      }
    } else if (newValue === "Disagree") {
      handleOpenRemarkModal(rowId, currentRemark);
    }
  };

  const handleOpenRemarkModal = (rowId, currentRemark) => {
    setEditingRemarkRowId(rowId);
    setCurrentRemarkText(currentRemark || "");
    setRemarkModalOpen(true);
  };

  const handleSaveRemark = async () => {
    const row = tableData.find((r) => r.id === editingRemarkRowId);
    if (!row) {
      console.error("Row not found for editing");
      return;
    }

    const updatedResponse = row.clientResponse || "";
    const findingId = row.findingId;
    const trimmedRemark = currentRemarkText.trim();

    if (!trimmedRemark) {
      alert("Please enter a remark");
      return;
    }

    try {
      const success = await updateClientResponseBackend(
        findingId,
        updatedResponse,
        trimmedRemark
      );

      if (success) {
        setTableData((prevData) =>
          prevData.map((row) => {
            if (row.id === editingRemarkRowId) {
              const updatedRow = {
                ...row,
                clientRemarks: trimmedRemark,
              };
              if (updatedResponse === "Agree") {
                updatedRow.status = "Pending with Client";
              } else if (updatedResponse === "Disagree") {
                updatedRow.status = "Pending with Auditor";
              }
              return updatedRow;
            }
            return row;
          })
        );
      }
    } catch (error) {
      console.error("Failed to save remark:", error);
    } finally {
      setRemarkModalOpen(false);
      setEditingRemarkRowId(null);
      setCurrentRemarkText("");
    }
  };

  const handleCloseRemarkModal = () => {
    setRemarkModalOpen(false);
    setEditingRemarkRowId(null);
    setCurrentRemarkText("");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";

    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;

      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();

      return `${day}/${month}/${year}`;
    } catch (e) {
      return dateString;
    }
  };

  const navigate = useNavigate();

  return (
    <Box sx={{
      padding: "20px 20px 20px 20px",
      position: "absolute",
      top: "75px",
      left: "20px",
      boxSizing: "border-box",
      overflowX: "hidden",
      right: chatOpen ? "286px" : "20px",
      width: chatOpen ? "calc(100% - 40px - 286px)" : "calc(100% - 40px)",
    }}>
      <Loading
        loading={loading}
        onFinish={() => console.log("Loading finished")}
      />
      <Box
        sx={{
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
        }}
      >
        <Box
          sx={{
            width: "100%",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
            <Typography color="text.primary" sx={{ fontWeight: 600, fontSize: "14px" }}>
              Audit's Declaration Details
            </Typography>
          </Box>
        </Box>
      </Box>

      <Card
        sx={{
          backgroundColor: theme.palette.background.paper,
          boxShadow: theme.shadows[1],
          padding: "10px",
          borderRadius: "8px",
          border: `1px solid ${theme.palette.divider}`,
          mb: 3,
          width: "100%",
          overflowX: "auto",
          boxSizing: "border-box"
        }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Box display="flex" gap={2} alignItems="center" width="100%">
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <OutlinedInput
                value={selectedDate ? new Date(selectedDate).toLocaleDateString("en-GB") : searchTerm}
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
                    <DatePicker
                      open={datePickerOpen}
                      onClose={() => setDatePickerOpen(false)}
                      value={selectedDate}
                      onChange={(newValue) => {
                        setSelectedDate(newValue);
                        setSearchTerm("");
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

          <Stack direction="row" spacing={2}>
            <TextField
              select
              label="Status"
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 140, fontSize: '12px', zIndex: 0 }}
            >
              {statusOptions.map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Box>

        <Dialog
          open={documentModalOpen}
          onClose={handleCloseDocumentModal}
          aria-labelledby="document-list-dialog-title"
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              maxHeight: '60vh',
              minHeight: '300px',
              maxWidth: '800px',
              minWidth: '400px',
              display: 'flex',
              flexDirection: 'column',
            }
          }}
        >
          <DialogTitle
            id="document-list-dialog-title"
            sx={{
              fontSize: '14px',
              fontWeight: 'bold',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 24px 8px 24px',
              background: '#fafafa',
              zIndex: 1,
            }}
          >
            <span>Documents for Declaration: {currentDocument?.declarationNum}</span>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Button
                variant="contained"
                size="small"
                onClick={handleViewAllDocuments}
                sx={{
                  fontSize: '12px',
                  textTransform: 'none',
                }}
              >
                📂 View All
              </Button>
              {/* <IconButton
                aria-label="close"
                onClick={handleCloseDocumentModal}
                size="small"
                sx={{
                  color: (theme) => theme.palette.grey[500],
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton> */}
            </Box>
          </DialogTitle>

          <DialogContent>
            {Array.isArray(selectedDocuments) && selectedDocuments.length > 0 ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: '12px', fontWeight: 'bold' }}>File Name</TableCell>
                      <TableCell sx={{ fontSize: '12px', fontWeight: 'bold', width: '100px', textAlign: 'left' }}>Date</TableCell>
                      <TableCell sx={{ fontSize: '12px', fontWeight: 'bold', width: '100px', textAlign: 'left' }}>Audit Status</TableCell>
                      <TableCell sx={{ fontSize: '12px', fontWeight: 'bold', width: '100px', textAlign: 'left' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {selectedDocuments.map((doc, index) => (
                      doc.workflow_status !== "Closed"  &&
                      (<TableRow key={index}>
                        <TableCell sx={{ fontSize: '12px' }}>
                          <Box sx={{ fontSize: '12px', wordBreak: 'break-word' }}>
                            {doc.file_name || `Document ${index + 1}`}
                          </Box>
                        </TableCell>

                        <TableCell sx={{ fontSize: '12px' }}>
                          {doc.updated_date || '-'}
                        </TableCell>

                        <TableCell sx={{ fontSize: '12px' }}>
                          {(() => {
                            const popupStatus = doc.workflow_status === "Finalized" ? "Closed" : "Pending";
                            return <StatusChip status={popupStatus} />;
                          })()}
                        </TableCell>

                        <TableCell sx={{ textAlign: 'right' }}>
                          <Box display="flex" gap={1}>
                            <Tooltip title="View">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenSpecificDocument(doc)}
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
                                onClick={() => handleDownload(doc)}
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
                          </Box>
                        </TableCell>
                      </TableRow>)
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography sx={{ fontSize: '14px' }}>No documents found for this declaration.</Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDocumentModal}>Close</Button>
          </DialogActions>
        </Dialog>

        <TableContainer
          sx={{
            width: "100%",
            maxHeight: "327px",
            overflowY: "auto",
            overflowX: chatOpen || isInspectOpen ? "auto" : "hidden",
            minWidth: chatOpen || isInspectOpen ? 1000 : "100%",
          }}
        >
          <Table
            size="small"
            sx={{
              minWidth: chatOpen || isInspectOpen ? 1000 : "100%",
              tableLayout: "fixed",
            }}
          >
            <EnhancedTableHead
              order={order}
              orderBy={orderBy}
              onRequestSort={handleRequestSort}
              headCells={headCells}
            />
            <TableBody>
              {visibleRows.map((row) => (
                <TableRow
                  key={row.id}
                  id={`row-${row.id}`}
                  hover
                  sx={{
                    '&:nth-of-type(odd)': { backgroundColor: theme.palette.grey[50] },
                    '&:hover': { backgroundColor: theme.palette.grey[100] },
                    ...(activeChatRow === row.id && { backgroundColor: '#e3f2fd !important' }),
                  }}
                >
                  <TableCell sx={{ fontSize: "12px", whiteSpace: "normal", wordBreak: "break-word" }}>
                    <Typography
                      onClick={() => handleDeclarationClick(row.declarationNum)}
                      sx={{
                        textDecoration: 'underline',
                        color: 'primary.main',
                        cursor: 'pointer',
                        fontSize: '12px',
                        '&:hover': { color: 'primary.dark' }
                      }}
                    >
                      {row.declarationNum}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ fontSize: "12px", paddingLeft: "35px" }}>
                    {row.declarationDate}
                  </TableCell>

                  <TableCell
                    sx={{
                      fontSize: "12px",
                      paddingLeft: "12px",
                      textAlign: "center"
                    }}
                  >
                    {row.issueCount}
                  </TableCell>

                  <TableCell sx={{ fontSize: "12px", textAlign: "center" }}>
                    {row.auditorFinding !== "-" ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {
                          const findings = row.allFindings || [row.auditorFinding];
                          setSelectedAuditorFindings(findings);
                          setFindingsModalOpen(true);
                        }}
                        sx={{
                          fontSize: "11px",
                          textTransform: "none",
                          padding: "4px 10px",
                          minWidth: "100px",
                        }}
                      >
                        View Findings
                      </Button>
                    ) : "-"}
                  </TableCell>

                  <TableCell sx={{ fontSize: "12px" }}>
                    {row.auditorRemark !== "-" ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {
                          setSelectedAuditorRemark(row.auditorRemark);
                          setAuditorRemarkModalOpen(true);
                        }}
                        sx={{
                          fontSize: "11px",
                          textTransform: "none",
                          padding: "4px 10px",
                          minWidth: "100px",
                        }}
                      >
                        View Remarks
                      </Button>
                    ) : "-"}
                  </TableCell>

                  <TableCell sx={{ fontSize: "12px", textAlign: "center" }}>
                    {row.clientResponse && row.clientResponse !== "-" ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleOpenClientResponseModal(row.clientResponse)}
                        sx={{
                          fontSize: "11px",
                          textTransform: "none",
                          padding: "4px 10px",
                          minWidth: "100px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        View Response
                      </Button>
                    ) : "-"}
                  </TableCell>

                  <TableCell sx={{ fontSize: "12px", textAlign: "center" }}>
                    {row.clientRemarks && row.clientRemarks !== "-" ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleOpenClientRemarksModal(row.clientRemarks)}
                        sx={{
                          fontSize: "11px",
                          textTransform: "none",
                          padding: "4px 10px",
                          minWidth: "100px",
                        }}
                      >
                        View Remarks
                      </Button>
                    ) : "-"}
                  </TableCell>

                  <TableCell align="center">
                    <StatusChip status={row.status} />
                  </TableCell>

                  <TableCell align="center">
                    <Stack direction="row" spacing={1} justifyContent="center">
                      <Tooltip title="ChatBox">
                        <IconButton
                          size="small"
                          onClick={() => handleOpenChat(row)}
                          disabled={row.status === "Open"}
                          sx={{ position: 'relative', opacity: row.status === "Open" ? 0.5 : 1 }}
                        >
                          <Badge
                            color="error"
                            variant="dot"
                            invisible={!row.hasUnread}
                            anchorOrigin={{
                              vertical: 'top',
                              horizontal: 'right',
                            }}
                          >
                            <DoubleChatIcon fontSize="small" />
                          </Badge>
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {filteredData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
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
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          sx={{
            fontSize: "12px",
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
              fontSize: "12px"
            },
          }}
        />
      </Card>

      <ChatBox
        open={chatOpen}
        currentDocument={{
          ...currentDocument,
          thread_type: 'Audit',
          declarationNum: currentDocument?.declarationNum || 'Unknown',
          status: localStatus
        }}
        threadId={currentDocument?.id}
        onSendMessage={handleSendMessage}
        onClose={handleCloseChat}
        source="declaration"
        username={username}
      />

      <Dialog
        open={clientResponseModalOpen}
        onClose={() => setClientResponseModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2, padding: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", color: "primary.main" }}>
          Client Response
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
            {selectedClientResponse}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button
            onClick={() => setClientResponseModalOpen(false)}
            variant="contained"
            color="primary"
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={clientRemarksModalOpen}
        onClose={() => setClientRemarksModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2, padding: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", color: "primary.main" }}>
          Client Remarks
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
            {selectedClientRemarks}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button
            onClick={() => setClientRemarksModalOpen(false)}
            variant="contained"
            color="primary"
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={findingsModalOpen}
        onClose={() => setFindingsModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2, padding: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", color: "primary.main" }}>
          Auditor Findings
        </DialogTitle>
        <DialogContent dividers>
          {selectedAuditorFindings.length > 0 ? (
            <List>
              {selectedAuditorFindings.map((finding, index) => (
                <React.Fragment key={index}>
                  <ListItem sx={{ paddingY: 1 }}>
                    <ListItemText
                      primaryTypographyProps={{ fontSize: "0.95rem" }}
                      primary={`• ${finding}`}
                    />
                  </ListItem>
                  {index < selectedAuditorFindings.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          ) : (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontStyle: "italic", textAlign: "center", paddingY: 2 }}
            >
              No findings available.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button
            onClick={() => setFindingsModalOpen(false)}
            variant="contained"
            color="primary"
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={remarkModalOpen}
        onClose={handleCloseRemarkModal}
        aria-labelledby="remark-dialog-title"
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle id="remark-dialog-title">Enter Client Remarks</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            id="remarks"
            label="Remarks"
            type="text"
            fullWidth
            multiline
            rows={4}
            value={currentRemarkText}
            onChange={(e) => setCurrentRemarkText(e.target.value)}
            variant="outlined"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseRemarkModal}>Cancel</Button>
          <Button onClick={handleSaveRemark} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={auditorRemarkModalOpen}
        onClose={() => setAuditorRemarkModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2, padding: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", color: "primary.main" }}>
          Auditor Remarks
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
            {selectedAuditorRemark}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button
            onClick={() => setAuditorRemarkModalOpen(false)}
            variant="contained"
            color="primary"
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={viewRemarkModalOpen}
        onClose={() => setViewRemarkModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: "bold", fontSize: "1.2rem", color: "primary.main" }}> Auditor Remarks</DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ fontSize: "14px", whiteSpace: "pre-line" }}>
            {viewRemarkText}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewRemarkModalOpen(false)} variant="contained">
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ClientAudit;