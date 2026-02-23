import React, { useState, useEffect, useRef } from 'react';
import apiServices from '../../ApiServices/ApiServices';
import Loader from "react-js-loader";
import './NotificationDropdown.css';

const NotificationPage = ({ newNotification, onNotificationsUpdate }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const [orgId, setOrgId] = useState("");
  const [activeTab, setActiveTab] = useState('all');
  const [indicatorPosition, setIndicatorPosition] = useState(0);
  const [allNotifications, setAllNotifications] = useState([]);
  
  const normalizeTimestamp = (not) =>
    not.timestamp || not.created_at || not.delivered_at || null;

  // // 🔹 Fetch initial notifications from combined data when component mounts
  useEffect(() => {
    fetchNotificationsFromCombinedData();
  }, []);

  // 🔹 Fetch notifications from combined data API
  const fetchNotificationsFromCombinedData = async () => {
    try {
      setLoading(true);
      const response = await apiServices.getCombinedData(); // Adjust based on your actual API method
      console.log("📨 Combined data fetched:", response);
      
      // Extract notifications from combined data response
      const notificationsData = response?.notifications || response?.notification_data || [];
      
      if (Array.isArray(notificationsData)) {
        const formattedNotifications = notificationsData.map(not => ({
          not_message: not.notification?.message || not.message || not.not_message,
          not_title: not.notification?.title || not.title || not.not_title,
          id: not.id || not.notification_id,
          is_read: not.is_read || false,
          timestamp: normalizeTimestamp(not),
        }));
        
        // Sort by timestamp (newest first)
        const sortedNotifications = formattedNotifications.sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );
        
        setAllNotifications(sortedNotifications);
        setNotifications(sortedNotifications);
        console.log("📨 Notifications loaded:", sortedNotifications.length);
      } else {
        console.warn("⚠️ No notifications found in combined data");
        setAllNotifications([]);
        setNotifications([]);
      }
    } catch (err) {
      console.error("❌ Error fetching combined data:", err);
      setError("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   console.log("newNotification : ",newNotification,onNotificationsUpdate)
    
  //   if (newNotification) {
  //     const newNotif = {
  //       ...newNotification,
  //       timestamp: normalizeTimestamp(newNotification)
  //     };
      
  //     setNotifications((prev) => {
  //       const updated = [newNotif, ...prev];
  //       return updated.sort(
  //         (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  //       );
  //     });
      
  //     setAllNotifications((prev) => {
  //       const updated = [newNotif, ...prev];
  //       return updated.sort(
  //         (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  //       );
  //     });
      
  //     setIsOpen(true);
  //   }
  //   // console.log(onNotificationsUpdate(notifications))
  //   // setNotifications(onNotificationsUpdate(notifications))
  // }, [newNotification]);

  useEffect(() => {
    setIndicatorPosition(activeTab === 'all' ? 0 : 100);
  }, [activeTab]);

  const handleTabChange = (tab, event) => {
    event?.stopPropagation();
    setActiveTab(tab);
    setVisibleCount(10); // Reset to 10 when changing tabs
  };

  const closeNotification = () => setIsOpen(false);

  const handleShowMore = (event) => {
    event.stopPropagation();
    setVisibleCount((prevCount) => prevCount + 10);
  };

  const handleNotificationClick = async (event, id) => {
    event.stopPropagation();
    try {
      await apiServices.notificationMarkasRead(id);
      setNotifications(prev =>
        prev.map(n =>
          n.id === id ? { ...n, is_read: true } : n
        )
      );
      setAllNotifications(prev =>
        prev.map(n =>
          n.id === id ? { ...n, is_read: true } : n
        )
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Invalid Date";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Invalid Date";
    return (
      date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
      ' · ' +
      date.toLocaleDateString("en-GB")
    );
  };

  // Filter notifications based on active tab
  const filteredNotifications = allNotifications.filter(notification =>
    activeTab === 'all' || !notification.is_read
  );

  const visibleNotifications = filteredNotifications.slice(0, visibleCount);

  if (!isOpen) return null;

  return (
    <div className="notification-container" onClick={(e) => e.stopPropagation()}>
      <div className="notification-header">
        <h3>Notifications</h3>
        <button className="close-btn" onClick={closeNotification}>&times;</button>
      </div>

      <div className="tab-container">
        <div className="tab-buttons">
          <button
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={(e) => handleTabChange('all', e)}
          >
            All
          </button>
          <button
            className={`tab-btn ${activeTab === 'unread' ? 'active' : ''}`}
            onClick={(e) => handleTabChange('unread', e)}
          >
            Unread
            {allNotifications.some(n => !n.is_read) && (
              <span className="unread-badge">
                {allNotifications.filter(n => !n.is_read).length}
              </span>
            )}
          </button>
        </div>
        <div
          className="tab-indicator"
          style={{ transform: `translateX(${indicatorPosition}%)` }}
        />
      </div>

      {loading ? (
        <div className="notification-loading">
          <Loader type="box-up" bgColor={'#000b58'} color={'#000b58'} size={50} />
          <p className="loading-text">Loading notifications...</p>
        </div>
      ) : error ? (
        <p className="error-message">{error}</p>
      ) : filteredNotifications.length > 0 ? (
        <>
          <div className="notification-list-container">
            <ul className="notification-list">
              {visibleNotifications.map((notification, index) => (
                <li
                  key={notification.id || index}
                  className={`notification-card ${notification.is_read ? 'read' : 'unread'}`}
                  onClick={(e) => handleNotificationClick(e, notification.id)}
                >
                  <div className="notification-content">
                    <p className="notification-message">{notification.not_message}</p>
                    <div className="notification-meta">
                      <span className="notification-title">{notification.not_title}</span>
                      <span className="notification-time">{formatDate(notification.timestamp)}</span>
                    </div>
                  </div>
                  {!notification.is_read && <div className="unread-indicator"></div>}
                </li>
              ))}
            </ul>
          </div>

          {filteredNotifications.length > visibleCount && (
            <button className="show-more-btn" onClick={handleShowMore}>
              {filteredNotifications.length - visibleCount > 10
                ? `Show 10 More (${filteredNotifications.length - visibleCount} remaining)`
                : `Show Last ${filteredNotifications.length - visibleCount}`}
            </button>
          )}
        </>
      ) : (
        <div className="empty-state">
          <p>No {activeTab === 'unread' ? 'unread' : ''} notifications</p>
        </div>
      )}
    </div>
  );
};

export default NotificationPage;
