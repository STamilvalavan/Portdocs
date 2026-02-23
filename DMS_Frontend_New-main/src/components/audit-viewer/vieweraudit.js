import React, { useState, useEffect, useRef, useCallback } from "react";
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useNavigate } from "react-router-dom";
import DoubleChatIcon from "./DoubleChatIcon";
import { Breadcrumbs, Link } from "@mui/material";
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import apiServices from '../../ApiServices/ApiServices';
import { API_URL } from '../../ApiServices/ApiServices';
import ChatIcon from '@mui/icons-material/List';
import axios from "axios";
import { Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { styled } from '@mui/material';
import { Search as SearchIcon, Send as SendIcon, Edit as EditIcon } from "@mui/icons-material"; // Remove "Close as CloseIcon" from here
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
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import Loading from '../Loading';
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";// Adjust the import path as needed
import { Download } from 'lucide-react';
const initialData = [

].map(item => {
  let status;

  const hasAuditorFinding = item.auditorFinding && item.auditorFinding !== "-";
  const clientResponseFilled = item.clientResponse !== null && item.clientResponse !== "";
  const clientRemarksFilled = item.clientRemarks !== null && item.clientRemarks !== "";

  // Rule 1: Closed if both client response and remarks are filled
  if (clientResponseFilled && clientRemarksFilled) {
    status = "Closed";
  }
  // Rule 2: Pending with Client if there's an auditor finding but client hasn't fully responded/remarked
  else if (hasAuditorFinding && (!clientResponseFilled || !clientRemarksFilled)) {
    status = "Pending with Client";
  }
  // Default to "NA" for declarations not fitting the above criteria (e.g., no auditor finding)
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
  { id: "declarationNum", label: "Declaration Number", align: "left", width: "12%" },
  { id: "declarationDate", label: "Declaration Date", align: "left", width: "9%" },
  { id: "issueCount", label: "Issue Count", align: "left", width: "7%" },
  { id: "auditorFinding", label: "Auditor Findings", align: "left", width: "10%" },
  { id: "auditorRemark", label: "Auditor Remarks", align: "left", width: "10%" },
  { id: "clientResponse", label: "Client Response", align: "left", width: "10%" },
  { id: "clientRemarks", label: "Client Remarks", align: "left", width: "10%" },
  { id: "status", label: "Status", align: "center", width: "8%" },
  { id: "actions", label: "Chat", align: "center", width: "9%" },
];

const StatusIndicator = styled(Box)(({ status }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '4px 8px',
  borderRadius: '4px',
  fontSize: '12px',
  fontWeight: 'bold',
  height: '40px',
  minWidth: '100px',
  backgroundColor:
    status === 'CLOSED' ? "#E8F5E9" :     // light green
      status === 'REJECTED' ? "#FFEBEE" :     // light red
        status === 'PENDING' ? '#FFE082' :      // yellow
          '#9E9E9E',                              // grey
  color:
    status === 'CLOSED' ? "#2E7D32" :     // dark green
      status === 'REJECTED' ? "#C62828" :     // dark red
        status === 'PENDING' ? '#000000' :      // black
          '#FFFFFF',                              // white
  height: '40px',
  minWidth: '100px',
}));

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
              padding: "12px 16px",
              whiteSpace: "nowrap",
              width: headCell.width, // Use the width from headCells
              minWidth: headCell.width, // Ensure minimum width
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
const StatusChip = ({ status, onClick }) => {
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
      onClick={onClick}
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

function ViewerAudit() {
  const theme = useTheme();
  // Initialize with dummy values
  const [organization] = useState("Dummy Org");
  const [username, setusername] = useState("dummyuser");
  const [auditorName] = useState("Dummy Auditor");
  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const isFetchingUnreadRef = useRef(false);
  const debounceTimerRef = useRef(null);
  const lastFetchTimeRef = useRef(0);
  const MINIMUM_FETCH_INTERVAL = 1000; // 1 second cooldown

  useEffect(() => {
    const handleResize = () => {
      // Detect when screen width shrinks (DevTools open or small screen)
      if (window.innerWidth < 1400) {
        setIsInspectOpen(true);
      } else {
        setIsInspectOpen(false);
      }
    };

    handleResize(); // Initial check
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const [findingsModalOpen, setFindingsModalOpen] = useState(false);
  const [selectedAuditorFindings, setSelectedAuditorFindings] = useState([]);
  const [year, setYear] = React.useState(2025);
  const [monthFilter, setMonthFilter] = React.useState("All");
  const [statusFilter, setStatusFilter] = React.useState("All"); // Initial status filter
  const [selectedDate, setSelectedDate] = React.useState(null);
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("declarationNum");
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(5);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [chatOpen, setChatOpen] = React.useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [currentDocument, setCurrentDocument] = React.useState(null);
  const [localStatus, setLocalStatus] = useState(currentDocument?.status || '');
  const [viewRemarkModalOpen, setViewRemarkModalOpen] = useState(false);
  const [viewRemarkText, setViewRemarkText] = useState("");
  const [activeChatRow, setActiveChatRow] = useState(null);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const [messages, setMessages] = React.useState(
    ""
  );
  const [tableData, setTableData] = useState(initialData); // Initialize with dummy data

  // State for client remarks modal
  const [remarkModalOpen, setRemarkModalOpen] = useState(false);
  const [editingRemarkRowId, setEditingRemarkRowId] = useState(null);
  const [currentRemarkText, setCurrentRemarkText] = useState("");
  const [orgId, setOrgId] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        setLoading(true);
        const res = await apiServices.details();

        // 🔹 Extract organization
        const org = res.details?.find((item) => item.organization)?.organization;
        if (org?.company_name) {
          setusername(org.company_name);   // ✅ only org company_name
          console.log("✅ Company Name:", org.company_name);
        }
        setTimeout(() => {
          setLoading(false);
        }, 1000)
      } catch (err) {
        console.error("❌ Error fetching user details:", err);
      }
    };

    fetchUserDetails();
  }, []);

  useEffect(() => {
    const fetchOrgId = async () => {
      try {
        const res = await apiServices.details(); // calling details/ API
        // Navigate to the organization id
        const org = res.details?.find((item) => item.organization)?.organization;
        if (org?.id) {
          setOrgId(org.id);
          console.log("✅ Org ID loaded:", org.id);
        } else {
          console.error("❌ Organization ID not found in details response");
        }
      } catch (err) {
        console.error("❌ Error fetching orgId:", err);
      }
    };

    fetchOrgId();
  }, []);

  // Listen for status change events (instant update from chatbox, etc.)
  useEffect(() => {
    const handleStatusChange = (event) => {
      const { declarationId, newStatus, declarationNum } = event.detail;

      console.log("📩 Status change received:", { declarationId, newStatus, declarationNum });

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
        console.log("🔄 Polling status updates...");

        const response = await apiServices.getDeclarationStatus({
          organization: orgId,
          status: "All",
        });

        console.log("📊 Polling response:", response);

        setTableData((prevData) =>
          prevData.map((item) => {
            // Find matching declaration by ID or declaration number
            const freshItem = response.find((r) =>
              r.id === item.id ||
              r.declaration_number === item.declarationNum
            );

            // if (freshItem) {
            //   // Map backend status to frontend status
            //   let newStatus = "Open";
            //   // const backendStatus = freshItem.workflow_status || freshItem.status;
            //   const backendStatus = freshItem.workflow_status

            //   // if (backendStatus === "Pending With Client" || backendStatus === "Pending with Client") {
            //   //   newStatus = "Pending with Client";
            //   // } else if (backendStatus === "Pending With Auditor" || backendStatus === "Pending with Auditor") {
            //   //   newStatus = "Pending with Auditor";
            //   // } else if (backendStatus === "Closed") {
            //   //   newStatus = "Closed";
            //   // } else if (backendStatus === "Open") {
            //   //   newStatus = "Open";
            //   // }

            //   // Only update if status changed
            //   if (newStatus !== item.status) {
            //     console.log("🔄 Status updated:", item.declarationNum, "from", item.status, "to", newStatus);
            //     return { ...item, status: newStatus };
            //   }
            // }
            return item;
          })
        );
      } catch (error) {
        console.error("❌ Error polling status updates:", error);
      }
    };


  }, [orgId]);


  const filteredData = tableData.filter(row => {
    const matchesStatus =
      statusFilter === "All" || row.status === statusFilter;
    const searchLower = searchTerm.toLowerCase();

    // Check all relevant fields including declarationDate
    const matchesSearch =
      (row.declarationNum?.toLowerCase() || '').includes(searchLower) ||
      (row.declarationDate?.toLowerCase() || '').includes(searchLower) || // Added declarationDate
      (row.auditorFinding?.toLowerCase() || '').includes(searchLower) ||
      (row.auditorRemark?.toLowerCase() || '').includes(searchLower) ||
      (row.clientResponse?.toLowerCase() || '').includes(searchLower) ||
      (row.clientRemarks?.toLowerCase() || '').includes(searchLower) ||
      (row.status?.toLowerCase() || '').includes(searchLower) ||
      (row.updatedBy?.toLowerCase() || '').includes(searchLower);

    const matchesDate =
      !selectedDate ||
      new Date(row.rawDate).toDateString() ===
      new Date(selectedDate).toDateString();

    return matchesStatus && matchesSearch && matchesDate;
  });
  const handleClearSearch = () => {
    setSearchTerm('');
    setSelectedDate(null);
    setPage(0);
    // setSelected([]); // If you have a selection state, otherwise remove this line
  };
  const sortedData = filteredData.sort((a, b) => {
    const valA = a[orderBy]?.toLowerCase?.() || "";
    const valB = b[orderBy]?.toLowerCase?.() || "";
    return order === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });
  // Initialize with your static data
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

      // Set the current document so the modal header can display its number
      setCurrentDocument(tableData.find(doc => doc.declarationNum === declarationNumber));

      const response = await axios.get(
        `${backendBaseUrl}declaration-documents1/${declarationNumber}/`,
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
          updated_date: formatDate(
            doc.updated_date
          ),
          workflow_status: doc.workflow_status || 'In Progress', // Add workflow_status
          status: doc.status || 'Open' // Add status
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

  useEffect(() => {
    // Replace this section in your useEffect fetchDeclarations function
    // Replace this section in your useEffect fetchDeclarations function
    // const fetchDeclarations = async () => {
    //   try {
    //     const data = await apiServices.getFilteredDeclarations(statusFilter, organization);
    //     console.log("Raw API data:", data); // Debug log

    //     const formatted = data.map((item) => {
    //       // Collect ALL findings from ALL finding groups
    //       const allFindings = [];

    //       // Iterate through each finding group
    //       if (item.findings && Array.isArray(item.findings)) {
    //         item.findings.forEach(findingGroup => {
    //           // Add findings from this group
    //           if (findingGroup.findings && Array.isArray(findingGroup.findings)) {
    //             findingGroup.findings.forEach(finding => {
    //               if (finding.finding) {
    //                 allFindings.push(finding.finding);
    //               }
    //             });
    //           }
    //         });
    //       }

    //       // Get the FIRST finding group (where client response/remarks are stored)
    //       const firstFindingGroup = item.findings?.[0] || {};

    //       // Status calculation
    //       const clientResponseFilled = firstFindingGroup.client_response && firstFindingGroup.client_response !== "";
    //       const clientRemarksFilled = firstFindingGroup.client_remark && firstFindingGroup.client_remark !== "";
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

    //       // Get the first finding for display (if exists)
    //       const firstFinding = firstFindingGroup.findings?.[0] || {};

    //       return {
    //         id: item.id,
    //         findingId: firstFindingGroup.id || null, // This should be the finding GROUP ID
    //         declarationNum: item.declaration_number,
    //         declarationDate: formatDate(item.date),
    //         issueCount: item.issue_count,
    //         auditorFinding: firstFinding.finding || "-",
    //         allFindings: allFindings, // All findings from all groups
    //         //auditorRemark: firstFindingGroup.auditor_remark || "-", 
    //         auditorRemark: firstFinding.auditor_remark || "-", // ✅ From the actual finding
    // // From finding group
    //         clientResponse: firstFindingGroup.client_response || "-", // From finding group
    //         clientRemarks: firstFindingGroup.client_remark || "", // From finding group
    //         updatedBy: "System",
    //         action: "Pending",
    //         status: status,
    //         hasUnread: false,
    //         chat_thread_id: firstFindingGroup.chat_thread_id || null // If you have chat threads
    //       };
    //     });

    //     console.log("Formatted data:", formatted); // Debug log
    //     setTableData(prevData => {
    //       const merged = formatted.map(row => {
    //         const prevRow = prevData.find(p => p.declarationNum === row.declarationNum);
    //         return {
    //           ...row,
    //           hasUnread: prevRow ? prevRow.hasUnread : row.hasUnread,
    //         };
    //       });
    //       console.log("🔄 Table data updated:", merged);
    //       return merged;
    //     });

    //     setPage(0); // Reset to first page
    //   } catch (error) {
    //     console.error("Failed to fetch declarations:", error);
    //   }
    // };

    const fetchDeclarations = async () => {
      try {
        const data = await apiServices.getFilteredDeclarations(statusFilter, organization);
        console.log("Raw API data:", data);

        const formatted = data.map((item) => {
          // Collect ALL findings from ALL finding groups
          const allFindings = [];

          // Iterate through each finding group in the findings array
          if (item.findings && Array.isArray(item.findings)) {
            item.findings.forEach(findingGroup => {
              // Each item in findings array is already a finding object (not a nested structure)
              if (findingGroup.finding && findingGroup.finding !== "-") {
                allFindings.push(findingGroup.finding);
              }
            });
          }

          // Get the FIRST finding for display (if exists)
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
            findingId: item.audit_finding_id || null, // Use the first finding's ID
            declarationNum: item.declaration_number,
            declarationDate: formatDate(item.date), // Formatted for display (dd/mm/yyyy)
            rawDate: item.date, // Store raw date for filtering/comparison
            issueCount: item.issue_count,
            auditorFinding: firstFinding.finding || "-",
            allFindings: allFindings, // All findings from the findings array
            auditorRemark: firstFinding.auditor_remark || "-",
            clientResponse: firstFinding.client_response || "-",
            clientRemarks: firstFinding.client_remark || "",
            updatedBy: "System",
            action: "Pending",
            status: status1,
            hasUnread: false,
            chat_thread_id: item.chat_thread_id || null
          };
        });

        console.log("Formatted data:", formatted);
        setTableData(prevData => {
          const merged = formatted.map(row => {
            const prevRow = prevData.find(p => p.declarationNum === row.declarationNum);
            return {
              ...row,
              hasUnread: prevRow ? prevRow.hasUnread : row.hasUnread,
            };
          });
          console.log("🔄 Table data updated:", merged);
          return merged;
        });

        setPage(0);
      } catch (error) {
        console.error("Failed to fetch declarations:", error);
      }
    };


    fetchDeclarations();
  }, [statusFilter, organization]);

  useEffect(() => {
    console.log("🔄 Table data updated:", tableData.map(row => ({
      declarationNum: row.declarationNum,
      hasUnread: row.hasUnread,
      chat_thread_id: row.chat_thread_id
    })));
  }, [tableData]);

  useEffect(() => {
    if (!tableData.length) return; // wait until data is ready

    const fetchUnread = async () => {
      try {
        const res = await apiServices.getUnreadMessages();
        const unreadThreads = res.unread_messages || [];

        console.log("📬 Unread threads:", unreadThreads);
        console.log("📊 Current table data before update:", tableData);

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
        console.error("❌ Failed to fetch unread messages", err);
      }
    };

    fetchUnread();
  }, [tableData.length]);  // ✅ re-run after table data loads


  const fetchUnreadMessages = useCallback(async () => {
    // Prevent concurrent API calls
    if (isFetchingUnreadRef.current) {
      console.log("⏸️ Already fetching unread messages, skipping...");
      return;
    }

    // Rate limiting: prevent fetches that are too frequent
    const now = Date.now();
    const timeSinceLastFetch = now - lastFetchTimeRef.current;

    if (timeSinceLastFetch < MINIMUM_FETCH_INTERVAL) {
      console.log(`⏱️ Rate limit: ${MINIMUM_FETCH_INTERVAL - timeSinceLastFetch}ms remaining`);
      return;
    }

    isFetchingUnreadRef.current = true;
    lastFetchTimeRef.current = now;

    try {
      console.log("📬 Fetching unread messages from combined-data...");
      const combinedRes = await apiServices.getCombinedData(null, true);
      const unreadData = combinedRes.unread_chat_messages || {};
      const unreadThreads = unreadData.unread_messages || [];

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

      console.log("✅ Unread messages updated successfully");
    } catch (err) {
      console.error("❌ Failed to fetch unread messages:", err);
    } finally {
      isFetchingUnreadRef.current = false;
    }
  }, []);

  // ✅ Poll unread messages so new auditor messages show without refresh
  useEffect(() => {
    if (!tableData.length) return;

    // Fetch immediately on mount/data load
    fetchUnreadMessages();

    const intervalId = setInterval(() => {
      // Only poll when tab is visible to avoid unnecessary calls
      if (document.visibilityState === "visible") {
        fetchUnreadMessages();
      }
    }, 300); // 3s poll interval

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchUnreadMessages();
      }
    };

    const handleFocus = () => {
      fetchUnreadMessages();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchUnreadMessages, tableData.length]);

  // ✅ ADD: Listen for chatMessagesRead event to update unread counts immediately

  useEffect(() => {
    const handleChatMessagesRead = () => {
      console.log("📬 Chat messages read event received, updating unread counts...");

      // Clear any pending debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // Debounce: Wait 300ms before fetching
      debounceTimerRef.current = setTimeout(() => {
        fetchUnreadMessages();
      }, 1000);
    };

    window.addEventListener("chatMessagesRead", handleChatMessagesRead);

    return () => {
      window.removeEventListener("chatMessagesRead", handleChatMessagesRead);

      // Cleanup debounce timer on unmount
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [fetchUnreadMessages]);



  // useEffect(() => {
  //   const handleChatMessagesRead = () => {
  //     console.log("📬 Chat messages read event received, updating unread counts...");

  //     // Re-fetch unread messages when chat messages are marked as read
  //     const fetchUnread = async () => {
  //       try {
  //         const res = await apiServices.getUnreadMessages();
  //         const unreadThreads = res.unread_messages || [];

  //         setTableData(prev =>
  //           prev.map(row => {
  //             const hasUnread = unreadThreads.some(t =>
  //               t.thread_id === row.chat_thread_id ||
  //               t.declaration_number === row.declarationNum ||
  //               t.declaration_id === row.id
  //             );
  //             return { ...row, hasUnread };
  //           })
  //         );
  //       } catch (err) {
  //         console.error("❌ Failed to fetch unread messages after read event", err);
  //       }
  //     };

  //     fetchUnread();
  //   };

  //   window.addEventListener("chatMessagesRead", handleChatMessagesRead);

  //   return () => {
  //     window.removeEventListener("chatMessagesRead", handleChatMessagesRead);
  //   };
  //   if (debounceTimerRef.current) {
  //         clearTimeout(debounceTimerRef.current);
  //       }
  // }, [fetchUnreadMessages]);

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
          headers: { Authorization: `Token ${token}` },
          responseType: "blob",
        });

        const contentType = response.headers["content-type"] || "application/octet-stream";
        const fileBlob = new Blob([response.data], { type: contentType });
        const fileURL = URL.createObjectURL(fileBlob);

        if (contentType === "application/pdf" || contentType.startsWith("image/")) {
          const newWindow = window.open(fileURL, "_blank");
          if (!newWindow) {
            alert("Pop-up blocked. Please allow pop-ups for this site.");
          }
        } else {
          const link = document.createElement("a");
          link.href = fileURL;

          let ext = "";
          if (contentType.includes("spreadsheet")) ext = ".xlsx";
          else if (contentType.includes("ms-excel")) ext = ".xls";
          else if (contentType.includes("msword")) ext = ".doc";
          else if (contentType.includes("wordprocessingml")) ext = ".docx";

          link.download = `document_${doc.version_id}${ext}`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          URL.revokeObjectURL(fileURL);
        }
      } catch (error) {
        console.error("Error opening secure file:", error);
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

      const contentType = response.headers["content-type"] || "application/octet-stream";
      const fileBlob = new Blob([response.data], { type: contentType });
      const fileURL = URL.createObjectURL(fileBlob);

      if (contentType === "application/pdf" || contentType.startsWith("image/")) {
        const newWindow = window.open(fileURL, "_blank");
        if (!newWindow) {
          alert("Pop-up blocked. Please allow pop-ups for this site.");
        }
      } else {
        const link = document.createElement("a");
        link.href = fileURL;

        let ext = "";
        if (contentType.includes("spreadsheet")) ext = ".xlsx";
        else if (contentType.includes("ms-excel")) ext = ".xls";
        else if (contentType.includes("msword")) ext = ".doc";
        else if (contentType.includes("wordprocessingml")) ext = ".docx";

        link.download = `document_${doc.version_id}${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(fileURL);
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

      // Make sure this endpoint expects the finding GROUP ID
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

  const handleCloseDocumentModal = () => {
    setDocumentModalOpen(false);
    setSelectedDocuments([]);
    // Do NOT clear currentDocument here, so chat stays open if it was open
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

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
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

      // Determine filename
      const fileName =
        doc.file_name ||
        `document_${doc.version_id}.${response.headers["content-type"]?.includes("pdf") ? "pdf" : "bin"}`;

      // Create a download link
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

  const handleOpenChat = async (document) => {
    setCurrentDocument(document);
    setActiveChatRow(document.id);
    if (!messages[document.id]) {
      setMessages(prev => ({ ...prev, [document.id]: [] }));
    }
    setChatOpen(true);

    setTimeout(() => {
      const rowElement = window.document.getElementById(`row-${document.id}`);
      if (rowElement) {
        rowElement.scrollIntoView({ behavior: "smooth", block: "center", inline: "end" });
      }
    }, 100);

    try {
      // For declaration, use the numeric ID; for reconciliation, use UUID thread_id
      const threadIdToMark = document.id; // This should be the numeric ID for declarations

      // Mark as read in backend
      await apiServices.markThreadAsRead(threadIdToMark, "declaration");

      // ✅ IMMEDIATELY update the hasUnread status in tableData
      setTableData(prev =>
        prev.map(row =>
          row.id === document.id ? { ...row, hasUnread: false } : row
        )
      );

    } catch (err) {
      console.error("❌ Failed to mark as read", err);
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
      message: message.message || message, // support both string & object
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isUser: true,
      senderType: mode === 'auditor' ? 'auditor' : 'user'
    };

    // Update chat messages
    setMessages(prev => ({
      ...prev,
      [docId]: [...currentMessages, newMessage]
    }));

    // ✅ ADD THIS: Update status instantly if Closed (like AuditorDeclaration)
    if (currentDocument && currentDocument.status === "Closed") {
      try {
        const token = localStorage.getItem("token");
        const newStatus = "Pending with Auditor"; // Viewer sends message -> Pending with Auditor

        // ✅ UPDATE LOCAL STATUS STATE
        setLocalStatus(newStatus);

        // Update backend
        await axios.patch(
          `${API_URL}documents/${currentDocument.id}/update-status/`,
          { status: newStatus },
          { headers: { Authorization: `Token ${token}` } }
        );

        // ✅ EMIT STATUS CHANGE EVENT (ONLY ONCE)
        window.dispatchEvent(new CustomEvent('statusChanged', {
          detail: {
            declarationId: currentDocument.id,
            newStatus: newStatus,
            declarationNum: currentDocument.declarationNum
          }
        }));

        // Also update tableData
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
  // Handler for Client Response dropdown change
  const handleClientResponseChange = async (event, rowId) => {
    const newValue = event.target.value;
    const currentRow = tableData.find((row) => row.id === rowId);
    const currentRemark = currentRow?.clientRemarks || "";
    const findingId = currentRow?.findingId;

    if (!findingId) {
      console.error("No findingId found for row:", rowId);
      return;
    }

    // Update UI state first for responsiveness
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

    // For "Agree", open the remark modal and defer backend update until user saves the remark
    if (newValue === "Agree") {
      // UI already updated above; open modal for remark input.
      handleOpenRemarkModal(rowId, currentRemark);
      return; // avoid making any backend call here to prevent duplicate requests
    } else if (newValue === "Disagree") {
      // For Disagree we also open the remark modal (backend update will occur on save)
      handleOpenRemarkModal(rowId, currentRemark);
    }
  };

  // Handler to open remarks modal
  const handleOpenRemarkModal = (rowId, currentRemark) => {
    setEditingRemarkRowId(rowId);
    setCurrentRemarkText(currentRemark || ""); // Initialize with existing remark or empty string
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
      console.log("success handle save")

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
      if (isNaN(date.getTime())) return dateString; // Return original if invalid

      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();

      return `${day}/${month}/${year}`;
    } catch (e) {
      return dateString; // Return original if formatting fails
    }
  };
  const navigate = useNavigate();
  return (
    <Box sx={{
      padding: "20px 20px 20px 20px", // Consistent padding on all sides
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
          width: "100%", // Ensure full width
          boxSizing: "border-box" // Include padding in width calculation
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
          boxSizing: "border-box" // Include padding in width calculation
        }}
      >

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

            {/* <Button
  variant="outlined"
  size="small"
  onClick={() => {
    console.log("Manual refresh triggered");
    window.dispatchEvent(new CustomEvent("chatMessagesRead"));
  }}
  sx={{ 
    height: '36px', 
    fontSize: '12px', 
    borderRadius: '7px',
    ml: 2 
  }}
>
  🔄 Refresh Unread
</Button> */}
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
                      doc.workflow_status !== "Closed" &&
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
                  id={`row-${row.id}`}   // ✅ add this
                  hover
                  sx={{
                    '&:nth-of-type(odd)': { backgroundColor: theme.palette.grey[50] },
                    '&:hover': { backgroundColor: theme.palette.grey[100] },
                    ...(activeChatRow === row.id && {
                      backgroundColor: '#e3f2fd !important',
                    }),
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
                  <TableCell sx={{ fontSize: "12px", paddingLeft: "35px" }}> {/* Adjust paddingLeft as needed */}
                    {row.declarationDate}
                  </TableCell>

                  <TableCell
                    sx={{
                      fontSize: "12px",
                      paddingLeft: "12px", // reduced left padding
                      textAlign: "center"     // ensure left alignment
                    }}
                  >
                    {row.issueCount}

                  </TableCell>
                  <TableCell
                    sx={{
                      fontSize: "12px",
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      textAlign: "center"
                    }}
                  >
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

                  <TableCell
                    sx={{
                      fontSize: "12px",
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      textAlign: "center"
                    }}
                  >
                    {row.auditorRemark !== "-" ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {
                          setViewRemarkText(row.auditorRemark);
                          setViewRemarkModalOpen(true);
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
                  <TableCell sx={{ fontSize: "12px" }}>
                    <TextField
                      select
                      size="small"
                      value={row.clientResponse || ""}
                      onChange={(e) => handleClientResponseChange(e, row.id)}
                      disabled={row.status === "Closed" || (row.auditorFinding === "-" && row.auditorRemark === "-")}
                      sx={{
                        minWidth: 90,
                        maxWidth: "100%",
                        fontSize: '12px',
                        '& .MuiSelect-select': {
                          padding: '6px 8px',
                          fontSize: '12px',
                        }
                      }}
                      displayEmpty
                    >

                      <MenuItem value="Agree">Agree</MenuItem>
                      <MenuItem value="Disagree">Disagree</MenuItem>
                    </TextField>
                  </TableCell>

                  <TableCell sx={{ fontSize: "12px" }}>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Enter remarks"
                      value={row.clientRemarks || ""}
                      onClick={() => handleOpenRemarkModal(row.id, row.clientRemarks)}
                      disabled={row.status === "Closed" || (row.auditorFinding === "-" && row.auditorRemark === "-")}
                      InputProps={{
                        readOnly: true,
                        endAdornment: row.clientResponse ? (
                          <InputAdornment position="end">
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenRemarkModal(row.id, row.clientRemarks);
                              }}
                              sx={{ p: 0 }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </InputAdornment>
                        ) : null,
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          paddingRight: row.clientResponse ? '8px' : '14px',
                        },
                        '& .MuiInputBase-input': {
                          cursor: row.status === "Closed" ? "not-allowed" : "pointer",
                          fontSize: '12px',
                        }
                      }}
                    />
                  </TableCell>

                  <TableCell align="center">
                    <StatusChip status={row.status} />
                  </TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={1} justifyContent="center">
                      <Tooltip title="Open Chat">
                        <IconButton
                          onClick={() => row.status !== "Open" && handleOpenChat(row)} // prevent click manually
                          sx={{ position: 'relative', opacity: row.status === "Open" ? 0.5 : 1 }}
                        >
                          <Badge
                            color="error"
                            variant="dot"
                            invisible={!row.hasUnread}   // hides the dot when read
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
          // Ensure these fields exist with fallbacks
          thread_type: 'Audit',
          declarationNum: currentDocument?.declarationNum || 'Unknown',
          status: localStatus // Pass the local status
        }}
        threadId={currentDocument?.id}
        onSendMessage={handleSendMessage}
        onClose={handleCloseChat}
        source="declaration"
        username={username} // Add username if available
      />
      {/* viewing remarks dialog */}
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
      {/* Auditor Findings Modal */}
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

      {/* Client Remarks Modal */}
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
    </Box>
  );
}

export default ViewerAudit;
