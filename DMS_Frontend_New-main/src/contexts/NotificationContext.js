import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import ApiService from '../ApiServices/ApiServices';
import { Snackbar, Alert } from '@mui/material';

export const NotificationContext = createContext();

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        console.warn('useNotifications called outside NotificationProvider — returning safe defaults');
        return {
            notifications: [],
            notificationCount: 0,
            fetchNotifications: async () => { },
            getRecentNotifications: (limit = 5) => [],
            addNotification: () => { },
            showSnackbar: () => { }
        };
    }
    return context;
};

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [notificationCount, setNotificationCount] = useState(0);
    const isFetchingRef = useRef(false);

    // Global Snackbar State
    const [snackbar, setSnackbar] = useState({
        open: false,
        message: '',
        severity: 'info'
    });

    const fetchNotifications = useCallback(async () => {
        if (isFetchingRef.current) {
            return;
        }

        isFetchingRef.current = true;

        try {
            const data = await ApiService.getCombinedData();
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
            const unreadNotificationCount = notifications.filter((n) => !n.is_read).length;

            setNotifications(sortedNotifications);
            setNotificationCount(unreadNotificationCount);
        } catch (err) {
            console.error('Error fetching notifications:', err);
        } finally {
            isFetchingRef.current = false;
        }
    }, []);

    const addNotification = useCallback((message, title, urgency = 'info', options = {}) => {
        const newNotif = {
            id: `local-${Date.now()}`,
            not_message: message,
            not_title: title,
            is_read: false,
            timestamp: new Date().toISOString(),
        };

        setNotifications(prev => [newNotif, ...prev]);
        setNotificationCount(prev => prev + 1);

        // Also show a snackbar for immediate feedback
        if (!options.suppressToast) {
            setSnackbar({
                open: true,
                message: `${title}: ${message}`,
                severity: urgency === 'high' ? 'error' : (urgency === 'medium' ? 'warning' : 'success')
            });
        }
    }, []);

    const showSnackbar = useCallback((message, severity = 'success') => {
        setSnackbar({
            open: true,
            message,
            severity
        });
    }, []);

    const handleCloseSnackbar = () => {
        setSnackbar(prev => ({ ...prev, open: false }));
    };

    const getRecentNotifications = useCallback((limit = 5) => {
        return notifications.slice(0, limit);
    }, [notifications]);

    const value = {
        notifications,
        notificationCount,
        fetchNotifications,
        getRecentNotifications,
        addNotification,
        showSnackbar,
        setNotifications,
        setNotificationCount
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                style={{ zIndex: 9999 }}
            >
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </NotificationContext.Provider>
    );
};