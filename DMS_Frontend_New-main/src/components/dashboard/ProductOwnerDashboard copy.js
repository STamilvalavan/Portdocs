import React, { useEffect, useState, useRef } from 'react';
import authService from '../../ApiServices/ApiServices';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Building2, TrendingUp, Search, Eye, FileText, Clock, XCircle, Calendar, Filter, Users, HardDrive, CheckCircle } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { User, Files } from 'lucide-react';
import { DocumentStatusBadges, DocumentStatusCompact } from '../common/DocumentStatusBadges';
import ProfessionalChart from './ProfessionalChart';
import { DateRangePicker } from 'rsuite';
import 'rsuite/dist/rsuite.min.css';

export const ProductOwnerDashboard = () => {
  const [dashboardStats, setDashboardStats] = useState(null);
  const [orgCountData, setOrgCountData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [rowLimit, setRowLimit] = useState('5');
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showServiceFilter, setShowServiceFilter] = useState(false);
  const [selectedServices, setSelectedServices] = useState([]);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);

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

  // Helper function to format size to MB
  const formatSizeToMB = (sizeString) => {
    if (!sizeString) return '0 MB';
    if (typeof sizeString === 'number') return `${(sizeString / (1024 * 1024)).toFixed(2)} MB`;

    const parts = sizeString.split(' ');
    if (parts.length < 2) return sizeString;

    const [value, unit] = parts;
    const size = parseFloat(value);

    if (isNaN(size)) return '0 MB';

    if (unit === 'KB') {
      return `${(size / 1024).toFixed(2)} MB`;
    } else if (unit === 'GB') {
      return `${(size * 1024).toFixed(2)} MB`;
    } else if (unit === 'MB') {
      return `${size.toFixed(2)} MB`;
    } else if (unit === 'Bytes' || unit === 'bytes') {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    }

    return sizeString;
  };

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

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);

        // Build service filter object - only include true values
        const serviceFilters = {};
        if (selectedServices.includes('Document Management')) {
          serviceFilters.is_dms_needed = true;
        }
        if (selectedServices.includes('Audit Service')) {
          serviceFilters.is_auditing_enabled = true;
        }
        if (selectedServices.includes('Reconciliation')) {
          serviceFilters.is_reconciliation_needed = true;
        }

        // Call the main dashboard endpoint with all filters
        const stats = await authService.DashboardView(
          fromDate || undefined,
          toDate || undefined,
          Object.keys(serviceFilters).length > 0 ? serviceFilters : undefined
        );

        const orgCountData = await authService.organizationCountDas();

        setDashboardStats(stats);
        setOrgCountData(orgCountData);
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
    setShowDateFilter(false);
    setShowServiceFilter(false);
    setIsFilterMenuOpen(false);
  };

  // Calculate filtered document counts based on date range
  const calculateFilteredCounts = () => {
    if (!dashboardStats?.document_statistics || !fromDate || !toDate) {
      return {
        totalDocs: dashboardStats?.document_count || 0,
        totalSize: 0
      };
    }

    let totalDocs = 0;
    let totalSize = 0;

    const fromDateObj = new Date(fromDate);
    const toDateObj = new Date(toDate);

    dashboardStats.document_statistics.forEach(org => {
      org.years.forEach(year => {
        year.monthly_document_counts.forEach(month => {
          const monthDate = new Date(year.year, getMonthIndex(month.month), 1);
          if (monthDate >= fromDateObj && monthDate <= toDateObj) {
            totalDocs += month.document_count;
            totalSize += convertToMB(month.file_size);
          }
        });
      });
    });

    return { totalDocs, totalSize };
  };

  const getMonthIndex = (monthName) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months.findIndex(m => monthName.startsWith(m));
  };

  // Function to get filtered chart data
  const getFilteredChartData = () => {
    if (!dashboardStats?.document_statistics || dashboardStats.document_statistics.length === 0) {
      return [
        { month: 'Jan', docs: 0, sizeMB: 0 },
        { month: 'Feb', docs: 0, sizeMB: 0 },
        { month: 'Mar', docs: 0, sizeMB: 0 },
      ];
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = {};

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

      const filteredMonths = months.filter((month, index) => {
        if (fromYear === toYear) {
          return index >= fromMonth && index <= toMonth;
        }
        return monthlyData[month] !== undefined;
      });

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

  const filteredOrganizations = React.useMemo(() => {
    if (!dashboardStats?.organizations) return [];

    return dashboardStats.organizations.filter(org =>
      org.organization_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [dashboardStats?.organizations, searchTerm]);

  const displayedOrganizations = React.useMemo(() => {
    if (!rowLimit || rowLimit === '') {
      return filteredOrganizations.slice(0, 5); // Default to 5 if empty
    }
    const limit = parseInt(rowLimit);
    if (isNaN(limit) || limit < 1) {
      return filteredOrganizations.slice(0, 5); // Default to 5 if invalid
    }
    return filteredOrganizations.slice(0, limit);
  }, [filteredOrganizations, rowLimit]);

  const totalStorageMB = React.useMemo(() => {
    if (selectedServices.length > 0) {
      return convertToMB(dashboardStats?.storage_used_string);
    }
    if (!dashboardStats?.document_statistics) return 0;
    let total = 0;
    dashboardStats.document_statistics.forEach(org => {
      org.years.forEach(year => {
        year.monthly_document_counts.forEach(month => {
          total += convertToMB(month.file_size);
        });
      });
    });
    return total;
  }, [dashboardStats, selectedServices]);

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

  return (
    <div className="space-y-2 animate-fade-in w-full p-2 pt-[90px]">
      {/* Filter Section */}
      <div className="flex justify-end items-center mb-2">
        <div className={`flex items-center gap-2 ml-auto`}>
          {/* Date Inputs - Inline */}
          {showDateFilter && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-5 duration-200">
              <DateRangePicker
                placeholder="Select Date Range"
                value={[
                  fromDate ? new Date(fromDate) : null,
                  toDate ? new Date(toDate) : null
                ]}
                onChange={(update) => {
                  if (update) {
                    setFromDate(update[0].toISOString().split('T')[0]);
                    setToDate(update[1].toISOString().split('T')[0]);
                  } else {
                    setFromDate('');
                    setToDate('');
                  }
                }}

                // ✅ Disable future dates
                shouldDisableDate={(date) => date > new Date()}

                className="h-9"
                placement="bottomEnd"
              />
            </div>

          )}

          {/* Service Multi-Select - Inline */}
          {showServiceFilter && (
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
          <div ref={filterMenuRef} className="relative pt-2">
            <Button
              variant="secondary"
              className="h-9 px-3"
              onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>

            {isFilterMenuOpen && (
              <div className="absolute top-full right-0 mt-1 w-56 bg-white border rounded-lg shadow-lg z-50 p-2">
                <div className="space-y-1">
                  <div
                    className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer"
                    onClick={() => setShowDateFilter(!showDateFilter)}
                  >
                    <div className={`w-4 h-4 border rounded flex items-center justify-center ${showDateFilter ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                      {showDateFilter && <span className="text-white text-xs">✓</span>}
                    </div>
                    <span className="text-sm">Filter by Date</span>
                  </div>
                  <div
                    className="flex items-center gap-2 p-2 hover:bg-accent rounded cursor-pointer"
                    onClick={() => setShowServiceFilter(!showServiceFilter)}
                  >
                    <div className={`w-4 h-4 border rounded flex items-center justify-center ${showServiceFilter ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                      {showServiceFilter && <span className="text-white text-xs">✓</span>}
                    </div>
                    <span className="text-sm">Filter by Org Service</span>
                  </div>
                </div>

                {(showDateFilter || showServiceFilter || fromDate || toDate || selectedServices.length > 0) && (
                  <div
                    className="px-4 py-2 text-sm cursor-pointer hover:bg-red-50 text-red-600 border-t mt-2 pt-2"
                    onClick={clearFilters}
                  >
                    Clear Filters
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Cards - First Row */}
      <div className="grid grid-cols-2 gap-4 w-full">

        {/* Organizations */}
        <Card>
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm font-semibold mb-2">
              Organizations
            </CardTitle>

            <div className="grid grid-cols-4 gap-3">

              {/* Total */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Total
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.total_organizations || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-indigo-900 flex items-center justify-center absolute top-2 right-2">
                    <Building2 className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              {/* Active */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Active
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.active_org_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-green-600 flex items-center justify-center absolute top-2 right-2">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              {/* Inactive */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Inactive
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.inactive_org_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-orange-500 flex items-center justify-center absolute top-2 right-2">
                    <Clock className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              {/* Deleted */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Deleted
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.deleted_org_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-red-600 flex items-center justify-center absolute top-2 right-2">
                    <XCircle className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

            </div>
          </CardHeader>
        </Card>

        {/* Requests */}
        <Card>
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm font-semibold mb-2">
              Requests
            </CardTitle>

            <div className="grid grid-cols-2 gap-3">

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    MSA Pending
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.msi_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-teal-600 flex items-center justify-center absolute top-2 right-2">
                    <FileText className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Enquiries
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.enquiry_total || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-purple-600 flex items-center justify-center absolute top-2 right-2">
                    <Eye className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

            </div>
          </CardHeader>
        </Card>

        {/* Users */}
        <Card>
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm font-semibold mb-2">
              Users
            </CardTitle>

            <div className="grid grid-cols-2 gap-3">

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Active
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.active_user_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center absolute top-2 right-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Inactive
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.inactive_user_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-amber-600 flex items-center justify-center absolute top-2 right-2">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

            </div>
          </CardHeader>
        </Card>

        {/* File Details */}
        <Card>
          <CardHeader className="pb-3 pt-4 px-4">
            <CardTitle className="text-sm font-semibold mb-2">
              File Details
            </CardTitle>

            <div className="grid grid-cols-2 gap-3">

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Total Documents
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {dashboardStats?.document_count || 0}
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center absolute top-2 right-2">
                    <FileText className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

              <Card className="border border-gray-100 shadow-sm">
                <CardHeader className="relative pb-3 pt-4 px-4">
                  <CardTitle className="text-xs text-muted-foreground">
                    Storage Used
                  </CardTitle>
                  <div className="text-xl font-bold">
                    {totalStorageMB.toFixed(2)} MB
                  </div>

                  <div className="h-10 w-10 rounded-lg bg-violet-600 flex items-center justify-center absolute top-2 right-2">
                    <HardDrive className="h-5 w-5 text-white" />
                  </div>
                </CardHeader>
              </Card>

            </div>
          </CardHeader>
        </Card>

      </div>






      {/* Second Row - Organizations Table (Left) and Chart (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5">
        {/* Organizations Table - Left */}
        <Card>
          <CardHeader className="pb-2 pt-2 px-2.5">
            <div className="flex items-center justify-between mb-2">
              <CardTitle className="text-sm">Organizations</CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                  <Input
                    placeholder="Search Organization..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="
          pl-7 h-8 w-full text-xs border-gray-200 shadow-none
          focus-visible:outline-none
          focus-visible:ring-0
          focus-visible:ring-offset-0"
                  />
                </div>
                <Input
                  type="number"
                  min="1"
                  value={rowLimit}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || parseInt(value) >= 1) {
                      setRowLimit(value);
                    }
                  }}
                  placeholder="5"
                  className="
        h-8 w-14 text-xs text-center border-gray-200 shadow-none
        focus-visible:outline-none
        focus-visible:ring-0
        focus-visible:ring-offset-0"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[280px] overflow-y-auto">
              {displayedOrganizations.map((org) => {
                const declarationCount = dashboardStats?.declaration_counts?.[org.organization_id] || 0;
                return (
                  <div
                    key={org.organization_id}
                    className="flex items-center justify-between p-2 border-b hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                        <h4 className="font-semibold text-xs truncate">{org.organization_name}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span className="truncate">{org.organization_user}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-3">
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-xs">
                          <FileText className="h-3 w-3" />
                          <span className="font-medium">{org.total_files_without_rejection}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <HardDrive className="h-3 w-3" />
                          <span>{formatSizeToMB(org.total_file_size_without_rejection)}</span>
                        </div>
                      </div>

                      {/* Document Status Badges */}
                      <div className="border-l pl-3">
                        <DocumentStatusCompact
                          pending={org.pending_count || 0}
                          approved={org.approved_count || 0}
                          rejected={org.rejected_count || 0}
                        />
                      </div>

                      <div className="text-right">
                        <div className="flex items-center gap-1 text-xs">
                          <Users className="h-3 w-3" />
                          <span className="font-medium">{org.total_employees}</span>
                        </div>
                      </div>

                      <Dialog onOpenChange={(open) => {
                        if (open) {
                          setSelectedOrg({ ...org, declarationCount });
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
                            <DialogTitle className="text-xl font-bold">{selectedOrg?.organization_name}</DialogTitle>
                          </DialogHeader>

                          <div className="grid grid-cols-2 gap-6">
                            {/* Left Column */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                                  <User className="h-6 w-6 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Username</p>
                                  <p className="font-medium text-base">{selectedOrg?.organization_user || 'N/A'}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-lg bg-purple-100 flex items-center justify-center">
                                  <FileText className="h-6 w-6 text-purple-600" />
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Declarations</p>
                                  <p className="font-medium text-base">
                                    {selectedOrg?.declarationCount ?? 0}
                                    {(fromDate && toDate) && (
                                      <span className="text-xs text-muted-foreground ml-2">(in period)</span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-lg bg-amber-100 flex items-center justify-center">
                                  <Files className="h-6 w-6 text-amber-600" />
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Documents</p>
                                  <p className="font-medium text-base">{selectedOrg?.total_files_all || selectedOrg?.total_files_without_rejection || 0}</p>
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
                                  <p className="font-medium text-base">
                                    {formatSizeToMB(selectedOrg?.total_file_size_all || selectedOrg?.total_file_size_without_rejection)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-lg bg-indigo-100 flex items-center justify-center">
                                  <Users className="h-6 w-6 text-indigo-600" />
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Employees</p>
                                  <p className="font-medium text-base">{selectedOrg?.total_employees || 0}</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Document Status Section - Full Width */}
                          <div className="pt-4 mt-4 border-t">
                            <p className="text-sm font-semibold text-muted-foreground mb-3">Document Status</p>
                            <DocumentStatusBadges
                              pending={selectedOrg?.pending_count || 0}
                              approved={selectedOrg?.approved_count || 0}
                              rejected={selectedOrg?.rejected_count || 0}
                              size="lg"
                              layout="horizontal"
                            />
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Document Trend Chart - Right */}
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
    </div>
  );
};

export default ProductOwnerDashboard;
