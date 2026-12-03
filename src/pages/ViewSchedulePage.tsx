import React, { useEffect, useState } from 'react';
import { PostHogScheduleActivity } from '@/components/PostHogScheduleActivity';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EnhancedTable } from '@/components/enhanced-table/EnhancedTable';
import { ColumnConfig } from '@/hooks/useEnhancedTable';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, FileText, Box, Clock, Calendar, Link, Mail, MapPin, Loader2, Eye, Download, File, FileSpreadsheet, Layers, FolderOpen } from 'lucide-react';
import { SetApprovalModal } from '@/components/SetApprovalModal';
import { AttachmentPreviewModal } from '@/components/AttachmentPreviewModal';
import { TextField, Select, MenuItem, FormControl, InputLabel, Autocomplete, Typography, Tooltip } from '@mui/material';
import AttachFile from '@mui/icons-material/AttachFile';
import { assetService } from '@/services/assetService';
import { useQuery } from '@tanstack/react-query';
import { fetchCustomFormDetails } from '@/services/customFormsAPI';
import { API_CONFIG, getAuthHeader } from '@/config/apiConfig';

const muiFieldStyles = {
  width: '100%',
  '& .MuiOutlinedInput-root': {
    height: { xs: '36px', md: '45px' },
    borderRadius: '2px',
    backgroundColor: '#FFFFFF',
    '& fieldset': {
      borderColor: '#E0E0E0',
    },
    '&:hover fieldset': {
      borderColor: '#1A1A1A',
    },
    '&.Mui-focused fieldset': {
      borderColor: 'var(--color-primary)',
      borderWidth: 2,
    },
    // Disabled state styling
    '&.Mui-disabled': {
      backgroundColor: '#F5F5F5',
      color: '#A0A0A0',
      borderRadius: '2px',
    },
    '&.Mui-disabled fieldset': {
      borderColor: '#D1D5DB',
    },
  },
  '& .MuiInputLabel-root': {
    color: '#666666',
    fontSize: '16px',
    '&.Mui-focused': {
      color: 'var(--color-primary)',
    },
    '&.MuiInputLabel-shrink': {
      transform: 'translate(14px, -9px) scale(0.75)',
      backgroundColor: 'transparent', // <-- Make label background transparent
      padding: '0 4px',
    },
    '&.Mui-disabled': {
      color: '#A0A0A0',
    },
  },
  '& .MuiOutlinedInput-input, & .MuiSelect-select': {
    color: '#1A1A1A',
    fontSize: '14px',
    padding: { xs: '8px 14px', md: '12px 14px' },
    height: 'auto',
    '&::placeholder': {
      color: '#999999',
      opacity: 1,
    },
    '&.Mui-disabled': {
      color: '#A0A0A0',
    },
  },
};

const multilineFieldStyles = {
  ...muiFieldStyles,
  '& .MuiOutlinedInput-root': {
    ...muiFieldStyles['& .MuiOutlinedInput-root'],
    height: 'auto',
    alignItems: 'flex-start',
    borderRadius: '0',
  },
};

interface TimeSetupRow {
  hours: string;
  minutes: string;
  dayValue: string;
  month: string;
}

export const ViewSchedulePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Tab state
  const [activeTab, setActiveTab] = useState("basic");

  // Get the form_code from navigation state
  const formCode = location.state?.formCode;

  // Modal states
  const [showSetApprovalModal, setShowSetApprovalModal] = useState(false);
  const [groupOptions, setGroupOptions] = useState<any[]>([]);
  const [subGroupOptions, setSubGroupOptions] = useState<any[]>([]);
  const [subGroupsMap, setSubGroupsMap] = useState<Record<string, { id: number; name: string }[]>>({});
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  // Supervisor and Supplier state
  const [users, setUsers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState<{ users: boolean; suppliers: boolean }>({ users: false, suppliers: false });

  // Load users for supervisors
  const loadUsers = async () => {
    setLoading(prev => ({ ...prev, users: true }));
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ESCALATION_USERS}`, {
        method: 'GET',
        headers: {
          'Authorization': getAuthHeader(),
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('Failed to load users:', error);
      const mockUsers = [
        { id: 1, full_name: 'John Doe' },
        { id: 2, full_name: 'Jane Smith' },
        { id: 3, full_name: 'Mike Johnson' }
      ];
      setUsers(mockUsers);
    } finally {
      setLoading(prev => ({ ...prev, users: false }));
    }
  };

  // Load suppliers
  const loadSuppliers = async () => {
    setLoading(prev => ({ ...prev, suppliers: true }));
    try {
      const data = await assetService.getSuppliers();
      setSuppliers(data);
    } catch (error) {
      console.error('Failed to load suppliers:', error);
    } finally {
      setLoading(prev => ({ ...prev, suppliers: false }));
    }
  };

  // Call both APIs on mount
  useEffect(() => {
    loadUsers();
    loadSuppliers();
  }, []);



  // Fetch custom form details
  const {
    data: formDetailsData,
    isLoading,
    error
  } = useQuery({
    queryKey: ['custom-form-details', formCode],
    queryFn: () => fetchCustomFormDetails(formCode),
    enabled: !!formCode
  });

  // Extract data from API response
  const customForm = formDetailsData?.custom_form;
  const assetTask = formDetailsData?.asset_task;
  const emailRules = formDetailsData?.email_rules || [];


  // Toggle states for Create Ticket and Weightage
  const createTicketEnabled = customForm?.create_ticket || false;
  const weightageEnabled = customForm?.weightage_enabled || false;

  // Flags can come back as boolean true or the string "true"
  const isTrue = (v: unknown) => v === true || v === 'true';

  const selectedGroupId = customForm?.content?.[0]?.group_id || '';
  const selectedSubGroupId = customForm?.content?.[0]?.sub_group_id || '';

  // Fetch group options on mount
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TASK_GROUPS}`,
          {
            headers: {
              Authorization: getAuthHeader(),
              'Content-Type': 'application/json',
            },
          }
        );
        const data = await res.json();
        // The API returns { asset_groups: [...] }
        setGroupOptions(data || []);
      } catch (err) {
        setGroupOptions([]);
      }
    };
    fetchGroups();
  }, []);


  // Fetch subgroup options when selectedGroupId changes
  useEffect(() => {
    if (!selectedGroupId) {
      setSubGroupOptions([]);
      return;
    }
    const fetchSubGroups = async () => {
      try {
        const res = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TASK_SUB_GROUPS}?group_id=${selectedGroupId}`,
          {
            headers: {
              Authorization: getAuthHeader(),
              'Content-Type': 'application/json',
            },
          }
        );
        const data = await res.json();
        // The API returns { asset_groups: [...] }
        setSubGroupOptions(data.asset_groups || []);
      } catch (err) {
        setSubGroupOptions([]);
      }
    };
    fetchSubGroups();
  }, [selectedGroupId]);


  // Fetch sub-groups for every unique group_id present in content
  useEffect(() => {
    if (!customForm?.content) return;
    const uniqueGroupIds: string[] = [
      ...new Set(
        (customForm.content as any[])
          .map((q) => q.group_id)
          .filter(Boolean)
      ),
    ];
    uniqueGroupIds.forEach(async (gid) => {
      try {
        const res = await fetch(
          `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TASK_SUB_GROUPS}?group_id=${gid}`,
          { headers: { Authorization: getAuthHeader(), 'Content-Type': 'application/json' } }
        );
        const data = await res.json();
        setSubGroupsMap((prev) => ({ ...prev, [gid]: data.asset_groups || [] }));
      } catch {}
    });
  }, [customForm?.content]);

  // Format date function
  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Format date with time
  const formatDateTime = (dateStr: string | null | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C72030] mx-auto mb-4"></div>
          <p className="text-gray-700">Loading schedule details...</p>
        </div>
      </div>
    );
  }

  if (error || !formCode) {
    return (
      <div className="p-6 mx-auto">
        <div className="flex items-center justify-center h-32">
          <p className="text-sm text-red-600">
            {error ? 'Error loading schedule details. Please try again.' : 'Invalid schedule ID or missing form code.'}
          </p>
        </div>
      </div>
    );
  }

  const handleSetApproval = () => {
    setShowSetApprovalModal(true);
  };

  const handleViewPerformance = () => {
    navigate(`/maintenance/schedule/performance/${id}`, { state: { formCode } });
  };

  const handleBack = () => navigate('/maintenance/schedule');

  console.log("Selected Group ID:", selectedGroupId);
  console.log("Selected Sub Group ID:", selectedSubGroupId);
  console.log("groupOptions:", groupOptions);


  return (
    <div className="p-4 sm:p-6 min-h-screen">
      <PostHogScheduleActivity event="Schedule Detail Viewed" />
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={handleBack}
          className="flex items-center gap-1 hover:text-gray-800 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Schedule
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <h1 className="text-xl sm:text-2xl font-bold text-[#1a1a1a]">
                {customForm?.form_name}
              </h1>
            </div>
            <div className="text-sm text-gray-600">
              Schedule #{assetTask?.id || id} • Created by {assetTask?.created_by || 'Unknown'} • Last updated {formatDate(assetTask?.start_date || assetTask?.services?.[0]?.created_at)}
            </div>
          </div>

          <div className="flex gap-3">
            {/* Create Ticket Toggle */}
            <div className="flex items-center space-x-2">
              <RadioGroup value={createTicketEnabled ? "enabled" : "disabled"}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="enabled" id="create-ticket-enabled" disabled />
                  <Label htmlFor="create-ticket-enabled">Create Ticket</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Weightage Toggle */}
            <div className="flex items-center space-x-2">
              <RadioGroup value={weightageEnabled ? "enabled" : "disabled"}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="enabled" id="weightage-enabled" disabled />
                  <Label htmlFor="weightage-enabled">Weightage</Label>
                </div>
              </RadioGroup>
            </div>

            <Button
              onClick={handleViewPerformance}
              variant="outline"
              className="h-[30px] px-3 gap-[7px] rounded-[8px] bg-white border-[1.5px] border-[#2C2C2C] text-[#2C2C2C] text-[11.5px] font-semibold tracking-normal hover:bg-[#F6F4EE] [&_svg]:text-[#2C2C2C]"
            >
              View Performance
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <Tabs defaultValue="basic" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="w-full flex flex-wrap bg-gray-50 rounded-t-lg h-auto p-0 text-sm justify-stretch">
            <TabsTrigger
              value="basic"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[#C72030] border-r border-gray-200 last:border-r-0"
            >
              Basic Configuration
            </TabsTrigger>

            <TabsTrigger
              value="task"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Task
            </TabsTrigger>

            <TabsTrigger
              value="time"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Time Setup
            </TabsTrigger>

            <TabsTrigger
              value="schedule"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Schedule
            </TabsTrigger>

            <TabsTrigger
              value="association"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Association
            </TabsTrigger>

            <TabsTrigger
              value="email"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Email Trigger Rules
            </TabsTrigger>

            <TabsTrigger
              value="mapping"
              className="flex-1 min-w-0 bg-white data-[state=active]:bg-[#EDEAE3] px-3 py-2 data-[state=active]:text-[color:var(--color-primary)] border-r border-gray-200 last:border-r-0"
            >
              Asset Mapping List
            </TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="p-4 sm:p-6">
            <div className="space-y-6">
              {/* Basic Configuration Card */}
              <Card className="w-full">
                <CardHeader className="pb-4 lg:pb-6">
                  <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                      <FileText className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                    </div>
                    <span className="uppercase tracking-wide">Basic Configuration</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Type</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.schedule_type || 'PPM'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Schedule For</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.sch_type || 'Asset'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Activity Name</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.form_name || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Form Code</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.custom_form_code || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Create Ticket</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.create_ticket ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Weightage</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.weightage_enabled ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Ticket Level</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.ticket_level || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Observations</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.observations_enabled ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    {customForm?.description && (
                      <div className="flex items-start col-span-2">
                        <span className="text-gray-500 min-w-[140px]">Description</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <span className="text-gray-900 font-medium">{customForm.description}</span>
                      </div>
                    )}
                    {customForm?.attachments && customForm.attachments.length > 0 && (
                      <div className="flex items-start col-span-2">
                        <span className="text-gray-500 min-w-[140px]">Attachments</span>
                        <span className="text-gray-500 mx-2">:</span>
                        <div className="flex flex-wrap gap-4">
                          {customForm.attachments.map((attachment: any, index: number) => {
                            const url = attachment.document || attachment.url || attachment.file_url;
                            const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url);
                            const isPdf = /\.pdf$/i.test(url);
                            const isExcel = /\.(xls|xlsx|csv)$/i.test(url);
                            const isWord = /\.(doc|docx)$/i.test(url);
                            const isDownloadable = isPdf || isExcel || isWord;

                            return (
                              <div
                                key={attachment.id || index}
                                className="flex relative flex-col items-center border rounded-lg pt-8 px-3 pb-4 w-full max-w-[150px] bg-[#F6F4EE] shadow-md"
                              >
                                {isImage ? (
                                  <>
                                    <button
                                      className="absolute top-2 right-2 z-10 p-1 text-gray-600 hover:text-black rounded-full"
                                      title="View"
                                      onClick={() => {
                                        setSelectedDoc({
                                          id: attachment.id || 0,
                                          document_name: attachment.document_name || attachment.file_name || `Attachment ${index + 1}`,
                                          url: url,
                                          document_url: url,
                                          document: url,
                                        });
                                        setShowImagePreview(true);
                                      }}
                                      type="button"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <img
                                      src={url}
                                      alt={attachment.document_name || attachment.file_name || `Attachment ${index + 1}`}
                                      className="w-14 h-14 object-cover rounded-md border mb-2 cursor-pointer"
                                      onClick={() => {
                                        setSelectedDoc({
                                          id: attachment.id || 0,
                                          document_name: attachment.document_name || attachment.file_name || `Attachment ${index + 1}`,
                                          url: url,
                                          document_url: url,
                                          document: url,
                                        });
                                        setShowImagePreview(true);
                                      }}
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                      }}
                                    />
                                  </>
                                ) : isPdf ? (
                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-red-600 bg-white mb-2">
                                    <FileText className="w-6 h-6" />
                                  </div>
                                ) : isExcel ? (
                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-green-600 bg-white mb-2">
                                    <FileSpreadsheet className="w-6 h-6" />
                                  </div>
                                ) : isWord ? (
                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-blue-600 bg-white mb-2">
                                    <FileText className="w-6 h-6" />
                                  </div>
                                ) : (
                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-gray-600 bg-white mb-2">
                                    <File className="w-6 h-6" />
                                  </div>
                                )}
                                <span className="text-xs text-center truncate max-w-[120px] mb-2 font-medium">
                                  {attachment.document_name ||
                                    attachment.file_name ||
                                    url?.split('/').pop() ||
                                    `Attachment ${index + 1}`}
                                </span>
                                {isDownloadable && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="absolute top-2 right-2 h-5 w-5 p-0 text-gray-600 hover:text-black"
                                    onClick={() => {
                                      setSelectedDoc({
                                        id: attachment.id || 0,
                                        document_name: attachment.document_name || attachment.file_name || `Attachment ${index + 1}`,
                                        url: url,
                                        document_url: url,
                                        document: url,
                                      });
                                      setShowImagePreview(true);
                                    }}
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="task" className="p-4 sm:p-6">
            <div className="space-y-6">
              {/* Dynamic Tasks Card */}
              {customForm?.content && customForm.content.length > 0 && (() => {
                // Group content by group_id → sub_group_id
                type TaskItem = typeof customForm.content[0];
                const groupOrder: string[] = [];
                const groupMap: Record<string, { sgOrder: string[]; sgMap: Record<string, TaskItem[]> }> = {};

                (customForm.content as TaskItem[]).forEach((task: any) => {
                  const gid: string = task.group_id || '';
                  const sgid: string = task.sub_group_id || '';
                  if (!groupMap[gid]) { groupOrder.push(gid); groupMap[gid] = { sgOrder: [], sgMap: {} }; }
                  if (!groupMap[gid].sgMap[sgid]) { groupMap[gid].sgOrder.push(sgid); groupMap[gid].sgMap[sgid] = []; }
                  groupMap[gid].sgMap[sgid].push(task);
                });

                const getGroupName = (gid: string) =>
                  groupOptions.find((g: any) => g.id === Number(gid))?.name || null;
                const getSubGroupName = (gid: string, sgid: string) =>
                  subGroupsMap[gid]?.find((sg) => sg.id === Number(sgid))?.name || null;

                return (
                  <Card className="w-full">
                    <CardHeader className="pb-4 lg:pb-6">
                      <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                        <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                          <FileText className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                        </div>
                        <span className="uppercase tracking-wide">Task Details</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-8">
                        {groupOrder.map((gid, gi) => (
                          <div key={gid}>
                            {/* Group header */}
                            <div className="flex items-center gap-2 mb-4 pb-2 border-b-2" style={{ borderColor: 'var(--color-primary)' }}>
                              <Layers className="w-4 h-4" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                              <span className="font-semibold text-base text-gray-900 uppercase tracking-wide">
                                {getGroupName(gid) || `Group ${gi + 1}`}
                              </span>
                            </div>

                            {groupMap[gid].sgOrder.map((sgid, si) => (
                              <div key={sgid} className="mb-6 ml-2">
                                {/* Sub-group header */}
                                <div className="flex items-center gap-2 mb-3 pb-1 border-b border-gray-300">
                                  <FolderOpen className="w-4 h-4 text-gray-500" />
                                  <span className="font-medium text-sm text-gray-700">
                                    {getSubGroupName(gid, sgid) || `Sub Group ${si + 1}`}
                                  </span>
                                </div>

                                <div className="space-y-3 ml-2">
                                  {groupMap[gid].sgMap[sgid].map((task: any, index: number) => (
                                    <div key={index} className="p-4 border rounded-lg bg-gray-50">
                                      {/* Task label + badges */}
                                      <div className="flex items-start justify-between gap-2 mb-3">
                                        <h4 className="font-medium text-gray-900 text-sm">
                                          {index + 1}. {task.label || '--'}
                                        </h4>
                                        <div className="flex items-center gap-1 shrink-0">
                                          {isTrue(task.required) && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Question Mandatory</span>
                                          )}
                                          {isTrue(task.attachment_required) && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Attachment Mandatory</span>
                                          )}
                                          {isTrue(task.comment_required) && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Comment Mandatory</span>
                                          )}
                                          {task.is_reading === 'true' && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Reading</span>
                                          )}
                                          {task.rating_enabled === 'true' && (
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">Rating</span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                        <div className="flex items-start">
                                          <span className="text-gray-500 min-w-[120px]">Type</span>
                                          <span className="text-gray-500 mx-2">:</span>
                                          <span className="text-gray-800 font-medium">
                                            {task.type === 'text' ? 'Text Input' :
                                              task.type === 'radio-group' ? 'Radio Buttons' :
                                              task.type === 'number' ? 'Number Input' :
                                              task.type === 'textarea' ? 'Multi-line Text' :
                                              task.type === 'select' && task.subtype === 'input' ? 'Dropdown with Input' :
                                              task.type === 'select' ? 'Dropdown' :
                                              task.type === 'checkbox-group' ? 'Checkboxes' :
                                              task.type === 'date' ? 'Date' :
                                              task.type}
                                          </span>
                                        </div>
                                        {weightageEnabled && task.weightage && (
                                          <div className="flex items-start">
                                            <span className="text-gray-500 min-w-[120px]">Weightage</span>
                                            <span className="text-gray-500 mx-2">:</span>
                                            <span className="text-gray-800 font-medium">{task.weightage}</span>
                                          </div>
                                        )}
                                        {(task.hint || task.question_hint) && (
                                          <div className="flex items-start col-span-2">
                                            <span className="text-gray-500 min-w-[120px]">Hint</span>
                                            <span className="text-gray-500 mx-2">:</span>
                                            <span className="text-gray-800 font-medium">{task.hint || task.question_hint}</span>
                                          </div>
                                        )}
                                      </div>

                                      {/* Options */}
                                      {Array.isArray(task.values) && task.values.length > 0 && (
                                        <div className="mt-3">
                                          <span className="text-xs text-gray-500 font-medium block mb-1">Options:</span>
                                          <div className="flex flex-wrap gap-1.5">
                                            {task.values.map((value: any, vi: number) => (
                                              <span key={vi} className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                                                value.type === 'positive' ? 'bg-green-100 text-green-700' :
                                                value.type === 'negative' ? 'bg-red-100 text-red-700' :
                                                'bg-gray-100 text-gray-700'
                                              }`}>
                                                {value.label}{value.type ? ` (${value.type === 'positive' ? 'P' : 'N'})` : ''}
                                                {value.weightage !== undefined && value.weightage !== null && value.weightage !== '' && ` · Weightage: ${value.weightage}`}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {/* Hint images */}
                                      {task.question_hint_image_url && task.question_hint_image_url.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                          {task.question_hint_image_url.map((image: any, imgIndex: number) => {
                                            const url = image.url || image.document;
                                            const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(url);
                                            const isPdf = /\.pdf$/i.test(url);
                                            const isExcel = /\.(xls|xlsx|csv)$/i.test(url);
                                            const isWord = /\.(doc|docx)$/i.test(url);
                                            const isDownloadable = isPdf || isExcel || isWord;
                                            return (
                                              <div
                                                key={image.id || imgIndex}
                                                className="flex relative flex-col items-center border rounded-lg pt-8 px-3 pb-4 w-full max-w-[150px] bg-[#F6F4EE] shadow-md"
                                              >
                                                {isImage ? (
                                                  <>
                                                    <button
                                                      className="absolute top-2 right-2 z-10 p-1 text-gray-600 hover:text-black rounded-full"
                                                      title="View"
                                                      onClick={() => { setSelectedDoc({ ...image, url, type: 'image' }); setShowImagePreview(true); }}
                                                      type="button"
                                                    >
                                                      <Eye className="w-4 h-4" />
                                                    </button>
                                                    <img
                                                      src={url}
                                                      alt={image.filename || `Help Image ${imgIndex + 1}`}
                                                      className="w-14 h-14 object-cover rounded-md border mb-2 cursor-pointer"
                                                      onClick={() => { setSelectedDoc({ ...image, url, type: 'image' }); setShowImagePreview(true); }}
                                                    />
                                                  </>
                                                ) : isPdf ? (
                                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-red-600 bg-white mb-2"><FileText className="w-6 h-6" /></div>
                                                ) : isExcel ? (
                                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-green-600 bg-white mb-2"><FileSpreadsheet className="w-6 h-6" /></div>
                                                ) : isWord ? (
                                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-blue-600 bg-white mb-2"><FileText className="w-6 h-6" /></div>
                                                ) : (
                                                  <div className="w-14 h-14 flex items-center justify-center border rounded-md text-gray-600 bg-white mb-2"><File className="w-6 h-6" /></div>
                                                )}
                                                <span className="text-xs text-center truncate max-w-[120px] mb-2 font-medium">
                                                  {image.filename || image.document_name || url.split('/').pop() || `File ${imgIndex + 1}`}
                                                </span>
                                                {isDownloadable && (
                                                  <Button
                                                    size="icon" variant="ghost"
                                                    className="absolute top-2 right-2 h-5 w-5 p-0 text-gray-600 hover:text-black"
                                                    onClick={() => { setSelectedDoc({ ...image, url, type: isPdf ? 'pdf' : isExcel ? 'excel' : isWord ? 'word' : 'file' }); setShowImagePreview(true); }}
                                                  >
                                                    <Download className="w-4 h-4" />
                                                  </Button>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}
            </div>
          </TabsContent>

          <TabsContent value="time" className="p-4 sm:p-6">
            {/* Time Setup */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                  <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                    <Clock className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                  </div>
                  <span className="uppercase tracking-wide">Time Setup</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Parse cron expression and show as MUI Table */}
                {(() => {
                  const cron = (assetTask && ((assetTask as any).cron_expression || (assetTask as any).cron || (assetTask as any).schedule_cron)) || '';
                  let minutes: string[] = [], hours: string[] = [], dayOfMonth: string[] = [], months: string[] = [], weekdays: string[] = [];
                  let isDayOfMonth = false;
                  if (cron) {
                    // Trim and split by one or more whitespace characters to handle extra spaces
                    const parts = cron.trim().split(/\s+/);
                    if (parts.length >= 5) {
                      minutes = parts[0].split(',');
                      hours = parts[1].split(',');
                      dayOfMonth = parts[2] === '*' ? [] : parts[2].split(',');
                      months = parts[3] === '*' ? ['All'] : parts[3].split(',');
                      weekdays = parts[4] === '*' ? [] : parts[4].split(',');

                      // Check if we have specific days of month (dates like 14, 20)
                      isDayOfMonth = parts[2] !== '*' && dayOfMonth.length > 0;
                    }
                  }
                  if (!hours.length || (hours.length === 1 && hours[0] === '*')) hours = ['All'];
                  if (!minutes.length || (minutes.length === 1 && minutes[0] === '*')) minutes = ['All'];
                  if (!months.length) months = ['All'];

                  // Determine what to show in the day column
                  let dayColumnHeader = '';
                  let dayColumnValue = '';

                  if (isDayOfMonth) {
                    dayColumnHeader = 'Date of Month';
                    dayColumnValue = dayOfMonth.join(', ');
                  } else {
                    dayColumnHeader = 'Day of Week';
                    if (weekdays.length === 0) {
                      dayColumnValue = 'All';
                    } else {
                      const weekdayMap: Record<string, string> = {
                        '0': 'Sunday', '1': 'Monday', '2': 'Tuesday', '3': 'Wednesday',
                        '4': 'Thursday', '5': 'Friday', '6': 'Saturday', '7': 'Sunday'
                      };
                      // Sort weekdays numerically so Sunday (0) comes first
                      const sortedWeekdays = weekdays
                        .filter(wd => wd && wd.trim() !== '')
                        .sort((a, b) => parseInt(a) - parseInt(b));
                      dayColumnValue = sortedWeekdays
                        .map(wd => weekdayMap[wd] || wd)
                        .filter(day => day && day.trim() !== '')
                        .join(', ');
                    }
                  }

                  const timeSetupColumns: ColumnConfig[] = [
                    { key: 'hours', label: 'Hours', sortable: false, hideable: false, defaultVisible: true },
                    { key: 'minutes', label: 'Minutes', sortable: false, hideable: false, defaultVisible: true },
                    { key: 'dayValue', label: dayColumnHeader, sortable: false, hideable: false, defaultVisible: true },
                    { key: 'month', label: 'Month', sortable: false, hideable: false, defaultVisible: true },
                  ];

                  const timeSetupData: TimeSetupRow[] = [
                    {
                      hours: hours.join(', '),
                      minutes: minutes.join(', '),
                      dayValue: dayColumnValue,
                      month: months.join(', '),
                    },
                  ];

                  return (
                    <div className="rounded-lg border border-gray-200 overflow-hidden">
                      <EnhancedTable
                        data={timeSetupData}
                        columns={timeSetupColumns}
                        renderCell={(item: TimeSetupRow, columnKey: string) =>
                          item[columnKey as keyof TimeSetupRow]
                        }
                        storageKey="view-schedule-time-setup-table"
                        hideTableSearch
                        hideTableExport
                        hideColumnsButton
                        emptyMessage="No time setup available"
                        getItemId={(item) => `${item.hours}-${item.minutes}-${item.dayValue}-${item.month}`}
                      />
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="schedule" className="p-4 sm:p-6">
            <div className="space-y-6">
              {/* Schedule Configuration Card */}
              <Card className="w-full">
                <CardHeader className="pb-4 lg:pb-6">
                  <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                    <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                      <FileText className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                    </div>
                    <span className="uppercase tracking-wide">Schedule Configuration</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Assignment Type</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.assignment_type === 'people' ? 'Individual' : 'Asset Group'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Assigned To</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">
                        {Array.isArray(assetTask?.assigned_to) && assetTask.assigned_to.length > 0
                          ? assetTask.assigned_to.map((user: any) => user.name).join(', ')
                          : 'Not assigned'}
                      </span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Scan Type</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.scan_type?.toUpperCase() || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Plan Duration</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.plan_value} {assetTask?.plan_type}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Priority</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.priority || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Grace Time</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.grace_time_value} {assetTask?.grace_time_type}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Allow Upload from Gallery</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{isTrue(customForm?.gallery_enabled) ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Lock Overdue Task</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.overdue_task_start_status ? 'Enabled' : 'Disabled'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Category</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.category || '--'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Backup Assigned To</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{assetTask?.backup_assigned?.name || 'No backup assigned'}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Supervisors</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">
                        {customForm?.supervisors && Array.isArray(customForm.supervisors) && customForm.supervisors.length > 0
                          ? customForm.supervisors.map(supervisorId => {
                            const supervisor = users.find(user => user.id === parseInt(supervisorId));
                            return supervisor ? supervisor.full_name : `ID: ${supervisorId}`;
                          }).join(', ')
                          : 'No supervisors assigned'}
                      </span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Supplier</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">
                        {customForm?.supplier_id && suppliers.length > 0
                          ? (() => {
                            const supplier = suppliers.find(sup => sup.id === customForm.supplier_id);
                            return supplier ? supplier.name : `ID: ${customForm.supplier_id}`;
                          })()
                          : 'No supplier assigned'}
                      </span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Submission Time</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{customForm?.submission_time_value} {customForm?.submission_time_type}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">Start Date</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{formatDate(assetTask?.start_date)}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="text-gray-500 min-w-[140px]">End Date</span>
                      <span className="text-gray-500 mx-2">:</span>
                      <span className="text-gray-900 font-medium">{formatDate(assetTask?.end_date)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="association" className="p-4 sm:p-6">
            {/* Association */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                  <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                    <Link className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                  </div>
                  <span className="uppercase tracking-wide">Association</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {customForm?.sch_type === 'Service' ? (
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    <EnhancedTable
                      data={(assetTask?.services || []).map((service, index) => ({
                        rowId: `service-${index}`,
                        serviceName: service.service_name || 'N/A',
                        serviceCode: service.service_code || 'N/A',
                        createdOn: service.created_at ? formatDateTime(service.created_at) : 'N/A',
                      }))}
                      columns={[
                        { key: 'serviceName', label: 'Service Name', sortable: false, hideable: false, defaultVisible: true },
                        { key: 'serviceCode', label: 'Service Code', sortable: false, hideable: false, defaultVisible: true },
                        { key: 'createdOn', label: 'Created on', sortable: false, hideable: false, defaultVisible: true },
                      ]}
                      renderCell={(item, columnKey) => item[columnKey as keyof typeof item]}
                      storageKey="view-schedule-association-service-table"
                      hideTableSearch
                      hideTableExport
                      hideColumnsButton
                      emptyMessage="No services associated"
                      getItemId={(item) => item.rowId}
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    <EnhancedTable
                      data={(assetTask?.assets || []).map((asset, index) => ({
                        rowId: `asset-${index}`,
                        assetName: asset.name || 'N/A',
                        modelNumber: asset.model_number || 'N/A',
                        purchaseCost: asset.purchase_cost || 'N/A',
                        createdOn: asset.created_at ? formatDateTime(asset.created_at) : 'N/A',
                      }))}
                      columns={[
                        { key: 'assetName', label: 'Asset Name', sortable: false, hideable: false, defaultVisible: true },
                        { key: 'modelNumber', label: 'Model Number', sortable: false, hideable: false, defaultVisible: true },
                        { key: 'purchaseCost', label: 'Purchase Cost', sortable: false, hideable: false, defaultVisible: true },
                        { key: 'createdOn', label: 'Created on', sortable: false, hideable: false, defaultVisible: true },
                      ]}
                      renderCell={(item, columnKey) => item[columnKey as keyof typeof item]}
                      storageKey="view-schedule-association-asset-table"
                      hideTableSearch
                      hideTableExport
                      hideColumnsButton
                      emptyMessage="No assets associated"
                      getItemId={(item) => item.rowId}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email" className="p-4 sm:p-6">
            {/* Email Trigger Rules */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                  <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                    <Mail className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                  </div>
                  <span className="uppercase tracking-wide">Email Trigger Rules</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <EnhancedTable
                    data={(emailRules || []).map((rule, index) => ({
                      rowId: `email-rule-${index}`,
                      ruleName: rule.rule_name || 'N/A',
                      triggerType: rule.trigger_type || 'N/A',
                      triggerTo: rule.trigger_to || 'N/A',
                      periodValue: rule.period_value || 'N/A',
                      periodType: rule.period_type || 'N/A',
                      createdBy: rule.created_by || 'N/A',
                    }))}
                    columns={[
                      { key: 'ruleName', label: 'Rule Name', sortable: false, hideable: false, defaultVisible: true },
                      { key: 'triggerType', label: 'Trigger Type', sortable: false, hideable: false, defaultVisible: true },
                      { key: 'triggerTo', label: 'Trigger To', sortable: false, hideable: false, defaultVisible: true },
                      { key: 'periodValue', label: 'Period Value', sortable: false, hideable: false, defaultVisible: true },
                      { key: 'periodType', label: 'Period Type', sortable: false, hideable: false, defaultVisible: true },
                      { key: 'createdBy', label: 'Created By', sortable: false, hideable: false, defaultVisible: true },
                    ]}
                    renderCell={(item, columnKey) => item[columnKey as keyof typeof item]}
                    storageKey="view-schedule-email-rules-table"
                    hideTableSearch
                    hideTableExport
                    hideColumnsButton
                    emptyMessage="No email trigger rules found"
                    getItemId={(item) => item.rowId}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mapping" className="p-4 sm:p-6">
            {/* Asset Mapping List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-lg font-semibold text-[#1A1A1A]">
                  <div className="w-9 h-9 rounded-[10px] flex items-center justify-center bg-gray-100 shrink-0">
                    <MapPin className="w-[18px] h-[18px]" style={{ color: 'rgba(44, 44, 44, 0.68)' }} />
                  </div>
                  <span className="uppercase tracking-wide">Asset Mapping List</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <EnhancedTable
                    data={
                      customForm?.sch_type === 'Service'
                        ? (assetTask?.services || []).map((service, index) => ({
                            rowId: `service-mapping-${index}`,
                            name: service.service_name || 'N/A',
                            tasks: customForm?.content || [],
                          }))
                        : (assetTask?.assets || []).map((asset, index) => ({
                            rowId: `asset-mapping-${index}`,
                            name: asset.name || asset.asset_name || 'N/A',
                            tasks: customForm?.content || [],
                          }))
                    }
                    columns={[
                      {
                        key: 'name',
                        label: customForm?.sch_type === 'Service' ? 'Service Name' : 'Asset Name',
                        sortable: true,
                        hideable: false,
                        defaultVisible: true,
                      },
                      { key: 'tasks', label: 'Tasks', sortable: false, hideable: false, defaultVisible: true },
                    ]}
                    renderCell={(item, columnKey) => {
                      if (columnKey === 'tasks') {
                        return (
                          <>
                            {(item.tasks as { label?: string }[]).map((task, taskIndex) => (
                              <span
                                key={taskIndex}
                                className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs mr-1 mb-1"
                              >
                                {task.label}
                              </span>
                            ))}
                          </>
                        );
                      }
                      return item[columnKey as keyof typeof item] as React.ReactNode;
                    }}
                    storageKey="view-schedule-asset-mapping-table"
                    hideTableSearch
                    hideTableExport
                    hideColumnsButton
                    emptyMessage={
                      customForm?.sch_type === 'Service'
                        ? 'No service mappings found'
                        : 'No asset mappings found'
                    }
                    getItemId={(item) => item.rowId}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Action Buttons */}
      {/* <div className="flex gap-3 pt-6">
        <Button
          onClick={() => navigate('/maintenance/schedule')}
          variant="outline"
          className="px-8"
        >
          Back to List
        </Button>
      </div> */}

      {/* Set Approval Modal */}
      <SetApprovalModal
        isOpen={showSetApprovalModal}
        onClose={() => setShowSetApprovalModal(false)}
      />

      {/* Attachment Preview Modal */}
      <AttachmentPreviewModal
        isModalOpen={showImagePreview}
        setIsModalOpen={setShowImagePreview}
        selectedDoc={selectedDoc}
        setSelectedDoc={setSelectedDoc}
      />
    </div>
  );
};