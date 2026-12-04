import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, FileText, History } from 'lucide-react';
import { ScheduleSecondVisitDialog } from '@/components/ScheduleSecondVisitDialog';
import { CancelOSRDialog } from '@/components/CancelOSRDialog';
import { EditOSRDialog } from '@/components/EditOSRDialog';
import { CloseOSRDialog } from '@/components/CloseOSRDialog';

export const OSRDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  // Sample data - in real app this would come from API based on ID
  const osrDetails = {
    id: '1244',
    status: 'Work Pending',
    placedOn: '23/06/2025 6:32 PM',
    placedBy: 'Godrej Living / FM - Office',
    category: 'Mosquito Mesh Starts from (per sq. ft.)',
    subCategory: 'Residential Apartments',
    flatNumber: 'FM - Office',
    assignedTo: 'Test Test',
    scheduleDate: '24/06/2025',
    scheduleSlot: '17:00 to 18:00',
    paymentMethod: 'Payment pending',
    amountPaid: '',
    paymentStatus: 'Payment Pending',
    transactionId: '',
    logs: [
      {
        user: 'Godrej Hisociety',
        action: 'made below changes',
        timestamp: '23/06/2025/ 8:03 PM',
        status: 'Work Pending',
        assignedTo: 'Test Test',
        comment: 'test'
      }
    ]
  };

  const handleScheduleSecondVisit = (data: any) => {
    console.log('Schedule second visit:', data);
    setShowScheduleDialog(false);
  };

  const handleCancel = (reason: string) => {
    console.log('Cancel OSR:', reason);
    setShowCancelDialog(false);
  };

  const handleEdit = (data: any) => {
    console.log('Edit OSR:', data);
    setShowEditDialog(false);
  };

  const handleCloseOSR = () => {
    console.log('OSR closed successfully');
    navigate('/vas/osr');
  };

  if (loading) {
    return (
      <div className="p-6 bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C72030] mx-auto mb-4"></div>
          <p className="text-gray-700">Loading OSR details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/vas/osr')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to OSR Dashboard
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <Button onClick={() => setShowCloseDialog(true)} variant="ghost" className="fm-button-fix fm-button-brand px-4 py-2">
            Close OSR
          </Button>
          <Button 
            onClick={() => setShowScheduleDialog(true)}
            variant="ghost"
            className="fm-button-fix fm-button-brand px-4 py-2"
          >
            Schedule Second Visit
          </Button>
          <Button 
            onClick={() => setShowCancelDialog(true)}
            variant="ghost"
            className="fm-button-fix fm-button-brand px-4 py-2"
          >
            Cancel
          </Button>
          <Button 
            onClick={() => setShowEditDialog(true)}
            variant="ghost"
            className="fm-button-fix fm-button-brand px-4 py-2 ml-auto"
          >
            Edit
          </Button>
        </div>

        {/* OSR Details Card */}
        <Card className="mb-6 rounded-2xl border-gray-200 shadow-sm">
          <CardContent className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-detail-icon-bg)] text-gray-600">
                <FileText className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-semibold uppercase text-[#1A1A1A]">
                OSR Details
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
              <div>
                <p className="mb-1 text-base text-gray-500">Status</p>
                <Badge className="bg-orange-100 text-orange-800">
                  {osrDetails.status}
                </Badge>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">ID</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.id}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Placed on</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.placedOn}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Category</p>
                <p className="break-words text-base font-semibold text-blue-600">
                  {osrDetails.category}
                </p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Sub-Category</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.subCategory}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Schedule Date</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.scheduleDate}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Schedule Slot</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.scheduleSlot}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Amount Paid</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.amountPaid || '-'}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Payment Status</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.paymentStatus}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Transaction Id</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.transactionId || '-'}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Placed by</p>
                <p className="break-words text-base font-semibold text-gray-900">
                  {osrDetails.placedBy}
                </p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Flat Number</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.flatNumber}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Assigned To</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.assignedTo}</p>
              </div>
              <div>
                <p className="mb-1 text-base text-gray-500">Payment Method</p>
                <p className="text-base font-semibold text-gray-900">{osrDetails.paymentMethod}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Logs Section */}
        <Card className="rounded-2xl border-gray-200 shadow-sm">
          <CardContent className="p-6">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-detail-icon-bg)] text-gray-600">
                <History className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-semibold uppercase text-[#1A1A1A]">Logs</h3>
            </div>
            {osrDetails.logs.map((log, index) => (
              <div key={index} className="border-b border-gray-200 pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{log.user} {log.action}</p>
                    <div className="mt-2 space-y-1">
                      <p><span className="font-medium">Status</span> - {log.status}</p>
                      <p><span className="font-medium">Assigned to</span> - {log.assignedTo}</p>
                      <p><span className="font-medium">Comment</span></p>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">{log.timestamp}</span>
                </div>
                <div className="mt-2 bg-gray-100 p-2 rounded text-sm">
                  {log.comment}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-6 text-center">
          <div className="text-sm text-gray-600">
            Powered by <span className="font-semibold">LOCKATED</span>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <ScheduleSecondVisitDialog
        open={showScheduleDialog}
        onOpenChange={setShowScheduleDialog}
        onSubmit={handleScheduleSecondVisit}
      />

      <CancelOSRDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onSubmit={handleCancel}
      />

      <EditOSRDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        osrDetails={osrDetails}
        onSubmit={handleEdit}
      />

      <CloseOSRDialog
        isOpen={showCloseDialog}
        onClose={() => setShowCloseDialog(false)}
        onConfirm={handleCloseOSR}
      />
    </div>
  );
};
