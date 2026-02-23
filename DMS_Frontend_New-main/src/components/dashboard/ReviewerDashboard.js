import { useEffect, useState, useRef } from 'react';
import apiServices from '../../ApiServices/ApiServices';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { FileText, CheckCircle, Clock, XCircle, HardDrive, Building2, Calendar, Eye, Filter } from 'lucide-react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { DocumentStatusBadges, DocumentStatusCompact } from '../common/DocumentStatusBadges';
import RecentActivityLog from './RecentActivityLog';
import { DateRangePicker } from 'rsuite';
import 'rsuite/dist/rsuite.min.css';

export const ReviewerDashboard = () => {
  const role = localStorage.getItem("role");
  const [dashboardStats, setDashboardStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDeclaration, setSelectedDeclaration] = useState(null);
  const [searchDeclaration, setSearchDeclaration] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [filterType, setFilterType] = useState(null);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const filterMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target)) {
        setIsFilterMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await apiServices.getCombinedData();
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
        setNotifications(sortedNotifications);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };
    fetchNotifications();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const stats = await apiServices.DashboardViewUploader(fromDate || null, toDate || null);
        setDashboardStats(stats || {});
        console.log("✅ Dashboard Stats:", stats);
      } catch (error) {
        console.error("❌ Error fetching dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [fromDate, toDate]);

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setFilterType(null);
    setIsFilterMenuOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const summary = dashboardStats?.document_summary || {};
  const totalDocuments = parseInt(summary.total_documents || 0);
  const approvedCount = parseInt(summary.approved_count || 0);
  const pendingCount = parseInt(summary.pending_count || 0);
  const rejectedCount = parseInt(summary.rejected_count || 0);
  const storageMB = dashboardStats?.storage_usage?.used_mb || 0;
  const declarationData = dashboardStats?.declaration_document_data || [];

  // Filter declarations by search term
  const filteredDeclarations = declarationData.filter(item =>
    !searchDeclaration ||
    item.declaration_name?.toLowerCase().includes(searchDeclaration.toLowerCase()) ||
    item.declaration_number?.toString().includes(searchDeclaration)
  );

  return (
    <div className="space-y-3 animate-fade-in w-full p-3 pt-[100px]">
      {/* Filter Section */}
      <div className="flex justify-end items-center mb-2">
        <div className={`flex items-center gap-2 ml-auto`}>
          {filterType === 'date' && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-5 duration-200">
              <DateRangePicker
                placeholder="Select Date Range"
                value={[fromDate ? new Date(fromDate) : null, toDate ? new Date(toDate) : null]}
                onChange={(update) => {
                  if (update) {
                    setFromDate(update[0].toISOString().split('T')[0]);
                    setToDate(update[1].toISOString().split('T')[0]);
                  } else {
                    setFromDate('');
                    setToDate('');
                  }
                }}
                className="h-9"
                placement="bottomEnd"
              />
            </div>
          )}

          <div ref={filterMenuRef} className="relative">
            <Button
              variant="secondary"
              className="h-9 px-3"
              onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>

            {isFilterMenuOpen && (
              <div className="absolute top-full right-0 mt-1 w-48 bg-white border rounded-lg shadow-lg z-50 overflow-hidden">
                <div className="py-1">
                  <div
                    className={`px-4 py-2 text-sm cursor-pointer hover:bg-accent flex items-center justify-between ${filterType === 'date' ? 'bg-accent/50' : ''}`}
                    onClick={() => {
                      setFilterType('date');
                      setIsFilterMenuOpen(false);
                    }}
                  >
                    <span>Filter by Date</span>
                    {filterType === 'date' && <span className="text-primary">✓</span>}
                  </div>

                  {(filterType || fromDate || toDate) && (
                    <div
                      className="px-4 py-2 text-sm cursor-pointer hover:bg-red-50 text-red-600 border-t mt-1"
                      onClick={clearFilters}
                    >
                      Clear Filters
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Document Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Card>
            <CardHeader className="relative pb-3 pt-4 px-4">
              <div className="flex flex-col space-y-0.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total Documents</CardTitle>
                <div className="text-2xl font-bold mt-1">{totalDocuments}</div>
                {(fromDate || toDate) && (
                  <p className="text-xs text-muted-foreground">Filtered</p>
                )}
              </div>
              <div className="h-10 w-10 rounded-lg bg-indigo-900 flex items-center justify-center absolute top-2 right-2">
                <FileText className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="relative pb-3 pt-4 px-4">
              <div className="flex flex-col space-y-0.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Approved</CardTitle>
                <div className="text-2xl font-bold mt-1">{approvedCount}</div>
                {(fromDate || toDate) && (
                  <p className="text-xs text-muted-foreground">Filtered</p>
                )}
              </div>
              <div className="h-10 w-10 rounded-lg bg-green-600 flex items-center justify-center absolute top-2 right-2">
                <CheckCircle className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="relative pb-3 pt-4 px-4">
              <div className="flex flex-col space-y-0.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Pending</CardTitle>
                <div className="text-2xl font-bold mt-1">{pendingCount}</div>
                {(fromDate || toDate) && (
                  <p className="text-xs text-muted-foreground">Filtered</p>
                )}
              </div>
              <div className="h-10 w-10 rounded-lg bg-orange-500 flex items-center justify-center absolute top-2 right-2">
                <Clock className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="relative pb-3 pt-4 px-4">
              <div className="flex flex-col space-y-0.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Rejected</CardTitle>
                <div className="text-2xl font-bold mt-1">{rejectedCount}</div>
                {(fromDate || toDate) && (
                  <p className="text-xs text-muted-foreground">Filtered</p>
                )}
              </div>
              <div className="h-10 w-10 rounded-lg bg-red-600 flex items-center justify-center absolute top-2 right-2">
                <XCircle className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
          </Card>
        </div>
        <div className="grid grid-cols-1 gap-2">
          <Card>
            <CardHeader className="relative pb-3 pt-4 px-4">
              <div className="flex flex-col space-y-0.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Storage Used</CardTitle>
                <div className="text-2xl font-bold mt-1">{storageMB.toFixed(0)} MB</div>
              </div>
              <div className="h-10 w-10 rounded-lg bg-violet-600 flex items-center justify-center absolute top-2 right-2">
                <HardDrive className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* Declaration Document Summary */}
      <div className="w-full flex justify-center">
        <div className="w-full max-w-6xl">
          {declarationData && declarationData.length > 0 ? (
            <Card className="w-full">
              <CardHeader className="pb-1.5 pt-2 px-2.5">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Declaration Document Summary</CardTitle>
                  <input
                    type="text"
                    placeholder="Search by declaration..."
                    value={searchDeclaration}
                    onChange={(e) => setSearchDeclaration(e.target.value)}
                    className="text-xs border rounded-md px-2 py-1 w-48 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[400px] overflow-y-auto">
                  {filteredDeclarations.map((item, index) => {
                    const pending = parseInt(item.pending_count || 0);
                    const approved = parseInt(item.approved_count || 0);
                    const rejected = parseInt(item.rejected_count || 0);
                    const totalStatus = pending + approved + rejected;

                    return (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 border-b hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                            <h4 className="font-semibold text-xs truncate max-w-[200px]">{item.declaration_name || 'Untitled'}</h4>
                            {/* Status Badge */}
                            {(() => {
                              if (totalStatus === 0) return null;

                              let statusText, statusColor;
                              if (approved === totalStatus) {
                                statusText = 'Completed';
                                statusColor = 'bg-green-100 text-green-700 border-green-200';
                              } else if (rejected > 0 && pending === 0) {
                                statusText = 'Rejected';
                                statusColor = 'bg-red-100 text-red-700 border-red-200';
                              } else if (pending > 0) {
                                statusText = 'In Progress';
                                statusColor = 'bg-amber-100 text-amber-700 border-amber-200';
                              } else {
                                statusText = 'Partial';
                                statusColor = 'bg-blue-100 text-blue-700 border-blue-200';
                              }

                              return (
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${statusColor}`}>
                                  {statusText}
                                </span>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 ml-3">
                          <div className="text-right">
                            <div className="flex items-center gap-1 text-xs">
                              <FileText className="h-3 w-3" />
                              <span className="font-medium">{item.document_count || 0}</span>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <HardDrive className="h-3 w-3" />
                              <span>{item.total_storage_mb?.toFixed(2) || 0} MB</span>
                            </div>
                          </div>

                          {/* Document Status Badges */}
                          {totalStatus > 0 && (
                            <div className="border-l pl-3 hidden sm:block">
                              <DocumentStatusCompact
                                pending={pending}
                                approved={approved}
                                rejected={rejected}
                              />
                            </div>
                          )}

                          {/* View Details Dialog */}
                          <Dialog onOpenChange={(open) => {
                            if (open) {
                              setSelectedDeclaration(item);
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                            </DialogTrigger>

                            <DialogContent className="max-w-2xl">
                              <DialogHeader className="mb-6">
                                <DialogTitle className="text-2xl font-bold">{selectedDeclaration?.declaration_name}</DialogTitle>
                              </DialogHeader>

                              <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-4">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-lg bg-amber-100 flex items-center justify-center">
                                      <FileText className="h-6 w-6 text-amber-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Total Documents</p>
                                      <p className="font-medium text-base">{selectedDeclaration?.document_count || 0}</p>
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <div className="flex items-center gap-3">
                                    <div className="h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center">
                                      <HardDrive className="h-6 w-6 text-green-600" />
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Storage Size</p>
                                      <p className="font-medium text-base">{selectedDeclaration?.total_storage_mb?.toFixed(2) || 0} MB</p>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {(selectedDeclaration?.pending_count !== undefined || selectedDeclaration?.approved_count !== undefined || selectedDeclaration?.rejected_count !== undefined) && (
                                <div className="pt-4 mt-4 border-t">
                                  <p className="text-sm font-semibold text-muted-foreground mb-3">Document Status</p>
                                  <DocumentStatusBadges
                                    pending={selectedDeclaration?.pending_count || 0}
                                    approved={selectedDeclaration?.approved_count || 0}
                                    rejected={selectedDeclaration?.rejected_count || 0}
                                    size="lg"
                                    layout="horizontal"
                                  />
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center justify-center h-full min-h-[200px] border rounded-lg bg-muted/10">
              <p className="text-muted-foreground">No declaration documents found</p>
            </div>
          )
          }
        </div>
      </div>
    </div >
  );
};

export default ReviewerDashboard;