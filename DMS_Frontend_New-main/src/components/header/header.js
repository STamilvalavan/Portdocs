import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./header.css";
import Notification from "../../assets/images/notification-icon.png";
import SearchIcon from "../../assets/images/search_icon.png";
import NotificationPage from "../NotificationDropdown/NotificationDropdown";
import "cropperjs/dist/cropper.css";
import avatar from "../../assets/images/candidate-profile.png";
import Logo from "../../assets/images/Logo.png";
import ApiService from "../../ApiServices/ApiServices";
import ChatDropdown from "../chatdropdown/chat";
import MessageOutlinedIcon from '@mui/icons-material/MessageOutlined';
import authService, { API_URL, API_URL2 } from "../../ApiServices/ApiServices";

// 🚀 ENHANCED User Data Manager with PRIORITY to localStorage
class UserDataManager {
  static STORAGE_KEY = 'userProfileData_v3';
  static UPDATE_EVENT = 'userProfileUpdatedV3';
  static API_SYNC_FLAG = 'apiDataPendingSync';

  // 🔥 CRITICAL: ALWAYS save to localStorage FIRST
  static saveUserData(data, source = 'local') {
    const userData = {
      ...data,
      lastUpdated: Date.now(),
      version: '3.0',
      source: source // Track where data came from
    };
    
    console.log(`💾 ${source.toUpperCase()} SAVING:`, userData);
    
    // 🚨 ALWAYS SAVE TO localStorage FIRST (IMMEDIATE UI UPDATE)
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(userData));
    
    // Also save individual items (for backward compatibility)
    if (data.fullName) localStorage.setItem("name", data.fullName);
    if (data.firstName) localStorage.setItem("firstName", data.firstName);
    if (data.lastName) localStorage.setItem("lastName", data.lastName);
    if (data.email) localStorage.setItem("email", data.email);
    if (data.role) localStorage.setItem("role", data.role);
    if (data.companyName) localStorage.setItem("company_name", data.companyName);
    if (data.mobile) localStorage.setItem("mobile", data.mobile);
    if (data.countryCode) localStorage.setItem("countryCode", data.countryCode);
    
    // Set a flag to indicate we have unsynced local changes
    if (source === 'local') {
      localStorage.setItem(this.API_SYNC_FLAG, 'true');
    }
    
    // 🚀 Dispatch event IMMEDIATELY
    window.dispatchEvent(new CustomEvent(this.UPDATE_EVENT, {
      detail: userData
    }));
    
    // Legacy events for compatibility
    window.dispatchEvent(new CustomEvent('userProfileUpdated', {
      detail: userData
    }));
    
    // Force storage event
    window.dispatchEvent(new StorageEvent('storage', {
      key: this.STORAGE_KEY,
      newValue: JSON.stringify(userData),
      oldValue: localStorage.getItem(this.STORAGE_KEY),
      url: window.location.href,
      storageArea: localStorage
    }));
    
    return userData;
  }

  // 🔥 CRITICAL: Check localStorage FIRST, API second
  static getUserData() {
    // 🚨 ALWAYS CHECK localStorage FIRST
    const stored = localStorage.getItem(this.STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        console.log("📦 Using localStorage data (age:", Date.now() - parsed.lastUpdated, "ms)");
        return parsed;
      } catch {
        return this.getLegacyUserData();
      }
    }
    return this.getLegacyUserData();
  }

  static getLegacyUserData() {
    return {
      fullName: localStorage.getItem("name") || "",
      firstName: localStorage.getItem("firstName") || "",
      lastName: localStorage.getItem("lastName") || "",
      email: localStorage.getItem("email") || "",
      role: localStorage.getItem("role") || "",
      companyName: localStorage.getItem("company_name") || "",
      mobile: localStorage.getItem("mobile") || "",
      countryCode: localStorage.getItem("countryCode") || "",
      lastUpdated: localStorage.getItem("lastProfileUpdate") || 0
    };
  }

  // Check if we have local changes that need API sync
  static hasPendingSync() {
    return localStorage.getItem(this.API_SYNC_FLAG) === 'true';
  }

  static markAsSynced() {
    localStorage.removeItem(this.API_SYNC_FLAG);
  }

  static subscribe(callback) {
    const handler = (event) => {
      if (event.type === this.UPDATE_EVENT && event.detail) {
        callback(event.detail);
      } else if (event.type === 'storage') {
        // React to ANY localStorage change
        const data = this.getUserData();
        callback(data);
      }
    };
    
    window.addEventListener(this.UPDATE_EVENT, handler);
    window.addEventListener('storage', handler);
    window.addEventListener('userProfileUpdated', handler);
    
    return () => {
      window.removeEventListener(this.UPDATE_EVENT, handler);
      window.removeEventListener('storage', handler);
      window.removeEventListener('userProfileUpdated', handler);
    };
  }

  static clearCache() {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.API_SYNC_FLAG);
  }
}

const Header = ({ notifyStatus, setNotifyStatus }) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [profileImage, setProfileImage] = useState(() => {
    // 🚨 IMMEDIATE localStorage read
    return localStorage.getItem("profileImage") || avatar;
  });
  const [iconColor, setIconColor] = useState("#000");
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [unreadChatMessages, setUnreadChatMessages] = useState([]);
  
  // 🔥 CRITICAL FIX: Provide default function if setNotifyStatus is not passed
  const safeSetNotifyStatus = setNotifyStatus || (() => {
    console.warn("⚠️ setNotifyStatus not provided as prop");
  });
  
  // 🔥 CRITICAL: SINGLE SOURCE OF TRUTH - localStorage on mount
  const [userData, setUserData] = useState(() => {
    const data = UserDataManager.getUserData();
    console.log("🚀 Header INIT from localStorage:", data);
    return data;
  });
  
  const [userName, setUserName] = useState(userData.fullName || localStorage.getItem("name") || "User");
  const [email, setEmail] = useState(userData.email || localStorage.getItem("email") || "email");
  const [role, setRole] = useState(userData.role || localStorage.getItem("role") || "");
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiDataLoaded, setApiDataLoaded] = useState(false);

  const previousNotificationIds = useRef(new Set());
  const profileButtonRef = useRef();
  const profileDropdownRef = useRef();
  const notificationDropdownRef = useRef();
  const notificationButtonRef = useRef();
  const socketRef = useRef(null);
  const pollingIntervalRef = useRef(null);
  const isFetchingRef = useRef(false);
  const retryCountRef = useRef(0);
  const maxRetries = 3;
  
  const navigate = useNavigate();

  // 🔥 CRITICAL FIX #1: IMMEDIATE localStorage sync on mount
  useEffect(() => {
    console.log("🔄 Header: Initializing with localStorage data");
    
    // Set from localStorage IMMEDIATELY
    const initialData = UserDataManager.getUserData();
    setUserData(initialData);
    setUserName(initialData.fullName || "User");
    setEmail(initialData.email || "email");
    setRole(initialData.role || "");
    
    // Set profile image from localStorage
    const storedImage = localStorage.getItem("profileImage");
    if (storedImage && storedImage !== profileImage) {
      setProfileImage(storedImage);
    }
    
    console.log("✅ Header: Initialized from localStorage");
  }, []);

  // 🔥 CRITICAL FIX #2: REAL-TIME SUBSCRIPTION to ANY data changes
  useEffect(() => {
    console.log("🎯 Header: Setting up real-time subscription");
    
    const unsubscribe = UserDataManager.subscribe((updatedData) => {
      console.log("🔄 Header: SUBSCRIPTION UPDATE:", updatedData);
      
      // 🚨 ALWAYS UPDATE FROM SUBSCRIPTION - This is the REAL-TIME sync
      if (updatedData.fullName && updatedData.fullName !== userName) {
        console.log("✅ Header SUBSCRIPTION: Name", userName, "→", updatedData.fullName);
        setUserName(updatedData.fullName);
      }
      
      if (updatedData.email && updatedData.email !== email) {
        console.log("✅ Header SUBSCRIPTION: Email", email, "→", updatedData.email);
        setEmail(updatedData.email);
      }
      
      if (updatedData.role && updatedData.role !== role) {
        console.log("✅ Header SUBSCRIPTION: Role", role, "→", updatedData.role);
        setRole(updatedData.role);
      }
      
      setUserData(updatedData);
    });

    // Also listen for profile image updates
    const handleProfileImageUpdate = () => {
      console.log("🖼️ Header: Profile image update received");
      const updatedImage = localStorage.getItem("profileImage");
      if (updatedImage && updatedImage !== profileImage) {
        setProfileImage(updatedImage);
      }
    };

    window.addEventListener("profileImageUpdated", handleProfileImageUpdate);
    
    return () => {
      unsubscribe();
      window.removeEventListener("profileImageUpdated", handleProfileImageUpdate);
    };
  }, [userName, email, role, profileImage]);

  // 🔥 CRITICAL FIX #3: FETCH API DATA but DON'T OVERRIDE localStorage
  useEffect(() => {
    const fetchApiDataWithPriority = async () => {
      try {
        console.log("🌐 Header: Fetching API data (with localStorage priority)");
        
        const details_data = await authService.details();
        setApiDataLoaded(true);
        
        let apiFirstName = "";
        let apiLastName = "";
        let apiEmail = "";
        let apiRole = "";
        
        if (details_data.type === "User") {
          const userData = details_data.details[1];
          apiFirstName = userData.first_name || "";
          apiLastName = userData.last_name || "";
          apiEmail = userData.email;
          apiRole = details_data.details[5].name;
        } else if (details_data.type === "Organization") {
          const authUserDetails = details_data.details[5];
          apiFirstName = authUserDetails.first_name || "";
          apiLastName = authUserDetails.last_name || "";
          apiEmail = authUserDetails.email;
          const orgRole = details_data.details[3].name;
          apiRole = orgRole === "Admin" ? "Client Admin" : orgRole;
        }
        
        const apiFullName = apiLastName 
          ? `${apiFirstName} ${apiLastName}`.trim()
          : apiFirstName || "User";
        
        const apiUserData = {
          fullName: apiFullName,
          firstName: apiFirstName,
          lastName: apiLastName,
          email: apiEmail,
          role: apiRole,
          lastUpdated: Date.now(),
          source: 'api'
        };
        
        console.log("🌐 Header: API data received:", apiUserData);
        
        // 🔥 CRITICAL: Check if we have NEWER local data
        const localData = UserDataManager.getUserData();
        const localAge = Date.now() - localData.lastUpdated;
        const apiAge = 0; // Just received
        
        console.log("📊 Age check - Local:", localAge, "ms, API: fresh");
        
        // 🚨 ONLY update from API if:
        // 1. We have NO local data, OR
        // 2. Local data is VERY old (> 10 minutes) AND we don't have pending changes
        if (localData.lastUpdated === 0 || 
            (localAge > 600000 && !UserDataManager.hasPendingSync())) {
          
          console.log("✅ Header: Using FRESH API data (local data old or empty)");
          UserDataManager.saveUserData(apiUserData, 'api');
          UserDataManager.markAsSynced();
          
        } else if (localAge < apiAge || UserDataManager.hasPendingSync()) {
          // 🚨 LOCAL data is NEWER or has UNSYNCED changes - KEEP IT
          console.log("✅ Header: Keeping LOCAL data (newer or has unsynced changes)");
          console.log("🔄 Header: Local data is", localAge, "ms old");
          
          // Still update the state to ensure consistency
          if (localData.fullName && localData.fullName !== userName) {
            setUserName(localData.fullName);
          }
          if (localData.email && localData.email !== email) {
            setEmail(localData.email);
          }
          if (localData.role && localData.role !== role) {
            setRole(localData.role);
          }
        }
        
      } catch (error) {
        console.error("❌ Header: Error fetching API data:", error);
        // Don't set error state - we have localStorage fallback
      }
    };

    // Fetch API data after a short delay (let localStorage render first)
    const timer = setTimeout(() => {
      fetchApiDataWithPriority();
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // 🔥 CRITICAL FIX #4: Force localStorage read on every render
  useEffect(() => {
    // Check localStorage on every render to catch external changes
    const checkLocalStorage = () => {
      const currentName = localStorage.getItem("name");
      const currentEmail = localStorage.getItem("email");
      const currentRole = localStorage.getItem("role");
      
      if (currentName && currentName !== userName) {
        console.log("🔍 Header: Detected name change in localStorage:", currentName);
        setUserName(currentName);
      }
      if (currentEmail && currentEmail !== email) {
        console.log("🔍 Header: Detected email change in localStorage:", currentEmail);
        setEmail(currentEmail);
      }
      if (currentRole && currentRole !== role) {
        console.log("🔍 Header: Detected role change in localStorage:", currentRole);
        setRole(currentRole);
      }
    };
    
    // Check more frequently
    const interval = setInterval(checkLocalStorage, 1000);
    
    return () => clearInterval(interval);
  }, [userName, email, role]);

  // Theme handling
  useEffect(() => {
    const theme = localStorage.getItem("theme") || "light";
    document.body.className = theme === "light" ? "light-theme" : "dark-theme";
  }, []);

  // OPTIMIZED fetchCombinedData
  const fetchCombinedData = useCallback(async () => {
    if (isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const data = await ApiService.getCombinedData();
      retryCountRef.current = 0;

      const notifications = Array.isArray(data.notifications) ? data.notifications : [];

const sortedNotifications = [...notifications]
  .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  .map((not) => ({
    not_message: not.notification?.message,
    not_title: not.notification?.title,
    id: not.id,
    is_read: not.is_read,
    timestamp: not.created_at,
  }));

const unreadNotificationCount =
  notifications.filter((n) => !n.is_read).length;

console.log("🔍 Backend unread notification count:", unreadNotificationCount);

setNotifications(sortedNotifications);
setNotificationCount(unreadNotificationCount);



      const unreadData = data.unread_chat_messages || {};
      const unreadCount = unreadData.total_unread_count || 0;
      const unreadList = unreadData.unread_messages || [];

      setUnreadChatCount(unreadCount);
      setUnreadChatMessages(unreadList);
      console.log("Unread Chat Messages:", unreadList);
      console.log("Unread Chat unreadCount:", unreadCount);
      let unReadList = []
      unreadList.map((item) => unReadList.push(item.declaration_number))
      console.log(unReadList)
      safeSetNotifyStatus(unReadList || null)
      console.log("Unread Chat notify:", notifyStatus);


    } catch (err) {
      console.error("❌ Header: Error fetching combined data:", err);
      setError(err.message || "Failed to fetch data");

      if (retryCountRef.current < maxRetries) {
        retryCountRef.current += 1;
        const backoffDelay = Math.min(1000 * Math.pow(2, retryCountRef.current), 2000);
        
        setTimeout(() => {
          isFetchingRef.current = false;
          fetchCombinedData();
        }, backoffDelay);
      } else {
        retryCountRef.current = 0;
      }
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // Fetch combined data
  useEffect(() => {
    let mounted = true;

    const initializeFetch = async () => {
      if (mounted) {
        await fetchCombinedData();
      }
    };

    initializeFetch();

    return () => {
      mounted = false;
    };
  }, []);

  // Set up polling interval
  useEffect(() => {
    // Poll less frequently to reduce backend load; websocket used when available
    pollingIntervalRef.current = setInterval(() => {
      fetchCombinedData();
    }, 10000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [fetchCombinedData]);

  // Handle notifications update from WebSocket
  const handleNotificationsUpdate = useCallback(async (newNotifications) => {
    try {
      const updatedNotifications = newNotifications.map((notification) => ({
        ...notification,
        is_read: true,
      }));

      setNotifications((prev) => {
        const merged = [...prev, ...updatedNotifications];
        const unique = merged.filter(
          (v, i, a) => a.findIndex((t) => t.id === v.id) === i
        );
        return unique.sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );
      });

      if (!isFetchingRef.current) {
        await fetchCombinedData();
      }
    } catch (err) {
      console.error("❌ Header: Error updating notifications:", err);
    }
  }, [fetchCombinedData]);

  // WebSocket Setup (shared singleton to prevent duplicate connections)
  const setupWebSocket = useCallback(() => {
    try {
      // Use a shared singleton socket across the page to avoid duplicate connections
      const backendHost = new URL(API_URL2).host;
      const protocol = window.location.protocol === "https:" ? "wss" : "ws";
      const socketUrl = `${protocol}://${backendHost}/ws/combined-data/`;

      // Ensure global container
      window.__WS_COMBINED = window.__WS_COMBINED || { socket: null, subscribers: [] };

      // Create socket only once
      if (!window.__WS_COMBINED.socket || window.__WS_COMBINED.socket.readyState === WebSocket.CLOSED) {
        window.__WS_COMBINED.socket = new WebSocket(socketUrl);

        window.__WS_COMBINED.socket.onopen = () => {
          console.log("✅ Header: WebSocket connected (shared)");
          retryCountRef.current = 0;
        };

        window.__WS_COMBINED.socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            // dispatch to subscribers
            window.__WS_COMBINED.subscribers.forEach((cb) => {
              try { cb(data); } catch (e) { console.error('Subscriber error', e); }
            });
          } catch (err) {
            console.error("⚠️ Header: Error processing WebSocket message:", err);
          }
        };

        window.__WS_COMBINED.socket.onclose = () => {
          console.warn("⚠️ Header: WebSocket disconnected. Reconnecting...");
          setTimeout(() => {
            // clear socket so it will be recreated on next setup
            window.__WS_COMBINED.socket = null;
            setupWebSocket();
          }, 9000);
        };

        window.__WS_COMBINED.socket.onerror = (err) => {
          console.error("❌ Header: WebSocket error:", err);
          try { window.__WS_COMBINED.socket.close(); } catch (e) {}
        };
      }
    } catch (err) {
      console.error("❌ Header: Error setting up WebSocket:", err);
    }
  }, [handleNotificationsUpdate]);

  // Initialize WebSocket
  useEffect(() => {
    // Setup shared socket and subscribe
    let unsubscribe = null;
    try {
      setupWebSocket();
      // add subscriber that routes messages into this component
      window.__WS_COMBINED = window.__WS_COMBINED || { socket: null, subscribers: [] };
      const handler = (data) => {
        try {
          if (data.notifications || Array.isArray(data)) {
            const incoming = Array.isArray(data) ? data : [data];
            const formatted = incoming.map((not) => ({
              not_message: not.notification?.message,
              not_title: not.notification?.title,
              id: not.id,
              is_read: not.is_read,
              timestamp: not.timestamp || new Date().toISOString(),
            }));
            handleNotificationsUpdate(formatted);
          }

          if (data.unread_chat_messages) {
            const unreadData = data.unread_chat_messages;
            const unreadCount = unreadData.total_unread_count || 0;
            const unreadList = unreadData.unread_messages || [];

            setUnreadChatCount(unreadCount);
            setUnreadChatMessages(unreadList);
            
          }
        } catch (err) {
          console.error("⚠️ Header: Error processing shared WebSocket message:", err);
        }
      };
      window.__WS_COMBINED.subscribers.push(handler);
      unsubscribe = () => {
        window.__WS_COMBINED.subscribers = window.__WS_COMBINED.subscribers.filter((s) => s !== handler);
        if (window.__WS_COMBINED.subscribers.length === 0) {
          try { window.__WS_COMBINED.socket?.close(); } catch (e) {}
          window.__WS_COMBINED.socket = null;
        }
      };
    } catch (err) {
      console.error('WebSocket subscribe error', err);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [setupWebSocket]);

  // Profile Image Initial Fetch
  useEffect(() => {
    const fetchProfileImage = async () => {
      try {
        const image = await ApiService.getprofile();
        let url = null;
        
        if (image?.profile_image?.image) {
          url = image.profile_image.image;
        } else if (image?.organization_image?.image) {
          url = image.organization_image.image;
        }
        
        if (url) {
          const baseUrl = API_URL2;
          const fullImageUrl = `${baseUrl.replace(/\/$/, "")}${url}`;
          
          // Only update if different from current
          if (fullImageUrl !== profileImage) {
            console.log("✅ Setting profile image URL:", fullImageUrl);
            setProfileImage(fullImageUrl);
            localStorage.setItem("profileImage", fullImageUrl);
            window.dispatchEvent(new Event("profileImageUpdated"));
          }
        } else {
          console.log("⚠️ No profile image found in API response");
          // Ensure avatar is properly set if no image exists
          const storedImage = localStorage.getItem("profileImage");
          if (!storedImage || storedImage === avatar) {
            setProfileImage(avatar);
            localStorage.setItem("profileImage", avatar);
          }
        }
      } catch (error) {
        console.error("Header: Error fetching profile image:", error);
        // Fallback to avatar
        const storedImage = localStorage.getItem("profileImage");
        if (!storedImage || storedImage === avatar) {
          setProfileImage(avatar);
          localStorage.setItem("profileImage", avatar);
        }
      }
    };

    // Fetch image only once on mount (removed profileImage from dependency)
    fetchProfileImage();
  }, []); // Empty dependency - fetch only once on mount


  // Get initials from name
  const getInitials = (name) => {
    if (!name || !name.trim()) return "U";
    return name
      .split(/\s+/)
      .map((n) => n.charAt(0).toUpperCase())
      .join("");
  };

  // Handle click outside dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileDropdownRef.current?.contains(event.target) ||
        notificationDropdownRef.current?.contains(event.target) ||
        profileButtonRef.current?.contains(event.target) ||
        notificationButtonRef.current?.contains(event.target)
      ) {
        return;
      }
      setActiveDropdown(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Logout function
  const handleLogout = async () => {
    try {
      await ApiService.logout();
      localStorage.setItem("theme", "light");
      localStorage.removeItem("token");
      
      // Clear all user data
      UserDataManager.clearCache();
      localStorage.removeItem("name");
      localStorage.removeItem("firstName");
      localStorage.removeItem("lastName");
      localStorage.removeItem("email");
      localStorage.removeItem("profileImage");
      localStorage.removeItem("iconColor");
      localStorage.removeItem("headerColor");
      localStorage.removeItem("role");
      localStorage.removeItem("company_name");
      
      setUserName("User");
      setEmail("email");
      setRole("");
      setUserData({});
      
      navigate("/");
    } catch (error) {
      console.warn("Header: Error logging out:", error.message);
    }
  };

  // Initialize icon color
  useEffect(() => {
    const savedColor = localStorage.getItem("iconColor");
    if (savedColor) {
      setIconColor(savedColor);
    } else {
      const getRandomColor = () => {
        return `#${Math.floor(Math.random() * 16777215)
          .toString(16)
          .padStart(6, "0")}`;
      };
      const iconColor1 = getRandomColor();
      setIconColor(iconColor1);
      localStorage.setItem("iconColor", iconColor1);
    }
  }, []);

  // Navigation functions
  const handleNavigateHome = () => {
    navigate("/Profile", {
      state: {
        profileImage,
        name: userName
      }
    });
  };

  const handleNavigate404 = () => {
    navigate("/NotFoundView");
  };

  // Notification click handler
  const handleNotificationClick = async () => {
  setActiveDropdown(
    activeDropdown === "notification" ? null : "notification"
  );

  if (notificationCount > 0) {
    setNotificationCount(0);

    const updatedNotifications = notifications.map((n) => ({
      ...n,
      is_read: true,
    }));

    setNotifications(updatedNotifications);

    try {
      await ApiService.markNotificationAsRead();

      if (!isFetchingRef.current) {
        await fetchCombinedData();
      }
    } catch (error) {
      console.error(
        "Header: Failed to mark notifications as read:",
        error
      );
    }
  }
};

  // 🔥 CRITICAL FIX #5: DIRECT localStorage read for display
  // This ensures we ALWAYS show the latest data, even during renders
  const displayName = localStorage.getItem("name") || userName || "User";
  const displayEmail = localStorage.getItem("email") || email || "email";
  const displayRole = localStorage.getItem("role") || role || "";

  console.log("🔄 Header RENDER - Displaying:", {
    name: displayName,
    email: displayEmail,
    role: displayRole,
    fromLocalStorage: {
      name: localStorage.getItem("name"),
      email: localStorage.getItem("email"),
      role: localStorage.getItem("role")
    }
  });

  return (
    <div className="header-container">
      <div className="logo-container">
        <img
          src={Logo}
          alt="Logo"
          className="header-logo"
          onClick={() => {
            if (displayRole === "Auditor" || role === "Auditor") {
              navigate("/Profile");
            } else {
              navigate("/Dashboard");
            }
          }}
          style={{ cursor: "pointer" }}
        />
      </div>

      <div className="header-icons">
        {( ["auditor", "viewer"].includes(String(displayRole || "").toLowerCase()) || 
          ["auditor", "viewer"].includes(String(role || "").toLowerCase())) && (
          <div className="chart-icon" style={{ position: "relative" }}>
            <MessageOutlinedIcon
              style={{ fontSize: "28px", cursor: "pointer" }}
              onClick={() =>
                setActiveDropdown(activeDropdown === "chat" ? null : "chat")
              }
            />
            {unreadChatCount > 0 && (
              <span className="chat-badge">{unreadChatCount}</span>
            )}

            {activeDropdown === "chat" && (
              <ChatDropdown
                onClose={() => setActiveDropdown(null)}
                unreadChatMessages={unreadChatMessages}
              />
            )}
          </div>
        )}

        <button
          type="button"
          className="notificationbtn"
          onClick={handleNotificationClick}
          ref={notificationButtonRef}
          disabled={isLoading}
        >
          <div className="notification-wrapper">
            <img src={Notification} alt="Notifications" className="notification-icon" />
            {notificationCount > 0 && (
              <span className="notification-badge">{notificationCount}</span>
            )}
          </div>

          {activeDropdown === "notification" && (
            <div className="notification-dropdown" ref={notificationDropdownRef}>
              <NotificationPage onNotificationsUpdate={handleNotificationsUpdate} />
            </div>
          )}
        </button>

        <button
          type="button"
          className="profilebtn"
          style={{ background: "#7EC8E3"}}
          onClick={() =>
            setActiveDropdown(activeDropdown === "profile" ? null : "profile")
          }
          ref={profileButtonRef}
        >
          {profileImage && profileImage !== avatar && !profileImage.includes('candidate-profile') ? (
            <img src={profileImage} alt="Profile" className="profile-icon1" />
          ) : (
            <div 
              className="profile-icon"
              style={{
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '16px'
              }}
            >
              {getInitials(displayName)}
            </div>
          )}
        </button>
      </div>

      {activeDropdown === "profile" && (
        <div className="profile-dropdown" ref={profileDropdownRef}>
          <p><b>{displayName}</b></p>
          <p><b>{displayEmail}</b></p>
          <li>
            <button type="button" className="dropdown-item" onClick={handleNavigateHome}>
              Home
            </button>
          </li>
          <li>
            <button
              type="button"
              className="dropdown-item"
              onClick={handleNavigate404}
              disabled
              style={{ opacity: 0.5, cursor: "not-allowed" }}
            >
              Settings
            </button>
          </li>
          <li>
            <button type="button" className="signout-button" onClick={handleLogout}>
              LogOut
            </button>
          </li>
        </div>
      )}

      {error && (
        <div className="error-toast" style={{
          position: 'fixed',
          top: '80px',
          right: '20px',
          background: '#f44336',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '4px',
          zIndex: 9999
        }}>
          {error}
        </div>
      )}
    </div>
  );
};

export default Header;