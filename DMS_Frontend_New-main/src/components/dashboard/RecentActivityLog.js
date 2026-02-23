import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Activity, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RecentActivityLog = ({ notifications }) => {
    // Get the 5 most recent notifications
    const recentNotifications = notifications ? notifications.slice(0, 5) : [];

    return (
        <Card className="w-full h-full">
            <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-xs font-medium flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    Recent Activity
                </CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-3">
                <div className="space-y-2.5">
                    {recentNotifications.length > 0 ? (
                        recentNotifications.map((notification, index) => (
                            <div key={notification.id || index} className="flex items-start gap-2 text-xs border-b pb-2 last:border-0 last:pb-0 border-border/50">
                                <div className="mt-0.5 bg-primary/10 p-1 rounded-full shrink-0">
                                    <Activity className="h-3 w-3 text-primary" />
                                </div>
                                <div className="flex-1 min-w-0 space-y-0.5">
                                    <p className="font-medium leading-tight truncate text-xs" title={notification.not_title}>
                                        {notification.not_title || 'Notification'}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight" title={notification.not_message}>
                                        {notification.not_message || 'No description available'}
                                    </p>
                                    <div className="flex items-center pt-0.5 text-[9px] text-muted-foreground">
                                        <Clock className="mr-0.5 h-2.5 w-2.5" />
                                        {notification.timestamp ? formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true }) : 'Unknown time'}
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6 text-muted-foreground text-xs">
                            No recent activity
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

export default RecentActivityLog;
