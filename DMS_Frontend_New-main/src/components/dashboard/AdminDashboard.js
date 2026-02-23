import { useEffect, useState, useRef } from 'react';
import apiServices from '../../ApiServices/ApiServices';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { FileText, CheckCircle, Clock, XCircle, Users, HardDrive, BarChart3, TrendingUp, Building2, Calendar, Eye, Filter } from 'lucide-react';
import { Progress } from '../ui/progress';
import { DateRangePicker } from 'rsuite';
import 'rsuite/dist/rsuite.min.css';
import ProfessionalChart from './ProfessionalChart';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { DocumentStatusBadges, DocumentStatusCompact } from '../common/DocumentStatusBadges';

export const AdminDashboard = () => {
  const [dashboardStats, setDashboardStats] = useState(null);
  const [monthlyDeclarations, setMonthlyDeclarations] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDeclaration, setSelectedDeclaration] = useState(null);

  const [filterType, setFilterType] = useState(null);
  const [selectedServices, setSelectedServices] = useState([]);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);
  const [organizationOptions, setOrganizationOptions] = useState([]);

  const filterMenuRef = useRef(null);
  const serviceDropdownRef = useRef(null);

  const servicesList = ['Document Management', 'Audit Service', 'Reconciliation'];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target)) {
        setIsFilterMenuOpen(false);
      }
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(event.target)) {
        setIsServiceDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const fetchOrganizationOptions = async () => {
      try {
        const response = await apiServices.organizationFilter();
        if (response) {
          setOrganizationOptions(response);
        }
      } catch (error) {
        console.error("Error fetching organization options:", error);
      }
    };
    fetchOrganizationOptions();
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);

        const params = {
          from_date: fromDate || undefined,
          to_date: toDate || undefined,
        };

        let stats;
        if (selectedServices.length > 0) {
          if (selectedServices.includes('Document Management')) {
            params.is_dms_needed = true;
          }
          if (selectedServices.includes('Audit Service')) {
            params.is_auditing_enabled = true;
          }
          if (selectedServices.includes('Reconciliation')) {
            params.is_reconciliation_needed = true;
          }
          const rawStats = await apiServices.organizationFilter(params);
          // Transform the API response to match the component's expected data structure
          stats = {
            document_count: rawStats.total_documents,
            approved_count: rawStats.approved_documents,
            pending_count: rawStats.pending_documents,
            rejected_count: rawStats.rejected_documents,
            uploader_count: rawStats.uploaders,
            reviewer_count: rawStats.reviewers,
            viewer_count: rawStats.viewers,
            storage_used_mb: rawStats.storage_used_mb, // Add the new field for storage
            // The filtered API might not return these, so default to empty arrays to avoid errors
            document_statistics: rawStats.document_statistics || [],
            declaration_document_data: rawStats.declaration_document_data || [],
            company_document_summary: rawStats.company_document_summary || [],
            dec_count: rawStats.dec_count || 0,
          };
        } else {
          stats = await apiServices.DashboardView(params.from_date, params.to_date);
        }
        
        const declarations = await apiServices.declarationDetailsMonthly(
          params.from_date,
          params.to_date,
          selectedServices.join(',')
        );

        console.log(stats, "stats 111")

        setDashboardStats(stats);
        setMonthlyDeclarations(declarations);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [fromDate, toDate, selectedServices]);

  const handleServiceToggle = (service) => {
    if (selectedServices.includes(service)) {
      setSelectedServices(selectedServices.filter(s => s !== service));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  const handleSelectAllServices = () => {
    if (selectedServices.length === servicesList.length) {
      setSelectedServices([]);
    } else {
      setSelectedServices([...servicesList]);
    }
  };

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setSelectedServices([]);
    setFilterType(null);
    setIsFilterMenuOpen(false);
  };

  const calculateTotalFileSize = () => {
    if (!dashboardStats?.document_statistics) return 0;

    let totalSize = 0;
    dashboardStats.document_statistics.forEach(org => {
      org.years.forEach(year => {
        year.monthly_document_counts.forEach(month => {
          const sizeValue = parseFloat(month.file_size.split(' ')[0]);
          if (!isNaN(sizeValue)) {
            totalSize += sizeValue;
          }
        });
      });
    });
    return totalSize;
  };

  const totalStorageMB = calculateTotalFileSize();
  const maxStorage = 5000; // MB
  const storagePercentage = Math.min((totalStorageMB / maxStorage) * 100, 100);

  // Helper function to convert size string to MB number
  const convertToMB = (sizeString) => {
    if (!sizeString) return 0;
    if (typeof sizeString === 'number') return sizeString / (1024 * 1024);

    const parts = sizeString.split(' ');
    if (parts.length < 2) return 0;

    const [value, unit] = parts;
    const size = parseFloat(value);

    if (isNaN(size)) return 0;

    if (unit === 'KB') {
      return size / 1024;
    } else if (unit === 'GB') {
      return size * 1024;
    } else if (unit === 'MB') {
      return size;
    } else if (unit === 'Bytes' || unit === 'bytes') {
      return size / (1024 * 1024);
    }

    return 0;
  };

  // Function to get filtered months data based on date range
  const getFilteredChartData = () => {
    if (!dashboardStats?.document_statistics || dashboardStats.document_statistics.length === 0) {
      // Return empty data structure to show axes
      return [
        { month: 'Jan', docs: 0, sizeMB: 0 },
        { month: 'Feb', docs: 0, sizeMB: 0 },
        { month: 'Mar', docs: 0, sizeMB: 0 },
      ];
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = {};

    // If date filter is applied
    if (fromDate && toDate) {
      const fromMonth = new Date(fromDate).getMonth();
      const toMonth = new Date(toDate).getMonth();
      const fromYear = new Date(fromDate).getFullYear();
      const toYear = new Date(toDate).getFullYear();

      dashboardStats.document_statistics.forEach(org => {
        org.years.forEach(year => {
          const yearNum = year.year;
          if (yearNum >= fromYear && yearNum <= toYear) {
            year.monthly_document_counts.forEach(monthData => {
              const monthIndex = months.indexOf(monthData.month.substring(0, 3));

              let includeMonth = false;
              if (fromYear === toYear) {
                includeMonth = monthIndex >= fromMonth && monthIndex <= toMonth;
              } else if (yearNum === fromYear) {
                includeMonth = monthIndex >= fromMonth;
              } else if (yearNum === toYear) {
                includeMonth = monthIndex <= toMonth;
              } else {
                includeMonth = true;
              }

              if (includeMonth) {
                const month = monthData.month.substring(0, 3);
                if (!monthlyData[month]) {
                  monthlyData[month] = { docs: 0, sizeMB: 0 };
                }
                monthlyData[month].docs += monthData.document_count;
                monthlyData[month].sizeMB += convertToMB(monthData.file_size);
              }
            });
          }
        });
      });

      // Get the filtered months
      const filteredMonths = months.filter((month, index) => {
        if (fromYear === toYear) {
          return index >= fromMonth && index <= toMonth;
        }
        return monthlyData[month] !== undefined;
      });

      // If no data found, return minimal data to show axes
      if (filteredMonths.length === 0 || Object.keys(monthlyData).length === 0) {
        const startMonth = fromMonth;
        const endMonth = fromYear === toYear ? toMonth : 11;
        const monthsToShow = [];
        for (let i = startMonth; i <= endMonth && i < 12; i++) {
          monthsToShow.push({ month: months[i], docs: 0, sizeMB: 0 });
        }
        return monthsToShow.length > 0 ? monthsToShow : [
          { month: months[startMonth], docs: 0, sizeMB: 0 },
          { month: months[Math.min(startMonth + 1, 11)], docs: 0, sizeMB: 0 },
          { month: months[Math.min(startMonth + 2, 11)], docs: 0, sizeMB: 0 },
        ];
      }

      return filteredMonths.map(month => ({
        month,
        docs: monthlyData[month]?.docs || 0,
        sizeMB: monthlyData[month]?.sizeMB || 0
      }));
    } else {
      // No filter - show all months aggregated
      dashboardStats.document_statistics.forEach(org => {
        org.years.forEach(year => {
          year.monthly_document_counts.forEach(monthData => {
            const month = monthData.month.substring(0, 3);
            if (!monthlyData[month]) {
              monthlyData[month] = { docs: 0, sizeMB: 0 };
            }
            monthlyData[month].docs += monthData.document_count;
            monthlyData[month].sizeMB += convertToMB(monthData.file_size);
          });
        });
      });

      return months.map(month => ({
        month,
        docs: monthlyData[month]?.docs || 0,
        sizeMB: monthlyData[month]?.sizeMB || 0
      }));
    }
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

  const totalUsers = (dashboardStats?.uploader_count || 0) + (dashboardStats?.reviewer_count || 0) + (dashboardStats?.viewer_count || 0);

  return (
    <div className="space-y-2 animate-fade-in w-full p-2 pt-[90px]">
      {/* Filter Section */}
      <div className="flex justify-end items-center mb-2">
        <div className={`flex items-center gap-2 ml-auto`}>
          {/* Date Inputs - Inline */}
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

          {/* Service Multi-Select - Inline */}
          {filterType === 'service' && (
            <div ref={serviceDropdownRef} className="relative animate-in fade-in slide-in-from-right-5 duration-200">
              <Button
                variant="outline"
                className="h-9 px-3 min-w-[180px] justify-between bg-white"
                onClick={() => setIsServiceDropdownOpen(!isServiceDropdownOpen)}
              >
                <span className="truncate max-w-[150px] text-sm font-normal">
                  {selectedServices.length === 0
                    ? 'Select Services'
                    : selectedServices.length === servicesList.length
                      ? 'All Services'
                      : `${selectedServices.length} Selected`}
                </span>
                <span className="ml-2 text-xs opacity-50">▼</span>
              </Button>

              {isServiceDropdownOpen && (
                <div className="absolute top-full right-0 mt-1 w-64 bg-white border rounded-lg shadow-lg z-50 p-2">
                  <div
                    className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer mb-1 border-b pb-2"
                    onClick={handleSelectAllServices}
                  >
                    <div className={`w-4 h-4 border rounded flex items-center justify-center ${selectedServices.length === servicesList.length ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                      {selectedServices.length === servicesList.length && <span className="text-white text-xs">✓</span>}
                    </div>
                    <span className="text-sm font-medium">Select All</span>
                  </div>

                  <div className="space-y-1 mt-1 max-h-60 overflow-y-auto">
                    {servicesList.map(service => (
                      <div
                        key={service}
                        className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer"
                        onClick={() => handleServiceToggle(service)}
                      >
                        <div className={`w-4 h-4 border rounded flex items-center justify-center ${selectedServices.includes(service) ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                          {selectedServices.includes(service) && <span className="text-white text-xs">✓</span>}
                        </div>
                        <span className="text-sm">{service}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Filter Button */}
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
                  <div
                    className={`px-4 py-2 text-sm cursor-pointer hover:bg-accent flex items-center justify-between ${filterType === 'service' ? 'bg-accent/50' : ''}`}
                    onClick={() => {
                      setFilterType('service');
                      setIsFilterMenuOpen(false);
                    }}
                  >
                    <span>Filter by Org Service</span>
                    {filterType === 'service' && <span className="text-primary">✓</span>}
                  </div>

                  {(filterType || fromDate || toDate || selectedServices.length > 0) && (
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

      {/* Statistics */}
      <div className="flex space-x-2">
        {/* Organization Detail */}
        <Card className="w-1/3 p-2">
          <CardTitle className="text-sm font-semibold mb-2">Document Details</CardTitle>
          <div className="flex space-x-2">
            {/* Total Documents */}
            <div className="w-1/2 bg-gray-50 border border-gray-200 rounded-lg p-2 flex items-center">
                <div className="h-8 w-8 rounded-lg bg-indigo-900 flex items-center justify-center mr-3 flex-shrink-0">
                  <FileText className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Documents</p>
                  <p className="text-xl font-bold">{dashboardStats?.document_count || 0}</p>
                </div>
            </div>
            {/* Statuses */}
            <div className="w-1/2 space-y-1">
              {/* Approved */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Approved</p>
                  <p className="text-md font-bold">{dashboardStats?.approved_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
              </div>
              {/* Rejected */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Rejected</p>
                  <p className="text-md font-bold">{dashboardStats?.rejected_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-red-100 flex items-center justify-center">
                  <XCircle className="h-4 w-4 text-red-600" />
                </div>
              </div>
              {/* Pending */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Pending</p>
                  <p className="text-md font-bold">{dashboardStats?.pending_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-orange-100 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-orange-500" />
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Users */}
        <Card className="w-1/2 p-2">
          <CardTitle className="text-sm font-semibold mb-2">User Details</CardTitle>
          <div className="flex space-x-2">
            {/* Total Users */}
            <div className="w-1/2 bg-gray-50 border border-gray-200 rounded-lg p-2 flex items-center">
                <div className="h-8 w-8 rounded-lg bg-indigo-900 flex items-center justify-center mr-3 flex-shrink-0">
                  <Users className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Users</p>
                  <p className="text-xl font-bold">{totalUsers}</p>
                </div>
            </div>
            {/* User Breakdown */}
            <div className="w-1/2 space-y-1">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Uploaders</p>
                  <p className="text-md font-bold">{dashboardStats?.uploader_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-blue-100 flex items-center justify-center">
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Reviewers</p>
                  <p className="text-md font-bold">{dashboardStats?.reviewer_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-amber-100 flex items-center justify-center">
                  <Users className="h-4 w-4 text-amber-500" />
                </div>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-1 flex justify-between items-center">
                <div>
                  <p className="text-xs text-muted-foreground">Viewers</p>
                  <p className="text-md font-bold">{dashboardStats?.viewer_count || 0}</p>
                </div>
                <div className="h-7 w-7 rounded-md bg-emerald-100 flex items-center justify-center">
                  <Users className="h-4 w-4 text-emerald-500" />
                </div>
              </div>
            </div>
          </div>
        </Card>
        
        {/* Storage Details */}
        <Card className="w-1/4 p-2">
          <CardTitle className="text-sm font-semibold mb-2">File Details</CardTitle>
          <div className="bg-gray-50  rounded-lg p-2 flex justify-between items-center h-full">
            <div>
              <p className="text-xs text-muted-foreground">Storage used</p>
              <p className="text-xl font-bold">
                {dashboardStats?.storage_used_mb !== undefined
                  ? `${parseFloat(dashboardStats.storage_used_mb).toFixed(0)} MB`
                  : `${totalStorageMB.toFixed(0)} MB`}
              </p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-violet-100 flex items-center justify-center">
              <HardDrive className="h-4 w-4 text-violet-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Third Row - Declaration Summary and Monthly Chart (2 columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5">
        {/* Declaration Document Summary - Left */}
        {dashboardStats?.declaration_document_data && dashboardStats.declaration_document_data.length > 0 && (
          <Card>
            <CardHeader className="pb-1.5 pt-2 px-2.5">
              <CardTitle className="text-sm">Company Document Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[300px] overflow-y-auto">
                {dashboardStats.declaration_document_data.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 border-b hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                        <h4 className="font-semibold text-xs truncate">{item.declaration_name}</h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-3">
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-xs">
                          <FileText className="h-3 w-3" />
                          <span className="font-medium">{item.document_count}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <HardDrive className="h-3 w-3" />
                          <span>{item.total_storage_mb.toFixed(2)} MB</span>
                        </div>
                      </div>

                      {/* Document Status Badges */}
                      <div className="border-l pl-3">
                        <DocumentStatusCompact
                          pending={item.pending_count || 0}
                          approved={item.approved_count || 0}
                          rejected={item.rejected_count || 0}
                        />
                      </div>

                      {/* View Details Dialog */}
                      <Dialog onOpenChange={(open) => {
                        if (open) {
                          setSelectedDeclaration(item);
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </DialogTrigger>

                        <DialogContent className="max-w-2xl">
                          <DialogHeader className="mb-6">
                            <DialogTitle className="text-2xl font-bold">{selectedDeclaration?.declaration_name}</DialogTitle>
                          </DialogHeader>

                          {/* Two-column grid layout */}
                          <div className="grid grid-cols-2 gap-6">
                            {/* Left Column */}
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

                            {/* Right Column */}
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

                          {/* Document Status Section - Full Width */}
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
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Monthly Declarations Chart - Right */}
        <Card>
          <CardHeader className="pb-1 pt-2 px-2.5">
            <CardTitle className="text-sm">
              Document & Storage Trend
              {(fromDate || toDate) && (
                <span className="text-xs text-muted-foreground ml-2">
                  ({fromDate || 'Start'} - {toDate || 'End'})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 px-1.5 pb-1.5">
            <ProfessionalChart
              data={getFilteredChartData()}
              fromDate={fromDate}
              toDate={toDate}
            />
          </CardContent>
        </Card>
      </div>

      {/* Company Document Summary Table */}
      {dashboardStats?.company_document_summary && dashboardStats.company_document_summary.length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-base font-semibold">Company Document Overview</CardTitle>
            <CardDescription className="text-xs">Document breakdown by company with approval status</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="overflow-x-auto max-h-[150px] overflow-y-auto rounded-lg border">
              <table className="w-full">
                <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm">
                  <tr className="border-b border-border">
                    <th className="text-left p-2 text-xs font-semibold">Company Name</th>
                    <th className="text-right p-2 text-xs font-semibold">Total</th>
                    <th className="text-right p-2 text-xs font-semibold">Approved</th>
                    <th className="text-right p-2 text-xs font-semibold">Pending</th>
                    <th className="text-right p-2 text-xs font-semibold">Rejected</th>
                    <th className="text-right p-2 text-xs font-semibold">Approval %</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardStats.company_document_summary.map((company, index) => {
                    const approvalPercentage = company.total_documents > 0
                      ? Math.round((company.approved_count / company.total_documents) * 100)
                      : 0;
                    return (
                      <tr key={index} className="border-b hover:bg-accent/50 transition-colors">
                        <td className="p-2 text-sm font-medium">{company.company_name}</td>
                        <td className="text-right p-2 text-sm">{company.total_documents}</td>
                        <td className="text-right p-2 text-sm text-green-600">{company.approved_count}</td>
                        <td className="text-right p-2 text-sm text-orange-600">{company.pending_count}</td>
                        <td className="text-right p-2 text-sm text-red-600">{company.rejected_count}</td>
                        <td className="text-right p-2">
                          <span className={`text-sm font-medium ${approvalPercentage >= 80 ? 'text-green-600' :
                            approvalPercentage >= 60 ? 'text-orange-600' : 'text-red-600'
                            }`}>
                            {approvalPercentage}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Declarations Overview - Bottom */}
      {dashboardStats?.dec_count !== undefined && (
        <Card>
          <CardHeader className="relative pb-3 pt-4 px-4">
            <div className="flex flex-col space-y-0.5">
              <CardTitle className="text-xs font-medium text-muted-foreground">Declarations Overview</CardTitle>
              <div className="text-2xl font-bold mt-1">{dashboardStats.dec_count}</div>
            </div>
            <div className="h-10 w-10 rounded-lg bg-purple-600 flex items-center justify-center absolute top-2 right-2">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </CardHeader>
        </Card>
      )}
    </div>
  );
};

export default AdminDashboard;
